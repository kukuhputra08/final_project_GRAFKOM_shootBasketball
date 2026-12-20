// =============================================================
// systems/physics.js — Rumus gerak parabola + simulasi bola (ditulis sendiri,
// tanpa library fisika) sehingga setiap rumus bisa dijelaskan.
//
// Notasi:
//   d  = jarak horizontal titik lepas -> pusat ring (m)
//   h  = selisih tinggi ring - titik lepas (m)
//   θ  = sudut lempar terhadap horizontal
//   v  = kecepatan awal (m/s)
//   g  = gravitasi
// =============================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';

const g = CONFIG.GRAVITY;
const DEG = Math.PI / 180;

// -------------------------------------------------------------
// 1. RUMUS ANALITIK
// -------------------------------------------------------------

/**
 * Kecepatan yang dibutuhkan agar bola masuk ring untuk sudut θ tertentu.
 * Diturunkan dari:
 *   x(t) = v cosθ t            ->  t = d / (v cosθ)
 *   y(t) = v sinθ t - ½ g t²   ->  h = d tanθ - g d² / (2 v² cos²θ)
 * sehingga:
 *   v = sqrt( g d² / (2 cos²θ (d tanθ - h)) )
 * Mengembalikan null jika sudut terlalu landai (d tanθ <= h).
 */
export function requiredSpeed(d, h, angleDeg) {
  const th = angleDeg * DEG;
  const denom = 2 * Math.cos(th) ** 2 * (d * Math.tan(th) - h);
  if (denom <= 0) return null;
  return Math.sqrt((g * d * d) / denom);
}

/**
 * Sudut yang membutuhkan kecepatan paling kecil (tembakan paling "hemat tenaga").
 * Hasil turunan dv/dθ = 0:
 *   tanθ = (h + sqrt(h² + d²)) / d
 */
export function optimalAngle(d, h) {
  return Math.atan((h + Math.sqrt(h * h + d * d)) / d) / DEG;
}

/**
 * Sudut masuk bola ke ring (kemiringan lintasan saat x = d).
 * Turunan y(x) = x tanθ − g x² / (2 v² cos²θ) di x = d, lalu substitusi v
 * dari requiredSpeed menghasilkan rumus sederhana:
 *   tanφ = tanθ − 2h/d
 */
export function entryAngle(d, h, angleDeg) {
  return Math.atan(Math.tan(angleDeg * DEG) - (2 * h) / d) / DEG;
}

/**
 * Sudut lempar yang DISARANKAN: bola masuk ring dengan sudut φ = 45°.
 * Sudut optimal (kecepatan minimum) membuat bola masuk terlalu landai
 * (φ = 90° − θ_opt ≈ 35°) sehingga sering menyentuh ring depan, karena
 * diameter bola (24 cm) hampir setengah diameter ring (45 cm).
 * Dari tanφ = tanθ − 2h/d:
 *   tanθ = tanφ + 2h/d
 */
export function recommendedAngle(d, h, entryDeg = 45) {
  return Math.atan(Math.tan(entryDeg * DEG) + (2 * h) / d) / DEG;
}

/** Waktu tempuh bola sampai jarak horizontal d: t = d / (v cosθ) */
export function flightTime(d, v, angleDeg) {
  return d / (v * Math.cos(angleDeg * DEG));
}

/**
 * Vektor kecepatan awal 3D: komponen horizontal diarahkan ke ring.
 *   vx,vz = v cosθ * arah ;  vy = v sinθ
 */
export function launchVelocity(dirXZ, v, angleDeg) {
  const th = angleDeg * DEG;
  const horiz = v * Math.cos(th);
  return new THREE.Vector3(dirXZ.x * horiz, v * Math.sin(th), dirXZ.z * horiz);
}

/**
 * Titik-titik lintasan prediksi (dipakai untuk garis putus-putus di mode Latihan).
 *   p(t) = p0 + v0 t + ½ a t²   dengan a = (0, -g, 0)
 */
export function predictTrajectory(p0, v0, steps = 60, maxT = 2.5) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * maxT;
    const y = p0.y + v0.y * t - 0.5 * g * t * t;
    if (y < 0) break;
    pts.push(new THREE.Vector3(p0.x + v0.x * t, y, p0.z + v0.z * t));
  }
  return pts;
}

// -------------------------------------------------------------
// 2. SIMULASI NUMERIK + TABRAKAN
// -------------------------------------------------------------

const RIM_CENTER = new THREE.Vector3(0, CONFIG.RIM_HEIGHT, 0);
const BOARD_Z = -CONFIG.BOARD_OFFSET;

/**
 * Pantulkan kecepatan terhadap normal permukaan:
 *   v' = v - (1 + e) (v·n) n      (e = koefisien restitusi)
 */
function reflect(vel, normal, e) {
  const vn = vel.dot(normal);
  if (vn < 0) vel.addScaledVector(normal, -(1 + e) * vn);
}

