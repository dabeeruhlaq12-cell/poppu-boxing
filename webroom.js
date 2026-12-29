// Room for the public site: whoever opens the same ?r=code link is in the same room. Nothing is stored.
const URL_ = 'https://aqxotzwkytwjobakxsew.supabase.co', KEY = 'sb_publishable_8tmRlZoGQTFO_EscFsTUiA_Er869-eN'; // publishable key, meant for browsers
const q = new URLSearchParams(location.search).get('r') || ''; export const invited = /^[a-z0-9]{4,12}$/.test(q);
export const code = invited ? q : Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
export const link = location.origin + location.pathname + '?r=' + code;
let lib; const load = () => lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('load')); }; document.head.append(s); });
export async function webRoom() {
  await load(); const me = Math.random().toString(36).slice(2, 12), all = new Map(), subs = new Set(), c = window.supabase.createClient(window.__sb || URL_, KEY, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 40 } } }), ch = c.channel('poppu-' + code, { config: { broadcast: { self: false, ack: false } } });
  const mine = { peer: me, sameTab: true, isMe: true, kind: 'viewer', presence: {} }; all.set(me, mine); let up = false, t = 0, last = 0, closed = false; const peers = () => [...all.values()].map(({ at, ...p }) => p), fire = () => subs.forEach(f => f({ peers: peers() }));
  const send = () => { clearTimeout(t); t = 0; last = Date.now(); if (up) ch.send({ type: 'broadcast', event: 'p', payload: { p: me, s: mine.presence } }); }, soon = () => { if (!t) t = setTimeout(send, Math.max(0, 45 - (Date.now() - last))); };
  ch.on('broadcast', { event: 'p' }, ({ payload: d }) => { if (!d || typeof d.p !== 'string' || d.p === me || closed) return; if (d.bye) { all.delete(d.p); return fire(); } const fresh = !all.has(d.p); if (fresh && all.size > 8) return; all.set(d.p, { peer: d.p, sameTab: false, isMe: false, kind: 'viewer', presence: d.s && typeof d.s === 'object' ? d.s : {}, at: Date.now() }); if (fresh) soon(); fire(); });
  await new Promise((ok, no) => { const w = setTimeout(() => no(new Error('timeout')), 14000); ch.subscribe(s => { up = s === 'SUBSCRIBED'; if (up) { clearTimeout(w); ok(); send(); } }); });
  const beat = setInterval(() => { if (Date.now() - last > 1200) send(); let gone = 0; all.forEach((p, k) => { if (k !== me && Date.now() - p.at > 7000) { all.delete(k); gone = 1; } }); if (gone) fire(); }, 1000);
  const bye = () => { if (up) ch.send({ type: 'broadcast', event: 'p', payload: { p: me, bye: 1 } }); }; addEventListener('pagehide', bye);
  return { peers, onPeers: f => { subs.add(f); queueMicrotask(fire); return () => subs.delete(f); }, presence: async o => { mine.presence = { ...mine.presence, ...o }; for (const k in mine.presence) if (mine.presence[k] === null) delete mine.presence[k]; soon(); queueMicrotask(fire); }, close: () => { closed = true; bye(); clearInterval(beat); clearTimeout(t); removeEventListener('pagehide', bye); setTimeout(() => c.removeChannel(ch), 300); } };
}
