// The ring, the lights, the stands and the people in them.
import * as THREE from 'three';
import { dec } from './fighter.js';
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const R = 3.05;

export function envMap(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0a0c12);
  const box = (x, y, z, w, h, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(0, 6, 1.5, 4, 2.4, '#fff3df', 11); box(-5, 4, -3, 2, 1.2, '#8fb8ff', 13); box(5, 4, -3, 2, 1.2, '#ff9b8a', 10); box(0, 3, 7, 5, .8, '#ffe8cc', 3); box(0, -4, 0, 9, 9, '#8a8578', .35); for (let i = 0; i < 9; i++) box(Math.cos(i) * 8, 1 + (i % 3), Math.sin(i) * 8, .5, .3, '#fff', 5);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

export function buildArena(scene, M, low) {
  const bgL = o => { o.layers.set(1); return o; };
  const A = { u: { uT: { value: 0 }, uEx: { value: .2 } }, screens: [] }, G = new THREE.Group(); scene.add(G);
  const std = o => new THREE.MeshStandardMaterial(o), add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); G.add(o); return o; };
  // canvas floor
  const floor = cv(2048, 2048, (x, w, h) => {
    x.fillStyle = '#a3a19a'; x.fillRect(0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const px = i / 4 % w, py = i / 4 / w | 0, n = ((px ^ py) & 1 ? 5 : -5) + Math.random() * 14 - 7; d[i] += n; d[i + 1] += n; d[i + 2] += n; } x.putImageData(im, 0, 0);
    x.save(); x.translate(w / 2, h / 2); x.strokeStyle = '#a5162a'; x.lineWidth = 26; x.beginPath(); x.arc(0, 0, 560, 0, 7); x.stroke(); x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 525, 0, 7); x.stroke();
    x.fillStyle = '#a5162a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '330px Anton, Impact, sans-serif'; x.fillText('POPPU', 0, 10); x.font = '74px Anton, Impact, sans-serif'; x.fillStyle = '#23345f'; x.fillText('BOXING CHAMPIONSHIP', 0, 235); x.fillText('DESI HEAVYWEIGHT TITLE', 0, -225); x.restore();
    for (const [a, b, c] of [[170, 170, '#a5162a'], [w - 170, h - 170, '#23345f']]) { x.fillStyle = c; x.beginPath(); x.moveTo(a < w / 2 ? 0 : w, b < h / 2 ? 0 : h); x.lineTo(a < w / 2 ? 420 : w - 420, b < h / 2 ? 0 : h); x.lineTo(a < w / 2 ? 0 : w, b < h / 2 ? 420 : h - 420); x.fill(); }
    for (let i = 0; i < 130; i++) { x.fillStyle = `rgba(${Math.random() < .12 ? '110,30,25' : '60,55,48'},${.02 + Math.random() * .06})`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 8 + Math.random() * 90, 5 + Math.random() * 40, Math.random() * 3, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(40,36,30,.1)'; for (let i = 0; i < 90; i++) { x.lineWidth = 1 + Math.random() * 4; x.beginPath(); const a = Math.random() * w, b = Math.random() * h; x.moveTo(a, b); x.quadraticCurveTo(a + Math.random() * 80, b + Math.random() * 80 - 40, a + Math.random() * 160 - 80, b + Math.random() * 60); x.stroke(); }
  });
  const fl = add(new THREE.PlaneGeometry(R * 2 + 1.1, R * 2 + 1.1), std({ map: floor, roughness: .88 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
  const ap = cv(1024, 160, (x, w, h) => { x.fillStyle = '#8f1023'; x.fillRect(0, 0, w, h); x.fillStyle = '#ece7dc'; x.fillRect(0, 0, w, 12); x.font = '92px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POPPU', w * .25, h / 2 + 8); x.fillText('DHISHOOM', w * .75, h / 2 + 8); });
  const E = R + .55; for (let i = 0; i < 4; i++) { const p = add(new THREE.PlaneGeometry(E * 2, 1.05), std({ map: ap, roughness: .7, side: 2 }), Math.sin(i * Math.PI / 2) * E, -.525, Math.cos(i * Math.PI / 2) * E); p.rotation.y = i * Math.PI / 2; }
  // posts, pads, ropes
  const steel = std({ color: 0x9aa0a8, metalness: .9, roughness: .3 }), rc = ['#e9e6de', '#b3142a', '#e9e6de', '#1f3f93'].map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .4, clearcoat: .4 })), hs = [.42, .76, 1.1, 1.44];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const c = sx * sz > 0 ? '#1f3f93' : '#b3142a'; add(new THREE.CylinderGeometry(.055, .055, 2.7, 16), steel, sx * (R + .2), .35, sz * (R + .2)).castShadow = true;
    const pad = add(new THREE.CapsuleGeometry(.11, 1.1, 6, 14), new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .3 }), sx * (R + .02), .94, sz * (R + .02)); pad.scale.set(1, 1, 1);
  }
  hs.forEach((y, k) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, pts = []; for (let j = 0; j <= 12; j++) { const t = j / 12 * 2 - 1; pts.push(new THREE.Vector3(t * R, y - (1 - t * t) * .035, R)); } const m = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .021, 8), rc[k]); m.rotation.y = a; if (i === 2) m.castShadow = true; } });
  // stands (layer 1: drawn small and soft, like a real lens would)
  bgL(add(new THREE.CircleGeometry(30, 40), std({ color: 0x14151a, roughness: .9 }), 0, -1.1, 0)).rotation.x = -Math.PI / 2;
  const tierM = std({ color: 0x1b1d25, roughness: .9 });
  for (let r = 0; r < 7; r++) { const m = add(new THREE.CylinderGeometry(6.6 + r * 1.15 + 1.15, 6.6 + r * 1.15 + 1.15, .02, 48, 1, false), tierM, 0, -1.1 + r * .42 - .42 * 0, 0); const h = new THREE.RingGeometry(6.6 + r * 1.15, 6.6 + r * 1.15 + 1.16, 56); m.geometry = h; m.rotation.x = -Math.PI / 2; m.position.y = -1.08 + r * .42; bgL(m); const v = bgL(add(new THREE.CylinderGeometry(6.6 + r * 1.15, 6.6 + r * 1.15, .42, 56, 1, true), std({ color: 0x23252f, roughness: .8, side: THREE.BackSide }), 0, -1.29 + r * .42, 0)); v.position.y = -1.29 + r * .42; }
  // crowd
  const skin = ['#8a5a3c', '#a06a48', '#6e4630', '#b98460', '#c79a78'], cloth = ['#c23b32', '#e6e1d6', '#28488e', '#d99a2b', '#3e7c5a', '#8d3f7c', '#2b2f38', '#e07b39', '#6d8fc4', '#efc9b0'];
  const spots = []; for (let r = 0; r < 7; r++) { const rad = 7.15 + r * 1.15, n = Math.floor(rad * (low ? 4.6 : 7.2)); for (let i = 0; i < n; i++) { const a = (i + (r % 2) * .5 + Math.random() * .3) / n * Math.PI * 2, back = Math.cos(a) < .45; if (!back && Math.random() < .6) continue; if (Math.random() < .07) continue; spots.push([Math.sin(a) * rad, -1.08 + r * .42, Math.cos(a) * rad, a + Math.PI]); } }
  const crowdMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  crowdMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, A.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part;attribute vec4 rnd;attribute vec3 iSkin,iShirt;uniform float uT,uEx;varying vec3 vK;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float hh=smoothstep(.8,1.5,position.y);float s1=sin(uT*(3.+rnd.y*4.)+rnd.x*40.);
