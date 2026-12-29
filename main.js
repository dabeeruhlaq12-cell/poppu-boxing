import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Fighter, tex, damp } from './fighter.js';
import { buildArena, envMap, Drops } from './arena.js';
import { Silly, KINDS, LINES, SONG } from './silly.js';
import { Net } from './net.js';
import { link, invited } from './webroom.js';
import * as snd from './sound.js';

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = THREE.MathUtils.clamp;
const show = (i, on) => $(i).classList.toggle('hide', !on), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const store = { get: k => { try { return localStorage.getItem('poppu-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('poppu-' + k, v); } catch { } } };

// ---------- boxers ----------
const AV = {
  bunty: { i: 0, name: 'Bunty', main: '#1f46a8', trim: '#f0ece0', alt: '#4b5a22', boot: '#e8e4da', guard: '#e9e4d6', bulk: 0 },
  rani: { i: 3, name: 'Rani', main: '#8e1f63', trim: '#f4d9a8', alt: '#0f6a72', boot: '#efe6ea', guard: '#e9e4d6', bulk: -.01 },
  pappu: { i: 1, name: 'Pappu', main: '#c98a12', trim: '#5a0f1c', alt: '#6b3a86', boot: '#2a2a2e', guard: '#d23a3a', bulk: .035 },
  raja: { i: 2, name: 'Raja', main: '#17171b', trim: '#c8a24a', alt: '#7a2417', boot: '#17171b', guard: '#c8a24a', bulk: .01 } };
const LADDER = [
  { av: 'bunty', name: 'Bunty Bijli', hp: 100, dm: .75, block: .14, dodge: .12, gap: [1.0, 1.9], wind: 1.5, big: .42 },
  { av: 'rani', name: 'Rani Toofan', hp: 115, dm: .85, block: .22, dodge: .2, gap: [.75, 1.5], wind: 1.35, big: .38 },
  { av: 'pappu', name: 'Pehelwan Pappu', hp: 145, dm: 1.1, block: .26, dodge: .16, gap: [.8, 1.5], wind: 1.3, big: .5 },
  { av: 'raja', name: 'Raja Rocket', hp: 160, dm: 1.15, block: .36, dodge: .32, gap: [.5, 1.1], wind: 1.1, big: .38 }];

// ---------- renderer ----------
const canvas = $('c'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('mDuo').textContent = 'Is phone ya browser mein 3D nahi chal raha'; throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(true); say('Ruko...', '3D wapas aa raha hai', 0, 9); }); canvas.addEventListener('webglcontextrestored', () => location.reload());
let dpr = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 40); scene.environment = envMap(renderer); scene.environmentIntensity = .34;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .13, .5, 1); composer.addPass(bloom); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uHit: { value: 0 }, uDream: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform float uT,uHit,uDream;varying vec2 v;
void main(){vec2 c=v-.5;float r=dot(c,c);vec3 k;if(uHit>.01){k=vec3(0.);float a=uHit*.04;for(int i=0;i<6;i++){float t=float(i)/5.;vec2 o=c*(1.-a*t);k+=vec3(texture2D(tDiffuse,o*(1.+a*.3)+.5).r,texture2D(tDiffuse,o+.5).g,texture2D(tDiffuse,o*(1.-a*.3)+.5).b);}k/=6.;}else k=texture2D(tDiffuse,v).rgb;
k=mix(k,k*k*(3.-2.*k),.2);if(uDream>.01){vec3 s=k+vec3(.10,.035,.06)*(.4+r);k=mix(k,1.-(1.-k)*(1.-s*.35),uDream);}k*=1.-r*.8;k+=(fract(sin(dot(v*(1.+fract(uT)),vec2(12.9898,78.233)))*43758.5453)-.5)*.026;gl_FragColor=vec4(k,1.);}` }); composer.addPass(grade);
// crowd is drawn small, then blurred behind the ring like a fast lens
const bgT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), bgQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: bgT.texture }, px: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec2 px;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb;float w=1.;for(int i=0;i<20;i++){float a=float(i)*2.39996,r=sqrt(float(i)+.6)/4.5;vec3 s=min(texture2D(t,v+vec2(cos(a),sin(a))*r*px).rgb,vec3(6.));float k=1.+dot(s,vec3(.4));c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}' }));
bgQ.frustumCulled = false; bgQ.renderOrder = -1000; scene.add(bgQ);
let W = 1, H = 1, portrait = false, drops, safe = 0;
function size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); composer.setPixelRatio(dpr); composer.setSize(W, H); bloom.setSize(W * dpr / 2, H * dpr / 2); const q = Math.min(1, 520 / H); bgT.setSize(Math.max(2, W * q), Math.max(2, H * q)); bgQ.material.uniforms.px.value.set(H / W * .0085, .0085); cam.aspect = W / H; portrait = W / H < .85; cam.updateProjectionMatrix(); if (drops) drops.m.uniforms.h.value = H * dpr; for (const p of P) release(p); }
addEventListener('resize', size);

// ---------- state ----------
let M, arena, silly, mode = 'load', kind = 'duo', level = 0, T = 0, slowT = 0, slow = 1, scale = 1, hype = .2, paused = false, net = null, shake = 0, flash = 0;
const G = { time: 60, round: 1, wins: [0, 0], over: 0 }, B = { k: null, t: 0, next: 14, D: 6.4, n: 0 };
class Player { constructor(i) { this.i = i; this.s = i ? 1 : -1; this.yb = i ? -Math.PI / 2 : Math.PI / 2; this.av = i ? 'rani' : 'bunty'; this.name = ''; this.ai = null; this.remote = false; this.reset(true); }
  reset(full) { Object.assign(this, { hp: this.max || 100, st: 100, block: 0, dg: 0, cd: 0, act: null, back: 0, popN: 0, rec: 0, flinch: 0, stun: 0, sc: 0, down: 0, dt: 0, up: 0, cnt: 0, gu: 0, combo: 0, comboT: 0, n: 0, dn: 0, grab: 0, blk: 0, res: null, think: 1, kn: 0, held: null }); if (full) Object.assign(this, { pt: 0, pops: 0, hits: 0, maxc: 0 }); } }
const P = [new Player(0), new Player(1)], other = p => P[1 - p.i], mine = p => !p.remote;
P[0].name = (store.get('n0') || '').slice(0, 12); P[1].name = (store.get('n1') || '').slice(0, 12); if (AV[store.get('a0')]) P[0].av = store.get('a0'); if (AV[store.get('a1')]) P[1].av = store.get('a1');

function dress(p) {
  const a = AV[p.av], same = P[0].av === P[1].av && p.i === 1, look = { ...a, main: same ? a.alt : a.main, glove: p.i ? '#1b46b8' : '#c4122a', word: (p.label || a.name).toUpperCase() }, key = JSON.stringify([p.av, look.word, look.main]); if (p.key === key) return; p.key = key;
  if (p.F) p.F.dispose(); p.F = new Fighter(M, M.fighters[a.i], look, scene); p.F.pos.x = p.s * .5; p.F.yaw = p.F.yawT = p.yb;
}
const dressAll = () => { P.forEach(p => { if (p.F && p.i && P[0].av === P[1].av) p.key = ''; dress(p); }); };

// ---------- messages ----------
let msgT = 0, msgL = 1; function say(t, sub = '', pop = 0, d = 1.1) { $('msg').textContent = t; $('sub').textContent = sub; $('msg').classList.toggle('p', !!pop); msgT = msgL = d; }
const pr = V(), toS = p => { pr.copy(p).project(cam); return [(pr.x * .5 + .5) * W, (-pr.y * .5 + .5) * H]; };
function floatT(t, p, c = '#f4efe4', s = 25) { if (document.querySelectorAll('.fl').length > 9) return; const e = document.createElement('div'); e.className = 'fl'; e.textContent = t; e.style.color = c; e.style.fontSize = s + 'px'; document.body.append(e); const [x, y] = toS(p), w = e.offsetWidth, X = clamp(x - w / 2 + rnd(-18, 18), 6, Math.max(6, W - w - 6)), Y = clamp(y - 44, 104, H - 120); e.animate([{ transform: `translate(${X}px,${Y}px) scale(.6)`, opacity: 0 }, { transform: `translate(${X}px,${Y - 6}px) scale(1.12)`, opacity: 1, offset: .16 }, { transform: `translate(${X}px,${Y - 56}px)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => e.remove(); }
const label = p => p.label || p.name || AV[p.av].name;

