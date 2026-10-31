import React, { useState } from "react";
import { api } from "../api";
export default function PatientDashboard({ patient }) {
  const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function revoke() { setBusy(true); setMessage(""); try { const result = await api("/api/consent/revoke", { method: "POST", body: JSON.stringify({ patient }) }); setMessage(`${result.message}. Tx: ${result.transactionHash}`); } catch (e) { setMessage(e.message); } finally { setBusy(false); } }
  return <section className="card"><h2>Revoke access</h2><p>Revocation clears every doctor authorization granted by this patient.</p><button className="danger" disabled={busy || !patient} onClick={revoke}>{busy ? "Submitting…" : "Revoke all consent"}</button>{message && <p className="message">{message}</p>}</section>;
}
