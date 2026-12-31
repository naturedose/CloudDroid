import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, Android, Box, Cpu, HardDrive, Plus, Power, RefreshCw, Smartphone, Trash2, X } from "lucide-react";
import "./style.css";

function App() {
  const [token, setToken] = useState(localStorage.getItem("cd-token") || "");
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", androidVersion: "14", memoryMb: 2048, cpuLimit: 2 });

  async function request(path, options = {}) {
    const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  }
  async function refresh() {
    if (!token) return;
    setLoading(true); setError("");
    try { const data = await request("/api/devices"); setDevices(data.devices || []); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, [token]);
  async function action(fn) { try { setError(""); await fn(); await refresh(); } catch (e) { setError(e.message); } }
  async function create(e) {
    e.preventDefault();
    await action(async () => { await request("/api/devices", { method: "POST", body: JSON.stringify(form) }); setShowCreate(false); setForm({ name: "", androidVersion: "14", memoryMb: 2048, cpuLimit: 2 }); });
  }
  function saveToken(value) { setToken(value); localStorage.setItem("cd-token", value); }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Smartphone size={21}/></div><span>cloud<span className="brand-accent">droid</span></span></div>
      <div className="side-label">WORKSPACE</div>
      <div className="nav-item active"><Box size={17}/> Devices <span className="nav-count">{devices.length}</span></div>
      <div className="nav-item muted"><Activity size={17}/> Activity</div>
      <div className="nav-item muted"><HardDrive size={17}/> Storage</div>
      <div className="side-bottom"><div className="status-dot"/> Infrastructure ready to connect</div>
    </aside>
    <main className="main">
      <header className="topbar"><div><div className="eyebrow">CLOUD INFRASTRUCTURE / OVERVIEW</div><h1>Android devices</h1><p>Provision and manage your cloud Android environments.</p></div><div className="top-actions"><button className="icon-btn" onClick={refresh} title="Refresh"><RefreshCw size={17}/></button><button className="primary-btn" onClick={() => setShowCreate(true)}><Plus size={17}/> Create device</button></div></header>
      <section className="stats">
        <div className="stat-card"><div className="stat-icon"><Smartphone/></div><div><span>Total devices</span><strong>{devices.length}</strong></div></div>
        <div className="stat-card"><div className="stat-icon green"><Activity/></div><div><span>Running</span><strong>{devices.filter(d => d.state === "running").length}</strong></div></div>
        <div className="stat-card"><div className="stat-icon violet"><Cpu/></div><div><span>Stopped</span><strong>{devices.filter(d => d.state !== "running").length}</strong></div></div>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Your devices</h2><p>Android instances managed by this workspace</p></div><span className="live-badge"><i/> LIVE INVENTORY</span></div>
        {!token ? <div className="empty"><div className="empty-icon"><Power/></div><h3>Connect your CloudDroid server</h3><p>Enter the API token configured in your server's .env file.</p><div className="token-row"><input type="password" placeholder="CLOUDDROID_API_TOKEN" onChange={e => saveToken(e.target.value)} /><button className="primary-btn" onClick={refresh}>Connect</button></div></div> :
        error ? <div className="error-box">{error}<button onClick={refresh}>Retry</button></div> :
        loading && !devices.length ? <div className="empty">Loading devices…</div> :
        devices.length === 0 ? <div className="empty"><div className="empty-icon"><Smartphone/></div><h3>No Android devices yet</h3><p>Create your first cloud Android instance to get started.</p><button className="primary-btn" onClick={() => setShowCreate(true)}><Plus size={16}/> Create your first device</button></div> :
        <div className="device-list">{devices.map(d => <div className="device-row" key={d.id}><div className="phone-icon"><Smartphone/></div><div className="device-info"><strong>{d.name}</strong><span>{d.image} · {d.status}</span></div><span className={`state ${d.state}`}><i/>{d.state}</span><div className="device-actions">{d.state === "running" ? <button onClick={() => action(() => request(`/api/devices/${d.id}/stop`, {method:"POST"}))}>Stop</button> : <button onClick={() => action(() => request(`/api/devices/${d.id}/start`, {method:"POST"}))}>Start</button>}<button className="danger-btn" onClick={() => { if(confirm("Delete this Android instance? Its data volume will be kept unless separately removed.")) action(() => request(`/api/devices/${d.id}`, {method:"DELETE"})); }}><Trash2 size={15}/></button></div></div>)}</div>}
      </section>
      <footer>CloudDroid <span>·</span> Self-hosted Android infrastructure <span>·</span> MVP 0.1.0</footer>
    </main>
    {showCreate && <div className="modal-backdrop" onClick={() => setShowCreate(false)}><form className="modal" onSubmit={create} onClick={e => e.stopPropagation()}><div className="modal-head"><div><h2>Create Android device</h2><p>Configure a new isolated Android instance.</p></div><button type="button" className="icon-btn" onClick={() => setShowCreate(false)}><X/></button></div><label>Device name<input required value={form.name} placeholder="android-01" onChange={e => setForm({...form,name:e.target.value})}/></label><label>Android version<select value={form.androidVersion} onChange={e => setForm({...form,androidVersion:e.target.value})}>{["11","12","13","14","15","16"].map(v=><option key={v} value={v}>Android {v}</option>)}</select></label><div className="form-grid"><label>Memory (MB)<select value={form.memoryMb} onChange={e => setForm({...form,memoryMb:Number(e.target.value)})}>{[1024,2048,3072,4096,6144,8192].map(v=><option key={v} value={v}>{v} MB</option>)}</select></label><label>CPU cores<select value={form.cpuLimit} onChange={e => setForm({...form,cpuLimit:Number(e.target.value)})}>{[1,2,3,4,6,8].map(v=><option key={v} value={v}>{v}</option>)}</select></label></div><div className="modal-actions"><button type="button" className="secondary-btn" onClick={() => setShowCreate(false)}>Cancel</button><button className="primary-btn"><Plus size={16}/> Create device</button></div></form></div>}
  </div>;
}

createRoot(document.getElementById("root")).render(<App/>);
