import hre from "hardhat";

const PatientConsent = await hre.ethers.getContractFactory("PatientConsent");
const consent = await PatientConsent.deploy();
await consent.waitForDeployment();
console.log(`PatientConsent deployed at: ${await consent.getAddress()}`);
