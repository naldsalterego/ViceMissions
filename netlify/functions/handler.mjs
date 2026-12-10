// Request handler for the missions backend. Storage (Netlify Blobs in production) is injected so it can be tested.
// Same pattern as the shared Catanduanes backend: one JSON document ('db'), saved only if nobody else saved first (etag),
// plus a tiny 'rev' number that the other phone polls to learn that something changed.
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const MAX_TRIES = 6, DAY = 864e5;
const sign = (p, secret) => { const body = Buffer.from(JSON.stringify(p)).toString('base64url'); return body + '.' + createHmac('sha256', secret).update(body).digest('base64url'); };
function verify(t, secret) {
  const [body, sig] = (t || '').split('.'); if (!sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(createHmac('sha256', secret).update(body).digest('base64url'));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url')); return p.exp > Date.now() ? p : null; } catch { return null; }
}
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
// Two fixed accounts. Env variables (PLAYER_A_USERNAME / _PASSWORD / _NAME, same for B) override these defaults.
const DEFAULTS = [{ u: 'NaldZ', password: 'NaldZ' }, { u: 'Kmxss', password: 'Kmxss' }];
const players = env => DEFAULTS.map((d, i) => { const k = 'PLAYER_' + 'AB'[i]; return { username: (env[k + '_USERNAME'] || d.u).trim().toLowerCase(), password: env[k + '_PASSWORD'] || d.password, name: env[k + '_NAME'] || (env[k + '_USERNAME'] || d.u).trim() }; });

export function makeHandler(getStore, env = {}) {
  return async (req) => {
    try {
      const url = new URL(req.url), path = url.pathname.replace(/^\/(\.netlify\/functions\/api|api)/, '') || '/';
      const store = getStore(), P = players(env), secret = env.SESSION_SECRET || 'vc:' + P.map(p => p.password).join(':');
      if (path === '/ping') return json({ shared: true, configured: true });
      if (path === '/sync') return json({ rev: Number(await store.get('rev')) || 0 });
      const body = ['POST', 'PATCH'].includes(req.method) ? await req.json().catch(() => ({})) : {};
      if (path === '/login' && req.method === 'POST') {
        const p = P.find(x => x.username === String(body.username || '').trim().toLowerCase());
        if (!p || !same(body.password || '', p.password)) { await new Promise(r => setTimeout(r, 500)); return json({ error: 'Wrong username or password.' }, 401); }
        return json({ token: sign({ username: p.username, exp: Date.now() + 30 * DAY }, secret), username: p.username });
      }
      const me = verify((req.headers.get('authorization') || '').replace(/^Bearer /, ''), secret);
      if (!me || !P.some(p => p.username === me.username)) return json({ error: 'Sign in required.' }, 401);
      if (path === '/state' && req.method === 'GET') {
        const d = (await store.get('db', { type: 'json' })) || { missions: [] };
        return json({ me: me.username, players: P.map(p => ({ username: p.username, name: p.name })), missions: d.missions });
      }
      // Load fresh data, change it, save only if nobody saved in between; otherwise try again from fresh data.
      const mutate = async (fn) => {
        for (let t = 1; ; t++) {
          const r = await store.getWithMetadata('db', { type: 'json' }), d = r?.data || { missions: [], rev: 0 };
          const out = fn(d); if (out.error) return out;
          d.rev = Math.max(Date.now(), (d.rev || 0) + 1);
          const w = await store.setJSON('db', d, r?.etag ? { onlyIfMatch: r.etag } : { onlyIfNew: true });
          if (w.modified) { await store.set('rev', String(d.rev)); return out; }
          if (t >= MAX_TRIES) return { error: 'Busy right now. Try again.', status: 503 };
          await new Promise(r => setTimeout(r, Math.random() * 25 * t));
        }
      };
      const send = o => o.error ? json({ error: o.error }, o.status || 400) : json(o);
      if (path === '/missions' && req.method === 'POST') {
        const to = String(body.to || '').toLowerCase(), title = String(body.title || '').trim().slice(0, 120);
        if (!title || !P.some(p => p.username === to)) return json({ error: 'Title and assignee are required.' }, 400);
        const l = body.loc, loc = l && isFinite(l.lat) && isFinite(l.lng) ? { lat: +l.lat, lng: +l.lng, name: String(l.name || '').slice(0, 120) } : null;
        const mission = { id: randomUUID(), title, brief: String(body.brief || '').slice(0, 2000), deadline: String(body.deadline || '').slice(0, 30),
          checklist: (Array.isArray(body.checklist) ? body.checklist : []).slice(0, 30).map(t => ({ t: String(t).slice(0, 200), done: false })),
          reward: Math.min(10000, Math.max(0, +body.reward || 0)), to, from: me.username, status: 'active', loc, createdAt: Date.now() };
        return send(await mutate(d => { d.missions.unshift(mission); return { ok: true, mission }; }));
      }
      const m = path.match(/^\/missions\/([\w-]+)(?:\/(toggle|pass))?$/);
      if (m) return send(await mutate(d => {
        const x = d.missions.find(q => q.id === m[1]); if (!x) return { error: 'Mission not found.', status: 404 };
        if (!m[2] && req.method === 'DELETE') { if (x.from !== me.username) return { error: 'Only the sender can delete this.', status: 403 }; d.missions = d.missions.filter(q => q !== x); return { ok: true }; }
        if (req.method !== 'POST' || !m[2]) return { error: 'Not found.', status: 404 };
        if (x.status !== 'active') return { error: 'Mission already passed.', status: 409 };
        if (m[2] === 'toggle') { const c = x.checklist[+body.i]; if (!c) return { error: 'No such item.' }; c.done = !c.done; return { ok: true }; }
        if (x.to !== me.username) return { error: 'Only the assigned player can complete this.', status: 403 };
        Object.assign(x, { status: 'passed', passedAt: Date.now(), passedBy: me.username }); return { ok: true };
      }));
      return json({ error: 'Not found' }, 404);
    } catch (e) { console.error(e); return json({ error: 'Server error' }, 500); }
  };
}
