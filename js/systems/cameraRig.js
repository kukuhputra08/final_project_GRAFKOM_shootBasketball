// =============================================================
// systems/cameraRig.js — 4 mode kamera (tombol C):
//   1. "TPP"     : kamera orang ketiga (third-person) di belakang bahu kanan
//                  pemain. Mouse memutar kamera mengelilingi pemain ke segala
//                  arah (yaw kiri-kanan, pitch atas-bawah) memakai Pointer
//                  Lock API. Pemain & arah tembakan mengikuti arah kamera.
//   2. "Pemain"  : kamera di belakang-atas pemain, menghadap ring
//   3. "Bola"    : kamera mengikuti bola saat melayang
//   4. "Bebas"   : OrbitControls (drag mouse untuk memutar, scroll zoom)
// Perpindahan kamera dihaluskan dengan lerp (interpolasi linear).
// =============================================================
import * as THREE from 'three';
import { OrbitControls } from '../../lib/OrbitControls.js';
import { CONFIG } from '../config.js';

const MODES = ['tpp', 'pemain', 'bola', 'bebas'];
const RIM = new THREE.Vector3(0, CONFIG.RIM_HEIGHT, 0);
const PITCH_UP = THREE.MathUtils.degToRad(75);    // batas menengadah
const PITCH_DOWN = THREE.MathUtils.degToRad(-60); // batas menunduk
// Posisi kamera TPP relatif terhadap titik tumpu (kepala pemain)
const TPP_DISTANCE = 2.6;  // jarak ke belakang (meter)
const TPP_SHOULDER = 0.6;  // geser ke kanan (over-the-shoulder)
const TPP_UP = 0.25;       // sedikit di atas kepala
const MIN_CAM_Y = 0.25;    // kamera tidak boleh menembus lantai

export class CameraRig {
  constructor(camera, domElement) {
    this.camera = camera;
    this.dom = domElement;
    this.modeIndex = 0;
    this.lookTarget = RIM.clone();
    // Sudut pandang TPP (radian).
    // yaw   : rotasi di sumbu Y, konvensi sama dengan player.root.rotation.y
    //         (yaw = 0 berarti menghadap +z, arah depan = (sin yaw, 0, cos yaw))
    // pitch : rotasi di sumbu X, positif = melihat ke atas
    this.yaw = Math.PI;
    this.pitch = 0;
    this.sensitivity = 0.0022; // radian per piksel gerakan mouse
    this.orbit = new OrbitControls(camera, domElement);
    this.orbit.enableDamping = true;
    this.orbit.target.copy(RIM);
    this.orbit.maxPolarAngle = Math.PI * 0.49; // tidak bisa masuk ke bawah lantai
    this.orbit.minDistance = 2;
    this.orbit.maxDistance = 30;
    this.orbit.enabled = false;
  }

  get mode() { return MODES[this.modeIndex]; }

  next() {
    this.modeIndex = (this.modeIndex + 1) % MODES.length;
    this.orbit.enabled = this.mode === 'bebas';
    if (this.orbit.enabled) this.orbit.target.copy(this.lookTarget);
    if (this.mode !== 'tpp') this.unlock();
    return this.mode;
  }

  // ---------- Pointer Lock (kursor disembunyikan, mouse bebas berputar) ----------
  get locked() { return document.pointerLockElement === this.dom; }

  lock() {
    if (this.mode !== 'tpp' || this.locked) return;
    // requestPointerLock bisa mengembalikan Promise (Chrome) atau undefined
    try { this.dom.requestPointerLock()?.catch?.(() => {}); } catch { /* diabaikan */ }
  }

  unlock() { if (this.locked) document.exitPointerLock(); }

  /** Putar kamera TPP berdasarkan gerakan mouse (piksel). */
  look(dx, dy) {
    this.yaw -= dx * this.sensitivity;   // mouse ke kanan -> kamera berputar ke kanan
    this.pitch -= dy * this.sensitivity; // mouse ke atas  -> menengadah
    this.pitch = THREE.MathUtils.clamp(this.pitch, PITCH_DOWN, PITCH_UP);
  }

  /** Arah depan horizontal (dinormalisasi) dari yaw kamera TPP. */
  forward(out = new THREE.Vector3()) {
    return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }

