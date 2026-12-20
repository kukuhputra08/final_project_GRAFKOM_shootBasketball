// =============================================================
// objects/bleachers.js — ASET 4: tribun + penonton (InstancedMesh) dan animasi sorak.
// =============================================================
import * as THREE from 'three';

export function createBleachers() {
  const group = new THREE.Group();
  group.name = 'Tribun';
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.8 });
  const seatColors = [0x1e88e5, 0xe53935, 0xfdd835, 0x43a047, 0x8e24aa, 0xfb8c00];
  const rows = 6, length = 20;

  for (const side of [-1, 1]) {
    const tribune = new THREE.Group();
    for (let r = 0; r < rows; r++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1, 0.45, length), stepMat);
      // transformasi scaling: anak tangga makin ke belakang makin tinggi
      step.scale.set(1, r + 1, 1);
      step.position.set(r * 1.0, ((r + 1) * 0.45) / 2, 0);
      step.receiveShadow = true;
      tribune.add(step);
      // penonton sederhana (InstancedMesh: banyak objek, 1 draw call)
      const count = 16;
      const people = new THREE.InstancedMesh(
        new THREE.CapsuleGeometry(0.18, 0.35, 4, 8),
        new THREE.MeshStandardMaterial({ roughness: 0.8 }),
        count
      );
      const m = new THREE.Matrix4();
      const col = new THREE.Color();
      for (let i = 0; i < count; i++) {
        const z = -length / 2 + 0.8 + i * ((length - 1.6) / (count - 1));
        m.makeTranslation(r * 1.0, (r + 1) * 0.45 + 0.35, z + (Math.random() - 0.5) * 0.3);
        people.setMatrixAt(i, m);
        people.setColorAt(i, col.setHex(seatColors[(i + r) % seatColors.length]));
      }
      people.userData.baseY = (r + 1) * 0.45 + 0.35;
      people.userData.row = r;
      tribune.add(people);
    }
    // tribun kiri dicerminkan (scale x = -1) -> contoh transformasi scaling
    tribune.position.set(side * 10, 0, 8);
    tribune.scale.x = side;
    group.add(tribune);
  }
  return group;
}

/** Penonton "melompat" bersorak saat skor (animasi per-instance). */
export function animateCrowd(bleachers, time, excitement) {
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  bleachers.traverse((obj) => {
    if (!obj.isInstancedMesh) return;
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, m);
      m.decompose(p, q, s);
      const jump = Math.max(0, Math.sin(time * 12 + i * 1.7 + obj.userData.row)) * 0.25 * excitement;
      p.y = obj.userData.baseY + jump;
      m.compose(p, q, s);
      obj.setMatrixAt(i, m);
    }
    obj.instanceMatrix.needsUpdate = true;
  });
}
