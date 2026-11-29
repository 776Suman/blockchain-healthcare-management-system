// Run only against a disposable local Hardhat deployment.
import assert from "node:assert/strict";
import { Contract, JsonRpcProvider } from "ethers";
const base = process.env.API_URL || "http://localhost:5000";
const rpc = new JsonRpcProvider("http://127.0.0.1:8545", undefined, { cacheTimeout: -1 });
async function get(path) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  return response.json();
}
const config = await get("/api/config");
assert.equal(config.chainId, 31337);
assert.equal((await rpc.getNetwork()).chainId, 31337n);
const patient = await rpc.getSigner(0), doctor = await rpc.getSigner(1);
const p = await patient.getAddress(), d = await doctor.getAddress();
const registry = new Contract(config.address, config.abi, patient);
const status = () => get("/api/consent/status/" + p + "?doctor=" + d);
const wait = async tx => { const receipt = await (await tx).wait(); assert.equal(receipt.status, 1); return receipt.hash; };
const expiry = (await rpc.getBlock("latest")).timestamp + 3600;
const grant = await wait(registry.grantConsent(d, expiry));
assert.equal((await status()).granted, true);
const allowed = await wait(registry.connect(doctor).verifyConsent(p));
const revoke = await wait(registry.revokeConsent(d));
assert.equal((await status()).granted, false);
const denied = await wait(registry.connect(doctor).verifyConsent(p));
for (const wallet of [p, d]) {
  const { events } = await get("/api/audit/" + wallet);
  for (const [hash, action, granted] of [[grant, "GRANTED", null], [allowed, "CHECKED", true], [revoke, "REVOKED", null], [denied, "CHECKED", false]]) {
    const event = events.find(e => e.transactionHash === hash);
    assert.ok(event, "Missing " + action + " in audit");
    assert.equal(event.action, action);
    assert.equal(event.granted, granted);
  }
}
console.log("Grant, allowed check, revoke, denied check and both audit views passed.");
