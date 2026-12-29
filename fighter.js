// Boxer: skinned mesh from models.json, posed every frame with springs + two-bone IK.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));

const raw = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
export const dec = { u8: s => new Uint8Array(raw(s)), i8: s => new Int8Array(raw(s)), u16: s => new Uint16Array(raw(s)), i16: s => new Int16Array(raw(s)), f32: s => new Float32Array(raw(s)) };

export function partGeometry(p, nMorph = 5) {
  const g = new THREE.BufferGeometry();
  const pos = Float32Array.from(dec.i16(p.pos), v => v / 16000);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(dec.i8(p.nor), v => v / 127), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(dec.i16(p.uv), v => v / 32767), 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(dec.u8(p.si), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(dec.u8(p.sw), 4, true));
  if (p.cav) g.setAttribute('cav', new THREE.BufferAttribute(Float32Array.from(dec.i8(p.cav), v => v / 127), 1));
  g.setIndex(new THREE.BufferAttribute(dec.u16(p.idx), 1));
  if (p.mo) {
    g.morphTargetsRelative = true;
    g.morphAttributes.position = p.mo.slice(0, nMorph).map(([ix, d]) => {
      const a = new Float32Array(p.n * 3), I = dec.u16(ix), D = dec.i16(d);
      I.forEach((v, k) => { for (let c = 0; c < 3; c++) a[v * 3 + c] = D[k * 3 + c] / 16000; });
      return new THREE.BufferAttribute(a, 3);
    });
  }
  return g;
}

export function gloveGeometry(M, mirror) {
  const g = new THREE.BufferGeometry(), pos = dec.f32(M.glove.pos).slice(), nor = dec.f32(M.glove.nor).slice(), idx = dec.u16(M.glove.idx).slice();
  if (mirror) {
    for (let i = 0; i < pos.length; i += 3) { pos[i] *= -1; nor[i] *= -1; }
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  }
  const n = pos.length / 3, uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    uv[i * 2] = Math.atan2(x, z) / Math.PI; uv[i * 2 + 1] = y * 5;
    const cuff = y < .03 && y > -.085, k = cuff ? 1 : 0; col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('cuff', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

let leatherN;
function leather() {
  if (leatherN) return leatherN;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), h = new Float32Array(S * S);
  const pts = Array.from({ length: 420 }, () => [Math.random() * S, Math.random() * S]);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let a = 1e9, b = 1e9;
    for (const p of pts) { let dx = Math.abs(p[0] - i), dy = Math.abs(p[1] - j); if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy; const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    h[j * S + i] = Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) / 4);
  }
  const im = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const q = (a, b) => h[((b + S) % S) * S + (a + S) % S], k = (j * S + i) * 4;
    im.data[k] = 128 - (q(i + 1, j) - q(i - 1, j)) * 60; im.data[k + 1] = 128 + (q(i, j + 1) - q(i, j - 1)) * 60; im.data[k + 2] = 240; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); leatherN = new THREE.CanvasTexture(c); leatherN.wrapS = leatherN.wrapT = THREE.RepeatWrapping; leatherN.repeat.set(3, 2.2); return leatherN;
}
export function gloveMaterial(color) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .46, normalMap: leather(), normalScale: new THREE.Vector2(.55, .55), clearcoat: .3, clearcoatRoughness: .28 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCuff;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCuff=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCuff;').replace('#include <color_fragment>', 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.84,.8),smoothstep(.033,.031,vCuff)*smoothstep(-.088,-.086,vCuff));');
  };
  return m;
}

