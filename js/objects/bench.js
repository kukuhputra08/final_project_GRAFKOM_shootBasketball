// =============================================================
// objects/bench.js — ASET 6: bangku cadangan (kayu + kaki logam).
// =============================================================
import * as THREE from 'three';

export function createBench() {
  const group = new THREE.Group();
  group.name = 'Bangku';
  const wood = new THREE.MeshStandardMaterial({ color: 0x8d5a2b, roughness: 0.7 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.9, roughness: 0.3 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 4), wood);
  seat.position.y = 0.45;
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 4), wood);
  backrest.position.set(-0.2, 0.7, 0);
  group.add(seat, backrest);
  for (const z of [-1.8, 0, 1.8]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45), metal);
    leg.position.set(0, 0.225, z);
    group.add(leg);
  }
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.position.set(-8.3, 0, 6);
  return group;
}
