import { useCallback, useEffect, useRef, useState } from 'react';
import { api, getToken, setToken } from './lib/api.js';
import { startSync, useSyncVersion } from './lib/sync.js';
import Login from './components/Login.jsx';
import MissionCard from './components/MissionCard.jsx';
import MissionForm from './components/MissionForm.jsx';
export default function App() {
  const [authed, setAuthed] = useState(!!getToken()), [st, setSt] = useState(null), [tab, setTab] = useState('mine'), [form, setForm] = useState(false), [toast, setToast] = useState(null), [err, setErr] = useState('');
  const v = useSyncVersion(), prev = useRef(null);
  const load = useCallback(async () => { try {
    const s = await api('/state');
    if (prev.current) s.missions.forEach(m => { const o = prev.current.get(m.id); if (o?.status === 'active' && m.status === 'passed' && m.passedBy !== s.me) setToast(m); }); // partner finished one
    prev.current = new Map(s.missions.map(m => [m.id, m])); setSt(s); setErr('');
  } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { if (authed) load(); }, [authed, v, load]);
  useEffect(() => authed ? startSync() : undefined, [authed]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); }, [toast]);
  if (!authed) return <Login onIn={() => setAuthed(true)} />;
  if (!st) return <p className="p-6 font-display text-3xl">{err || 'LOADING…'}</p>;
  const { me, players, missions } = st, name = e => players.find(p => p.username === e)?.name || e;
  const list = missions.filter(m => tab === 'mine' ? m.status === 'active' && m.to === me : tab === 'partner' ? m.status === 'active' && m.to !== me : m.status === 'passed');
  const stat = e => { const p = missions.filter(m => m.status === 'passed' && m.to === e); return [p.reduce((a, m) => a + m.reward, 0), p.length]; };
  const onChange = r => { if (r?.ok) { load(); } };
  const onPass = m => setToast(m);
  return <div className="mx-auto min-h-[100dvh] max-w-xl bg-gradient-to-b from-[#2a0a4a] to-vice to-[220px] px-3 pb-28 pt-[max(12px,env(safe-area-inset-top))]">
    <header className="flex gap-2 py-3">{players.map(p => { const [r, n] = stat(p.username); return <div key={p.username} className={'grid flex-1 rounded border px-2.5 py-2 ' + (p.username === me ? 'border-cyan shadow-[0_0_12px_#00f0ff44]' : 'border-white/15')}>
      <b className="font-display text-xl tracking-wide">{p.name}</b><span className="font-display text-3xl leading-none text-tang">{r} RESPECT</span><small className="opacity-60">{n} passed</small></div>; })}
      <button className="px-1 text-xl opacity-60" aria-label="Sign out" onClick={() => { setToken(null); location.reload(); }}>⏻</button></header>
    <nav className="flex gap-1.5">{[['mine', 'My missions'], ['partner', 'Partner’s'], ['hist', 'Passed']].map(([k, l]) =>
      <button key={k} onClick={() => setTab(k)} className={'flex-1 border-b-[3px] bg-panel py-2.5 font-bold ' + (tab === k ? 'border-pink text-pink' : 'border-transparent')}>{l}</button>)}</nav>
    {err && <p className="mt-2 text-tang">{err}</p>}
    <main className="mt-3 grid gap-3">{list.length ? list.map(m => <MissionCard key={m.id} m={m} me={me} name={name} onChange={r => { onChange(r); if (m.status === 'active' && r?.ok && m.to === me && !m.checklist.length) { } }} onError={setErr} />) : <p className="mt-10 text-center opacity-60">No missions here. Tap + to dispatch one.</p>}</main>
    <button aria-label="Dispatch mission" onClick={() => setForm(true)} className="fixed bottom-[max(20px,env(safe-area-inset-bottom))] right-[max(16px,calc(50%-264px))] h-16 w-16 rounded-full bg-tang font-display text-5xl text-panel">+</button>
    {form && <MissionForm me={me} players={players} onDone={() => { setForm(false); load(); }} />}
    {toast && <div onClick={() => setToast(null)} className="pop fixed inset-0 z-50 grid place-content-center bg-black/85 text-center">
      <h1 className="font-display text-8xl leading-[.9] text-tang [text-shadow:3px_3px_0_#FF2A85]">MISSION<br />PASSED!</h1><p className="mt-3 font-display text-4xl text-cyan">+{toast.reward} RESPECT</p><small>{toast.title}</small></div>}
  </div>;
}
