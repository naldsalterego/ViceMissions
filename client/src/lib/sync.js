// Live refresh: polls a tiny revision number and tells the app to re-fetch when the other phone changes anything.
import { useSyncExternalStore } from 'react';
let ver = 0; const subs = new Set();
export const useSyncVersion = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => ver);
const bump = () => { ver++; subs.forEach(f => f()); };
const EVERY = 6000, IDLE_AFTER = 5 * 60000; // 6 s while the tab is visible; pauses after 5 min without activity
export function startSync() {
  let last = null, active = Date.now();
  async function tick() {
    if (document.hidden || Date.now() - active > IDLE_AFTER) return;
    try { const r = await fetch('/api/sync', { cache: 'no-store' }); if (!r.ok) return; const { rev } = await r.json(); if (last !== null && rev !== last) bump(); last = rev; } catch { /* offline: next time */ }
  }
  const touch = () => { const idle = Date.now() - active > IDLE_AFTER; active = Date.now(); if (idle) tick(); };
  const vis = () => { if (!document.hidden) tick(); };
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, touch, { passive: true }));
  document.addEventListener('visibilitychange', vis);
  tick(); const t = setInterval(tick, EVERY);
  return () => { clearInterval(t); ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => removeEventListener(e, touch)); document.removeEventListener('visibilitychange', vis); };
}
