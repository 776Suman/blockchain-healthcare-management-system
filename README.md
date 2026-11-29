# HealthChain — Blockchain Healthcare Consent DApp

An animated React DApp for granting, revoking and verifying patient-to-doctor wallet permissions on a local Ethereum network. The Solidity registry is the source of truth; Express/ethers exposes read-only REST APIs and indexed blockchain events. The patient or doctor signs each write in their own wallet. No backend private key or MongoDB is needed for this version.

## Run locally

Requirements: Node.js 22, npm, MetaMask or compatible injected Ethereum wallet. Use only disposable Hardhat wallets. From the repository root:

    npm ci
    npm ci --prefix backend
    npm ci --prefix frontend-react
    npm run compile
    npm test

Terminal 1:

    npm run node

Terminal 2 (keep terminal 1 running):

    npm run deploy:local
    npm run start:all

Open http://localhost:3000; API: http://localhost:5000/api/health. The deployment command writes deployments/local.json, which the API reads automatically. No environment files are required for the default localhost setup. Copy backend/.env.example and frontend-react/.env.example to .env only if overriding defaults. Keep the node running; after restarting/resetting it, redeploy and restart the API. A new contract is incompatible with the legacy contract and starts with empty consent history.

MetaMask: select/add Hardhat Local, RPC http://127.0.0.1:8545, chain ID 31337, symbol ETH. Import two distinct **development-only** accounts printed by Hardhat. Never fund or reuse these public development keys.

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
