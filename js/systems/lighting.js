// =============================================================
// systems/lighting.js — 4 jenis cahaya:
//   1. HemisphereLight  : cahaya ambient langit/lantai
//   2. DirectionalLight : cahaya utama dari atap (dengan bayangan)
//   3. SpotLight        : lampu sorot ke ring & lampu sorot pengikut pemain
//   4. PointLight       : lampu-lampu stadion di langit-langit
// Tombol L mengganti mode "Terang" <-> "Malam (lampu sorot)".
// =============================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class Lighting {
  constructor(scene) {
    this.scene = scene;
    this.mode = 'terang';

    // 1. Hemisphere: warna langit (atas) dan pantulan lantai kayu (bawah)
    this.hemi = new THREE.HemisphereLight(0xdde8ff, 0x8a5a2b, 0.9);
    scene.add(this.hemi);

    // 2. Directional: arah dari atas-depan, menghasilkan bayangan tajam
    this.sun = new THREE.DirectionalLight(0xffffff, 1.6);
    this.sun.position.set(6, 14, 10);
    this.sun.target.position.set(0, 0, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const s = this.sun.shadow.camera;
    s.left = -14; s.right = 14; s.top = 14; s.bottom = -14; s.near = 1; s.far = 40;
    this.sun.shadow.bias = -0.0005;
    scene.add(this.sun, this.sun.target);

    // 3a. SpotLight yang menyorot ring
    this.hoopSpot = new THREE.SpotLight(0xfff3c4, 0, 20, Math.PI / 9, 0.4, 1.2);
    this.hoopSpot.position.set(0, 7.5, 5);
    this.hoopSpot.target.position.set(0, CONFIG.RIM_HEIGHT, 0);
    this.hoopSpot.castShadow = true;
    scene.add(this.hoopSpot, this.hoopSpot.target);

    // 3b. SpotLight pengikut pemain (follow spot)
    this.playerSpot = new THREE.SpotLight(0xc4e0ff, 0, 20, Math.PI / 14, 0.5, 1.2);
    this.playerSpot.position.set(0, 7.5, 8);
    this.playerSpot.castShadow = true;
    scene.add(this.playerSpot, this.playerSpot.target);

    // 4. PointLight + model lampu di langit-langit
    this.points = [];
    const fixtureGeo = new THREE.CylinderGeometry(0.35, 0.5, 0.25, 16);
    this.fixtureMat = new THREE.MeshStandardMaterial({
      color: 0x222222, emissive: 0xfff6d5, emissiveIntensity: 2,
    });
    for (const x of [-7, 7]) for (const z of [-1, 7, 15]) {
      const p = new THREE.PointLight(0xfff6d5, 18, 18, 1.6);
      p.position.set(x, 7.5, z);
      scene.add(p);
      this.points.push(p);
      const fixture = new THREE.Mesh(fixtureGeo, this.fixtureMat);
      fixture.position.set(x, 7.8, z);
      scene.add(fixture);
    }
    this.applyMode();
  }

  toggle() {
    this.mode = this.mode === 'terang' ? 'malam' : 'terang';
    this.applyMode();
    return this.mode;
  }

  applyMode() {
    const night = this.mode === 'malam';
    this.hemi.intensity = night ? 0.18 : 0.9;
    this.sun.intensity = night ? 0.0 : 1.6;
    this.hoopSpot.intensity = night ? 120 : 0;
    this.playerSpot.intensity = night ? 90 : 0;
    for (const p of this.points) p.intensity = night ? 2 : 18;
    this.fixtureMat.emissiveIntensity = night ? 0.15 : 2;
  }

  /** Lampu sorot pemain mengikuti posisi pemain setiap frame. */
  update(playerPos) {
    this.playerSpot.target.position.copy(playerPos);
    this.playerSpot.position.set(playerPos.x * 0.5, 7.5, playerPos.z + 4);
  }
}
