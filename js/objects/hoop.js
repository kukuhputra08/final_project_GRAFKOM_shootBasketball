// =============================================================
// objects/hoop.js — ASET 2: ring + papan pantul kaca + tiang. Jaring dari net.js.
// =============================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { backboardTexture } from '../materials/textures.js';
import { createNet } from './net.js';

export function createHoop() {
  const group = new THREE.Group();
  group.name = 'Ring';
  const boardZ = -CONFIG.BOARD_OFFSET;

  // Papan pantul (kaca): MeshPhysicalMaterial dengan transmisi
  const boardMat = new THREE.MeshPhysicalMaterial({
    map: backboardTexture(), transparent: true, roughness: 0.05,
    metalness: 0, transmission: 0.3, thickness: 0.03, side: THREE.DoubleSide,
  });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(CONFIG.BOARD_WIDTH, CONFIG.BOARD_HEIGHT, 0.03), boardMat
  );
  board.position.set(0, CONFIG.BOARD_BOTTOM + CONFIG.BOARD_HEIGHT / 2, boardZ - 0.015);
  board.castShadow = true;
  group.add(board);

  // Ring: torus besi oranye (material metalik)
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, metalness: 0.8, roughness: 0.3 });
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(CONFIG.RIM_RADIUS, CONFIG.RIM_TUBE, 12, 48), rimMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, CONFIG.RIM_HEIGHT, 0);
  rim.castShadow = true;
  group.add(rim);
  // penyangga ring ke papan
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, CONFIG.BOARD_OFFSET - CONFIG.RIM_RADIUS), rimMat);
  bracket.position.set(0, CONFIG.RIM_HEIGHT, boardZ + (CONFIG.BOARD_OFFSET - CONFIG.RIM_RADIUS) / 2);
  group.add(bracket);

  // Tiang + lengan
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x23395d, metalness: 0.5, roughness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 16), poleMat);
  pole.position.set(0, 1.8, boardZ - 1.4);
  pole.castShadow = true;
  group.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 1.4), poleMat);
  arm.position.set(0, 3.45, boardZ - 0.7);
  group.add(arm);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.6), poleMat);
  base.position.set(0, 0.2, boardZ - 1.6);
  base.castShadow = true;
  group.add(base);

  // Jaring: garis-garis (LineSegments) yang vertexnya dianimasikan
  const net = createNet();
  net.position.set(0, CONFIG.RIM_HEIGHT, 0);
  group.add(net);
  group.userData.net = net;
  group.userData.rim = rim;
  return group;
}
