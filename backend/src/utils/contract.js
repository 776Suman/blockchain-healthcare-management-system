// backend/src/utils/contract.js
import { ethers } from "ethers";
import contractABI from "../../artifacts/contracts/PatientConsent.sol/PatientConsent.json";

// Contract address from Hardhat deployment
const CONTRACT_ADDRESS =
  process.env.CONTRACT_ADDRESS ||
  "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// RPC URL (Hardhat local node)
const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";

let provider;
let signer;
let contract;

try {
  // Ethers v6 provider
  provider = new ethers.JsonRpcProvider(RPC_URL);

  // Hardhat exposes accounts at index 0, 1, 2...
  signer = await provider.getSigner(0);

  // Initialize contract instance
  contract = new ethers.Contract(CONTRACT_ADDRESS, contractABI.abi, signer);

  console.log("✔ Contract initialized successfully");
} catch (error) {
  console.error("❌ Error initializing contract:", error);
  contract = null;
}

export default contract;

