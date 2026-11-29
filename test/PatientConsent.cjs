const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("PatientConsent", function () {
  let registry, patient, doctor, other, expires;
  beforeEach(async function () {
    [patient, doctor, other] = await ethers.getSigners();
    registry = await ethers.deployContract("PatientConsent");
    await registry.waitForDeployment();
    expires = (await time.latest()) + 3600;
  });
  it("denies by default and grants only the signing patient's selected doctor", async function () {
    expect(await registry.checkConsent(patient.address, doctor.address)).to.equal(false);
    await expect(registry.connect(patient).grantConsent(doctor.address, expires))
      .to.emit(registry, "ConsentGranted");
    expect(await registry.checkConsent(patient.address, doctor.address)).to.equal(true);
    expect(await registry.checkConsent(patient.address, other.address)).to.equal(false);
    expect(await registry.checkConsent(other.address, doctor.address)).to.equal(false);
  });
  it("revokes one doctor without affecting another", async function () {
    await registry.connect(patient).grantConsent(doctor.address, expires);
    await registry.connect(patient).grantConsent(other.address, expires);
    await expect(registry.connect(patient).revokeConsent(doctor.address)).to.emit(registry, "ConsentRevoked");
    expect(await registry.checkConsent(patient.address, doctor.address)).to.equal(false);
    expect(await registry.checkConsent(patient.address, other.address)).to.equal(true);
  });
  it("prevents another wallet from revoking the patient's consent", async function () {
    await registry.connect(patient).grantConsent(doctor.address, expires);
    await expect(registry.connect(other).revokeConsent(doctor.address)).to.be.revertedWith("No consent");
    expect(await registry.checkConsent(patient.address, doctor.address)).to.equal(true);
  });
  it("expires and can be renewed", async function () {
    await registry.connect(patient).grantConsent(doctor.address, expires);
    await time.increaseTo(expires);
    expect(await registry.checkConsent(patient.address, doctor.address)).to.equal(false);
    await registry.connect(patient).grantConsent(doctor.address, expires + 3600);
    expect(await registry.checkConsent(patient.address, doctor.address)).to.equal(true);
  });
  it("logs denied and allowed doctor checks", async function () {
    const deniedTx = await registry.connect(doctor).verifyConsent(patient.address);
    const deniedReceipt = await deniedTx.wait();
    const deniedBlock = await ethers.provider.getBlock(deniedReceipt.blockNumber);
    await expect(deniedTx).to.emit(registry, "ConsentChecked").withArgs(patient.address, doctor.address, false, deniedBlock.timestamp);
    await registry.connect(patient).grantConsent(doctor.address, expires);
    const tx = await registry.connect(doctor).verifyConsent(patient.address);
    const receipt = await tx.wait();
    const block = await ethers.provider.getBlock(receipt.blockNumber);
    await expect(tx).to.emit(registry, "ConsentChecked").withArgs(patient.address, doctor.address, true, block.timestamp);
  });
  it("rejects invalid doctors and expired grants", async function () {
    await expect(registry.grantConsent(ethers.ZeroAddress, expires)).to.be.revertedWith("Invalid doctor");
    await expect(registry.grantConsent(patient.address, expires)).to.be.revertedWith("Invalid doctor");
    await expect(registry.grantConsent(doctor.address, 1)).to.be.revertedWith("Expiry must be in future");
  });
});
