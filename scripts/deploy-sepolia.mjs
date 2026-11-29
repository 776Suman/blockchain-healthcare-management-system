import { ContractFactory, JsonRpcProvider, Wallet } from "ethers";
import { readFile, mkdir, writeFile } from "node:fs/promises";

const { SEPOLIA_RPC_URL, SEPOLIA_DEPLOYER_KEY } = process.env;
if (!SEPOLIA_RPC_URL || !SEPOLIA_DEPLOYER_KEY) throw new Error("Set SEPOLIA_RPC_URL and SEPOLIA_DEPLOYER_KEY locally");
if (new URL(SEPOLIA_RPC_URL).protocol !== "https:") throw new Error("HTTPS RPC required");
const provider = new JsonRpcProvider(SEPOLIA_RPC_URL);
try {
  if ((await provider.getNetwork()).chainId !== 11155111n) throw new Error("Refusing to deploy outside Sepolia");
  const signer = new Wallet(SEPOLIA_DEPLOYER_KEY, provider);
  const artifact = JSON.parse(await readFile(new URL("../artifacts/contracts/PatientConsent.sol/PatientConsent.json", import.meta.url), "utf8"));
  const factory = new ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy();
  const receipt = await contract.deploymentTransaction().wait(2);
  if (!receipt || receipt.status !== 1) throw new Error("Deployment failed");
  const deployment = { address: await contract.getAddress(), chainId: 11155111, fromBlock: receipt.blockNumber };
  const directory = new URL("../deployments/", import.meta.url);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL("sepolia.json", directory), JSON.stringify(deployment, null, 2) + "\n");
  console.log("CONTRACT_ADDRESS=" + deployment.address);
  console.log("DEPLOYMENT_BLOCK=" + deployment.fromBlock);
} catch {
  console.error("Sepolia deployment failed. Verify the disposable wallet balance, RPC and compiler artifact.");
  process.exitCode = 1;
} finally { provider.destroy(); }