// ---------- actions ----------
const free = p => mode === 'fight' && !paused && !B.k && !p.down && !other(p).down && G.go <= 0;
function mash(p) { if (p.down === 1 && mine(p) && !paused) { p.up += .062 - p.dn * .008; snd.play('pop', { g: .25, r: 1 + p.up * .5 }); return true; } if (p.back > 0 && mine(p)) { p.back = Math.max(.25, p.back - .05); return true; } return false; }
function punch(p, k, z) {
  if (!mine(p) || mash(p) || !free(p) || p.act || p.rec > 0 || p.dg > .1) return false; if (k === 'big' && p.st < 18) { floatT('Saans phool gayi', p.F.worldPos('head'), '#cfc8ba', 20); return false; }
  release(p); begin(p, k, z); p.n++; return true;
}
function begin(p, k, z) { const big = k === 'big'; p.hand = 1 - (p.hand || 0); p.act = { k, z: z || 'head', h: big ? 1 : p.hand, t: 0, wd: (big ? .66 : .15) * (p.ai ? p.ai.wind : 1), did: 0, pw: clamp(p.st / 40, .4, 1) }; p.st = Math.max(0, p.st - (big ? 20 : 8)); if (big) snd.play('ugh', { g: .5, r: .85, pan: p.s * .4 }); }
function dodge(p) { if (!mine(p) || mash(p) || !free(p) || p.dg > 0 || p.cd > 0 || (p.act && p.act.t > p.act.wd)) return false; p.act = null; release(p); p.dg = .5; p.cd = .78; p.dn2 = (p.dn2 || 0) + 1; snd.play('whoosh', { g: .3, r: .8, pan: p.s * .4 }); return true; }
function block(p) { if (!mine(p) || mash(p)) return; p.held = 1; }
function release(p) { p.held = null; document.querySelectorAll(`#c${p.i} button`).forEach(b => b.classList.remove('hot')); }

// ---------- hits: the defender's side decides, so what you dodge on your screen is dodged ----------
function judge(a, d) {
  const A = a.act, big = A.k === 'big'; if (d.down) return ['none', 0]; if (d.dg > .06 && d.dg < .47) return [big ? 'spin' : 'miss', 0];
  if (d.back > 0) return d.popN < 4 ? ['poppu', 2.4] : ['hit', 2]; if (d.block > .5) return big ? ['break', 7 * A.pw] : ['block', .4];
  const cnt = d.act && d.act.t < d.act.wd, dm = (big ? 14 : A.z === 'head' ? 4.1 : 4.5) * A.pw * (cnt ? 1.4 : 1) * (a.ai ? a.ai.dm : 1); return [cnt ? 'counter' : big ? 'smash' : 'hit', dm];
}
const hitstop = (d, s = .05) => { if (!calm || d < .12) { slowT = d; slow = s; } };
function apply(a, d, res, dm, z, big) {
  const F = d.F, A = a.F, Z = F.zones(), dir = V(d.s, 0, 0), zone = res === 'poppu' ? 'poppu' : z === 'head' ? 'head' : 'belly', p = Z[zone].p.clone().addScaledVector(dir, -Z[zone].r * .7), pan = d.s * .35, sp = F.sp, back = d.back > 0, loc = Math.cos(F.yaw - d.yb); // +1 facing the rival, -1 turned away
  if (res === 'none') return;
  if (res === 'miss' || res === 'spin') { floatT(res === 'spin' ? 'Bach gaya!' : 'Miss!', F.worldPos('head')); if (mine(d)) { d.pt += 25; d.st = Math.min(100, d.st + 14); } if (mine(a)) { a.combo = 0; if (res === 'spin') turn(a, 2.5); else a.rec = .3; } if (res === 'spin') { snd.play('gasp1', { g: .5, wet: .5 }); hype = 1; } return; }
  if (res === 'block') { snd.play('block', { g: .8, pan }); floatT('Block', p, '#cfc8ba', 20); if (mine(d)) { d.st = Math.max(0, d.st - 7); d.hp = Math.max(1, d.hp - dm); } if (mine(a)) { a.combo = 0; a.rec = .1; } sp.pz.v -= .3; sp.bp.v -= .7; return; }
  if (mine(a)) { a.combo++; a.comboT = 1.7; a.hits++; a.maxc = Math.max(a.maxc, a.combo); } const mul = 1 + Math.min(a.combo, 15) * .08;
  if (mine(d)) { d.hp = Math.max(0, d.hp - dm); d.combo = 0; if (T > d.sc) d.stun += dm * 1.5; if (d.act && (res === 'counter' || big)) d.act = null; } d.flinch = big ? .55 : .3;
  if (res === 'poppu') {
    d.popN++; if (mine(a)) { a.pops++; } const pts = 500 * Math.min(d.popN, 4); if (mine(a)) a.pt += pts; if (mine(d) && d.popN >= 4) d.back = Math.min(d.back, .5); else if (mine(d)) d.back = Math.max(d.back, .5);
    snd.play('slap', { g: .85, pan, wet: .3 }); snd.play('body', { g: .6 }); snd.play('boing', { g: .5, at: .05, r: .9 + d.popN * .12 }); snd.play('laugh1', { g: .35, at: .35, wet: .5 }); snd.play('cheer', { g: .45, at: .1 });
    sp.hipz.v += 1.8 + d.popN * .15; sp.hop.v += 1.3; sp.bp.v -= 7; sp.hp.v -= 7; F.impact(p, dir, .08, .02); drops.burst(p, V(-d.s * .5, .7, .3), 16, 1.6, 1); drops.burst(p, V(-d.s * .4, .8, .4), 10, 2.2); d.grab = .6; F.face(0, 0, 1);
    say('POPPU! +' + pts, d.popN >= 4 ? 'Full combo! Ab palatne wale hain' : pick(['Seedha poppu par!', 'Poppu laal kar diya!', 'Ammi yaad aa gayi!', 'Ab baithega kaise?', 'Public pagal ho gayi!']), 1, 1.1); hitstop(calm ? .08 : .3, .18); shake = 1; flash = .5; hype = 1.4; buzz([30, 30, 70]); return;
  }
  const hv = res !== 'hit', amp = big ? 1.7 : hv ? 1.3 : 1, side = a.act && a.act.h ? 1 : -1; if (mine(a)) a.pt += Math.round((big ? 60 : 20) * mul * (res === 'counter' ? 2 : 1));
  if (zone === 'head') { snd.play(big ? 'big' : 'hit', { g: big ? .95 : .75, pan }); sp.hy.v += side * 7 * amp; sp.hr.v += side * 3.5 * amp; sp.hp.v -= loc * 4.5 * amp; sp.bp.v -= loc * 1.6 * amp; F.impact(p.clone().addScaledVector(dir, .02), dir, .028 * amp, .006); drops.burst(p, V(d.s * .5, .7, side * .4), big ? 38 : 13, big ? 3.4 : 2.2); F.u.uBruise.value = Math.min(1, F.u.uBruise.value + .03 * amp); }
  else { snd.play('body', { g: .9, pan }); sp.bp.v += loc * 4.4 * amp; sp.hp.v += 2 * amp; sp.hipz.v -= loc * .6 * amp; F.impact(p, dir, .042 * amp, .014); if (hv) drops.burst(p, V(d.s * .3, .6, .3), 10, 1.8); }
  if (Math.random() < (hv ? .8 : .22)) snd.play('ugh', { g: .5, pan }); d.kn = Math.min(.3, d.kn + (big ? .26 : .05)); F.u.uSweat.value = Math.min(1, F.u.uSweat.value + .015); F.exprW[1] = Math.max(F.exprW[1], .8);
  floatT(res === 'break' ? 'Guard toota!' : res === 'counter' ? 'Counter!' : big ? 'Dhishoom!' : a.combo > 2 ? a.combo + ' hit' : pick(['Dhap!', 'Thaa!', 'Tadak!']), p, hv ? '#ffd9a8' : '#f4efe4', hv ? 36 : 23); if (hv) { hitstop(.075, .05); shake = big ? 1 : .6; flash = big ? .5 : .25; hype = Math.max(hype, .85); if (big) { snd.play('cheer', { g: .25, at: .05 }); buzz(45); } } else hitstop(.024, .1);
  if (mine(d)) { if (res === 'break') d.rec = .5; if (d.hp <= 0) return fall(d); if (d.stun > 40) { d.stun = 0; d.sc = T + 8; turn(d, 2.3); floatT('Chakkar aa gaya!', F.worldPos('head'), '#ffd9a8', 28); } }
}
const buzz = v => { try { navigator.vibrate && navigator.vibrate(v); } catch { } };
function turn(p, t) { p.back = t; p.popN = 0; p.act = null; p.held = null; p.dir = Math.random() < .5 ? 1 : -1; hype = 1; if (!P[0].pops && !P[1].pops) say('', 'Poppu saamne hai, maaro!', 0, 1.8); }
function fall(p) { if (p.down) return; Object.assign(p, { down: 1, dt: 0, up: 0, cnt: 0, act: null, back: 0, held: null, block: 0, dg: 0, thud: 0, dn: p.dn + 1 }); p.F.fallSide = pick([1, -1]); other(p).act = null; other(p).back = 0; hitstop(calm ? .12 : .6, .24); snd.play('big', { g: .9, r: .85 }); snd.play('cheer', { g: .6 }); hype = 1.5; say('Gir gaye!', mine(p) && !p.ai ? label(p) + ', jaldi dabao, utho!' : '', 0, 1.4); if (mine(other(p))) other(p).pt += 300; }

