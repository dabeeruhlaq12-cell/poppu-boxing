// The breaks nobody asked for: flowers, floating and a nap under one blanket.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const KINDS = ['phool', 'udna', 'kambal'];
export const LINES = { phool: ['Ek minute...', 'Tumhare liye laya tha'], udna: ['Arre?', 'Gravity chhutti par hai'], kambal: ['Thak gaye yaar', 'Kambal aa gaya. Shhh...'] };
export const SONG = { phool: 'romance', udna: 'float', kambal: 'lullaby' };
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export class Silly {
  constructor(scene) {
    this.scene = scene; const g = new THREE.PlaneGeometry(.05, .036, 3, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 14 - p.getY(i) ** 2 * 10);
    g.computeVertexNormals(); const n = this.n = 420; this.pet = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7 }), n); this.pet.frustumCulled = false; this.pet.castShadow = false; this.pet.visible = false; scene.add(this.pet);
    const cs = ['#d81e3f', '#f2547d', '#ffb3c7', '#f79a1c', '#ffc93c'].map(c => new THREE.Color(c)); this.P = Array.from({ length: n }, (_, i) => { this.pet.setColorAt(i, cs[i % 5]); return { x: (Math.random() - .5) * 4.6, z: (Math.random() - .5) * 3.4, y: 2.4 + Math.random() * 6, r: Math.random() * 6, s: .55 + Math.random() * .5, k: 1 + Math.random() * 2 }; }); this.o = new THREE.Object3D();
    this.bq = [0, 1].map(() => { // a little bouquet each
      const G = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: '#2f6b34', roughness: .7 }), hd = new THREE.SphereGeometry(.03, 10, 8), pt = new THREE.SphereGeometry(.026, 8, 6); pt.scale(1, .38, .75);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9) * .1, c = cs[i % 5], h = .26 - r * .5, s = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, h, 5), st); s.position.set(r * .5 * Math.cos(a), h / 2, r * .5 * Math.sin(a)); s.rotation.set(Math.sin(a) * r * 2, 0, -Math.cos(a) * r * 2); G.add(s); const f = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: .6 }); for (let k = 0; k < 7; k++) { const q = new THREE.Mesh(pt, m); q.position.set(Math.cos(k * .9) * .026, .004, Math.sin(k * .9) * .026); q.rotation.y = -k * .9; q.rotation.z = .5; f.add(q); } const e = new THREE.Mesh(hd, new THREE.MeshStandardMaterial({ color: '#ffd76a' })); e.scale.setScalar(.45); e.position.y = .012; f.add(e); f.position.set(r * Math.cos(a), h, r * Math.sin(a)); f.rotation.set(Math.sin(a) * r * 5, 0, -Math.cos(a) * r * 5); G.add(f); }
      const wr = new THREE.Mesh(new THREE.ConeGeometry(.095, .17, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#efe4d0', side: 2, roughness: .8 })); wr.rotation.x = Math.PI; wr.position.y = .1; G.add(wr); G.traverse(o => { o.castShadow = o.isMesh; }); G.visible = false; scene.add(G); return G;
    });
    const bt = tex(1024, 640, (x, w, h) => { x.fillStyle = '#7c1430'; x.fillRect(0, 0, w, h); for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { const a = i * 128 + 64 + (j % 2) * 64, b = j * 128 + 64; for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#f0a53a' : '#f6d9b0'; x.beginPath(); x.ellipse(a + Math.cos(k * 1.047) * 20, b + Math.sin(k * 1.047) * 20, 18, 10, k * 1.047, 0, 7); x.fill(); } x.fillStyle = '#2c7a6b'; x.beginPath(); x.arc(a, b, 10, 0, 7); x.fill(); } x.strokeStyle = '#f0a53a'; x.lineWidth = 18; x.strokeRect(22, 22, w - 44, h - 44); x.lineWidth = 5; x.strokeRect(46, 46, w - 92, h - 92); for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.07)`; x.fillRect(Math.random() * w, Math.random() * h, 3, 1.5); } });
    this.bl = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.5, 66, 60), new THREE.MeshPhysicalMaterial({ map: bt, side: THREE.DoubleSide, roughness: .95, sheen: 1, sheenRoughness: .6, sheenColor: new THREE.Color('#ffb0a0') })); this.bl.castShadow = this.bl.receiveShadow = true; this.bl.frustumCulled = false; this.bl.visible = false; scene.add(this.bl); this.b0 = this.bl.geometry.attributes.position.array.slice();
    const pg = new THREE.SphereGeometry(1, 28, 18), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const f = v => Math.sign(v) * Math.pow(Math.abs(v), .55); pp.setXYZ(i, f(pp.getX(i)) * .19, pp.getY(i) * .075, f(pp.getZ(i)) * .3); } pg.computeVertexNormals(); this.pil = [-1, 1].map(s => { const m = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: s < 0 ? '#f3dfe0' : '#dfe6f5', roughness: .95 })); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return m; });
    this.k = null;
  }
  start(k) { this.k = k; this.t = 0; for (const p of this.P) p.y = 2.4 + Math.random() * 6; }
  stop() { this.k = null; this.bl.visible = this.pet.visible = false; for (const m of [...this.bq, ...this.pil]) m.visible = false; }
  // pose both boxers; u goes 0..1 in and back out at the end
  pose(fs, t, D) {
    const k = this.k, u = ease(t / .9) * ease((D - t) / .45);
    fs.forEach((F, i) => {
      const s = i ? 1 : -1, yb = -s * Math.PI / 2; F.twistT = 0; F.leanT = 0; F.crouchT = .05; F.headDown = .05; F.fist = [0, 0]; F.worldK = [0, 0]; F.hR = [7, 7]; F.yawT = yb; F.lookCam = 1;
      if (k === 'phool') { F.face(0, 0, 0, 1); F.pos.x = s * (.5 + .08 * u); F.hT[i ? 0 : 1].set(i ? .05 : -.05, 1.22 + Math.sin(t * 2) * .02, .5); F.hT[i ? 1 : 0].set(i ? -.2 : .2, 1.05, .2); F.sp.hr.x = Math.sin(t * 1.6 + i) * .14 * u; const b = this.bq[i], G = F.gl[i ? 0 : 1]; b.visible = t > .35 && t < D - .25; b.position.copy(G.position).add(V(-s * .12, .1, 0)); b.rotation.set(0, 0, s * .35); b.scale.setScalar(ease((t - .3) * 3) * 1.15); }
      if (k === 'udna') { F.air = u * (.62 + .1 * Math.sin(t * 1.7 + i * 2)); F.pos.y = F.air; F.pos.x = s * (.5 + .16 * u); F.yawT = yb + Math.sin(t * .9 + i * 3) * .8 * u; F.face(0, 0, t < 1.8 ? 1 : .1, t < 1.8 ? 0 : 1); F.leanT = .35 * u; const a = t * 5 + i; F.hT[0].set(.55, 1.4 + Math.sin(a) * .28, .22 + Math.cos(a) * .15); F.hT[1].set(-.55, 1.4 + Math.sin(a + 1) * .28, .22 + Math.cos(a + 1) * .15); }
      if (k === 'kambal') { F.sleep = 1; F.fall = Math.min(1, ease(t / .8)) * ease((D - t) / .4); F.yawT = t < D - .55 ? 0 : yb; F.yawRate = 10; F.fall = ease((t - .25) / .75) * ease((D - t) / .4); F.pos.x = s * (.5 - .22 * u); F.pos.z = .28 * u; F.fallSide = 0; F.face(0, t < D - .5 ? .92 : 0, t < D - .5 ? 0 : 1); F.lookCam = 0; const m = this.pil[i]; m.visible = t > .3 && t < D - .3; const h = F.worldPos('head'); m.rotation.y = Math.PI / 2; m.position.set(h.x, .06, h.z - .07); m.scale.setScalar(ease((t - .3) * 4)); }
    });
  }
  update(dt, fs) {
    if (!this.k) return; const t = this.t += dt, k = this.k;
    if (k === 'phool') { this.pet.visible = true; const o = this.o; this.P.forEach((p, i) => { if (p.y > .012) { p.y -= dt * .85 * (.6 + p.s); p.x += Math.sin(t * p.k + p.r) * dt * .35; p.r += dt * p.k; } o.position.set(p.x, Math.max(p.y, .012), p.z); p.y > .012 ? o.rotation.set(p.r * 1.3, p.r, p.r * .7) : o.rotation.set(-Math.PI / 2, 0, p.r); o.scale.setScalar(p.s); o.updateMatrix(); this.pet.setMatrixAt(i, o.matrix); }); this.pet.instanceMatrix.needsUpdate = true; }
    if (k === 'kambal') {
      const D = this.D, q = this.bl, c = ease((t - .75) / .9), off = ease((D - t) / .45); q.visible = t > .55 && t < D - .05; const a = q.geometry.attributes.position, b = this.b0, br = Math.sin(t * 2.1) * .018, L = []; // drape over the two sleepers
      fs.forEach((F, i) => { for (const [n, m, r, h] of [['spine02', 'root', .22, .35], ['upperleg01.L', 'foot.L', .17, .37], ['upperleg01.R', 'foot.R', .17, .37]]) { const p = F.worldPos(n), e = F.worldPos(m); L.push([p.x, p.z, e.x - p.x, e.z - p.z, r, h + (n[0] === 's' ? br * (i ? -1 : 1) + .02 : 0)]); } }); const cz = (L[0][1] + L[3][1]) / 2 + .6;
      for (let i = 0; i < a.count; i++) { const x = b[i * 3], z = b[i * 3 + 1] + cz; let y = .02; for (const [px, pz, dx, dz, r, h] of L) { const k = Math.max(0, Math.min(1, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz + 1e-6))), d = Math.hypot(x - px - dx * k, z - pz - dz * k); y = Math.max(y, h * (1 - ease((d - r * .55) / (r * 1.5 + .05)))); } y += (Math.sin(x * 11 + z * 5) * .5 + Math.sin(x * 5 - z * 14) * .5) * .009; const w = (Math.sin(x * 3.6 + t * 7) * .12 + Math.sin(z * 4 + t * 6) * .1) * (1 - c); a.setXYZ(i, x * (1 + (1 - off) * .1), y * c + (1 - c) * (2.1 - Math.min(1, t) * .8) + w + (1 - off) * 1.9, z); }
      a.needsUpdate = true; q.geometry.computeVertexNormals(); q.rotation.set(0, 0, 0);
    }
  }
}
