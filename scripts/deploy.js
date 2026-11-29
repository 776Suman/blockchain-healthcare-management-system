import hre from "hardhat";
import { mkdir, writeFile } from "node:fs/promises";

const consent = await hre.ethers.deployContract("PatientConsent");
const receipt = await consent.deploymentTransaction().wait();
await consent.waitForDeployment();
const { chainId } = await hre.ethers.provider.getNetwork();
const deployment = { address: await consent.getAddress(), chainId: Number(chainId), fromBlock: receipt.blockNumber };
const directory = new URL("../deployments/", import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(new URL("local.json", directory), JSON.stringify(deployment, null, 2) + "\n");
console.log("PatientConsent deployed:", deployment);