// ---------- per-boxer update ----------
const POSE = { idle: [V(.15, 1.37, .36), V(-.13, 1.36, .25)], block: [V(.1, 1.47, .27), V(-.1, 1.46, .25)], open: [V(.3, 1.08, .24), V(-.3, 1.05, .2)], hurt: [V(.24, 1.34, .3), V(-.26, 1.28, .22)], knee: [V(.24, .84, .3), V(-.24, .82, .3)], butt: [V(.19, .93, -.2), V(-.19, .93, -.2)], duck: [V(.12, 1.42, .3), V(-.12, 1.41, .26)] };
const arm = (F, a, r) => { F.hT[0].copy(a[0]); F.hT[1].copy(a[1]); F.hR = [r, r]; F.fist = [0, 0]; };
function tickP(p, dt) {
  const q = other(p), F = p.F, me = mine(p); p.cd = Math.max(0, p.cd - dt); p.rec = Math.max(0, p.rec - dt); p.flinch = Math.max(0, p.flinch - dt); p.grab = Math.max(0, p.grab - dt); p.kn = damp(p.kn, 0, 3.2, dt); p.dg = Math.max(0, p.dg - dt); p.comboT -= dt; if (p.comboT < 0 && me) p.combo = 0; p.stun = Math.max(0, p.stun - dt * 2.5);
  if (me) { p.block = p.held && !p.act && !p.back && !p.dg && p.st > 2 && !p.down ? 1 : 0; p.st = clamp(p.st + dt * (p.block ? 5 : 19), 0, 100); } p.bl = damp(p.bl || 0, p.block, 18, dt);
  if (p.back > 0) { if (me) p.back = Math.max(0, p.back - dt); else p.back = Math.max(.05, p.back - dt * .001); }
  F.lookCam = 1; F.headDown = .1; F.twistT = 0; F.leanT = .06; F.crouchT = .07; F.sway = 1; F.sleep = 0; F.air = damp(F.air, 0, 9, dt); F.pos.y = F.air < .01 ? 0 : F.air; F.yawRate = 8; F.worldK = [0, 0]; F.twistRate = 12; let x = p.s * (.5 + p.kn), z = 0;
  if (p.down) return downP(p, dt); F.fall = Math.max(0, F.fall - dt * 2);
  if (G.over && G.winner >= 0) { if (G.winner === p.i) { const k = .05 * Math.sin(T * 8); F.hT[0].set(.4, 1.92 + k, .05); F.hT[1].set(-.4, 1.92 - k, .05); F.hR = [7, 7]; F.fist = [.6, .6]; F.face(0, 0, 0, 1); F.yawT = p.yb * .35; } else { arm(F, POSE.open, 6); F.headDown = .55; F.face(0, .3, .35); F.leanT = .2; F.yawT = p.yb; } F.pos.x = damp(F.pos.x, x, 4, dt); return; }
  if (p.back > 0) { F.yawT = p.yb + Math.PI * .97 * (p.dir || 1); F.yawRate = 7; F.leanT = .5; F.lookCam = 0; F.headDown = .45; F.crouchT = .1; if (p.grab > 0) { arm(F, POSE.butt, 20); F.face(0, 0, 1); } else { arm(F, POSE.knee, 9); F.face(0, .35, .35); } x = p.s * (.43 + p.kn) + Math.sin(T * 5) * .02; }
  else {
    F.yawT = p.yb; if (p.act) { const A = p.act, big = A.k === 'big', tw = A.h ? -1 : 1; A.t += dt; const e = A.t - A.wd, st = big ? .1 : .085; arm(F, POSE.idle, 14); F.face(1, 0, 0, 0);
      if (e < 0) { if (big) { F.hT[1].set(-.5, 1.5, -.3); F.hR[1] = 9; F.twistT = -1.3 - Math.sin(A.t * 34) * .04; F.leanT = -.15; F.crouchT = .16; } else { F.twistT = tw * .3 * (A.h ? 1 : 1); F.hT[A.h].z -= .12; } }
      else { const k = clamp(e / st, 0, 1), rt = clamp((e - st - (big ? .1 : .05)) / (big ? .32 : .17), 0, 1), ext = A.wait ? 1 : e < st ? k * k : 1 - rt * rt * (3 - 2 * rt), Z = q.F.zones(), zn = q.back > 0 ? (A.z === 'head' && q.popN >= 4 ? 'chest' : 'poppu') : A.z === 'head' ? 'head' : 'belly', t = Z[zn].p.clone(); t.x -= -p.s * (Z[zn].r * .62 + .16); if (q.dg > .06) t.y = 1.5 * F.S; t.z += (A.h ? 1 : -1) * p.s * .02; F.worldT[A.h] = t; F.worldK[A.h] = ext; F.fist[A.h] = 1; F.hT[A.h].set(A.h ? -.1 : .1, 1.38, .55); F.twistT = tw * (big ? -.95 : -.6) * -1 * ext * (A.h ? -1 : 1) * (A.h ? 1 : 1); F.twistT = (A.h ? .9 : -.6) * ext; F.twistRate = 30; F.leanT = (big ? .42 : A.z === 'head' ? .22 : .34) * ext; F.crouchT = A.z === 'head' && q.back <= 0 ? .07 : .07 + .15 * ext; x -= p.s * (q.back > 0 ? .24 : big ? .19 : .12) * ext;
        if (e >= st && !A.did) { A.did = 1; snd.play('whoosh', { g: big ? .45 : .25, pan: p.s * .3 }); if (q.remote) { A.wait = 1; A.w0 = A.t; } else if (!p.remote || mine(q)) { const [r, dm] = judge(p, q); apply(p, q, r, dm, A.z, big); if (p.remote) net.reply(p.act ? p.act.n : p.lastN, r, dm); } }
        if (A.wait && A.t - A.w0 > .8) A.wait = 0; if (p.act === A && !A.wait && rt >= 1) { p.act = null; if (me) p.rec = Math.max(p.rec, big ? .16 : .02); } } }
    else if (p.dg > 0) { const k = Math.sin(clamp(1 - p.dg / .5, 0, 1) * Math.PI); arm(F, POSE.duck, 16); F.crouchT = .07 + .52 * Math.min(1, k * 1.5); F.leanT = .5 * k; F.sp.hr.x = .3 * k; z = p.s * -.12 * k; F.face(0, 0, .5); }
    else if (p.block) { arm(F, POSE.block, 22); F.crouchT = .13; F.leanT = .16; F.headDown = .35; F.face(.5, .25); }
    else if (p.flinch > .05) { arm(F, POSE.hurt, 15); F.face(0, .7); }
    else if (p.rec > .12) { arm(F, POSE.open, 9); F.leanT = .22; F.face(0, 0, .5); }
    else { arm(F, POSE.idle, 11); F.face(p.hp < 35 ? .3 : .75, p.hp < 35 ? .25 : 0); if (p.hp < 35) { F.headDown = .25; } }
  }
  F.pos.x = damp(F.pos.x, x, 16, dt); F.pos.z = damp(F.pos.z, z, 14, dt);
}
function downP(p, dt) {
  const F = p.F, q = other(p); p.dt += dt; F.yawT = p.yb; F.lookCam = .2; arm(F, POSE.open, 8); F.face(0, .85); F.leanT = 0; const rise = p.down === 2;
  F.fall = rise ? Math.max(0, F.fall - dt * 1.3) : Math.min(1, F.fall + dt * 1.8); if (F.fall > .92 && !p.thud) { p.thud = 1; snd.play('fall', { g: .95, wet: .3 }); shake = 1.2; drops.burst(V(p.s * 1.1, .08, 0), V(0, .5, 0), 30, 1.8, 1); }
  F.pos.x = damp(F.pos.x, p.s * .62, 5, dt); if (rise) { F.lookCam = 1; F.face(.6); if (F.fall <= 0) { p.down = 0; p.rec = .3; if (mine(p)) { p.hp = (p.max || 100) * .35; p.st = 70; p.stun = 0; } say('Uth gaye!', 'Fight!', 0, .9); } return; }
  if (p.down === 3 || !mine(p)) { if (p.dt > 1.5) { const n = Math.floor((p.dt - 1.5) / .8) + 1; if (p.down === 1 && n !== p.cnt && n <= 10) { p.cnt = n; say(String(n), '', 0, .7); snd.play('bell1', { g: .15, r: 1.3 }); } } return; }
  if (p.ai) { if (p.dn === 1 && level > 0) p.up += dt * .155; } else p.up = Math.max(0, p.up - dt * .1);
  if (p.up >= 1 && p.dn < 3) { p.down = 2; snd.play('cheer', { g: .4 }); return; }
  const n = Math.floor((p.dt - 1.5) / .8) + 1; if (n !== p.cnt && n > 0) { p.cnt = n; const hopeless = p.ai ? !(p.dn === 1 && level > 0) : p.dn >= 3; if (n > 10 || (hopeless && n > 4)) { p.down = 3; if (!p.remote && (!net || net.host)) endRound(q.i, 'ko'); return; } say(String(n), p.ai ? '' : label(p) + ', dabao dabao!', 0, .7); snd.play('bell1', { g: .15, r: 1.3 }); }
}