function shortsTexture(main, trim, word) {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = main; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.03)`; x.fillRect(Math.random() * W, 0, 3 + Math.random() * 22, H); }
  for (const u of [.25, .75]) { x.fillStyle = trim; x.fillRect(u * W - 62, 0, 124, H); x.fillStyle = main; x.fillRect(u * W - 34, 0, 10, H); x.fillRect(u * W + 24, 0, 10, H); }
  x.fillStyle = trim; x.fillRect(0, H - 40, W, 40);
  x.fillStyle = trim; x.fillRect(0, 0, W, 140); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 136, W, 7);
  for (let y = 12; y < 134; y += 13) { x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, y, W, 4); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = main; x.font = '84px Anton, Impact, sans-serif';
  for (const u of [0, 1, .5, .25, .75]) x.fillText(word, u * W, 74, 420);
  x.fillStyle = trim; x.font = '190px Anton, Impact, sans-serif'; x.save(); x.translate(W / 2, 285); x.scale(.78, 1); x.fillText('POPPU', 0, 0); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2; t.anisotropy = 8; return t;
}

THREE.Cache.enabled = true; // woven satin with creases that hang from the waistband
let foldN; function folds() {
  if (foldN) return foldN; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), h = new Float32Array(S * S), W = Array.from({ length: 46 }, () => ({ u: Math.random() * S, v: Math.random() * S, w: 5 + Math.random() * 16, l: 60 + Math.random() * 190, s: (Math.random() - .5) * .55, a: .4 + Math.random() }));
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let a = 0; for (const k of W) { let dy = Math.abs(j - k.v); if (dy > S / 2) dy = S - dy; if (dy > k.l) continue; let dx = i - k.u - (j - k.v) * k.s; dx = ((dx + S * 1.5) % S) - S / 2; if (Math.abs(dx) > k.w * 3) continue; a += k.a * Math.exp(-dx * dx / (k.w * k.w)) * (1 - dy / k.l); } h[j * S + i] = a * 5 + ((i ^ j) & 1) * .12; }
  const im = x.createImageData(S, S), q = (a, b) => h[((b + S) % S) * S + (a + S) % S]; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = (j * S + i) * 4; im.data[k] = 128 - (q(i + 1, j) - q(i - 1, j)) * 62; im.data[k + 1] = 128 + (q(i, j + 1) - q(i, j - 1)) * 62; im.data[k + 2] = 235; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); foldN = new THREE.CanvasTexture(c); foldN.wrapS = foldN.wrapT = THREE.RepeatWrapping; foldN.repeat.set(4, 1); return foldN;
}
function kacchaTexture() { // patta-patti
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#f1eee4'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W; i += 32) { x.fillStyle = '#2b5fae'; x.fillRect(i, 0, 11, H); x.fillStyle = '#c23b45'; x.fillRect(i + 19, 0, 3, H); }
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .06})`; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  x.fillStyle = '#e4dfd0'; x.fillRect(0, 0, W, 46); for (let i = 0; i < W; i += 9) { x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(i, 0, 3, 46); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 46, W, 3);
  x.font = '74px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#c4122a'; x.fillText('OOPS', W / 2, 172);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2; t.anisotropy = 8; return t;
}
const tl = new THREE.TextureLoader();
export const tex = (n, srgb = true) => { const t = tl.load('tex/' + n); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), UP = V(0, 1, 0);
const basis = (d, n, out) => { const a = d.clone().normalize(), c = V().crossVectors(a, n).normalize(), b = V().crossVectors(c, a); return out.makeBasis(a, b, c); };
const spring = (k, c) => ({ x: 0, v: 0, k, c });
const stepS = (s, dt) => { for (let n = 2, h = dt / 2; n--;) { s.v += (-s.k * s.x - s.c * s.v) * h; s.x += s.v * h; } };

