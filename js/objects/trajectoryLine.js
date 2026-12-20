// =============================================================
// objects/trajectoryLine.js — Garis putus-putus prediksi lintasan bola (mode Latihan).
// =============================================================
import * as THREE from 'three';

export function createTrajectoryLine() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 64), 3));
  const line = new THREE.Line(
    geo,
    new THREE.LineDashedMaterial({ color: 0x00e5ff, dashSize: 0.12, gapSize: 0.08 })
  );
  line.frustumCulled = false;
  return line;
}

export function updateTrajectoryLine(line, points) {
  const pos = line.geometry.attributes.position;
  const n = Math.min(points.length, pos.count);
  for (let i = 0; i < n; i++) pos.setXYZ(i, points[i].x, points[i].y, points[i].z);
  line.geometry.setDrawRange(0, n);
  pos.needsUpdate = true;
  line.computeLineDistances();
}
