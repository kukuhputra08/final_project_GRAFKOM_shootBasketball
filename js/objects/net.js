// =============================================================
// objects/net.js — Jaring ring (LineSegments) + animasi goyang setelah bola masuk.
// =============================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';

/** Jaring dari 12 tali vertikal + 3 cincin, makin ke bawah makin kecil. */
export function createNet() {
  const ropes = 12, rings = 4, depth = 0.42;
  const pts = [];      // posisi awal setiap simpul jaring
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const r = CONFIG.RIM_RADIUS * (1 - 0.4 * t);
    for (let i = 0; i < ropes; i++) {
      // tali berselang (diagonal) agar mirip anyaman
      const a = ((i + (j % 2) * 0.5) / ropes) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, -t * depth, Math.sin(a) * r));
    }
  }
  const idx = (j, i) => j * ropes + ((i + ropes) % ropes);
  const segs = [];
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < ropes; i++) {
      segs.push(idx(j, i), idx(j + 1, i));
      segs.push(idx(j, i), idx(j + 1, i - 1 + (j % 2)));
    }
  }
  for (let j = 1; j <= rings; j++) for (let i = 0; i < ropes; i++) segs.push(idx(j, i), idx(j, i + 1));

  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  geo.setIndex(segs);
  const net = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffffff }));
  net.userData = { base: pts.map((p) => p.clone()), wobble: 0, depth };
  return net;
}

/** Animasi jaring: bergoyang (osilasi teredam) setelah bola masuk. */
export function animateNet(net, dt) {
  const u = net.userData;
  if (u.wobble <= 0.001) return;
  u.time = (u.time || 0) + dt;
  u.wobble *= Math.exp(-3 * dt); // peluruhan eksponensial
  const pos = net.geometry.attributes.position;
  for (let k = 0; k < u.base.length; k++) {
    const b = u.base[k];
    const t = -b.y / u.depth; // 0 di atas, 1 di bawah
    const s = Math.sin(u.time * 18 - t * 3) * u.wobble * t;
    pos.setXYZ(k, b.x * (1 - 0.3 * s), b.y - 0.08 * s * t, b.z * (1 - 0.3 * s));
  }
  pos.needsUpdate = true;
}
