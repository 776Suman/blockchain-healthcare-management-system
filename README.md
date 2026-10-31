# Blockchain Healthcare Consent Management

Local demo with a React interface, Express/MongoDB API and a Solidity consent registry on a Hardhat node. The chain stores only wallet addresses, consent state and timestamps/events; never put medical records or patient-identifying data on-chain.

## Structure

```text
.
├── contracts/PatientConsent.sol
├── scripts/
│   ├── deploy.js
│   └── start-apps.js
├── artifacts/contracts/PatientConsent.sol/PatientConsent.json
├── hardhat.config.js
├── backend/
│   ├── .env.example
│   └── src/
│       ├── server.js
│       ├── config/db.js
│       ├── utils/contract.js
│       ├── routes/consentRoutes.js
│       ├── controllers/consentController.js
│       └── models/{patientModel,doctorModel,accessLogModel}.js
└── frontend-react/
    ├── .env.example
    └── src/
        ├── App.js
        ├── api.js
        └── components/{ConsentForm,PatientDashboard,DoctorRequest}.js
```

## Requirements

Node.js 20+, npm, and MongoDB. Copy `backend/.env.example` to `backend/.env`; copy `frontend-react/.env.example` to `frontend-react/.env`. The backend expects `MONGO_URI` (not `MONGODB_URI`). The backend needs a local Hardhat development `PRIVATE_KEY` for write transactions; it must match the patient address. Add the key shown by your own local `npx hardhat node` to the ignored `backend/.env` file. No key is included in this repository. Never deploy a shared patient private key to Render/Railway: production needs authenticated users and wallet signatures (or a relayer design), per-patient authorization, rate limits, and secret management.

## Start locally

Install dependencies once:

```sh
npm install
cd backend && npm install
cd ../frontend-react && npm install
```

Compile and create artifacts:

```sh
# repository root
npm run compile
```

Open **Terminal 1** at the repository root and start the local chain:

```sh
npx hardhat node
```

Copy a displayed Hardhat account private key into `backend/.env` as `PRIVATE_KEY`. This demo expects that account's address to be used as the patient address.

Use **Terminal 2** at the repository root to deploy while Terminal 1 keeps the chain running:

```sh
npm run deploy:local
```

Copy the printed address into `backend/.env` as `CONTRACT_ADDRESS`. After deployment exits, start the backend from the repository root:

```sh
npm start
```

The root `npm start` command runs `npm --prefix backend start` and listens on port 5000. Run React separately from `frontend-react`.

The UI at `http://localhost:3000` takes patient and doctor addresses and calls the API. Start it in a separate terminal with `cd frontend-react` and `npm start`.

## API / Postman

- `POST http://localhost:5000/api/consent/give` JSON `{ "patient": "0x…", "doctor": "0x…" }`
- `POST http://localhost:5000/api/consent/revoke` JSON `{ "patient": "0x…" }` — revokes all doctors for that patient.
- `GET http://localhost:5000/api/consent/status/0xPATIENT?doctor=0xDOCTOR`
- `POST /api/consent/patients` and `POST /api/consent/doctors` — optional Mongo profile upserts.
- `GET /api/consent/patients/:patientAddress/dashboard` and `/api/consent/doctors/:doctorAddress/dashboard` — latest 100 API transaction audit entries.

Status requires both addresses because `checkConsent(patient)` is called from the doctor's address context. MongoDB stores profile metadata and transaction audit entries; chain state is authoritative.

## Hardhat commands

```sh
npx hardhat compile                 # compile contract and generate artifacts
npx hardhat node                    # local JSON-RPC at http://127.0.0.1:8545
npm run deploy:local                # deploy to running local node
```

Artifacts are at `artifacts/contracts/PatientConsent.sol/PatientConsent.json`. The backend reads and validates this generated JSON from a path resolved relative to `backend/src/utils/contract.js`, independent of the terminal working directory. Compile from the repository root before starting the API. On startup it checks RPC connectivity and confirms that bytecode exists at `CONTRACT_ADDRESS` before listening.

## Debugging

