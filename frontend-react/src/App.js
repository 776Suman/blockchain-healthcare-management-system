/* global BigInt */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { BrowserProvider, Contract, getAddress, ZeroAddress } from "ethers";
import { api } from "./api";
import "./App.css";
import Demo from "./Demo";

const short = value => value ? value.slice(0, 6) + "…" + value.slice(-4) : "—";
const date = value => value ? new Date(value * 1000).toLocaleString() : "—";
function valid(value) {
  try { return getAddress(value.trim()) !== ZeroAddress; } catch { return false; }
}
const message = error => error.code === 4001 || error.code === "ACTION_REJECTED"
  ? "Wallet request rejected. No transaction was submitted." : error.shortMessage || error.message || "Something went wrong.";

function BlockchainApp() {
  const [config, setConfig] = useState(null);
  const [account, setAccount] = useState("");
  const [chain, setChain] = useState(null);
  const [role, setRole] = useState("patient");
  const [target, setTarget] = useState("");
  const [days, setDays] = useState("7");
  const [status, setStatus] = useState(null);
  const [audit, setAudit] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [notice, setNotice] = useState(null);
  const [tx, setTx] = useState("");
  const [loading, setLoading] = useState(false);
  const [healthy, setHealthy] = useState(false);
  const epoch = useRef(0);
  const running = useRef(false);
  const auditRequest = useRef(0);

  const loadConfig = useCallback(async () => {
    try {
      const data = await api("/api/config");
      await api("/api/health");
      setConfig(data); setHealthy(true);
    } catch (error) {
      setHealthy(false); setNotice({ type: "error", text: message(error) });
    }
  }, []);
  useEffect(() => { loadConfig(); }, [loadConfig]);

  useEffect(() => {
    const ethereum = window.ethereum;
    if (!ethereum) return;
    const accountsChanged = accounts => {
      epoch.current++; auditRequest.current++; setAccount(accounts[0] || "");
      setStatus(null); setAudit([]); setCursor(null); setTx(""); setNotice(null); setLoading(false);
    };
    const chainChanged = value => {
      epoch.current++; auditRequest.current++; setChain(Number(value));
      setStatus(null); setAudit([]); setCursor(null); setTx(""); setNotice(null); setLoading(false);
    };
    let mounted = true;
    ethereum.request({ method: "eth_accounts" }).then(a => { if (mounted) accountsChanged(a); }).catch(() => {});
    ethereum.request({ method: "eth_chainId" }).then(c => { if (mounted) chainChanged(c); }).catch(() => {});
    ethereum.on("accountsChanged", accountsChanged); ethereum.on("chainChanged", chainChanged);
    return () => { mounted = false; ethereum.removeListener("accountsChanged", accountsChanged); ethereum.removeListener("chainChanged", chainChanged); };
  }, []);

  const correctChain = !!config && chain === config.chainId;
  const ready = !!account && correctChain && healthy;
  const canAct = ready && valid(target) && account.toLowerCase() !== target.trim().toLowerCase() && !busy;
  const patient = role === "patient" ? account : target.trim();
  const doctor = role === "patient" ? target.trim() : account;

  const refreshAudit = useCallback(async (wallet, next = null) => {
    const request = ++auditRequest.current;
    const current = epoch.current;
    setLoading(true);
    try {
      const data = await api("/api/audit/" + encodeURIComponent(wallet) + (next === null ? "" : "?toBlock=" + next));
      if (current !== epoch.current || request !== auditRequest.current) return;
      setAudit(old => next === null ? data.events : [...new Map([...old, ...data.events].map(e => [e.id, e])).values()]);
      setCursor(data.nextToBlock);
    } catch (error) {
      if (current === epoch.current && request === auditRequest.current) setNotice({ type: "error", text: message(error) });
    } finally {
      if (current === epoch.current && request === auditRequest.current) setLoading(false);
    }
  }, []);
  useEffect(() => { if (ready) refreshAudit(account); }, [ready, account, refreshAudit]);

  async function connect() {
    try {
      if (!window.ethereum) throw new Error("Install MetaMask or another injected Ethereum wallet to connect.");
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      setAccount(accounts[0] || "");
      setChain(Number(await window.ethereum.request({ method: "eth_chainId" })));
      setNotice(null);
    } catch (error) { setNotice({ type: "error", text: message(error) }); }
  }
  async function switchNetwork() {
    try {
      const chainId = "0x" + config.chainId.toString(16);
      try { await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] }); }
      catch (error) {
        if (error.code === 4902 && config.chainId === 11155111) throw new Error("Enable test networks in MetaMask, select Sepolia, then retry.");
        if (error.code !== 4902 || config.chainId !== 31337) throw error;
        await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{
          chainId, chainName: "Hardhat Local", rpcUrls: ["http://127.0.0.1:8545"],
          nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
        }] });
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
      }
      setChain(Number(await window.ethereum.request({ method: "eth_chainId" })));
    } catch (error) { setNotice({ type: "error", text: message(error) }); }
  }

  async function readStatus() {
    const value = await api("/api/consent/status/" + encodeURIComponent(patient) + "?doctor=" + encodeURIComponent(doctor));
    return value;
  }

  async function act(action) {
    if (!canAct || running.current) return;
    running.current = true;
    const current = epoch.current;
    setBusy(true); setStatus(null); setNotice(null); setTx("");
    let confirmed = false;
    try {
      if (action === "read") {
        setPhase("Reading blockchain");
        const result = await readStatus();
        if (current === epoch.current) setStatus(result);
        return;
      }
      setPhase("Confirm in your wallet");
      const provider = new BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      const signer = await provider.getSigner();
      if (network.chainId !== BigInt(config.chainId) || (await signer.getAddress()).toLowerCase() !== account.toLowerCase()) {
        throw new Error("Wallet changed. Reconnect and retry.");
      }
      const contract = new Contract(config.address, config.abi, signer);
      let transaction;
      if (action === "grant") {
        const block = await provider.getBlock("latest");
        transaction = await contract.grantConsent(getAddress(doctor), BigInt(block.timestamp) + BigInt(days) * 86400n);
      } else if (action === "revoke") {
        transaction = await contract.revokeConsent(getAddress(doctor));
      } else {
        transaction = await contract.verifyConsent(getAddress(patient));
      }
      if (current === epoch.current) { setTx(transaction.hash); setPhase("Awaiting block confirmation"); }
      const receipt = await transaction.wait();
      if (!receipt || receipt.status !== 1) throw new Error("Transaction failed");
      confirmed = true;
      if (current !== epoch.current) return;
      setNotice({ type: "success", text: "Transaction confirmed in block " + receipt.blockNumber + "." });
      const result = await readStatus();
      if (current !== epoch.current) return;
      setStatus(result);
      await refreshAudit(account);
    } catch (error) {
      if (current === epoch.current) setNotice({ type: confirmed ? "info" : "error", text: confirmed ? "Transaction confirmed, but the API refresh failed. Refresh the audit trail." : message(error) });
    } finally {
      running.current = false; setBusy(false); setPhase("");
    }
  }

  const shown = audit.filter(event => filter === "ALL" || event.action === filter);
  const counts = ["GRANTED", "REVOKED", "CHECKED"].map(type => audit.filter(event => event.action === type).length);

  return <main className="hc-shell">
    <aside className="hc-sidebar">
      <a className="brand" href="#overview"><span className="brand-icon">✚</span><span>HealthChain<small>CONSENT NETWORK</small></span></a>
      <div className="nav-label">WORKSPACE</div>
      <a href="#overview">◈ &nbsp; Overview</a><a href="#consent">⊕ &nbsp; Consent manager</a><a href="#audit">≋ &nbsp; Audit trail</a>
      <div className="side-note"><span className={healthy ? "dot online" : "dot"} /> {healthy ? "API connected" : "API unavailable"}<small>{config?.chainId === 11155111 ? "Sepolia test network" : "Local development network"}</small></div>
    </aside>
    <div className="hc-main" id="overview">
      <header className="topbar"><div><small>WORKSPACE / CONSENT</small><h1>Healthcare access</h1></div>
        <button className="wallet" onClick={connect} disabled={busy}>{account ? "◉ " + short(account) : "Connect wallet ↗"}</button>
      </header>
      <section className="hero">
        <div className="hero-copy"><span className="pill">◉ &nbsp; BLOCKCHAIN CONSENT</span><h2>Control access.<br/><em>Own your permission.</em></h2><p>Grant, revoke and verify wallet permissions with a transparent, on-chain audit trail.</p>
          <a className="hero-link" href="#consent">Manage consent →</a></div>
        <div className="orb" aria-hidden="true"><span>✚</span><i/><b/></div>
      </section>
      <div className="metrics">{["Grant events", "Revoke events", "Verification events"].map((label, i) => <article key={label} className="metric"><div className="metric-icon">{["↗","↘","✓"][i]}</div><small>{label}</small><strong>{counts[i]}</strong><span>Loaded audit history</span></article>)}</div>
      {!healthy && <div className="banner"><span>API unavailable. Check the deployment configuration or start the local blockchain and backend.</span><button onClick={loadConfig}>Retry connection</button></div>}
      {account && config && !correctChain && <div className="banner"><span>Wrong wallet network. Expected chain {config.chainId}.</span><button onClick={switchNetwork} disabled={busy}>Switch network</button></div>}
      <section className="panel" id="consent">
        <div className="section-head"><div><small>01 / PERMISSIONS</small><h2>Consent manager</h2><p>Choose your role and the counterpart wallet.</p></div><span className="pill">{ready ? "Wallet ready" : "Not connected"}</span></div>
        <div className="tabs" aria-label="Wallet role">{["patient","doctor"].map(value => <button key={value} disabled={busy} aria-pressed={role === value} className={role === value ? "selected" : ""} onClick={() => { setRole(value); setTarget(""); setStatus(null); setTx(""); setNotice(null); }}>{value === "patient" ? "Patient portal" : "Doctor portal"}</button>)}</div>
        <div className="form-grid">
          <label>Your {role} wallet<input value={account} readOnly placeholder="Connect your wallet"/></label>
          <label>{role === "patient" ? "Doctor" : "Patient"} wallet<input value={target} disabled={busy} onChange={e => { setTarget(e.target.value); setStatus(null); setTx(""); }} placeholder="0x…" spellCheck={false}/></label>
          {role === "patient" && <label>Consent duration<select value={days} disabled={busy} onChange={e => setDays(e.target.value)}><option value="1">24 hours</option><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></select></label>}
        </div>
        <div className="actions">{role === "patient" ? <><button className="primary" disabled={!canAct} onClick={() => act("grant")}>Grant consent ↗</button><button className="danger" disabled={!canAct} onClick={() => act("revoke")}>Revoke consent</button></> : <button className="primary" disabled={!canAct} onClick={() => act("verify")}>Verify &amp; log on-chain</button>}<button disabled={!canAct} onClick={() => act("read")}>Check status (free)</button></div>
        <p className="hint">{role === "patient" ? "Grant and revoke require your wallet signature. Revocation affects only the selected doctor." : "Free checks do not create a transaction. Verify & log records an allowed or denied check on-chain."}</p>
        {busy && <div className="progress" role="status"><span className="spinner"/>{phase}</div>}
        {notice && <div className={"notice " + notice.type} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>}
        {tx && <div className="hash">Transaction: <code>{tx}</code></div>}
        {status && <div className={"result " + (status.granted ? "allowed" : "denied")}><strong>{status.granted ? "✓ Consent active" : "⊘ Consent not active"}</strong><span>Expiry: {date(status.expiresAt)}</span></div>}
      </section>
      <section className="panel" id="audit">
        <div className="section-head"><div><small>02 / TRANSPARENCY</small><h2>Audit trail</h2><p>Confirmed events involving your wallet, directly from the blockchain.</p></div><button disabled={!ready || loading} onClick={() => refreshAudit(account)}>↻ Refresh</button></div>
        <div className="tabs filters">{["ALL","GRANTED","REVOKED","CHECKED"].map(value => <button key={value} className={filter === value ? "selected" : ""} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value.toLowerCase()}</button>)}</div>
        <div className="table-wrap"><table><thead><tr><th>Action</th><th>Patient</th><th>Doctor</th><th>Time</th><th>Transaction</th></tr></thead><tbody>
          {shown.map(event => <tr key={event.id}><td><span className={"event " + event.action.toLowerCase()}>{event.action}{event.action === "CHECKED" ? event.granted ? " · allowed" : " · denied" : ""}</span></td><td title={event.patient}>{short(event.patient)}</td><td title={event.doctor}>{short(event.doctor)}</td><td>{date(event.timestamp)}</td><td><details><summary>{short(event.transactionHash)}</summary><code>{event.transactionHash}</code><small>Block {event.blockNumber} · Log {event.logIndex}</small></details></td></tr>)}
        </tbody></table>{!shown.length && <p className="empty">{loading ? "Reading events…" : ready ? "No matching events in the loaded block range." : "Connect your wallet on the correct network to see events."}</p>}</div>
        {cursor !== null && <button disabled={loading || !ready} onClick={() => refreshAudit(account, cursor)}>Load older blocks</button>}
      </section>
      <footer>Development prototype · Public wallet metadata only · Never upload real patient data.</footer>
    </div>
  </main>;
}

export default function App() {
  const [demo,setDemo] = useState(process.env.NODE_ENV === "production" && !process.env.REACT_APP_API_URL);
  return demo ? <Demo onLive={()=>setDemo(false)}/> : <><div className="demo-mode-bar"><span>Real blockchain mode · Requires a configured chain and wallet</span><button onClick={()=>setDemo(true)}>Open interactive demo</button></div><BlockchainApp/></>;
}