// ---------- computer ----------
function brain(p, dt) {
  const q = other(p), L = p.ai; p.think -= dt; if (!free(p)) { p.held = null; return; } if (p.back > 0) return;
  if (q.back > 0) { p.held = null; if (F_ok(q) && p.think < 0) { punch(p, 'q', 'body'); p.think = rnd(.32, .6); } return; }
  if (q.act && q.act !== p.seen) { p.seen = q.act; const big = q.act.k === 'big'; if (big ? Math.random() < L.dodge : false) p.plan = 'dodge'; else if (Math.random() < L.block * (big ? .5 : 1)) p.plan = 'block'; }
  if (p.plan === 'dodge' && q.act) { if (q.act.t > q.act.wd - .1) { dodge(p); p.plan = 0; } return; } if (p.plan === 'block' && !p.act) { p.held = 1; p.plan = 0; p.hold = rnd(.3, .8); }
  if (p.held) { p.hold -= dt; if (p.hold < 0) p.held = null; else return; }
  if (p.think < 0 && !p.act && p.rec <= 0 && p.flinch < .12) { if (p.string > 0) { p.string--; punch(p, 'q', pick(['head', 'body'])); p.think = rnd(.3, .5); return; } if (Math.random() < L.big && p.st > 40) punch(p, 'big', 'head'); else { punch(p, 'q', pick(['head', 'body'])); p.string = Math.random() < .5 ? 1 + (Math.random() * 2 | 0) : 0; } p.think = p.string ? .35 : rnd(...L.gap) * (p.hp < p.max * .35 ? .8 : 1); }
}
const F_ok = q => Math.cos(q.F.yaw - q.yb) < -.3;

