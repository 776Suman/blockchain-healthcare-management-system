const { Contract, JsonRpcProvider, getAddress, ZeroAddress } = require("ethers");

const ABI = [
  "function grantConsent(address doctor, uint64 expiresAt)",
  "function revokeConsent(address doctor)",
  "function checkConsent(address patient, address doctor) view returns (bool)",
  "function consentDetails(address patient, address doctor) view returns (bool granted, uint64 expiresAt)",
  "function verifyConsent(address patient) returns (bool granted)",
  "event ConsentGranted(address indexed patient, address indexed doctor, uint64 expiresAt, uint256 timestamp)",
  "event ConsentRevoked(address indexed patient, address indexed doctor, uint256 timestamp)",
  "event ConsentChecked(address indexed patient, address indexed doctor, bool granted, uint256 timestamp)"
];
const CHAIN_ID = 11155111;
let connection;
function bad(message) { return Object.assign(new Error(message), { status: 400 }); }
function address(value) {
  try {
    if (typeof value !== "string") throw new Error();
    const result = getAddress(value);
    if (result === ZeroAddress) throw new Error();
    return result;
  } catch { throw bad("Valid non-zero wallet address required"); }
}
function integer(value) {
  if (typeof value !== "string" || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw bad("Invalid block number");
  return Number(value);
}
async function connect() {
  const { RPC_URL, CONTRACT_ADDRESS, DEPLOYMENT_BLOCK } = process.env;
  if (!RPC_URL || !CONTRACT_ADDRESS || !DEPLOYMENT_BLOCK) throw new Error("Missing deployment configuration");
  const rpc = new URL(RPC_URL);
  if (rpc.protocol !== "https:") throw new Error("HTTPS testnet RPC required");
  const deployedAddress = getAddress(CONTRACT_ADDRESS);
  const fromBlock = integer(DEPLOYMENT_BLOCK);
  if (fromBlock === 0) throw new Error("Invalid deployment block");
  const provider = new JsonRpcProvider(RPC_URL, undefined, { cacheTimeout: -1, batchMaxCount: 1 });
  try {
    const network = await provider.getNetwork();
    if (network.chainId !== BigInt(CHAIN_ID)) throw new Error("Sepolia required");
    if (await provider.getCode(deployedAddress) === "0x") throw new Error("Contract not deployed");
    const contract = new Contract(deployedAddress, ABI, provider);
    await contract.consentDetails(ZeroAddress, ZeroAddress);
    return { provider, contract, deployment: { address: deployedAddress, chainId: CHAIN_ID, fromBlock, abi: ABI } };
  } catch (error) { provider.destroy(); throw error; }
}
function getConnection() {
  if (!connection) connection = connect().catch(error => { connection = undefined; throw error; });
  return connection;
}
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ error: "Method not allowed" }); }
  try {
    const op = req.query.operation;
    if (!["config", "health", "status", "audit"].includes(op)) return res.status(404).json({ error: "Unknown route" });
    const { provider, contract, deployment } = await getConnection();
    if (op === "config") return res.status(200).json(deployment);
    if (op === "health") return res.status(200).json({ status: "ok", chainId: CHAIN_ID, block: await provider.getBlockNumber() });
    if (op === "status") {
      const patient = address(req.query.patient), doctor = address(req.query.doctor);
      const [granted, expiresAt] = await contract.consentDetails(patient, doctor);
      return res.status(200).json({ patient, doctor, granted, expiresAt: Number(expiresAt) });
    }
    const wallet = address(req.query.wallet);
    const latest = await provider.getBlockNumber();
    const toBlock = req.query.toBlock === undefined ? latest : Math.min(latest, integer(req.query.toBlock));
    if (toBlock < deployment.fromBlock) return res.status(200).json({ events: [], nextToBlock: null, fromBlock: deployment.fromBlock, toBlock });
    const fromBlock = Math.max(deployment.fromBlock, toBlock - 499);
    const names = ["ConsentGranted", "ConsentRevoked", "ConsentChecked"];
    const logs = await Promise.all(names.flatMap(name => [
      contract.queryFilter(contract.filters[name](wallet, null), fromBlock, toBlock),
      contract.queryFilter(contract.filters[name](null, wallet), fromBlock, toBlock)
    ]));
    const entries = new Map();
    for (const log of logs.flat()) {
      const a = log.args, id = log.transactionHash + ":" + log.index;
      entries.set(id, { id, action: log.eventName === "ConsentGranted" ? "GRANTED" : log.eventName === "ConsentRevoked" ? "REVOKED" : "CHECKED",
        patient: a.patient, doctor: a.doctor, timestamp: Number(a.timestamp), expiresAt: a.expiresAt === undefined ? null : Number(a.expiresAt),
        granted: a.granted === undefined ? null : a.granted, transactionHash: log.transactionHash, blockNumber: log.blockNumber, logIndex: log.index });
    }
    const events = [...entries.values()].sort((a,b) => b.blockNumber - a.blockNumber || b.logIndex - a.logIndex);
    return res.status(200).json({ events, fromBlock, toBlock, nextToBlock: fromBlock > deployment.fromBlock ? fromBlock - 1 : null });
  } catch (error) {
    // Avoid logging errors containing credential-bearing RPC URLs.
    if (error.status === 400 && ["Valid non-zero wallet address required", "Invalid block number"].includes(error.message)) return res.status(400).json({ error: error.message });
    return res.status(503).json({ error: "Sepolia API unavailable. Check deployment settings and RPC provider." });
  }
};
