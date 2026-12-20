// =============================================================
// objects/court.js — ASET 1: lantai kayu, garis lapangan, dinding & langit-langit arena.
// =============================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { woodFloorTexture, courtLinesTexture, wallTexture } from '../materials/textures.js';

export function createCourt() {
  const group = new THREE.Group();
  group.name = 'Lapangan';

  // Lantai kayu besar (material PBR: color map + roughness)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 44),
    new THREE.MeshStandardMaterial({ map: woodFloorTexture(), roughness: 0.45, metalness: 0.0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 6;
  floor.receiveShadow = true;
  group.add(floor);

  // Garis lapangan: plane transparan sedikit di atas lantai (hindari z-fighting)
  const halfLen = CONFIG.COURT_LENGTH / 2;
  const lines = new THREE.Mesh(
    new THREE.PlaneGeometry(CONFIG.COURT_WIDTH, halfLen),
    new THREE.MeshStandardMaterial({
      map: courtLinesTexture(CONFIG.COURT_WIDTH, halfLen),
      transparent: true, roughness: 0.4,
    })
  );
  lines.rotation.x = -Math.PI / 2;
  lines.position.set(0, 0.002, CONFIG.BASELINE_Z + halfLen / 2);
  lines.receiveShadow = true;
  group.add(lines);

  // Dinding arena
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.9 });
  wallMat.map.repeat.set(3, 1);
  const wallH = 8;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(44, wallH), wallMat);
  back.position.set(0, wallH / 2, -6);
  group.add(back);
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(44, wallH), wallMat);
    w.position.set(side * 22, wallH / 2, 16);
    w.rotation.y = -side * Math.PI / 2;
    group.add(w);
  }
  const front = new THREE.Mesh(new THREE.PlaneGeometry(44, wallH), wallMat);
  front.position.set(0, wallH / 2, 28);
  front.rotation.y = Math.PI;
  group.add(front);

  // Langit-langit gelap
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 34),
    new THREE.MeshStandardMaterial({ color: 0x0a0d18, roughness: 1 })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, wallH, 11);
  group.add(ceil);
  return group;
}
