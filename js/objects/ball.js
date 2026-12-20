// =============================================================
// objects/ball.js — ASET 3: bola basket (sphere + tekstur prosedural).
// =============================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { basketballTexture } from '../materials/textures.js';

export function createBall() {
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(CONFIG.BALL_RADIUS, 48, 32),
    new THREE.MeshStandardMaterial({ map: basketballTexture(), roughness: 0.7 })
  );
  ball.castShadow = true;
  ball.name = 'Bola';
  return ball;
}
