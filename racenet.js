// Same pairing as the boxing game; here each phone owns its runner and pranks travel as numbered events.
import { Net } from './net.js';
const num = v => typeof v === 'number' && isFinite(v);
export class RaceNet extends Net {
  read(s, me) {
    const L = this.last, h = this.h; if (!me || (s.vs && s.vs !== me.peer)) return; const sig = s.nm + '|' + s.av; if (sig !== L.sig) { L.sig = sig; h.peer(s); }
    if (this.host) { if (this.isReady && s.rd && !this.busy) { this.isReady = false; this.busy = 1; this.go(1 + Math.floor(Math.random() * 1e6), true); } if (!s.rd) this.busy = 0; }
    else if (Array.isArray(s.go) && num(s.go[0]) && s.go[0] !== L.go) { const first = L.go === undefined && !this.isReady; L.go = s.go[0]; if (!first) { this.isReady = false; this.fresh(); h.start(s.go[1] | 0); } }
    const same = s.g === (this.host ? this.gid : L.go); if (s.s && typeof s.s === 'object' && same) h.state(s.s);
    if (Array.isArray(s.ev) && same) for (const e of s.ev) if (Array.isArray(e) && num(e[0]) && e[0] > (L.ev || 0)) { L.ev = e[0]; h.event(String(e[1])); }
  }
  fresh() { this.evs = []; this.n = this.n || 0; this.last.ev = this.last.ev || 0; this.k = ''; this.put({ rd: 0, g: this.host ? this.gid : this.last.go, s: null, ev: [] }); }
  event(t) { this.evs = [...(this.evs || []).slice(-5), [++this.n, t]]; this.put({ ev: this.evs }); }
  tick(o, now) { const k = JSON.stringify(o); if (k !== this.k && now - (this.tt || 0) > .06) { this.tt = now; this.k = k; this.put({ s: o, g: this.host ? this.gid : this.last.go }); } }
}
