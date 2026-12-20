// =============================================================
// objects/scoreboard.js — ASET 5: papan skor 3D dengan layar tekstur Canvas.
// =============================================================
import * as THREE from 'three';
import { ScoreboardCanvas } from '../materials/textures.js';

export function createScoreboard() {
  const group = new THREE.Group();
  group.name = 'PapanSkor';
  const sb = new ScoreboardCanvas();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(4.3, 2.3, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.6, roughness: 0.4 })
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 2),
    // MeshBasicMaterial: tidak terpengaruh cahaya, seperti layar LED yang menyala
    new THREE.MeshBasicMaterial({ map: sb.texture })
  );
  screen.position.z = 0.16;
  group.add(frame, screen);
  group.position.set(0, 6, -5.8);
  group.userData.canvas = sb;
  return group;
}
