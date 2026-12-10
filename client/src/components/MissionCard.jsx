import { api } from '../lib/api.js';
import MapView from './MapView.jsx';
export default function MissionCard({ m, me, name, onChange, onError }) {
  const run = p => p.then(onChange).catch(e => onError(e.message)), act = (path, o) => run(api(`/missions/${m.id}${path}`, o));
  const active = m.status === 'active';
  return <div className="card">
    <div className="flex items-start justify-between gap-2"><h3 className="font-display text-3xl leading-none text-cyan">{m.title}</h3><span className="font-display text-3xl leading-none text-tang">+{m.reward}</span></div>
    <small className="opacity-70">{name(m.from)} → {m.to === m.from ? 'self' : name(m.to)}{m.deadline && ' · due ' + new Date(m.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</small>
    {m.checklist.map((c, i) => <label key={i} className={'flex items-center gap-2 ' + (c.done ? 'line-through opacity-50' : '')}>
      <input type="checkbox" className="h-5 w-5 accent-pink" checked={c.done} disabled={!active} onChange={() => act('/toggle', { method: 'POST', body: { i } })} />{c.t}</label>)}
    {m.loc && <><MapView loc={m.loc} h={150} /><div className="flex items-center justify-between text-sm"><span className="opacity-70">{m.loc.name}</span><span>
      <a className="text-cyan" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${m.loc.lat},${m.loc.lng}`}>Google</a> · <a className="text-cyan" target="_blank" rel="noreferrer" href={`https://maps.apple.com/?daddr=${m.loc.lat},${m.loc.lng}`}>Apple</a></span></div></>}
    {active && <div className="flex gap-2">
      {m.to === me && <button className="btn" onClick={() => act('/pass', { method: 'POST' })}>Mission complete</button>}
      {m.from === me && <button className="btn-ghost" onClick={() => confirm('Cancel this mission?') && act('', { method: 'DELETE' })}>Delete</button>}</div>}
  </div>;
}
