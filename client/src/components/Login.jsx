import { useState } from 'react';
import { api, setToken } from '../lib/api.js';
export default function Login({ onIn }) {
  const [e, setE] = useState(''), [p, setP] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async ev => { ev.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api('/login', { method: 'POST', body: { username: e, password: p } }); setToken(r.token); onIn(); } catch (x) { setErr(x.message); } setBusy(false); };
  return <form onSubmit={go} className="mx-auto grid min-h-[100dvh] max-w-sm content-center gap-3 p-6">
    <h1 className="font-display text-6xl leading-[.9] text-cyan [text-shadow:0_0_18px_#00F0FF]">VICE CITY<br /><span className="text-pink [text-shadow:0_0_18px_#FF2A85]">MISSIONS</span></h1>
    <input className="fld" type="text" autoCapitalize="none" autoCorrect="off" autoComplete="username" placeholder="Username" value={e} onChange={x => setE(x.target.value)} required />
    <input className="fld" type="password" placeholder="Password" value={p} onChange={x => setP(x.target.value)} required />
    {err && <p className="text-tang">{err}</p>}<button className="btn" disabled={busy}>Start game</button></form>;
}
