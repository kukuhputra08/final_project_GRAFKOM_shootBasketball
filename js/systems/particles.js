// =============================================================
// systems/particles.js — Particle system confetti saat bola masuk (bonus).
// Setiap partikel punya posisi, kecepatan, dan umur; digerakkan
// dengan rumus gerak yang sama: v += g·dt, p += v·dt.
// Dirender sebagai THREE.Points (1 draw call untuk ratusan partikel).
// =============================================================
import * as THREE from 'three';

const MAX = 600;

export class Confetti {
  constructor(scene) {
    this.positions = new Float32Array(MAX * 3);
    this.colors = new Float32Array(MAX * 3);
    this.velocities = Array.from({ length: MAX }, () => new THREE.Vector3());
    this.life = new Float32Array(MAX); // sisa umur (detik); 0 = mati
    this.next = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, depthWrite: false })
    );
    this.points.frustumCulled = false;
    for (let i = 0; i < MAX; i++) this.positions[i * 3 + 1] = -100; // sembunyikan
    scene.add(this.points);
  }

  burst(origin, count = 250) {
    const palette = [0xff5252, 0xffeb3b, 0x69f0ae, 0x40c4ff, 0xe040fb, 0xffffff].map((h) => new THREE.Color(h));
    for (let k = 0; k < count; k++) {
      const i = this.next;
      this.next = (this.next + 1) % MAX;
      this.positions.set([origin.x, origin.y, origin.z], i * 3);
      // arah acak di setengah bola atas
      const a = Math.random() * Math.PI * 2;
      const up = 2 + Math.random() * 4;
      const out = 1 + Math.random() * 2.5;
      this.velocities[i].set(Math.cos(a) * out, up, Math.sin(a) * out);
      const c = palette[k % palette.length];
      this.colors.set([c.r, c.g, c.b], i * 3);
      this.life[i] = 2 + Math.random() * 1.5;
    }
  }

  update(dt) {
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const v = this.velocities[i];
      v.y -= 4.0 * dt;          // gravitasi diperkecil: confetti melayang
      v.multiplyScalar(0.985);  // hambatan udara
      const j = i * 3;
      this.positions[j] += v.x * dt;
      this.positions[j + 1] += v.y * dt;
      this.positions[j + 2] += v.z * dt;
      if (this.life[i] <= 0 || this.positions[j + 1] < 0) {
        this.life[i] = 0;
        this.positions[j + 1] = -100;
      }
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
