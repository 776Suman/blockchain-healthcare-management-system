import React, { useState } from "react";
import "./Demo.css";

const doctors = [
  { id:"d1", name:"Dr. Maya Sharma", specialty:"Cardiology", initials:"MS" },
  { id:"d2", name:"Dr. Aarav Mehta", specialty:"General medicine", initials:"AM" },
  { id:"d3", name:"Dr. Neha Rao", specialty:"Neurology", initials:"NR" }
];
const initial = { grants:{}, events:[], sequence:0 };
const format = value => value ? new Date(value).toLocaleString() : "—";
export function applyDemoAction(state, action, doctorId, days, now = Date.now()) {
  if (!doctors.some(d=>d.id===doctorId)) throw Error("Unknown demo doctor");
  if (!["grant","revoke","verify"].includes(action)) throw Error("Unknown action");
  if (action==="revoke" && !state.grants[doctorId]) throw Error("No consent to revoke");
  if (action==="grant" && ![1,7,30,90].includes(Number(days))) throw Error("Invalid duration");
  const grants={...state.grants};
  if(action==="grant") grants[doctorId]=now+Number(days)*86400000;
  if(action==="revoke") delete grants[doctorId];
  const sequence=state.sequence+1;
  const event={id:"DEMO-"+String(sequence).padStart(4,"0"),doctorId,action:{grant:"GRANTED",revoke:"REVOKED",verify:"CHECKED"}[action],granted:(grants[doctorId]||0)>now,time:now};
  return {grants,sequence,events:[event,...state.events]};
}
export function journey(events, doctorId) {
  let step=0;
  for(const e of [...events].reverse().filter(e=>e.doctorId===doctorId)) {
    if(step===0 && e.action==="GRANTED") step=1;
    else if(step===1 && e.action==="CHECKED" && e.granted) step=2;
    else if(step===2 && e.action==="REVOKED") step=3;
    else if(step===3 && e.action==="CHECKED" && !e.granted) step=4;
  }
  return step;
}
export default function Demo({onLive}) {
  const [state,setState]=useState(initial);
  const [role,setRole]=useState("patient");
  const [doctorId,setDoctor]=useState("d1");
  const [days,setDays]=useState(7);
  const [notice,setNotice]=useState(null);
  const [filter,setFilter]=useState("ALL");
  const doctor=doctors.find(d=>d.id===doctorId);
  const expiry=state.grants[doctorId]||0;
  const active=expiry>Date.now();
  const step=journey(state.events,doctorId);
  const history=state.events.filter(e=>filter==="ALL"||e.action===filter);
  const activeCount=Object.values(state.grants).filter(e=>e>Date.now()).length;
  function act(action) {
    if(action==="read"){setNotice({ok:active,text:active?"Consent is active.":"No active consent."});return;}
    try {
      const next=applyDemoAction(state,action,doctorId,days);
      const event=next.events[0];
      setState(next);
      setNotice({ok:action!=="verify"||event.granted,id:event.id,text:action==="grant"?"Consent granted to "+doctor.name+".":action==="revoke"?"Consent revoked. Future checks will deny access.":event.granted?"Verification passed — consent is active.":"Verification denied — no active consent."});
    }catch(e){setNotice({ok:false,text:e.message});}
  }
  const steps=["Grant consent","Verify as doctor","Revoke consent","Verify denied"];
  const nextHint=["Grant consent in the Patient portal.","Switch to Doctor portal and verify consent.","Switch to Patient portal and revoke consent.","Switch to Doctor portal and verify again.","Complete! Review the four audit events."][step];
  return <main className="hc-shell demo-shell">
    <aside className="hc-sidebar">
      <a className="brand" href="#overview"><span className="brand-icon">✚</span><span>HealthChain<small>CONSENT NETWORK</small></span></a>
      <div className="nav-label">DEMO WORKSPACE</div><a href="#overview">◈ &nbsp; Overview</a><a href="#consent">⊕ &nbsp; Consent manager</a><a href="#audit">≋ &nbsp; Audit trail</a>
      <div className="side-note"><span className="dot online"/> Interactive simulation<small>No wallet or gas needed</small></div>
    </aside>
    <div className="hc-main" id="overview">
      <header className="topbar"><div><small>WORKSPACE / INTERACTIVE DEMO</small><h1>Healthcare access</h1></div><button className="wallet" onClick={onLive}>Real blockchain mode ↗</button></header>
      <div className="demo-disclosure"><div><strong>● SIMULATED DEMO</strong><p>Fictional profiles and simulated audit events. No real blockchain transactions or medical data.</p></div><button onClick={()=>{setState(initial);setRole("patient");setDoctor("d1");setDays(7);setNotice(null);setFilter("ALL");}}>Reset demo</button></div>
      <section className="hero"><div className="hero-copy"><span className="pill">◉ &nbsp; PATIENT-CONTROLLED ACCESS</span><h2>Control access.<br/><em>Own your permission.</em></h2><p>Experience the complete consent lifecycle with a fictional patient and three doctors.</p><a className="hero-link" href="#consent">Start the demo →</a></div><div className="orb" aria-hidden="true"><span>✚</span><i/><b/></div></section>
      <div className="metrics">{[["Active consents",activeCount,"✓"],["Grant events",state.events.filter(e=>e.action==="GRANTED").length,"↗"],["Audit events",state.events.length,"≋"]].map(([name,value,icon])=><article key={name} className="metric"><div className="metric-icon">{icon}</div><small>{name}</small><strong>{value}</strong><span>This demo session</span></article>)}</div>
      <section className="panel"><div className="section-head"><div><small>GUIDED EXPERIENCE</small><h2>Try the complete flow</h2><p>Selected doctor: {doctor.name}</p></div><span className="pill">{step}/4 steps</span></div><div className="demo-steps">{steps.map((name,i)=><div key={name} className={step>i?"done":step===i?"current":""}><span>{step>i?"✓":i+1}</span>{name}</div>)}</div><div className="demo-meter"><i style={{width:step*25+"%"}}/></div><p className="hint">{nextHint}</p></section>
      <section className="panel" id="consent">
        <div className="section-head"><div><small>01 / PERMISSIONS</small><h2>Consent manager</h2><p>Switch roles to simulate patient or doctor access.</p></div><span className="pill">Demo ready</span></div>
        <div className="tabs" aria-label="Demo role">{["patient","doctor"].map(r=><button key={r} aria-pressed={role===r} className={role===r?"selected":""} onClick={()=>{setRole(r);setNotice(null);}}>{r==="patient"?"Patient portal":"Doctor portal"}</button>)}</div>
        <div className="demo-profile"><span className="demo-avatar">{role==="patient"?"AP":doctor.initials}</span><div><strong>{role==="patient"?"Alex Patient":doctor.name}</strong><small>{role==="patient"?"Fictional patient · Demo patient 01":doctor.specialty+" · Demo doctor"}</small></div><span className="pill">Simulated identity</span></div>
        <div className="demo-doctors">{doctors.map(d=><button key={d.id} aria-pressed={doctorId===d.id} className={"demo-doctor "+(doctorId===d.id?"selected":"")} onClick={()=>{setDoctor(d.id);setNotice(null);}}><span className="demo-avatar">{d.initials}</span><strong>{d.name}</strong><small>{d.specialty}</small><span className={"demo-status "+((state.grants[d.id]||0)>Date.now()?"active":"")}>{(state.grants[d.id]||0)>Date.now()?"Consent active":"No active consent"}</span></button>)}</div>
        {role==="patient"&&<div className="form-grid"><label>Consent duration<select value={days} onChange={e=>setDays(Number(e.target.value))}><option value="1">24 hours</option><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></select></label></div>}
        <div className={"result "+(active?"allowed":"denied")}><strong>{active?"✓ Consent active":"⊘ No active consent"}</strong><span>Expiry: {format(expiry)}</span></div>
        <div className="actions">{role==="patient"?<><button className="primary" onClick={()=>act("grant")}>{active?"Renew consent ↗":"Grant consent ↗"}</button><button className="danger" disabled={!expiry} onClick={()=>act("revoke")}>Revoke consent</button></>:<button className="primary" onClick={()=>act("verify")}>Verify &amp; log check</button>}<button onClick={()=>act("read")}>Check status</button></div>
        <p className="hint">A status read does not create an audit event. Grants, revocations and recorded verifications appear below.</p>
        {notice&&<div className={"notice demo-feedback "+(notice.ok?"success":"error")} role="status">{notice.text}{notice.id&&<small>Simulation event: {notice.id}</small>}</div>}
      </section>
      <section className="panel" id="audit"><div className="section-head"><div><small>02 / TRANSPARENCY</small><h2>Audit trail</h2><p>Session events — not blockchain evidence.</p></div><span className="pill">{state.events.length} events</span></div>
        <div className="tabs filters">{["ALL","GRANTED","REVOKED","CHECKED"].map(f=><button key={f} className={filter===f?"selected":""} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f.toLowerCase()}</button>)}</div>
        <div className="table-wrap"><table><thead><tr><th>Action</th><th>Patient</th><th>Doctor</th><th>Time</th><th>Demo event ID</th></tr></thead><tbody>{history.map(e=><tr key={e.id}><td><span className={"event "+e.action.toLowerCase()}>{e.action}{e.action==="CHECKED"?(e.granted?" · allowed":" · denied"):""}</span></td><td>Alex Patient</td><td>{doctors.find(d=>d.id===e.doctorId).name}</td><td>{format(e.time)}</td><td>{e.id}</td></tr>)}</tbody></table>{!history.length&&<p className="empty">No matching events yet. Grant consent to begin.</p>}</div>
      </section><footer>Interactive simulation · Fictional data only · Refresh or reset to start over.</footer>
    </div>
  </main>;
}
