import React, { useState } from "react";
import ConsentForm from "./components/ConsentForm";
import PatientDashboard from "./components/PatientDashboard";
import DoctorRequest from "./components/DoctorRequest";
import "./App.css";

export default function App() {
  const [patient, setPatient] = useState("");
  const [doctor, setDoctor] = useState("");
  return <main className="shell">
    <header><p className="eyebrow">HEALTHCARE · CONSENT</p><h1>Patient Consent Portal</h1><p>Manage and verify doctor access recorded on the local blockchain.</p></header>
    <section className="card identity"><h2>Wallet addresses</h2><label>Patient address<input value={patient} onChange={e => setPatient(e.target.value)} placeholder="0x…" /></label><label>Doctor address<input value={doctor} onChange={e => setDoctor(e.target.value)} placeholder="0x…" /></label><small>For the local demo, configure PRIVATE_KEY for the same patient address entered above.</small></section>
    <div className="grid"><ConsentForm patient={patient} doctor={doctor} /><PatientDashboard patient={patient} doctor={doctor} /><DoctorRequest patient={patient} doctor={doctor} /></div>
    <footer>Consent events are public on-chain. Do not store medical records or identifying health information on this demo chain.</footer>
  </main>;
}