transformed.y+=max(0.,s1)*(.03+uEx*.16*rnd.z);transformed.x+=sin(uT*(1.5+rnd.w*2.)+rnd.x*20.)*hh*(.03+uEx*.09);transformed.z+=cos(uT*2.+rnd.y*30.)*hh*.03;
vK=part<.5?iSkin:part<1.5?iShirt:part<2.5?vec3(.05,.055,.075):vec3(.014,.012,.011);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <color_fragment>', 'diffuseColor.rgb=vK;');
  };
  ['crowdU', 'crowdD'].forEach((k, w) => {
    const L = spots.filter((_, i) => (i * 7 % 10 < 4) === !w), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dec.f32(M[k].pos), 3)); g.setIndex(new THREE.BufferAttribute(dec.u16(M[k].idx), 1)); g.setAttribute('part', new THREE.BufferAttribute(Float32Array.from(dec.u8(M[k].c)), 1)); g.computeVertexNormals();
    const rn = new Float32Array(L.length * 4).map(() => Math.random()), a = new Float32Array(L.length * 3), b = new Float32Array(L.length * 3), im = new THREE.InstancedMesh(g, crowdMat, L.length), o = new THREE.Object3D(), c = new THREE.Color();
    L.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.y = s[3] + Math.random() * .4 - .2; o.scale.setScalar(.92 + Math.random() * .14); o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.set(skin[Math.random() * skin.length | 0]).toArray(a, i * 3); c.set(cloth[Math.random() * cloth.length | 0]).toArray(b, i * 3); });
    g.setAttribute('rnd', new THREE.InstancedBufferAttribute(rn, 4)); g.setAttribute('iSkin', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('iShirt', new THREE.InstancedBufferAttribute(b, 3)); im.frustumCulled = false; G.add(bgL(im));
  });
  // LED ribbon and big screen
  const led = cv(2048, 64, (x, w, h) => { x.fillStyle = '#12060a'; x.fillRect(0, 0, w, h); x.font = '46px Anton, Impact, sans-serif'; x.textBaseline = 'middle'; const T = ['POPPU', 'DHISHOOM', 'MAARO', 'POPPU x4']; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ff4a5d' : '#fff1e0'; x.fillText(T[i % 4], i * 256 + 24, h / 2 + 3); } });
  led.wrapS = THREE.RepeatWrapping; led.repeat.x = 3; const lm = add(new THREE.CylinderGeometry(14.7, 14.7, .8, 64, 1, true), new THREE.MeshBasicMaterial({ map: led, side: THREE.BackSide, color: 0xb0b0b0 }), 0, 4.35, 0); A.led = led; led.repeat.x = -3; bgL(lm);
  bgL(add(new THREE.CylinderGeometry(15, 15, 9, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x07080d, side: THREE.BackSide }), 0, 3, 0));
  // truss with lamps and beams
  const tr = std({ color: 0x3a3d45, metalness: .8, roughness: .45 }); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(8, .1, .1), tr, 0, 5.2, s * 2.6); add(new THREE.BoxGeometry(8, .1, .1), tr, 0, 5.55, s * 2.6); add(new THREE.BoxGeometry(.1, .1, 5.2), tr, s * 3.4, 5.2, 0); }
  const beamT = cv(32, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const lampG = new THREE.CircleGeometry(.17, 20), cone = new THREE.ConeGeometry(1.15, 5.2, 24, 1, true); cone.translate(0, -2.6, 0);
  A.beams = []; for (let i = 0; i < 8; i++) { const x = -3 + (i % 4) * 2, z = i < 4 ? -2.6 : 2.6, col = i % 4 === 0 ? '#86b1ff' : i % 4 === 3 ? '#ff8d86' : '#fff0d6', L = add(lampG, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(5), side: 2 }), x, 5.08, z); L.lookAt(0, .5, 0); const b = add(cone, new THREE.MeshBasicMaterial({ map: beamT, color: col, transparent: true, opacity: i < 4 ? .03 : .012, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, fog: false }), x, 5.05, z); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-x * .6, -5, -z * .75).normalize()); A.beams.push(b); }
  // camera flashes
  const fc = 26, fg = new THREE.BufferGeometry(), fp = new Float32Array(fc * 3), fa = new Float32Array(fc); for (let i = 0; i < fc; i++) { const s = spots[Math.random() * spots.length | 0]; fp.set([s[0], s[1] + 1.55, s[2]], i * 3); } fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('a', new THREE.BufferAttribute(fa, 1));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float a;varying float v;void main(){v=a;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=a*900./-p.z;}', fragmentShader: 'varying float v;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float s=exp(-d*d*60.)+exp(-abs(q.x)*60.)*exp(-abs(q.y)*7.)*.6+exp(-abs(q.y)*60.)*exp(-abs(q.x)*7.)*.6;gl_FragColor=vec4(vec3(1.,.97,.92)*s*v*2.,1.);}' });
  const pts = new THREE.Points(fg, fm); pts.frustumCulled = false; G.add(bgL(pts));
  // lights
  const key = new THREE.SpotLight('#ffeeda', 46, 14, .62, .55, 1.6); key.position.set(1.5, 5.1, 3.0); key.target.position.set(0, .7, -.1); key.castShadow = true; key.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .018; key.shadow.camera.near = 2; key.shadow.camera.far = 9; key.shadow.radius = 4; scene.add(key, key.target);
  const rim = (c, i, x, z) => { const l = new THREE.SpotLight(c, i, 14, .6, .6, 1.6); l.position.set(x, 4.2, z); l.target.position.set(0, 1.1, 0); scene.add(l, l.target); return l; };
  A.rims = [rim('#7fa8ff', 48, -3, -3), rim('#ff8a70', 38, 3.2, -2.8)]; A.key = key;
  const top = new THREE.SpotLight('#ffffff', 17, 12, 1.0, .8, 1.5); top.position.set(0, 5.6, -.6); top.target.position.set(0, 0, -.6); scene.add(top, top.target);
  const fill = new THREE.SpotLight('#ffe6cf', 9, 7, .5, .8, 1.4); fill.position.set(-.9, 1.9, 3.4); fill.target.position.set(0, 1.1, 0); scene.add(fill, fill.target);
  scene.add(new THREE.HemisphereLight('#8899bb', '#6b5a48', .3)); const cl = new THREE.DirectionalLight('#a9b4dc', 1.0); cl.position.set(0, 4, 8); scene.add(cl);
  scene.fog = new THREE.FogExp2('#0c0d15', .034);
  scene.traverse(o => { if (o.isLight) o.layers.enableAll(); });
  A.update = (dt, t, ex) => {
    A.u.uT.value = t; A.u.uEx.value += (ex - A.u.uEx.value) * Math.min(1, dt * 4); led.offset.x = t * .03;
    for (let i = 0; i < fc; i++) { fa[i] = Math.max(0, fa[i] - dt * 9); if (Math.random() < dt * (.05 + ex * 1.6)) { fa[i] = .6 + Math.random() * .4; if (Math.random() < .5) { const s = spots[Math.random() * spots.length | 0]; fp.set([s[0], s[1] + 1.55, s[2]], i * 3); fg.attributes.position.needsUpdate = true; } } } fg.attributes.a.needsUpdate = true;
  };
  return A;
}

