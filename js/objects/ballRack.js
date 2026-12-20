// =============================================================
// objects/ballRack.js — ASET 7: rak bola berisi 10 bola.
// =============================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { basketballTexture } from '../materials/textures.js';

export function createBallRack() {
  const group = new THREE.Group();
  group.name = 'RakBola';
  const metal = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.9, roughness: 0.35 });
  const rail = new THREE.CylinderGeometry(0.02, 0.02, 1.4);
  for (const y of [0.3, 0.75]) for (const x of [-0.15, 0.15]) {
    const r = new THREE.Mesh(rail, metal);
    r.rotation.x = Math.PI / 2;
    r.position.set(x, y, 0);
    group.add(r);
  }
  for (const z of [-0.7, 0.7]) for (const x of [-0.15, 0.15]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9), metal);
    leg.position.set(x, 0.45, z);
    group.add(leg);
  }
  const ballGeo = new THREE.SphereGeometry(CONFIG.BALL_RADIUS, 24, 16);
  const ballMat = new THREE.MeshStandardMaterial({ map: basketballTexture(), roughness: 0.7 });
  for (const y of [0.3 + 0.13, 0.75 + 0.13]) for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(ballGeo, ballMat);
    b.position.set(0, y, -0.55 + i * 0.27);
    b.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    b.castShadow = true;
    group.add(b);
  }
  group.position.set(8.4, 0, 1.5);
  return group;
}