const geoC = {}; const shared = new Set();
export class Fighter {
  constructor(M, data, look, scene) {
    this.scene = scene;
    this.d = data; this.look = look; this.group = new THREE.Group(); scene.add(this.group);
    const n = M.bones, J = data.joints.map(a => V(...a)); this.J = J; this.B = {};
    this.bones = n.map((name, i) => { const b = new THREE.Bone(); b.name = name; this.B[name] = b; return b; });
    this.bones.forEach((b, i) => { const p = M.parent[i]; if (p < 0) { b.position.copy(J[i]); this.group.add(b); } else { b.position.copy(J[i]).sub(J[p]); this.bones[p].add(b); } });
    this.group.updateMatrixWorld(true);
    this.skel = new THREE.Skeleton(this.bones); this.idx = Object.fromEntries(n.map((a, i) => [a, i]));
    this.S = data.height / 1.75;
    this.u = { uP: { value: V() }, uD: { value: V() }, uR: { value: .02 }, uBruise: { value: 0 }, uSweat: { value: .2 }, uBl: { value: new THREE.Vector4(...(look.cheek || [.868, .425, .868, .532])) } };
    const ripple = (m, frag) => {
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, this.u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uP,uD;uniform float uR;varying vec2 vU;' + (frag ? 'attribute float cav;varying float vC;' : ''))
          .replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvec3 dd=transformed-uP;transformed+=uD*exp(-dot(dd,dd)/uR);vU=uv;' + (frag ? 'vC=cav;' : ''));
        if (frag) s.fragmentShader = frag(s.fragmentShader);
      }; return m;
    };
    const skinN = tex('skin_n.jpg', false);
    const std = o => new THREE.MeshStandardMaterial(o);
    const hair = (map, color = 0xffffff) => std({ map: tex(map), color, alphaTest: .35, side: THREE.DoubleSide, roughness: .62 });
    const mats = {
      skin: ripple(std({ map: tex(data.id + '.jpg'), normalMap: skinN, normalScale: new THREE.Vector2(.2, .2), roughness: .5 }), f => f
        .replace('#include <common>', `#include <common>
uniform float uBruise,uSweat;uniform vec4 uBl;varying vec2 vU;varying float vC;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
float br=exp(-dot(vU-vec2(.868,.425),vU-vec2(.868,.425))*1100.)+exp(-dot(vU-vec2(.868,.532),vU-vec2(.868,.532))*1500.)*.8+exp(-dot(vU-vec2(.41,.61),vU-vec2(.41,.61))*260.)*.35;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.42,.42),clamp(br*uBruise,0.,.85));
float cv=clamp(vC,0.,1.),rd=clamp(-vC,0.,1.);diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.33,.30),cv*.95);diffuseColor.rgb*=1.+rd*.12;
diffuseColor.rgb*=.93+.14*vn(vU*38.);`)
        .replace('#include <aomap_fragment>', `float ao=1.-clamp(vC,0.,1.)*.75;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;reflectedLight.directSpecular*=ao;`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;float w1=vn(vU*26.)*.6+vn(vU*90.)*.4;float drop=smoothstep(.8,.92,vn(vU*700.));
roughnessFactor=mix(roughnessFactor+.08,.27,clamp(uSweat*(smoothstep(.35,.8,w1)*.75+drop*.6),0.,1.));`)
        .replace('#include <opaque_fragment>', `float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.5);
outgoingLight+=diffuseColor.rgb*vec3(.5,.13,.07)*fr*(.25+dot(reflectedLight.directDiffuse,vec3(.6)));
#include <opaque_fragment>`)),
      eye: std({ map: tex('eye.png'), alphaTest: .6, roughness: .08, envMapIntensity: 1.4 }),
      teeth: std({ color: look.guard, roughness: .3 }), tongue: std({ color: 0x8c2f33, roughness: .4 }),
      shorts: ripple(new THREE.MeshPhysicalMaterial({ map: shortsTexture(look.main, look.trim, look.word), side: THREE.DoubleSide, normalMap: folds(), normalScale: new THREE.Vector2(.8, .8), roughness: .42, sheen: .8, sheenRoughness: .35, sheenColor: new THREE.Color(look.main).lerp(new THREE.Color('#fff'), .4) })),
      boot: std({ color: look.boot, roughness: .45, normalMap: leather(), normalScale: new THREE.Vector2(.2, .2) }),
      shoe: std({ map: tex('shoe.jpg'), color: look.boot, roughness: .5 }),
      brow: std({ map: tex('brow.png'), color: 0x55443c, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .9 }),
      must: hair('must.png', 0x443c36), beard: hair('beard.png', 0x4a433e), hair: hair({ bunty: 'hair01.png', raja: 'hair04.png', rani: 'hairp.png', pappu: 'hair04.png' }[data.id], { bunty: 0x3a322c, raja: 0x2c2826, rani: 0x4a3830, pappu: 0xffffff }[data.id]),
      lash: std({ map: tex('lash.png'), color: 0x221814, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 1 }), top: std({ map: tex('top.jpg'), normalMap: tex('top_n.jpg', false), color: look.main, side: THREE.DoubleSide, roughness: .7 })
    };
    if (look.race) { mats.kaccha = std({ map: kacchaTexture(), side: THREE.DoubleSide, roughness: .9, normalMap: folds(), normalScale: new THREE.Vector2(.5, .5) }); mats.hands = mats.skin; }
    this.meshes = {};
    for (const [k, p] of Object.entries(data.parts)) { if (!mats[k]) continue;
      const g = (geoC[data.id] ??= {})[k] ??= partGeometry(p), m = new THREE.SkinnedMesh(g, mats[k]); m.layers.enable(0); m.frustumCulled = false; m.castShadow = !['brow', 'eye', 'teeth', 'tongue', 'lash'].includes(k); m.receiveShadow = true;
      m.bind(this.skel, new THREE.Matrix4()); m.bindMode = 'attached'; this.group.add(m); this.meshes[k] = m;
    }
    const gm = gloveMaterial(look.glove); this.gm = gm;
    this.gl = [1, -1].map(s => { const g = new THREE.Mesh(geoC['g' + s] ??= gloveGeometry(M, s < 0), gm); g.scale.setScalar(this.S * .97); g.castShadow = g.receiveShadow = true; this.group.add(g); return g; });
    if (look.race) { this.gl.forEach(g => { g.visible = false; }); this.meshes.kaccha.visible = false; this.meshes.hands.geometry.getAttribute('cav') || this.meshes.hands.geometry.setAttribute('cav', new THREE.BufferAttribute(new Float32Array(this.meshes.hands.geometry.attributes.position.count), 1)); }
    this.exprW = [0, 0, 0, 0, 0]; this.exprT = [0, 0, 0, 0]; this.blink = 2; this.mats = mats;
    // bind frames for IK
    const I = this.idx, j = a => J[I[a]], bf = (a, b, c, n) => { const d1 = j(b).clone().sub(j(a)), d2 = j(c).clone().sub(j(b)); const nn = n || V().crossVectors(d1, d2).normalize(); return { l1: d1.length(), l2: d2.length(), i1: basis(d1, nn, new THREE.Matrix4()).clone().invert(), i2: basis(d2, nn, new THREE.Matrix4()).clone().invert() }; };
    this.ik = { aL: bf('upperarm01.L', 'lowerarm01.L', 'wrist.L'), aR: bf('upperarm01.R', 'lowerarm01.R', 'wrist.R'), lL: bf('upperleg01.L', 'lowerleg01.L', 'foot.L', V(1, 0, 0)), lR: bf('upperleg01.R', 'lowerleg01.R', 'foot.R', V(1, 0, 0)) };
    this.footH = j('foot.L').y; this.hipH = J[0].y;
    this.sp = { hy: spring(170, 13), hp: spring(170, 13), hr: spring(170, 13), by: spring(120, 11), bp: spring(120, 11), px: spring(70, 10), pz: spring(70, 10), hipz: spring(210, 12), hop: spring(160, 13) };
    this.imp = { t: 9, a: 0, d: V() };
    this.reset();
  }
  dispose() { this.scene.remove(this.group); const keep = [leatherN, foldN]; for (const m of [...Object.values(this.mats), this.gm]) { for (const k of ['map', 'normalMap']) if (m[k] && !keep.includes(m[k])) m[k].dispose(); m.dispose(); } this.skel.dispose(); }
  reset() {
    this.pos = V(0, 0, 0); this.yaw = 0; this.yawT = 0; this.crouch = .07; this.fall = 0; this.lean = 0; this.leanT = 0; this.twist = 0; this.twistT = 0; this.headDown = .1; this.fallSide = 1;
    this.h = [V(.13, 1.45, .33), V(-.13, 1.42, .27)]; this.hT = this.h.map(a => a.clone()); this.hR = [12, 12]; this.fist = [0, 0]; this.worldT = [null, null]; this.worldK = [0, 0]; this.crouchT = .07; this.air = 0; this.sleep = 0; this.pos.y = 0; this.run = 0; this.ph = 0; this.tuck = 0; this.reach = 0; this.butt = 0; this.wild = 0;
    this.feet = null; this.t = Math.random() * 9; this.sway = 1; this.lookCam = 1; for (const k in this.sp) this.sp[k].x = this.sp[k].v = 0;
  }
  impact(point, dir, amp, r = .02) { this.u.uP.value.copy(point); this.u.uR.value = r; this.imp.t = 0; this.imp.a = amp; this.imp.d.copy(dir); }
  worldPos(name, out = V()) { return out.setFromMatrixPosition(this.B[name].matrixWorld); }
  setWorldQ(b, q) { b.parent.getWorldQuaternion(_q2).invert(); b.quaternion.copy(_q2.multiply(q)); b.updateWorldMatrix(false, false); }
  limb(f, up, lo, target, pole) {
    const A = this.worldPos(up), D = target.clone().sub(A); let L = clamp(D.length(), Math.abs(f.l1 - f.l2) + .02, f.l1 + f.l2 - .003); D.normalize();
    const ca = clamp((f.l1 * f.l1 + L * L - f.l2 * f.l2) / (2 * f.l1 * L), -1, 1), P = pole.clone().addScaledVector(D, -pole.dot(D)).normalize();
    const E = A.clone().addScaledVector(D, ca * f.l1).addScaledVector(P, Math.sqrt(1 - ca * ca) * f.l1), T = A.clone().addScaledVector(D, L), d1 = E.clone().sub(A), d2 = T.clone().sub(E), n = V().crossVectors(d1, d2).normalize();
    this.B[up].updateWorldMatrix(true, false);
    basis(d1, n, _m).multiply(f.i1); this.setWorldQ(this.B[up], _q.setFromRotationMatrix(_m)); this.B[lo].updateWorldMatrix(false, false);
    basis(d2, n, _m).multiply(f.i2); this.setWorldQ(this.B[lo], _q.setFromRotationMatrix(_m)); return { E, T, d2: d2.normalize() };
  }
  update(dt, cam) {
    this.t += dt; const t = this.t, S = this.S, sp = this.sp, B = this.B; for (const k in sp) stepS(sp[k], dt);
    this.yaw = damp(this.yaw, this.yawT, this.yawRate || 9, dt); this.lean = damp(this.lean, this.leanT, 8, dt); this.crouch = damp(this.crouch, this.crouchT, 13, dt); this.twist = damp(this.twist, this.twistT, this.twistRate || 12, dt);
    const im = this.imp; im.t += dt; this.u.uD.value.copy(im.d).multiplyScalar(im.t < 1 ? im.a * Math.exp(-im.t * 8) * Math.cos(im.t * 38) : 0);
    const f = this.fall, up = 1 - f, bob = this.sway * up, Y = new THREE.Quaternion().setFromAxisAngle(UP, this.yaw);
    const toW = v => v.clone().applyQuaternion(Y).add(this.pos);
    // pelvis
    const bounce = Math.abs(Math.sin(t * 3.4)) * .022 * bob, fz = f * f * (3 - 2 * f), knee = Math.sin(Math.min(f * 1.6, 1) * Math.PI * .5);
    const p = V(Math.sin(t * 1.7) * .035 * bob + sp.px.x, (this.hipH - this.crouch * S - .015 + bounce + sp.hop.x + (this.run ? Math.abs(Math.sin(this.ph)) * .07 * this.run - .05 : 0)) * (1 - knee) + .125 * knee, sp.pz.x + sp.hipz.x - fz * .42);
    B.root.position.copy(toW(p));
    const E = new THREE.Euler();
    B.root.quaternion.copy(Y).multiply(_q.setFromEuler(E.set(this.lean * .45 - fz * 1.5 - sp.hipz.x * 1.6 + sp.bp.x * .25, this.twist * .35 + sp.by.x * .3 - .28 * up * this.sway, fz * .16 * this.fallSide, 'YXZ')));
    const br = Math.sin(t * 2.6) * .012;
    B.spine04.quaternion.setFromEuler(E.set(this.lean * .4 + sp.bp.x * .45 + .05 * up + sp.hipz.x * 1.1, this.twist * .3 + sp.by.x * .35, Math.sin(t * 1.7) * .03 * bob));
    B.spine02.quaternion.setFromEuler(E.set(this.lean * .35 + sp.bp.x * .4 + .1 * up + br, this.twist * .5 + sp.by.x * .4 + .1 * up * this.sway, sp.hr.x * .1));
    // head: mostly keeps eyes on the camera
    this.group.updateMatrixWorld(true);
    B.neck01.quaternion.setFromEuler(E.set(sp.hp.x * .4 + this.headDown * .4, sp.hy.x * .35, sp.hr.x * .3)); B.neck01.updateWorldMatrix(false, false);
    B.neck01.getWorldQuaternion(_q2).invert(); const hp = this.worldPos('head'), dl = cam.position.clone().sub(hp).applyQuaternion(_q2), ly = clamp(Math.atan2(dl.x, dl.z), -.9, .9) * this.lookCam * up, lp = clamp(-Math.atan2(dl.y - .06, Math.hypot(dl.x, dl.z)), -.6, .6) * this.lookCam * up;
    B.head.quaternion.setFromEuler(E.set(lp + sp.hp.x + this.headDown * .3 + f * .25, ly + sp.hy.x, sp.hr.x + Math.sin(t * 1.3) * .03 * up + f * .3 * this.fallSide, 'YXZ'));
    // legs with planted feet that step when the body moves away
    const des = [V(.13, 0, .17), V(-.17, 0, -.17)].map((v, i) => { v.multiplyScalar(S); if (f > 0) { v.lerp(V(i ? -.24 : .2, 0, .42 + i * .1), knee); } return toW(v.add(V(sp.px.x * .6, 0, sp.pz.x * .7))); });
    if (!this.feet) this.feet = des.map(d => ({ p: d.clone(), a: d.clone(), b: d.clone(), t: 1, y: this.yaw, ya: this.yaw }));
    this.stepped = 0;
    if (this.run) [0, 1].forEach(i => { // running cycle
      const s = i ? 'R' : 'L', a = this.ph + i * Math.PI, st = .46 * this.run * S, k = this.tuck, z = Math.cos(a) * st * (1 - k) + (i ? -.18 : .3) * k, lift = (Math.max(0, -Math.sin(a)) * .34 + Math.max(0, -Math.cos(a)) * .16) * this.run * (1 - k) + (.42 + i * .1) * k, T = toW(V((i ? -.1 : .1) * S, 0, z - .02)); T.y = this.pos.y + this.footH + lift * S;
      const fw = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.limb(this.ik['l' + s], 'upperleg01.' + s, 'lowerleg01.' + s, T, V(fw.x, .35, fw.z)); _q.setFromAxisAngle(UP, this.yaw).multiply(_q2.setFromAxisAngle(V(1, 0, 0), Math.max(0, -Math.cos(a)) * 1.0 * this.run * (1 - k) - Math.max(0, Math.cos(a)) * .3 * this.run + k * .3)); this.setWorldQ(B['foot.' + s], _q.clone()); const F = this.feet[i]; F.p.copy(T); F.t = 1; F.y = this.yaw;
    }); else this.feet.forEach((F, i) => {
      const o = this.feet[1 - i], dy = Math.abs(this.yaw - F.y);
      if (F.t >= 1 && o.t > .55 && (F.p.distanceTo(des[i]) > .075 || dy > .5)) { F.a.copy(F.p); F.t = 0; F.ya = F.y; }
      if (F.t < 1) { F.t = Math.min(1, F.t + dt * 6.5); const k = F.t * F.t * (3 - 2 * F.t); F.p.lerpVectors(F.a, des[i], k); F.lift = Math.sin(F.t * Math.PI) * .06; F.y = lerp(F.ya, this.yaw, k); if (F.t >= 1) this.stepped = 1; } else F.lift = 0;
      if (this.air > .01) { F.p.copy(des[i]); F.p.y = 0; F.y = this.yaw; }
      const s = i ? 'R' : 'L', heel = (i ? .05 : .015) * up * this.sway + Math.max(0, sp.hop.x) * .8, T = F.p.clone(); T.y = this.footH + F.lift + heel + knee * .02 + this.air; if (this.air > .01) { const k = Math.min(1, this.air * 3), a = Math.sin(t * 2.2 + i * 2.4); T.y += (a * .13 + .12) * k; T.addScaledVector(V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), (a * .16 - .16) * k); }
      const fy = F.y + (i ? -.55 : .1) * up, fw = V(Math.sin(fy), .0, Math.cos(fy)), r = this.limb(this.ik['l' + s], 'upperleg01.' + s, 'lowerleg01.' + s, T, V(fw.x + (i ? -.15 : .15), .25 + knee * 1.2, fw.z));
      _q.setFromAxisAngle(UP, fy + (i ? .13 : -.13)).multiply(_q2.setFromAxisAngle(V(1, 0, 0), heel * 5 - knee * .75)); this.setWorldQ(B['foot.' + s], _q.clone());
    });
    // arms
    ['L', 'R'].forEach((s, i) => {
      const sd = i ? -1 : 1; this.h[i].lerp(this.hT[i], 1 - Math.exp(-this.hR[i] * dt)); const v = this.h[i].clone().multiplyScalar(S);
      v.y -= (this.crouch * .6 - bounce) * up; v.x += Math.sin(t * 3.4 + i) * .008 * bob; v.y += Math.sin(t * 3.9 + i * 2) * .008 * bob;
      v.x += sp.px.x + sp.hy.x * .05; v.z += sp.pz.x + this.lean * .12; let w = toW(v); if (this.worldT[i] && this.worldK[i] > 0) w.lerp(this.worldT[i], this.worldK[i]); if (f > 0) { const q = toW(this.sleep ? V(sd * .13, .36, -.62) : V(sd * .55, .12, -.75 - i * .2)); w.lerp(q, knee); w.y = Math.max(w.y, .1); }
      if (this.run) { const a2 = this.ph + (i ? 0 : Math.PI), c = Math.cos(a2), n = V(sd * (.27 - .05 * Math.max(0, c)), 1.12 + .13 * c, .1 + .33 * c), wv = this.wild; if (wv) n.lerp(V(sd * (.42 + .1 * Math.sin(t * 19 + i)), 1.72 + .16 * Math.sin(t * 23 + i * 2), .1), wv); if (this.butt) n.lerp(V(sd * .13, .97, -.2 + .05 * Math.sin(t * 30 + i * 3)), this.butt); if (this.reach) n.lerp(V(sd * .14, 1.0, .62), this.reach); n.multiplyScalar(S); n.y += Math.abs(Math.sin(this.ph)) * .05; w = toW(n); }
      const pole = this.run ? V(sd * (.45 + this.butt), -.35 + this.wild, -1).applyQuaternion(Y) : V(sd * (.55 + this.fist[i] * .5), -1 + this.fist[i] * .5, -.25).applyQuaternion(Y); if (f > .4) pole.set(sd, .1, .3);
      const r = this.limb(this.ik['a' + s], 'upperarm01.' + s, 'lowerarm01.' + s, w, pole), G = this.gl[i];
      const back = V(sd * (1 - this.fist[i]), this.fist[i] * 1.1 + .05, .25).applyQuaternion(Y), y = r.d2, z = back.addScaledVector(y, -back.dot(y)).normalize(), x = V().crossVectors(y, z);
      _m.makeBasis(x, y, z); G.quaternion.setFromRotationMatrix(_m); G.position.copy(r.T).addScaledVector(y, .012);
    });
    // expression
    for (let i = 0; i < 4; i++) this.exprW[i] = damp(this.exprW[i], this.exprT[i], 16, dt);
    this.blink -= dt; if (this.blink < -.16) this.blink = 1.2 + Math.random() * 3.6; const bl = this.blink < 0 ? Math.sin(-this.blink / .16 * Math.PI) : 0;
    for (const k in this.meshes) { const m = this.meshes[k].morphTargetInfluences; if (m) { for (let i = 0; i < 4; i++) m[i] = this.exprW[i]; m[4] = Math.max(0, bl - this.exprW[1]) * (1 - this.exprW[0] * .4); } }
    this.group.updateMatrixWorld(true);
  }
  face(a = 0, p = 0, s = 0, g = 0) { this.exprT = [a, p, s, g]; }
  // punch zones in world space
  zones() {
    const h = this.worldPos('head'), c = this.worldPos('spine02'), b = this.worldPos('spine04'), r = this.worldPos('root'), F = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), k = this.S, bulk = this.look.bulk || 0;
    return { head: { p: h.clone().add(V(0, .075, 0)).addScaledVector(F, .03), r: .125 * k }, chest: { p: c.clone().add(V(0, .12, 0)), r: .17 + bulk }, belly: { p: b.clone().add(V(0, .03, 0)).addScaledVector(F, .02), r: .155 + bulk }, poppu: { p: r.clone().addScaledVector(F, -.07).add(V(0, -.03, 0)), r: .15 + bulk * .8 } };
  }
}