export class BallBody {
  constructor() {
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.active = false;     // sedang melayang/memantul?
    this.scored = false;     // sudah masuk pada tembakan ini?
    this.time = 0;           // lama sejak dilempar
    this.events = [];        // event untuk game: { type: 'score'|'rim'|'board'|'floor', speed }
    this.spin = new THREE.Vector3(); // untuk rotasi visual
  }

  launch(p0, v0) {
    this.pos.copy(p0);
    this.vel.copy(v0);
    this.active = true;
    this.scored = false;
    this.time = 0;
    // bola basket biasanya diberi backspin: rotasi berlawanan arah gerak
    this.spin.set(-v0.z, 0, v0.x).normalize().multiplyScalar(-8);
  }

  /** Maju satu frame (dt detik) dengan sub-langkah tetap agar stabil. */
  update(dt) {
    if (!this.active) return;
    let remaining = dt;
    while (remaining > 1e-6) {
      const h = Math.min(CONFIG.PHYSICS_STEP, remaining);
      this.step(h);
      remaining -= h;
    }
    this.time += dt;
  }

  step(h) {
    const r = CONFIG.BALL_RADIUS;
    const prevY = this.pos.y;

    // Integrasi Euler semi-implisit:  v += a·h ; p += v·h
    this.vel.y -= g * h;
    this.pos.addScaledVector(this.vel, h);

    // --- Deteksi skor: bola melewati bidang ring dari atas ke bawah,
    //     dan pusatnya berada di dalam lingkaran ring.
    if (!this.scored && prevY > RIM_CENTER.y && this.pos.y <= RIM_CENTER.y && this.vel.y < 0) {
      const dx = this.pos.x - RIM_CENTER.x;
      const dz = this.pos.z - RIM_CENTER.z;
      if (Math.hypot(dx, dz) < CONFIG.RIM_RADIUS) {
        this.scored = true;
        this.events.push({ type: 'score', speed: -this.vel.y });
      }
    }

    // --- Tabrakan dengan lantai (bidang y = 0)
    if (this.pos.y < r) {
      this.pos.y = r;
      if (this.vel.y < -0.5) this.events.push({ type: 'floor', speed: -this.vel.y });
      reflect(this.vel, new THREE.Vector3(0, 1, 0), CONFIG.RESTITUTION_FLOOR);
      this.vel.x *= CONFIG.FLOOR_FRICTION;
      this.vel.z *= CONFIG.FLOOR_FRICTION;
    }

    // --- Tabrakan dengan papan (bidang z = BOARD_Z, dibatasi ukuran papan)
    const halfW = CONFIG.BOARD_WIDTH / 2;
    const inBoard =
      Math.abs(this.pos.x) < halfW + r &&
      this.pos.y > CONFIG.BOARD_BOTTOM - r &&
      this.pos.y < CONFIG.BOARD_BOTTOM + CONFIG.BOARD_HEIGHT + r;
    if (inBoard && this.pos.z - r < BOARD_Z && this.pos.z > BOARD_Z - 0.1) {
      this.pos.z = BOARD_Z + r;
      if (this.vel.z < -0.5) this.events.push({ type: 'board', speed: -this.vel.z });
      reflect(this.vel, new THREE.Vector3(0, 0, 1), CONFIG.RESTITUTION_BOARD);
    }

    // --- Tabrakan dengan ring (torus).
    // Titik terdekat pada lingkaran ring terhadap pusat bola:
    //   P = C + R * normalize(proyeksi horizontal (pos - C))
    const toBall = new THREE.Vector3(this.pos.x - RIM_CENTER.x, 0, this.pos.z - RIM_CENTER.z);
    if (toBall.lengthSq() < 1e-8) toBall.set(1, 0, 0);
    toBall.normalize().multiplyScalar(CONFIG.RIM_RADIUS);
    const closest = RIM_CENTER.clone().add(toBall);
    const diff = this.pos.clone().sub(closest);
    const dist = diff.length();
    const minDist = r + CONFIG.RIM_TUBE;
    if (dist < minDist && dist > 1e-6) {
      const n = diff.divideScalar(dist);
      this.pos.copy(closest).addScaledVector(n, minDist); // dorong keluar
      if (this.vel.dot(n) < -0.5) this.events.push({ type: 'rim', speed: -this.vel.dot(n) });
      reflect(this.vel, n, CONFIG.RESTITUTION_RIM);
    }

    // --- Dinding batas arena sederhana
    const lim = 20;
    if (Math.abs(this.pos.x) > lim) { this.pos.x = Math.sign(this.pos.x) * lim; this.vel.x *= -0.5; }
    if (this.pos.z > lim) { this.pos.z = lim; this.vel.z *= -0.5; }
    if (this.pos.z < -4) { this.pos.z = -4; this.vel.z *= -0.5; }
  }

  /** Bola dianggap selesai jika sudah lama atau hampir diam di lantai. */
  isFinished() {
    const resting = this.pos.y <= CONFIG.BALL_RADIUS + 0.01 && this.vel.length() < 0.6;
    return this.active && (this.time > 3.5 || (this.time > 1 && resting));
  }
}