  /**
   * Posisi kamera TPP untuk yaw/pitch saat ini:
   *   kamera = pivot − arahPandang·jarak + kanan·bahu + atas
   * arahPandang = (cos(pitch)·sin(yaw), sin(pitch), cos(pitch)·cos(yaw)),
   * jadi saat menengadah kamera turun ke belakang-bawah, saat menunduk naik.
   */
  tppPosition(pivot, out = new THREE.Vector3()) {
    const cp = Math.cos(this.pitch);
    const look = new THREE.Vector3(cp * Math.sin(this.yaw), Math.sin(this.pitch), cp * Math.cos(this.yaw));
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    out.copy(pivot).addScaledVector(look, -TPP_DISTANCE).addScaledVector(right, TPP_SHOULDER);
    out.y = Math.max(out.y + TPP_UP, MIN_CAM_Y);
    return out;
  }

  /** Putar kamera TPP sampai crosshair (tengah layar) tepat mengarah ke target.
   *  Karena kamera bergeser ke bahu, posisinya ikut berubah saat yaw berubah,
   *  jadi dihitung ulang beberapa kali (iterasi) sampai konvergen. */
  lookAtPoint(pivot, target) {
    const cam = new THREE.Vector3();
    for (let i = 0; i < 6; i++) {
      this.tppPosition(pivot, cam);
      const dx = target.x - cam.x, dz = target.z - cam.z;
      this.yaw = Math.atan2(dx, dz);
      this.pitch = THREE.MathUtils.clamp(Math.atan2(target.y - cam.y, Math.hypot(dx, dz)), PITCH_DOWN, PITCH_UP);
    }
  }

  /** Titik yang ditunjuk crosshair pada jarak horizontal `dist` dari kamera. */
  aimPoint(dist, out = new THREE.Vector3()) {
    return out.copy(this.camera.position).addScaledVector(this.forward(), dist);
  }

  /**
   * @param pivot titik tumpu kamera TPP (kepala pemain, dunia)
   */
  update(dt, playerPos, ballPos, ballActive, pivot) {
    if (this.mode === 'bebas') { this.orbit.update(); return; }

    if (this.mode === 'tpp') {
      // Kamera langsung ditempatkan (tanpa lerp) supaya putaran mouse responsif.
      // Urutan Euler 'YXZ': putar yaw dulu, baru pitch -> tidak ada roll.
      // Kamera Three.js menghadap −z, sedangkan yaw = 0 menghadap +z, jadi +π.
      this.tppPosition(pivot, this.camera.position);
      this.camera.rotation.set(this.pitch, this.yaw + Math.PI, 0, 'YXZ');
      // simpan titik pandang agar perpindahan ke mode lain tetap mulus
      const f = this.forward();
      this.lookTarget.copy(pivot).addScaledVector(f, 5 * Math.cos(this.pitch));
      this.lookTarget.y += 5 * Math.sin(this.pitch);
      return;
    }

    const desired = new THREE.Vector3();
    const look = new THREE.Vector3();
    // arah horizontal dari ring ke pemain
    const away = new THREE.Vector3(playerPos.x - RIM.x, 0, playerPos.z - RIM.z);
    if (away.lengthSq() < 1e-4) away.set(0, 0, 1);
    away.normalize();

    if (this.mode === 'bola' && ballActive) {
      // di samping lintasan bola agar parabola terlihat jelas
      const side = new THREE.Vector3(-away.z, 0, away.x);
      desired.copy(ballPos).addScaledVector(side, 4).add(new THREE.Vector3(0, 0.8, 0));
      desired.addScaledVector(away, 1.5);
      look.copy(ballPos);
    } else {
      // di belakang & atas pemain
      const side = new THREE.Vector3(-away.z, 0, away.x);
      desired.copy(playerPos).addScaledVector(away, 3.2).addScaledVector(side, -0.9);
      desired.y = 2.9;
      look.copy(RIM).add(new THREE.Vector3(0, -0.6, 0));
    }
    const k = 1 - Math.exp(-6 * dt); // faktor lerp yang tidak bergantung FPS
    this.camera.position.lerp(desired, k);
    this.lookTarget.lerp(look, k);
    // lookAt memakai quaternion; set ulang urutan Euler bawaan agar konsisten
    this.camera.rotation.order = 'XYZ';
    this.camera.lookAt(this.lookTarget);
  }
}
