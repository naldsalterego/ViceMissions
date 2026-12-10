import { useState } from 'react';
import { api } from '../lib/api.js';
import MapView from './MapView.jsx';
export default function MissionForm({ me, players, onDone }) {
  const [f, setF] = useState({ title: '', brief: '', deadline: '', reward: 100, to: players.find(p => p.username !== me)?.username || me, out: false });
  const [loc, setLoc] = useState(null), [q, setQ] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const search = async () => { if (!q) return;
    try { const r = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q))).json();
      if (r[0]) setLoc({ lat: +r[0].lat, lng: +r[0].lon, name: r[0].display_name.split(',').slice(0, 2).join(',') }); else setErr('Place not found. Tap the map to drop a pin.'); } catch { setErr('Search failed. Tap the map to drop a pin.'); } };
  const submit = async ev => { ev.preventDefault(); setBusy(true); setErr('');
    try { await api('/missions', { method: 'POST', body: { ...f, checklist: f.brief.split('\n').map(t => t.trim()).filter(Boolean), loc: f.out ? loc : null } }); onDone(); } catch (x) { setErr(x.message); setBusy(false); } };
  return <div className="fixed inset-0 z-20 overflow-auto bg-black/80 p-4"><form className="card mx-auto max-w-lg" onSubmit={submit}>
    <h2 className="font-display text-3xl text-cyan">Dispatch mission</h2>
    <input className="fld" placeholder="Mission title" value={f.title} onChange={set('title')} required />
    <textarea className="fld" rows="4" placeholder="Briefing (one line = one checklist item)" value={f.brief} onChange={set('brief')} />
    <label className="grid gap-1">Assign to<select className="fld" value={f.to} onChange={set('to')}>{players.map(p => <option key={p.username} value={p.username}>{p.username === me ? 'Myself' : p.name}</option>)}</select></label>
    <label className="grid gap-1">Deadline<input className="fld" type="datetime-local" value={f.deadline} onChange={set('deadline')} /></label>
    <label className="grid gap-1">Respect reward<input className="fld" type="number" min="0" step="10" value={f.reward} onChange={set('reward')} /></label>
    <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-pink" checked={f.out} onChange={set('out')} />Outside location required</label>
    {f.out && <><div className="flex gap-2"><input className="fld" placeholder="Grocery store, hardware shop…" value={q} onChange={e => setQ(e.target.value)} /><button type="button" className="btn flex-none" onClick={search}>Find</button></div>
      <MapView loc={loc} onPick={setLoc} />{loc && <small className="opacity-70">{loc.name}</small>}</>}
    {err && <p className="text-tang">{err}</p>}
    <div className="flex gap-2"><button type="button" className="btn-ghost" onClick={onDone}>Cancel</button><button className="btn" disabled={busy || (f.out && !loc)}>Dispatch</button></div>
  </form></div>;
}
