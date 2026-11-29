import "dotenv/config";
import express from "express";
import cors from "cors";
import { Contract, JsonRpcProvider, getAddress, ZeroAddress } from "ethers";
import { readFileSync } from "node:fs";

const rpc = process.env.RPC_URL || "http://127.0.0.1:8545";
const provider = new JsonRpcProvider(rpc, undefined, { cacheTimeout: -1 });
const artifact = JSON.parse(readFileSync(new URL("../../artifacts/contracts/PatientConsent.sol/PatientConsent.json", import.meta.url), "utf8"));
const override = ["CONTRACT_ADDRESS", "CHAIN_ID", "DEPLOYMENT_BLOCK"].some(k => process.env[k]);
if (override && !["CONTRACT_ADDRESS", "CHAIN_ID", "DEPLOYMENT_BLOCK"].every(k => process.env[k])) {
  throw new Error("Set CONTRACT_ADDRESS, CHAIN_ID and DEPLOYMENT_BLOCK together");
}
const deployment = override ? {
  address: process.env.CONTRACT_ADDRESS, chainId: Number(process.env.CHAIN_ID), fromBlock: Number(process.env.DEPLOYMENT_BLOCK)
} : JSON.parse(readFileSync(new URL("../../deployments/local.json", import.meta.url), "utf8"));
deployment.address = getAddress(deployment.address);
if (!Number.isSafeInteger(deployment.chainId) || deployment.chainId <= 0 ||
    !Number.isSafeInteger(deployment.fromBlock) || deployment.fromBlock < 0) throw new Error("Invalid deployment configuration");
const chain = await provider.getNetwork();
if (chain.chainId !== BigInt(deployment.chainId) || await provider.getCode(deployment.address) === "0x") {
  throw new Error("Deployment does not match the RPC network. Start the node and redeploy.");
}
const contract = new Contract(deployment.address, artifact.abi, provider);
// Fail at startup if a legacy artifact or deployment is accidentally used.
await contract.consentDetails(ZeroAddress, ZeroAddress);

const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: (process.env.FRONTEND_ORIGIN || "http://localhost:3000").split(",").map(x => x.trim()) }));
app.use(express.json({ limit: "8kb" }));
app.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

const route = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
function address(value) {
  try {
    if (typeof value !== "string") throw new Error();
    const result = getAddress(value);
    if (result === ZeroAddress) throw new Error();
    return result;
  } catch {
    throw Object.assign(new Error("A valid non-zero wallet address is required"), { status: 400 });
  }
}
function blockNumber(value) {
  if (typeof value !== "string" || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw Object.assign(new Error("Invalid block cursor"), { status: 400 });
  }
  return Number(value);
}

app.get("/", (_req, res) => res.json({ service: "HealthChain API", status: "ok" }));
app.get("/api/config", (_req, res) => res.json({ ...deployment, abi: artifact.abi }));
app.get("/api/health", route(async (_req, res) => {
  const block = await provider.getBlockNumber();
  if (await provider.getCode(deployment.address) === "0x") throw new Error("Deployment unavailable");
  res.json({ status: "ok", chainId: deployment.chainId, block });
}));
app.get("/api/consent/status/:patient", route(async (req, res) => {
  const patient = address(req.params.patient), doctor = address(req.query.doctor);
  const [granted, expiresAt] = await contract.consentDetails(patient, doctor);
  res.json({ patient, doctor, granted, expiresAt: Number(expiresAt) });
}));

// All returned fields are already public blockchain metadata. No medical records are handled here.
// Filter on indexed topics, paginate by block, and use transaction hash + log index as event ID.
app.get("/api/audit/:wallet", route(async (req, res) => {
  const wallet = address(req.params.wallet);
  const latest = await provider.getBlockNumber();
  const toBlock = req.query.toBlock === undefined ? latest : Math.min(latest, blockNumber(req.query.toBlock));
  if (toBlock < deployment.fromBlock) return res.json({ events: [], nextToBlock: null, fromBlock: deployment.fromBlock, toBlock });
  const fromBlock = Math.max(deployment.fromBlock, toBlock - 1999);
  const names = ["ConsentGranted", "ConsentRevoked", "ConsentChecked"];
  const groups = await Promise.all(names.flatMap(name => [
    contract.queryFilter(contract.filters[name](wallet, null), fromBlock, toBlock),
    contract.queryFilter(contract.filters[name](null, wallet), fromBlock, toBlock)
  ]));
  const unique = new Map();
  for (const log of groups.flat()) {
    const args = log.args;
    const id = log.transactionHash + ":" + log.index;
    unique.set(id, {
      id, action: log.eventName === "ConsentGranted" ? "GRANTED" : log.eventName === "ConsentRevoked" ? "REVOKED" : "CHECKED",
      patient: args.patient, doctor: args.doctor, timestamp: Number(args.timestamp),
      expiresAt: args.expiresAt === undefined ? null : Number(args.expiresAt),
      granted: args.granted === undefined ? null : args.granted,
      transactionHash: log.transactionHash, blockNumber: log.blockNumber, logIndex: log.index
    });
  }
  const events = [...unique.values()].sort((a,b) => b.blockNumber - a.blockNumber || b.logIndex - a.logIndex);
  res.json({ events, fromBlock, toBlock, nextToBlock: fromBlock > deployment.fromBlock ? fromBlock - 1 : null });
}));
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, _req, res, _next) => {
  console.error("API error:", err.shortMessage || err.message);
  res.status(err.status === 400 ? 400 : 502).json({ error: err.status === 400 ? err.message : "Blockchain request failed; check RPC and deployment." });
});
app.listen(Number(process.env.PORT || 5000), process.env.HOST || "127.0.0.1", () => console.log("HealthChain API ready"));
