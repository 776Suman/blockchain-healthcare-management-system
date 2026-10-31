import React, { useState } from "react";
import { api } from "../api";
export default function DoctorRequest({ patient, doctor }) {
  const [result, setResult] = useState(null); const [error, setError] = useState("");
  async function check() { setError(""); setResult(null); try { const data = await api(`/api/consent/status/${encodeURIComponent(patient)}?doctor=${encodeURIComponent(doctor)}`); setResult(data.granted); } catch (e) { setError(e.message); } }
  return <section className="card"><h2>Doctor dashboard</h2><p>Check whether this doctor currently has consent for the selected patient.</p><button className="secondary" disabled={!patient || !doctor} onClick={check}>Check consent status</button>{result !== null && <p className={result ? "status granted" : "status revoked"}>{result ? "Consent is active" : "No active consent"}</p>}{error && <p className="message">{error}</p>}</section>;
}
