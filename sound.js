// Soft one-shots, a low crowd, a lo-fi loop and three short tunes for the silly breaks.
const N = { hit: 5, big: 5, body: 3, block: 3, step: 3, ugh: 3, whoosh: [1, 2], snore: [1, 2] }, ONE = 'slap crowd cheer gasp1 laugh1 heart bird fall bell bell1 boing pop music lullaby romance float'.split(' ');
const ids = k => Array.isArray(N[k]) ? N[k] : Array.from({ length: N[k] }, (_, i) => i);
ONE.push(...(window.EXTRA_SFX || []));
export const names = [...ONE, ...Object.keys(N).flatMap(k => ids(k).map(i => k + i))];
const raw = {}, buf = {}; let ac, bus, rev, crowdG, musG, tuneG, tune, crowdT = .1, musT = .5; export let muted = false;
export const state = () => ac ? ac.state : 'none';
export async function preload(tick) { await Promise.all(names.map(async n => { for (let k = 0; k < 2 && !raw[n]; k++) try { const r = await fetch('sfx/' + n + '.mp3'); if (r.ok) raw[n] = await r.arrayBuffer(); } catch { } tick(); })); }
const loop = (n, g, pan = 0, rate = 1, off = 0) => { const s = ac.createBufferSource(), p = ac.createStereoPanner(); s.buffer = buf[n]; s.loop = true; s.loopStart = .03; s.loopEnd = buf[n].duration - .03; s.playbackRate.value = rate; p.pan.value = pan; s.connect(p); p.connect(g); s.start(0, off); return s; };
export async function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 18; lim.ratio.value = 4; lim.attack.value = .004; lim.release.value = .2;
  const warm = ac.createBiquadFilter(); warm.type = 'highshelf'; warm.frequency.value = 3200; warm.gain.value = -5; warm.connect(lim); lim.connect(ac.destination);
  bus = ac.createGain(); bus.gain.value = muted ? 0 : .9; bus.connect(warm);
  const L = ac.sampleRate * 1.4 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < L; i++) { const t = i / ac.sampleRate; l += ((Math.random() * 2 - 1) - l) * .22; d[i] = l * Math.exp(-t * 4.2); } }
  rev = ac.createConvolver(); rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = .4; rev.connect(rg); rg.connect(bus);
  [crowdG, musG, tuneG] = [0, 0, 0].map(() => { const g = ac.createGain(); g.gain.value = 0; g.connect(bus); return g; }); ac.resume().catch(() => { });
  await Promise.all(names.map(n => raw[n] && ac.decodeAudioData(raw[n]).then(b => { buf[n] = b; delete raw[n]; }).catch(() => { })));
  if (buf.crowd) loop('crowd', crowdG, 0, .94); if (buf.music) loop('music', musG);
}
export function mute(m) { muted = m; if (bus) bus.gain.setTargetAtTime(m ? 0 : .9, ac.currentTime, .02); }
export function suspend(s) { if (ac) (s ? ac.suspend() : ac.resume()).catch(() => { }); }
const last = {};
export function play(n, { g = 1, r = 1, pan = 0, wet = .2, at = 0, jit = .05 } = {}) {
  if (!ac) return; if (N[n]) { const a = ids(n); let i; do i = a[Math.random() * a.length | 0]; while (a.length > 1 && i === last[n]); last[n] = i; n += i; }
  if (!buf[n]) return; const s = ac.createBufferSource(), v = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = r * (1 + (Math.random() * 2 - 1) * jit); v.gain.value = g; p.pan.value = Math.max(-1, Math.min(1, pan)); w.gain.value = wet; s.connect(v); v.connect(p); p.connect(bus); p.connect(w); w.connect(rev); s.start(ac.currentTime + at);
}
export function song(n) { // null goes back to the fight loop
  if (!ac) return; const t = ac.currentTime; if (tune) { try { tune.stop(t + .5); } catch { } tune = null; } tuneG.gain.setTargetAtTime(n ? .8 : 0, t, .12); musT = n ? 0 : .5; if (n && buf[n]) tune = loop(n, tuneG);
}
export function tick(level) { crowdT = level; if (crowdG) { crowdG.gain.setTargetAtTime(crowdT, ac.currentTime, .4); musG.gain.setTargetAtTime(musT, ac.currentTime, .35); } }
