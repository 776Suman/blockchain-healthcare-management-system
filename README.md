# HealthChain — Blockchain Healthcare Consent DApp

An animated React DApp for granting, revoking and verifying patient-to-doctor wallet permissions on a local Ethereum network. The Solidity registry is the source of truth; Express/ethers exposes read-only REST APIs and indexed blockchain events. The patient or doctor signs each write in their own wallet. No backend private key or MongoDB is needed for this version.

## Live Demo

**[🚀 Launch HealthChain — Live on Vercel](https://blockchain-healthcare-management-sy.vercel.app)**

[![Live on Vercel](https://img.shields.io/badge/Live_Demo-Vercel-000000?logo=vercel&logoColor=white)](https://blockchain-healthcare-management-sy.vercel.app)

The hosted application includes an **interactive simulation** of the complete consent workflow. No wallet, test ETH or registration is required. The fictional profiles and audit entries are browser-session data, not real blockchain transactions or medical records.

### Try the demo

1. Open the live demo and select a fictional doctor in the Patient portal.
2. Choose a consent duration and click **Grant consent**.
3. Switch to the Doctor portal and select **Verify & log check**. Consent should be allowed.
4. Switch back to the Patient portal and click **Revoke consent**.
5. Return to the Doctor portal and verify again. Consent should be denied.
6. Review the audit trail, event filters and guided progress. Reset the demo to repeat.

**Real blockchain mode** remains available separately. The public Sepolia contract and its deployment metadata still need to be configured before actual on-chain transactions can work. Never enter real patient data.

## Hosted deployment — Vercel + Ethereum Sepolia

The frontend has been deployed by direct source upload. The deployment source is available on the [Vercel deployment branch](https://github.com/776Suman/blockchain-healthcare-management-system/tree/feature/vercel-sepolia-demo). Automatic GitHub deployment linking and Sepolia setup remain pending.

### 1. Deploy the contract to Sepolia

Use a fresh disposable deployer wallet funded only with Sepolia test ETH and an HTTPS Sepolia RPC endpoint. From the repository root, after installing dependencies:

```bash
npm run compile
node --env-file=.env.sepolia scripts/deploy-sepolia.mjs
```

Create the ignored local file `.env.sepolia` containing:

```dotenv
SEPOLIA_RPC_URL=https://your-sepolia-rpc-endpoint
SEPOLIA_DEPLOYER_KEY=your-disposable-testnet-private-key
```

The script refuses any network other than Sepolia (11155111). It writes `deployments/sepolia.json` and prints the contract address and deployment block. Never commit this environment file or enter the deployer private key into Vercel. Remove the local key file when finished.

### 2. Import into Vercel

Import the GitHub repository in Vercel, grant repository access, and deploy this branch (or merge it after review).

| Vercel setting | Value |
|---|---|
| Root Directory | `frontend-react` |
| Framework | Create React App |
| Node.js | 22.x |
| Install | `npm ci` |
| Build | `npm run build` |
| Output | `build` |

Set these server-side environment variables for the desired deployment environment:

- `RPC_URL`: HTTPS Sepolia RPC endpoint (keep any provider key server-side).
- `CONTRACT_ADDRESS`: deployed PatientConsent address.
- `DEPLOYMENT_BLOCK`: deployment receipt block number.

Do not set REACT_APP_API_URL for Vercel; the production UI defaults to the same-origin serverless API. The local Express backend is not needed on Vercel. Before public access, configure RPC spending limits and rate limiting for /api routes (including /api/chain).

### 3. Validate and publish

Open the assigned Vercel URL, confirm /api/health returns status ok and chainId 11155111, and verify /api/config returns the expected deployment. Enable test networks in MetaMask, select Sepolia, and use two disposable wallets funded with test ETH. Run the grant, verify, revoke, and denied-verification workflow below, checking real transaction hashes and the audit history. The hosted audit API scans up to 500 blocks per page; load older pages as necessary.

The hosted frontend build passed and returned HTTP 200. End-to-end blockchain runtime validation is still pending.

## Getting started — run the project locally

### Prerequisites

- [Node.js 22](https://nodejs.org/) and npm
- [Git](https://git-scm.com/downloads)
- [MetaMask](https://metamask.io/download/) browser extension (Chrome, Firefox or another supported browser)
- Internet access to install dependencies and download the Solidity compiler on the first run.

No MongoDB, paid RPC provider, API key, or backend private key is required for the default local setup.

### Step 1 — Clone the repository

Open a terminal:

```bash
git clone https://github.com/776Suman/blockchain-healthcare-management-system.git
cd blockchain-healthcare-management-system
```

Already cloned? From the project root, switch to main and pull the latest code:

```bash
git switch main
git pull --ff-only origin main
```

### Step 2 — Install dependencies and compile

Run from the repository root:

```bash
node -v
npm -v
npm ci
npm ci --prefix backend
npm ci --prefix frontend-react
npm run compile
npm test
```

### Step 3 — Start the local blockchain (Terminal 1)

```bash
npm run node
```

Leave this terminal running. Hardhat prints funded local development accounts. Do not use these public test keys on real networks.

### Step 4 — Deploy the smart contract (Terminal 2)

Open a second terminal in the same repository root:

```bash
npm run deploy:local
```

This deploys PatientConsent and automatically writes the contract address, chain ID and deployment block into `deployments/local.json`.

### Step 5 — Start frontend and backend (Terminal 2)

```bash
npm run start:all
```

Keep both terminals open.

| Service | URL |
|---|---|
| React DApp | [http://localhost:3000](http://localhost:3000) |
| Express API | [http://localhost:5000](http://localhost:5000) |
| API health check | [http://localhost:5000/api/health](http://localhost:5000/api/health) |
| Contract configuration | [http://localhost:5000/api/config](http://localhost:5000/api/config) |
| Hardhat JSON-RPC | http://127.0.0.1:8545 |

If you prefer separate application terminals, after deployment run `npm start` in one terminal and `npm --prefix frontend-react start` in another, both from the repository root, instead of `npm run start:all`.

### Step 6 — Configure MetaMask

Add a custom network in MetaMask using these settings, or use the DApp's Switch network button:

| Network setting | Value |
|---|---|
| Network name | Hardhat Local |
| RPC URL | http://127.0.0.1:8545 |
| Chain ID | 31337 |
| Currency symbol | ETH |

1. Import two different **development-only** private keys from the Hardhat node terminal into MetaMask using Import account.
2. Label one account Patient and the other Doctor. Copy the doctor's public wallet address.
3. Select Hardhat Local and open the DApp at http://localhost:3000.
4. Select Connect wallet and approve the connection.

Never import a real wallet's private key into the project, share keys, or send real funds to Hardhat's publicly known development accounts.

### Environment variables (optional)

The default local setup needs no .env files. For custom settings, copy `backend/.env.example` to `backend/.env` and `frontend-react/.env.example` to `frontend-react/.env`. Restart the services after editing.

### Troubleshooting

| Problem | Solution |
|---|---|
| npm or node not found | Install Node.js 22, reopen your terminal and verify node -v and npm -v. |
| Dependency install fails | Check internet access to the npm registry, Node version and npm ci error output. |
| Deployment file or contract artifact missing | Run npm run compile, start the node, then npm run deploy:local before starting the API. |
| API unavailable | Check that Terminal 1 and Terminal 2 are running; visit /api/health and retry in the DApp. |
| Wrong wallet network | Select Hardhat Local (31337) and verify the RPC URL. |
| Insufficient funds | Select a funded local account printed by Hardhat; use only development ETH. |
| Ports 3000, 5000 or 8545 already in use | Stop the old processes before starting the project. |
| Hardhat restarted or reset | Stop the app, redeploy the contract and restart the app. The new chain has empty consent history. If MetaMask retains stale pending activity, clear its local account activity for the development network. |

> The upgraded contract is incompatible with the legacy deployment; deploy it afresh. Local execution and automated test results should be verified before treating the prototype as ready for a demonstration.


## End-to-end walkthrough

1. Connect the patient wallet. Enter the doctor's wallet address, select a duration, and grant consent. Confirm the wallet transaction.
2. Check status: active, with expiry. The grant appears in the audit table.
3. Switch to the doctor wallet and Doctor portal. Enter the patient's address. Check status for free, or Verify & log to sign a transaction recording the result.
4. Switch back to patient wallet; revoke the selected doctor. Verify status is inactive.
5. As doctor, verify again; the audit trail should record a denied check. Repeat with a second doctor to confirm revocation is independent.
6. Refresh the audit trail; load older block ranges if required. Audit history is read from the chain, not in-memory counters.

## API

| Endpoint | Purpose |
|---|---|
| GET /api/config | Chain ID, deployed contract address, ABI and deployment block |
| GET /api/health | RPC and deployment health |
| GET /api/consent/status/:patient?doctor=0x... | Current grant status and expiry (Unix seconds) |
| GET /api/audit/:wallet?toBlock=123 | Indexed grants, revocations and recorded checks involving a wallet; nextToBlock paginates older ranges |

Grant, revoke and logged verification are signed Ethereum transactions rather than server-side POST routes. The old server-signer and MongoDB endpoints were retired; clients must use the new API and contract. Doctor/patient roles are wallet-based UI roles, not verified clinical identities.

## Tests and release gate

- npm test — Hardhat tests for grant, targeted revoke, isolation, expiry, renewal, invalid input, and allowed/denied check events.
- CI=true npm --prefix frontend-react test -- --watchAll=false
- npm --prefix frontend-react run build
- After deploying, run node scripts/smoke-api.mjs (checks health, status and audit API shape).

## Security and limitations

This is a local development prototype, not a clinical product. Wallet addresses and grant/check events are public metadata; no real patient identities or medical information belong on-chain. The DApp does not store or serve clinical records. A free read-only status query is not an audit event; a logged check proves that a wallet called the contract, not that any medical record was accessed. A real records service must authenticate users, verify clinician identity, enforce authorization on every request, record access/denial events off-chain, encrypt records and undergo independent security/privacy review. Revocation cannot retract information already disclosed. RPC endpoints must be protected/rate-limited before exposing the API outside localhost. The former tracked backend/.env file was removed; rotate any credentials previously committed (Git history retains them). Never use the legacy backend signer with real funds.
