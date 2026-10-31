import "dotenv/config";
import { Contract, JsonRpcProvider, Wallet, getAddress } from "ethers";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const artifactPath = fileURLToPath(new URL("../../../artifacts/contracts/PatientConsent.sol/PatientConsent.json", import.meta.url));
let contractArtifact;
try {
  contractArtifact = JSON.parse(readFileSync(artifactPath, "utf8"));
} catch (error) {
  if (error.code === "ENOENT") {
    throw new Error(`PatientConsent artifact not found at ${artifactPath}. Run npm run compile from the repository root.`);
  }
  throw new Error(`Could not read PatientConsent artifact at ${artifactPath}: ${error.message}`);
}
if (!Array.isArray(contractArtifact?.abi)) {
  throw new Error(`Invalid PatientConsent artifact at ${artifactPath}: expected an ABI array.`);
}
for (const method of ["giveConsent", "revokeConsent", "checkConsent"]) {
  if (!contractArtifact.abi.some((entry) => entry.type === "function" && entry.name === method)) {
    throw new Error(`Invalid PatientConsent ABI at ${artifactPath}: missing ${method}(). Recompile the contract.`);
  }
}

const { RPC_URL, PRIVATE_KEY, CONTRACT_ADDRESS } = process.env;
if (!RPC_URL) throw new Error("Missing RPC_URL in backend/.env (expected http://127.0.0.1:8545 for local Hardhat).");
if (!PRIVATE_KEY) throw new Error("Missing PRIVATE_KEY in backend/.env. Set a local Hardhat development account key; never use a real wallet key here.");
if (!CONTRACT_ADDRESS) throw new Error("Missing CONTRACT_ADDRESS in backend/.env. Deploy PatientConsent to the configured RPC_URL and set the printed address.");

let address;
let signer;
try {
  address = getAddress(CONTRACT_ADDRESS);
  signer = new Wallet(PRIVATE_KEY, new JsonRpcProvider(RPC_URL));
} catch {
  throw new Error("Invalid CONTRACT_ADDRESS or PRIVATE_KEY in backend/.env. Use a valid deployed contract address and a 32-byte development private key.");
}
export const provider = signer.provider;
export const signerAddress = signer.address;
export const contractAddress = address;
export const contract = new Contract(address, contractArtifact.abi, signer);

export async function validateContractDeployment() {
  const code = await provider.getCode(address);
  if (code === "0x") {
    throw new Error(`No contract is deployed at ${address} on ${RPC_URL}. Keep the correct Hardhat node running, redeploy, and update CONTRACT_ADDRESS.`);
  }
  const network = await provider.getNetwork();
  console.log(`PatientConsent connected at ${address} (chain ${network.chainId}).`);
}
