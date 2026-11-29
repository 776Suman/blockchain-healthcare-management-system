import assert from "node:assert/strict";
const origin = process.env.API_URL || "http://localhost:5000";
async function get(path) {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  return response.json();
}
const config = await get("/api/config");
assert.ok(config.address && Array.isArray(config.abi));
assert.equal((await get("/api/health")).status, "ok");
const patient = "0x0000000000000000000000000000000000000001";
const doctor = "0x0000000000000000000000000000000000000002";
const status = await get("/api/consent/status/" + patient + "?doctor=" + doctor);
assert.equal(typeof status.granted, "boolean");
assert.equal(typeof status.expiresAt, "number");
const audit = await get("/api/audit/" + patient);
assert.ok(Array.isArray(audit.events));
assert.equal((await fetch(origin + "/api/audit/invalid")).status, 400);
console.log("API smoke checks passed");
