import React, { useState } from "react";
import { api } from "../api";
export default function ConsentForm({ patient, doctor }) {
  const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function submit() { setBusy(true); setMessage(""); try { const result = await api("/api/consent/give", { method: "POST", body: JSON.stringify({ patient, doctor }) }); setMessage(`${result.message}. Tx: ${result.transactionHash}`); } catch (e) { setMessage(e.message); } finally { setBusy(false); } }
  return <section className="card"><h2>Patient dashboard</h2><p>Grant the selected doctor access.</p><button disabled={busy || !patient || !doctor} onClick={submit}>{busy ? "Submitting…" : "Give consent"}</button>{message && <p className="message">{message}</p>}</section>;
}