- **ABI not found / wrong import path:** run `npm run compile` from repo root; verify the artifact path above. The utility resolves `../../../artifacts/` relative to its own module URL, not the current shell directory.
- **`contractArtifact` undefined / JSON import syntax error:** use Node 20+ and keep backend `"type": "module"`; the backend reads the generated JSON artifact with Node file APIs, so it does not depend on JSON import-attribute syntax.
- **Connection refused:** ensure `npx hardhat node` is still running and `RPC_URL=http://127.0.0.1:8545`; check MongoDB is running at `MONGO_URI` too.
- **Contract call fails:** ensure deployment was made to the current node instance (node restart clears deployment), `CONTRACT_ADDRESS` matches output, and `PRIVATE_KEY` is the patient signer key.
- **CORS:** set `FRONTEND_ORIGIN` to the frontend origin, e.g. `http://localhost:3000`.

## Deployment

A localhost Hardhat chain is temporary and not reachable from public Render/Railway hosting. Deploy the contract to a persistent EVM RPC network for a hosted demo and update `RPC_URL` and `CONTRACT_ADDRESS`. Do not use a public test/deployment with real patient data.

- **Vercel frontend:** import repository, set Root Directory to `frontend-react`, set `REACT_APP_API_URL` to the deployed API URL, and build with `npm run build` (CRA output `build`).
- **Render/Railway backend:** create a Node web service rooted at the repository root; build with `npm install && npm run compile && cd backend && npm install`, start with `cd backend && npm start`, and set `PORT`, `MONGO_URI`, `RPC_URL`, `PRIVATE_KEY`, `CONTRACT_ADDRESS`, and `FRONTEND_ORIGIN` in service secrets. This makes the generated root artifact available to the backend import. A private key in the backend is custodial and must not represent arbitrary patients.

## Local configuration and verification

`backend/.env.example` contains placeholders. Set `PRIVATE_KEY` to a development account key printed by your own running Hardhat node and `CONTRACT_ADDRESS` to the deployment from that same node. Restarting the node clears its chain state; redeploy the contract and update `CONTRACT_ADDRESS` whenever that happens. The backend refuses startup when the signer, RPC, MongoDB, ABI, or deployed bytecode is unavailable.

`npx hardhat test` currently finds no test cases (`0 passing`); the repository has no automated consent tests.

## Security boundary

This is a local functional prototype. The specified `giveConsent(address)` and `revokeConsent()` methods use `msg.sender` as patient. A single `PRIVATE_KEY` backend cannot safely write for many patients; production should have patient wallets sign transactions or use verified signed requests and strict authentication/authorization. Blockchain data is public and immutable, and this contract's revocation loop grows with every unique doctor ever authorized by one patient.



## Command reference

The setup commands below are for a new project directory. From the repository root, the local start sequence follows section B and then C/D.

### A. Project setup commands

```sh
mkdir blockchain-healthcare-consent
cd blockchain-healthcare-consent
mkdir backend frontend-react contracts scripts
npm init -y
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npx hardhat --init
cd backend
npm init -y
npm install express mongoose cors dotenv ethers
npm install --save-dev nodemon
cd ../frontend-react
npx create-react-app .
cd ..
```

### B. Smart contract commands

```sh
npm run compile
npx hardhat node
npm run deploy:local
npx hardhat compile
```

### C. Backend commands

```sh
cd backend
npm install
npm start
```

### D. Frontend commands

```sh
cd frontend-react
npm install
npm start
```

### E. Testing commands

```sh
curl -X POST http://localhost:5000/api/consent/give -H "Content-Type: application/json" -d "{\"patient\":\"0xPATIENT\",\"doctor\":\"0xDOCTOR\"}"
curl -X POST http://localhost:5000/api/consent/revoke -H "Content-Type: application/json" -d "{\"patient\":\"0xPATIENT\"}"
curl "http://localhost:5000/api/consent/status/0xPATIENT?doctor=0xDOCTOR"
```

### F. GitHub commands

```sh
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <YOUR_GITHUB_REPO_URL>
git push -u origin main
```

### G. Deployment commands

```sh
npm install -g @railway/cli
railway login
railway init
railway up
npm install -g vercel
vercel login
vercel --prod
```

For Render, create a Node web service from the repository in the Render dashboard and use the build/start commands in the Deployment section above.



