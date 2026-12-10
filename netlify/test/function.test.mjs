import test from 'node:test'; import assert from 'node:assert/strict';
import { makeHandler } from '../functions/handler.mjs';
const mem = () => { const m = new Map(); let n = 0; return {
  async get(k, o) { const v = m.get(k); return !v ? null : o?.type === 'json' ? JSON.parse(v.d) : v.d; },
  async set(k, v) { m.set(k, { d: String(v), e: String(++n) }); },
  async getWithMetadata(k) { const v = m.get(k); return v ? { data: JSON.parse(v.d), etag: v.e } : null; },
  async setJSON(k, d, o) { const v = m.get(k); if (o?.onlyIfNew && v) return { modified: false }; if (o?.onlyIfMatch && (!v || v.e !== o.onlyIfMatch)) return { modified: false }; m.set(k, { d: JSON.stringify(d), e: String(++n) }); return { modified: true }; } }; };
const env = {};
const s = mem(), h = makeHandler(() => s, env);
const call = async (method, path, body, token) => { const r = await h(new Request('http://t/api' + path, { method, body: body && JSON.stringify(body), headers: token ? { authorization: 'Bearer ' + token } : {} })); return { status: r.status, ...(await r.json()) }; };
test('two players only, sync, concurrency, permissions', async () => {
  assert.equal((await call('POST', '/login', { username: 'nobody', password: 'NaldZ' })).status, 401);
  assert.equal((await call('GET', '/state')).status, 401);
  const A = (await call('POST', '/login', { username: 'NALDZ', password: 'NaldZ' })).token, B = (await call('POST', '/login', { username: 'kmxss', password: 'Kmxss' })).token;
  assert.ok(A && B);
  const r0 = (await call('GET', '/sync')).rev;
  const made = await Promise.all([1, 2, 3, 4, 5].map(i => call('POST', '/missions', { title: 'M' + i, to: 'kmxss', checklist: ['x'] }, A)));
  assert.ok(made.every(x => x.ok));
  const st = await call('GET', '/state', null, B); assert.equal(st.missions.length, 5); assert.ok((await call('GET', '/sync')).rev > r0);
  const id = made[0].mission.id;
  assert.equal((await call('POST', `/missions/${id}/pass`, {}, A)).status, 403);
  assert.ok((await call('POST', `/missions/${id}/toggle`, { i: 0 }, A)).ok);
  assert.ok((await call('POST', `/missions/${id}/pass`, {}, B)).ok);
  assert.equal((await call('DELETE', `/missions/${id}`, null, B)).status, 403);
  assert.equal((await call('GET', '/state', null, B)).missions.find(x => x.id === id).passedBy, 'kmxss');
});