// ---------- silly breaks ----------
let bag = []; function startBreak(k) { if (!k) { if (!bag.length) bag = [...KINDS].sort(() => Math.random() - .5); k = bag.pop(); } B.k = k; B.t = 0; B.n++; B.D = k === 'kambal' ? 7.4 : 6.2; silly.D = B.D; silly.start(k); P.forEach(p => { p.act = null; p.dg = 0; release(p); p.flinch = 0; p.rec = 0; }); snd.song(SONG[k]); say(LINES[k][0], '', 0, 1.3); if (k === 'phool') snd.play('bird', { g: .4, at: .6 }); }
function tickBreak(dt) {
  B.t += dt; const t = B.t, D = B.D; if (!B.s && t > 1.3) { B.s = 1; say('', LINES[B.k][1], 0, 2.2); } if (B.k === 'kambal' && t > 2 && t < D - 1.2 && t > (B.z || 0)) { B.z = t + 1.15; const p = P[(B.q = 1 - (B.q || 0))]; snd.play('snore', { g: .42, pan: p.s * .4, r: p.i ? 1.15 : .92 }); floatT('Zzz', p.F.worldPos('head').add(V(0, .15, 0)), '#cfe0ff', 30); }
  silly.pose(P.map(p => p.F), t, D); if (t > D - .5 && !B.w) { B.w = 1; snd.song(null); snd.play('bell', { g: .5 }); }
  if (t >= D) { silly.stop(); B.k = null; B.s = B.w = 0; B.z = 0; B.next = rnd(15, 21); P.forEach(p => { p.F.fall = 0; p.F.sleep = 0; p.F.fallSide = 1; p.think = rnd(.3, .7); p.st = 100; }); say('Serious!', 'Fight!', 0, .9); shake = .6; }
}

// ---------- rounds ----------
const ROUND = () => kind === 'solo' ? 90 : 60;
function startRound(fresh) {
  if (fresh) { G.round = 1; G.wins = [0, 0]; P.forEach(p => p.reset(true)); B.next = 13; bag = []; } silly.stop(); B.k = null; B.s = B.w = 0; if (snd.state() !== 'none') snd.song(null);
  P.forEach(p => { p.reset(kind === 'solo'); p.F.reset(); p.F.pos.x = p.s * .62; p.F.yaw = p.F.yawT = p.yb; p.F.u.uBruise.value = 0; p.F.u.uSweat.value = .3; }); if (kind === 'solo') P[0].pt = G.carry || 0;
  Object.assign(G, { time: ROUND(), over: 0, winner: -1, go: 2.3, lt: 0 }); paused = false; mode = 'fight'; for (const i of ['start', 'setup', 'end', 'qu']) show(i, 0); for (const i of ['hud', 'pads']) show(i, 1); document.body.classList.toggle('solo', kind !== 'duo'); show('c1', kind === 'duo'); $('n0').textContent = label(P[0]); $('n1').textContent = label(P[1]);
  say(kind === 'solo' ? label(P[1]) : 'Round ' + G.round, kind === 'solo' ? 'Fight ' + (level + 1) + ' of ' + LADDER.length : label(P[0]) + ' vs ' + label(P[1]), 0, 1.7); snd.play('bell', { g: .45, at: 1.5 }); snd.play('cheer', { g: .4 }); hype = .8;
}
function endRound(w, why) { if (G.over || mode !== 'fight') return; G.over = 1; G.winner = w; G.why = why; if (w >= 0) G.wins[w]++; silly.stop(); if (B.k) { B.k = null; P.forEach(p => { p.F.fall = 0; p.F.sleep = 0; }); snd.song(null); } P.forEach(p => { p.act = null; p.back = 0; release(p); }); if (net && net.host) net.end(w, why);
  say(w < 0 ? 'Barabar!' : why === 'ko' ? 'Knockout!' : 'Time!', w < 0 ? 'Koi nahi jeeta' : label(P[w]) + (kind === 'solo' ? ' ki jeet' : ' ne round jeeta'), 0, 2.4); snd.play('bell', { g: .5 }); snd.play('cheer', { g: .7, at: .3 }); hype = 1.5; G.after = 3.2; }
function afterRound() {
  const w = G.winner; if (kind !== 'solo' && Math.max(...G.wins) < 2 && G.round < 5) { G.round++; if (net) { if (net.host) net.go(G.round, false); return; } return startRound(false); }
  mode = 'over'; for (const i of ['hud', 'pads']) show(i, 0); show('end', 1); const [a, b] = P, row = (n, x, y) => [n, x, y]; let rows = [['', label(a), label(b)], row('Points', a.pt, b.pt), row('Poppu', a.pops, b.pops), row('Punches', a.hits, b.hits)]; $('es').replaceChildren(...rows.flatMap(r => r.map((c, i) => { const e = document.createElement(i ? 'b' : 'span'); e.textContent = c; return e; })));
  if (kind === 'solo') { const last = level === LADDER.length - 1, win = w === 0, nb = a.pt > (+store.get('best2') || 0); if (nb) store.set('best2', a.pt); $('et').textContent = win ? last ? 'Poppu Champion!' : 'Jeet gaye!' : w < 0 ? 'Barabar' : 'Haar gaye'; $('ep').textContent = (win ? last ? 'Chaaron boxers dher. Belt tumhari.' : 'Agla: ' + LADDER[level + 1].name : 'Bada punch dodge karo, phir poppu par badla lo.') + (nb ? ' Naya best score!' : ''); $('nx').textContent = win ? last ? 'Phir se khelo' : 'Agla fight' : 'Badla lo'; $('nx').onclick = () => { if (win) { G.carry = last ? 0 : a.pt; solo(last ? 0 : level + 1); } else solo(level); }; }
  else { const c = G.wins[0] === G.wins[1] ? -1 : G.wins[0] > G.wins[1] ? 0 : 1; $('et').textContent = c < 0 ? 'Barabari ka match!' : label(P[c]) + ' ki jeet!'; $('ep').textContent = `Rounds ${G.wins[0]} - ${G.wins[1]}. ` + (c < 0 ? 'Ek aur ho jaye?' : label(P[1 - c]) + ' ka poppu yaad rakhega.'); $('nx').textContent = 'Rematch'; $('nx').onclick = () => { if (net) { net.ready(); $('nx').textContent = 'Partner ka intezaar...'; } else startRound(true); }; }
}
function solo(l) { level = l; const L = LADDER[l]; Object.assign(P[1], { ai: L, max: L.hp, av: L.av, label: L.name, remote: false }); dressAll(); startRound(true); }