// sweat, spit and dust
export class Drops {
  constructor(scene, n = 260) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.l = new Float32Array(n * 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('l', new THREE.BufferAttribute(this.l, 2)); this.g = g;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec2 l;uniform float h;varying vec2 v;void main(){v=l;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float s=l.y>.5?.10*(1.6-l.x):.0085;gl_PointSize=l.x>0.?s*h/-p.z:0.;}', fragmentShader: 'varying vec2 v;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;if(v.y>.5)gl_FragColor=vec4(.85,.8,.72,(1.-d*2.)*.16*v.x);else{float s=smoothstep(.22,.0,length(q-vec2(-.12,-.14)));gl_FragColor=vec4(mix(vec3(.62,.68,.75),vec3(1.6),s),smoothstep(.5,.3,d)*(.3+s)*min(1.,v.x*3.));}}' });
    this.m = m; const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o);
  }
  burst(p, dir, n, sp = 2.4, dust = 0) { for (; n--;) { const k = this.i = (this.i + 1) % this.n; this.p.set([p.x + (Math.random() - .5) * .08, p.y + (Math.random() - .5) * .08, p.z + (Math.random() - .5) * .08], k * 3); const s = sp * (.25 + Math.random()); this.v.set([dir.x * s + (Math.random() - .5) * sp * .8, dir.y * s + Math.random() * sp * .5, dir.z * s + (Math.random() - .5) * sp * .8], k * 3); this.l[k * 2] = 1; this.l[k * 2 + 1] = dust; } }
  update(dt) { for (let k = 0; k < this.n; k++) if (this.l[k * 2] > 0) { const d = this.l[k * 2 + 1]; this.l[k * 2] -= dt * (d ? 1.3 : 1.1); this.v[k * 3 + 1] -= dt * (d ? .3 : 7); for (let c = 0; c < 3; c++) { if (d) this.v[k * 3 + c] *= Math.exp(-dt * 3); this.p[k * 3 + c] += this.v[k * 3 + c] * dt; } if (this.p[k * 3 + 1] < .005) this.l[k * 2] = d ? this.l[k * 2] : 0; } this.g.attributes.position.needsUpdate = this.g.attributes.l.needsUpdate = true; }
}
