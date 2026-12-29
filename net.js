import { webRoom } from './webroom.js';
// Two phones, one fight. Each player owns their own boxer; everything travels as presence, so any invited viewer can play.
const num = v => typeof v === 'number' && isFinite(v);
export class Net {
  constructor(h) { this.h = h; this.isReady = false; this.host = false; this.st = {}; this.last = {}; this.peer = null; this.n = 0; this.live = true; this.id = Math.random().toString(36).slice(2, 9); }
  async open() {
    let r = null; for (let k = 0; k < 2 && !r && this.live; k++) try { r = await webRoom(); } catch { } if (!r) return false; if (!this.live) { r.close(); return false; }
    this.room = r; this.h.status('Partner ko link bhejo. Kholte hi jud jaega.', false); this.hello(); this.un = r.onPeers(() => this.scan(), () => { this.dead = 1; this.h.status('Connection toot gaya. Page refresh karo.', false); if (this.peer) { this.peer = null; this.h.gone(); } }); return true;
  }
  put(o) { Object.assign(this.st, o); const t = this.t0 = this.t0 || 0; if (this.room && this.live && !this.dead) this.room.presence({ px: { ...this.st } }).catch(() => { }); }
  hello() { this.put({ on: 1, ...this.h.me(), vs: this.peer, rd: this.isReady ? (this.st.rd || 1) : 0 }); }
  scan() {
    if (!this.live) return; const all = this.room.peers(), me = all.find(p => p.sameTab), L = all.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.px && p.presence.px.on); let o = this.peer && L.find(p => p.peer === this.peer);
    if (this.peer && !o) { if (this.lostAt) return; clearTimeout(this.gt); this.lostAt = Date.now(); const was = this.peer; this.gt = setTimeout(() => { if (this.live && this.peer === was && !this.room.peers().some(p => p.peer === was && p.presence.px && p.presence.px.on)) { this.peer = null; this.isReady = false; this.last = {}; this.lostAt = 0; this.put({ vs: null, rd: 0, go: null }); this.h.gone(); this.h.status('Partner ka intezaar...', false); this.scan(); } }, 3000); return; }
    this.lostAt = 0; if (!o) { o = L.find(p => me && p.presence.px.vs === me.peer) || L.find(p => !p.presence.px.vs); if (!o || !me) return; this.peer = o.peer; this.host = me.peer < o.peer; this.last = {}; this.put({ vs: o.peer }); this.h.status('Mil gaye! Dono "ready" dabao.', true); }
    this.read(o.presence.px, me);
  }
  read(s, me) {
    const L = this.last, h = this.h; if (!me || (s.vs && s.vs !== me.peer)) return; const sig = s.nm + '|' + s.av; if (sig !== L.sig) { L.sig = sig; h.peer(s); }
    if (this.host) { if (this.isReady && s.rd && s.rd === this.st.rd && !this.busy) { this.isReady = false; this.busy = 1; this.go(1, true); } if (!s.rd) this.busy = 0; }
    else if (Array.isArray(s.go) && num(s.go[0]) && s.go[0] !== L.go) { const first = L.go === undefined && !this.isReady; L.go = s.go[0]; if (!first) { this.isReady = false; this.fresh(); h.start(Math.max(1, Math.min(9, s.go[1] | 0)), !!s.go[2]); } }
    if (Array.isArray(s.a) && num(s.a[0]) && s.a[0] !== L.a) { L.a = s.a[0]; if (s.a[0]) h.act(s.a[1], s.a[0], s.a[2]); }
    if (num(s.dg) && s.dg !== L.dg) { const f = L.dg === undefined; L.dg = s.dg; if (!f) h.dodge(); }
    if (Array.isArray(s.r) && num(s.r[0]) && s.r[0] !== L.r) { L.r = s.r[0]; h.result(s.r[0], String(s.r[1]), num(s.r[2]) ? Math.min(20, s.r[2]) : 0); }
    if (s.s && typeof s.s === 'object' && s.g === (this.host ? this.gid : L.go)) h.state(s.s);
    if (!this.host) { if (Array.isArray(s.b) && s.b[0] !== L.b) { L.b = s.b[0]; h.brk(s.b[1]); } if (Array.isArray(s.e) && s.e[0] !== L.e) { L.e = s.e[0]; h.end(s.e[1] < 0 ? -1 : 1 - (s.e[1] ? 1 : 0), s.e[2]); } }
  }
  fresh() { this.lastN = null; this.put({ rd: 0, g: this.host ? this.gid : this.last.go, s: null }); }
  ready() { this.isReady = true; this.put({ rd: 1 }); if (this.room) this.scan(); }
  go(round, first) { this.gid = (this.gid || Math.floor(Math.random() * 1e6)) + 1; this.put({ go: [this.gid, round, first ? 1 : 0] }); this.fresh(); this.h.start(round, first); }
  reply(n, r, dm) { this.put({ r: [n, r, +dm.toFixed(2)] }); }
  brk(k) { this.put({ b: [++this.n, k] }); }
  end(w, y) { this.put({ e: [++this.n, w, y] }); }
  tick(p) { // send only what changed
    const o = { hp: Math.round(p.hp * 10) / 10, st: Math.round(p.st / 5) * 5, pt: p.pt, pops: p.pops, hits: p.hits, combo: p.combo, bl: p.block, bk: p.back > 0 ? 1 : 0, dn: p.down }, k = JSON.stringify(o), u = {}; let c = 0; if (k !== this.k || !this.st.s) { this.k = k; u.s = o; u.g = this.host ? this.gid : this.last.go; c = 1; }
    if (p.act && !p.act.n) { p.act.n = this.an = (this.an || Math.floor(Math.random() * 1e6)) + 1; u.a = [p.act.n, p.act.k === 'big' ? 1 : 0, p.act.z === 'body' ? 1 : 0]; c = 1; } if ((p.dn2 || 0) !== this.dl) { this.dl = p.dn2 || 0; u.dg = this.dl; c = 1; } if (c) this.put(u);
  }
  leave() { this.live = false; clearTimeout(this.gt); try { this.un && this.un(); this.room && this.room.close(); } catch { } }
}