// ---------- menus ----------
function names() { P.forEach((p, i) => { if (p.remote) return; p.label = (p.name || (kind === 'duo' ? 'Player ' + (i + 1) : i ? '' : 'Tum')).slice(0, 12); }); }
function menu() { mode = 'menu'; if (net) { net.leave(); net = null; } P.forEach(p => { p.remote = false; p.ai = null; p.max = 100; p.reset(true); if (p.F) p.F.fall = 0; }); if (AV[store.get('a1')]) P[1].av = store.get('a1'); names(); dressAll(); G.over = 0; silly.stop(); B.k = null; for (const i of ['setup', 'end', 'hud', 'pads']) show(i, 0); show('start', 1); const b = store.get('best2'); $('best').textContent = b ? 'Akele best: ' + b : ''; }
function setup(k) { kind = k; mode = 'setup'; show('start', 0); show('setup', 1); show('card1', k === 'duo'); show('inv', k === 'net'); show('alt', k === 'net'); $('fight').disabled = false; $('fight').textContent = k === 'net' ? 'Main ready hoon' : 'Fight!'; $('l0').textContent = k === 'duo' ? 'Player 1, left side' : 'Tumhara boxer'; $('sTitle').textContent = { duo: 'Do player', net: 'Online fight', solo: 'Akele' }[k]; $('sNote').textContent = k === 'duo' ? 'Phone beech mein rakho. Best of 3 rounds.' : k === 'solo' ? 'Chaar boxers, ek ke baad ek.' : 'Room se jud raha hai...'; P.forEach((p, i) => { $('i' + i).value = p.name; chips(i); }); if (k === 'net') online(); }
function chips(i) { $('a' + i).replaceChildren(...Object.entries(AV).map(([k, a]) => { const b = document.createElement('button'); b.textContent = a.name; b.setAttribute('aria-pressed', P[i].av === k); b.onclick = () => { P[i].av = k; store.set('a' + i, k); chips(i); names(); dressAll(); snd.play('pop', { g: .3 }); if (net) net.hello(); }; return b; })); }
[0, 1].forEach(i => { $('i' + i).oninput = e => { P[i].name = e.target.value.trim().slice(0, 12); store.set('n' + i, P[i].name); names(); if (net) net.hello(); }; $('i' + i).onchange = () => dressAll(); });
async function online() {
  $('fight').disabled = true; $('fight').textContent = 'Jud raha hai...'; const n = net = new Net({ me: () => ({ nm: P[0].label, av: P[0].av }), status: (t, ok) => { if (net !== n) return; $('sNote').textContent = t; if (!n.isReady && mode === 'setup' && !n.dead) { $('fight').disabled = false; $('fight').textContent = 'Main ready hoon'; } }, peer: d => { if (AV[d.av]) P[1].av = d.av; P[1].label = String(d.nm || 'Partner').slice(0, 12); P[1].remote = true; P[1].ai = null; P[1].max = 100; dressAll(); if (mode === 'fight') $('n1').textContent = label(P[1]); }, gone: () => { if (net !== n) return; P[1].remote = false; if (mode === 'fight' || mode === 'over') { menu(); setup('net'); $('sNote').textContent = 'Partner chale gaye. Wapas aate hi jud jaoge.'; } },
    start: (r, fresh) => { G.round = r; if (fresh) startRound(true); else { G.round = r; startRound(false); } }, state: s => { const p = P[1]; if (mode !== 'fight') return; for (const k of ['hp', 'st', 'pt', 'pops', 'hits', 'combo']) if (Number.isFinite(s[k])) p[k] = s[k]; p.block = s.bl ? 1 : 0; if (s.bk && !p.back) turn(p, 2.4); if (!s.bk) p.back = 0; if (s.dn && !p.down) fall(p); if (s.dn === 2 && p.down === 1) p.down = 2; if (s.dn === 3 && p.down === 1) p.down = 3; if (s.dn === 3 && n.host) endRound(0, 'ko'); },
    act: (k, i, z) => { if (mode === 'fight' && !P[1].down) { begin(P[1], k ? 'big' : 'q', z ? 'body' : 'head'); P[1].act.n = i; P[1].lastN = i; } }, dodge: () => { if (mode === 'fight') P[1].dg = .5; }, result: (i, r, dm) => { const a = P[0].act; if (a && a.n === i && !a.done) { a.done = 1; a.wait = 0; apply(P[0], P[1], r, dm, a.z, a.k === 'big'); } }, end: (w, y) => endRound(w, y), brk: k => { if (mode === 'fight' && !G.over && KINDS.includes(k)) startBreak(k); } });
  const ok = await n.open(); if (net !== n) return; if (!ok) $('fight').textContent = 'Online nahi juda', $('sNote').textContent = 'Online room nahi khula. Internet check karke Wapas jao aur dobara kholo.';
}
$('mDuo').onclick = () => { snd.unlock(); setup('duo'); }; $('mNet').onclick = () => { snd.unlock(); setup('net'); }; $('mSolo').onclick = () => { snd.unlock(); setup('solo'); };
$('fight').onclick = () => { snd.unlock(); if (document.activeElement) document.activeElement.blur(); names(); if (kind === 'solo') { G.carry = 0; solo(0); } else if (kind === 'net') { if (net) { $('fight').disabled = true; $('fight').textContent = 'Partner ka intezaar...'; if (!net.peer) $('sNote').textContent = 'Tum ready ho. Partner ke judte aur ready hote hi fight shuru.'; net.ready(); } } else { Object.assign(P[1], { ai: null, max: 100, remote: false }); P[0].max = 100; dressAll(); startRound(true); } };
$('lk').value = link; $('wa').href = 'https://wa.me/?text=' + encodeURIComponent('Aaja, Poppu boxing khelte hain: ' + link);
$('cp').onclick = async () => { const l = $('lk'); try { await navigator.clipboard.writeText(l.value); $('cp').textContent = 'Copy ho gaya!'; } catch { show('lk', 1); l.focus(); l.select(); $('cp').textContent = 'Neeche se copy karo'; } setTimeout(() => { $('cp').textContent = 'Link copy karo'; }, 2500); };
$('alt').onclick = () => { if (net) { net.leave(); net = null; } setup('solo'); };
[0, 1].forEach(i => $('i' + i).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } })); [0, 1].forEach(i => $('i' + i).addEventListener('blur', () => setTimeout(() => { if (mode === 'setup' && document.activeElement.tagName !== 'INPUT') $('fight').scrollIntoView({ block: 'nearest' }); }, 350)));
$('back').onclick = $('home').onclick = menu; $('qu').onclick = () => { pause(false); menu(); };
$('mu').onclick = () => { snd.unlock(); snd.mute(!snd.muted); $('mu').classList.toggle('off', snd.muted); }; $('pa').onclick = () => pause();
function pause(f) { const n = f ?? !paused; if (n && mode !== 'fight') return; if (net && n) { show('qu', $('qu').classList.contains('hide')); return; } paused = n; snd.suspend(paused); show('qu', paused); P.forEach(release); if (paused) { $('msg').textContent = 'Pause'; $('msg').classList.remove('p'); $('msg').style.opacity = 1; $('sub').textContent = ''; } else msgT = 0; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { P.forEach(release); if (!net) pause(true); else snd.suspend(true); } else if (!paused) snd.suspend(false); }); addEventListener('blur', () => P.forEach(release)); for (const e of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(e, x => x.preventDefault());

// ---------- controls ----------
const KEYS = [{ q: 'head', w: 'body', e: 'big', a: 'dodge', s: 'block' }, { u: 'head', i: 'body', o: 'big', j: 'dodge', k: 'block' }], NAME = { head: 'Sir', body: 'Pet', big: 'Bada punch', dodge: 'Dodge', block: 'Block' };
const doIt = (p, c) => { snd.unlock(); if (c === 'block') block(p); else if (c === 'dodge') dodge(p); else punch(p, c === 'big' ? 'big' : 'q', c === 'body' ? 'body' : 'head'); };
P.forEach((p, i) => { const el = $('c' + i), key = Object.fromEntries(Object.entries(KEYS[i]).map(([a, b]) => [b, a.toUpperCase()])); for (const c of ['head', 'body', 'big', 'dodge', 'block']) { const b = document.createElement('button'); b.textContent = NAME[c]; if (c === 'big') b.className = 'w m'; if (c === 'block') { } const h = document.createElement('kbd'); h.textContent = key[c]; b.append(h); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.releasePointerCapture(e.pointerId); } catch { } doIt(p, c); if (c === 'block') b.classList.add('hot'); }); if (c === 'block') for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { p.held = null; b.classList.remove('hot'); }); else b.addEventListener('pointerdown', () => { b.classList.add('hot'); setTimeout(() => b.classList.remove('hot'), 90); }); b.addEventListener('click', e => { if (e.detail === 0) { doIt(p, c); if (c === 'block') setTimeout(() => { p.held = null; }, 600); } }); el.append(b); } const g = document.createElement('div'); g.className = 'gu hide'; g.append(document.createElement('i')); el.prepend(g); });
canvas.addEventListener('pointerdown', () => snd.unlock());
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.repeat || e.ctrlKey || e.metaKey || mode !== 'fight') return; const k = e.key.toLowerCase(); if (k === 'p' || k === 'escape') return pause(); P.forEach((p, i) => { if (KEYS[i][k] && !p.ai && !p.remote) { e.preventDefault(); doIt(p, KEYS[i][k]); } }); });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); P.forEach((p, i) => { if (KEYS[i][k] === 'block' && !p.ai) p.held = null; }); });

// ---------- camera ----------
const cP = V(0, 1.3, 3), cL = V(0, 1, 0), tP = V(), tL = V(); let fov = 50;
function camera(real) {
  shake = damp(shake, 0, 9, real); flash = damp(flash, 0, 6, real); let f = portrait ? 62 : W / H < 1.4 ? 48 : 43, mid = (P[0].F.pos.x + P[1].F.pos.x) / 2, gap = Math.abs(P[0].F.pos.x - P[1].F.pos.x), low = portrait ? .62 : .98; const zf = portrait ? 2.75 : 2.85; let r = 7;
  tP.set(mid * .7 + Math.sin(T * .3) * .18, 1.42, zf + clamp(gap - 1, 0, .8) * (portrait ? .1 : .3)); tL.set(mid, low, 0);
  if (mode === 'menu' || mode === 'setup' || mode === 'load') { const a = Math.sin(T * .2) * .4; tP.set(Math.sin(a) * 2.8, 1.35, Math.cos(a) * 2.8); tL.set(0, portrait ? .55 : .75, 0); if (!portrait && W / H > 1.2) tL.x = -.45; if (mode === 'setup') tL.y -= portrait ? .22 : .05; r = 3; }
  else if (B.k) { if (B.k === 'kambal') { tP.set(Math.sin(B.t * .3) * .25, portrait ? 2.0 : 1.95, portrait ? 1.75 : 1.7); tL.set(0, .1, portrait ? .15 : -.25); f = portrait ? 66 : 46; } else if (B.k === 'udna') { tP.set(Math.sin(B.t * .4) * .8, 1.2, zf + .05); tL.y = low + .42; f += 6; } else { tP.set(.5 - B.t * .16, 1.45, zf - .35); tL.y = low + .16; } r = 2.6; }
  else if (P[0].down || P[1].down) { const p = P[0].down ? P[0] : P[1]; tP.set(p.s * .8, 1.85, zf); tL.set(p.s * .92, portrait ? .1 : .4, 0); r = 3; if (portrait) f = 68; }
  else if (P[0].back > 0 || P[1].back > 0) { const p = P[0].back > 0 ? P[0] : P[1]; tP.set(-p.s * .95, 1.4, zf - .22); tL.set(p.s * .1, low, 0); r = 4; }
  else if (G.over && G.winner >= 0) { const p = P[G.winner]; tP.set(p.s * .3, 1.35, zf - .4); tL.set(p.s * .45, low + .15, 0); r = 2; }
  if (G.go > 1 && mode === 'fight' && G.go > 2.25) { cP.set(1.6, 1.7, 2.7); } const k = 1 - Math.exp(-real * r); cP.lerp(tP, k); cL.lerp(tL, k); fov += (f - fov) * k; const s = calm ? 0 : shake * .014; cam.position.set(cP.x + rnd(-s, s), cP.y + rnd(-s, s), cP.z); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.lookAt(cL); cam.updateMatrixWorld();
}
function hud(real) {
  if (mode === 'fight') { const h = (i, v) => { $(i).style.transform = `scaleX(${clamp(v, 0, 1)})`; }; P.forEach((p, i) => { const v = p.hp / (p.max || 100); h('h' + i, v); h('g' + i, v); h('s' + i, p.st / 100); const e = $('p' + i), t = p.pt + '|' + (p.combo > 1 ? p.combo : ''); if (e.dataset.t !== t) { e.dataset.t = t; e.textContent = p.pt; if (p.combo > 1) { const c = document.createElement('small'); c.textContent = p.combo + ' hit'; e[i ? 'prepend' : 'append'](c); } } const g = $('c' + i).firstChild; g.classList.toggle('hide', !(p.down === 1 && !p.ai && !p.remote)); if (p.down === 1) g.firstChild.style.transform = `scaleX(${clamp(p.up, 0, 1)})`; }); $('clk').textContent = Math.ceil(G.time); $('rd').textContent = kind === 'solo' ? '' : `${G.wins[0]} - ${G.wins[1]}`; }
  if (!paused) { msgT = Math.max(0, msgT - real); const a = msgL - msgT; $('msg').style.opacity = msgT > 0 ? Math.min(1, msgT * 5) : 0; $('msg').style.transform = calm ? '' : `scale(${a < .16 ? 1.5 - a / .16 * .5 : 1})`; if (msgT <= 0) $('sub').textContent = ''; }
  const b = P.find(p => p.back > 0 && p.popN < 4 && F_ok(p)), tp = $('tap'); if (b && mode === 'fight' && !B.k) { const [x, y] = toS(b.F.zones().poppu.p); tp.style.opacity = b.grab > .2 ? .2 : .95; tp.style.transform = `translate(${x}px,${y}px) scale(${1 + Math.sin(T * 12) * .07})`; } else tp.style.opacity = 0;
}

// ---------- loop ----------
let lt = 0, fps = 60, acc = 0, frames = 0, tier = 0, warm = 0, dream = 0; const look = { position: V() }, tgt = V();
function step(real) {
  if (slowT > 0) { slowT -= real; scale = slow; } else scale = damp(scale, 1, 14, real); const dt = real * scale; T += dt; hype = damp(hype, B.k ? .1 : mode === 'fight' ? .35 : .2, .7, real); snd.tick((B.k ? .02 : .05) + Math.min(hype, 1.5) * .13);
  if (mode === 'fight') {
    if (G.go > 0) { const g = G.go; G.go -= dt; if (g > .6 && G.go <= .6) say('Fight!', '', 0, .8); }
    if (B.k) { tickBreak(dt); if (net) net.tick(P[0]); } else { if (P[1].ai) brain(P[1], dt); P.forEach(p => tickP(p, dt)); if (net) net.tick(P[0]);
      if (!G.over && G.go <= 0 && !P[0].down && !P[1].down) { G.time = Math.max(0, G.time - dt); if (G.time <= 5 && Math.ceil(G.time) !== G.lt) { G.lt = Math.ceil(G.time); snd.play('heart', { g: .5 }); } if (G.time <= 0 && (!net || net.host)) { const [a, b] = P; endRound(kind === 'solo' ? (a.hp / a.max >= b.hp / b.max ? 0 : 1) : a.pt === b.pt ? -1 : a.pt > b.pt ? 0 : 1, 'time'); }
        B.next -= dt; if (B.next <= 0 && G.time > 9 && (!net || net.host) && P.every(p => !p.act && !p.back && !p.dg)) { startBreak(); if (net) net.brk(B.k); } } }
    if (G.over) { G.after -= real; if (G.after <= 0 && !G.done2) { G.done2 = 1; afterRound(); } } else G.done2 = 0;
  } else if (P[0].F) P.forEach((p, i) => { const F = p.F, c = (T + i * 3.1) % 6.2; F.pos.x = damp(F.pos.x, p.s * (mode === 'over' ? .5 : .46), 4, dt); F.yawT = mode === 'over' ? p.yb : p.yb * .42; F.lookCam = 1; F.headDown = .05; F.crouchT = .06; F.leanT = .03; F.twistT = 0; F.worldK = [0, 0]; if (mode === 'over') { if (!p.down) { arm(F, POSE.idle, 6); F.face(0, 0, 0, .6); } } else if (c < 4.4) { arm(F, POSE.idle, 8); F.face(.6); } else if (c < 4.9) { F.hT[0].set(.02, 1.45, .7); F.fist = [1, 0]; F.hR[0] = 20; F.twistT = -.4; } else { arm(F, POSE.hurt, 6); F.face(0, 0, 0, 1); } });
  silly.update(dt, P.map(p => p.F)); P.forEach(p => { const e = other(p).F.worldPos('head', tgt); look.position.copy(mode === 'fight' || mode === 'over' ? e : cam.position); if (G.over && G.winner === p.i && mode === 'fight') look.position.copy(cam.position); p.F.update(dt, look); if (p.F.stepped && mode === 'fight' && !B.k) snd.play('step', { g: .14, pan: p.s * .3 }); });
  camera(real); drops.update(dt); arena.update(real, T, Math.min(1.5, hype)); hud(real); const n = B.k ? Math.min(1, B.t) * Math.min(1, (B.D - B.t) * 4) : 0; dream = damp(dream, n, 8, real); const sl = B.k === 'kambal' ? dream : 0; arena.key.intensity = 46 * (1 - sl * .78); renderer.toneMappingExposure = 1.04 * (1 - sl * .3); arena.key.color.set('#ffeeda').lerp(COOL, sl * .7); grade.uniforms.uT.value = T % 100; grade.uniforms.uHit.value = calm ? 0 : flash; grade.uniforms.uDream.value = dream * (B.k === 'kambal' ? .5 : 1);
}
const COOL = new THREE.Color('#a9c0ff');
function draw() { renderer.shadowMap.autoUpdate = false; bgQ.visible = false; cam.layers.set(1); renderer.setRenderTarget(bgT); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); cam.layers.set(0); bgQ.visible = true; renderer.shadowMap.autoUpdate = true; composer.render(); }
function loop(now) {
  requestAnimationFrame(loop); const real = clamp((now - lt) / 1000 || .016, .001, .05); lt = now; if (window.__manual) return; if (!paused) step(real); draw(); acc += real; frames++;
  if (acc > 1.5) { fps = frames / acc; acc = frames = 0; if (warm++ > 1 && fps < 44 && tier < 4 && !document.hidden) { tier++; if (tier === 1) dpr = Math.min(dpr, 1.35); if (tier === 2) bloom.enabled = false; if (tier === 3) { dpr = 1; arena.key.shadow.mapSize.set(1024, 1024); arena.key.shadow.map?.dispose(); arena.key.shadow.map = null; } if (tier === 4) { dpr = .8; arena.beams.forEach(b => { b.visible = false; }); } size(); warm = 0; } }
}

// ---------- load ----------
const total = 1 + snd.names.length; let got = 0; const tick = () => { got++; $('mDuo').textContent = 'Loading ' + Math.min(99, Math.round(got / total * 100)) + '%'; };
async function boot() {
  const mo = (async () => { for (let k = 0; ; k++) try { const r = await fetch('models.json'); if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 700)); } })().then(j => { tick(); return j; }), au = snd.preload(tick), fo = document.fonts ? Promise.race([document.fonts.load('40px Anton'), new Promise(r => setTimeout(r, 2500))]) : 0;
  for (const f of ['pappu.jpg', 'raja.jpg', 'rani.jpg', 'bunty.jpg', 'hair04.png', 'hairp.png', 'must.png', 'beard.png']) tex(f); M = await mo; await fo; arena = buildArena(scene, M, touch); drops = new Drops(scene); silly = new Silly(scene); names(); dressAll(); size(); mode = 'menu'; window.__ok = 1; requestAnimationFrame(loop); await Promise.race([au, new Promise(r => setTimeout(r, 12000))]); for (const [i, t] of [['mDuo', 'Do player, ek phone'], ['mNet', 'Do phone, online'], ['mSolo', 'Akele khelo']]) { $(i).disabled = false; $(i).textContent = t; } menu(); if (invited) setup('net');
}
window.__p = { P, G, B, get s() { return { mode, kind, hp: P.map(p => Math.round(p.hp)), pt: P.map(p => p.pt), pops: P.map(p => p.pops), back: P.map(p => +p.back.toFixed(2)), down: P.map(p => p.down), wins: [...G.wins], time: +G.time.toFixed(1), round: G.round, over: G.over, brk: B.k, level, winner: G.winner }; }, sim: dt => { window.__manual = 1; step(dt); }, draw, frame: (n, dt = .016) => { window.__manual = 1; for (let i = 0; i < n; i++) step(dt); draw(); }, do: { punch, dodge, block, turn, startBreak, setup, solo, startRound, fall, endRound, menu }, cam, get net() { return net; } };
boot().catch(e => { console.error(e); const b = $('mDuo'); b.disabled = false; b.textContent = 'Load nahi hua. Dobara try karo'; b.onclick = () => location.reload(); });
