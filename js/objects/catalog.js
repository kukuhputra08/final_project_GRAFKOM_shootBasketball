// =============================================================
// objects/catalog.js — Daftar semua objek 3D untuk menu Galeri Objek.
// Setiap entri: nama, deskripsi singkat, fungsi pembuat objek, dan
// (opsional) fungsi animasi yang dipanggil setiap frame di galeri.
// =============================================================
import * as THREE from 'three';
import { Player } from './player.js';
import { createBall } from './ball.js';
import { createHoop } from './hoop.js';
import { animateNet } from './net.js';
import { createCourt } from './court.js';
import { createBleachers, animateCrowd } from './bleachers.js';
import { createScoreboard } from './scoreboard.js';
import { createBench } from './bench.js';
import { createBallRack } from './ballRack.js';
import { createTrajectoryLine, updateTrajectoryLine } from './trajectoryLine.js';
import { launchVelocity, predictTrajectory } from '../systems/physics.js';

export const OBJECT_CATALOG = [
  {
    name: 'Pemain (Manusia)',
    file: 'objects/player.js',
    desc: 'Karakter dari Capsule, Sphere, dan Box yang disusun secara hierarki (scene graph): badan → bahu → siku → pergelangan tangan, pinggul → lutut → pergelangan kaki. Animasi tembakan meniru form shooting asli: pegang (triple threat) → dip & set point → lompat + lengan lurus → bola lepas → follow-through (gooseneck) → mendarat.',
    create() {
      // grup berisi pemain + bola agar alur bola di tangan ikut terlihat
      const group = new THREE.Group();
      const player = new Player();
      const ball = createBall();
      group.add(player.root, ball);
      group.userData = { player, ball, vel: new THREE.Vector3(), flying: false };
      player.getBallPosition(ball.position);
      return group;
    },
    // Demo berulang (5 s): jalan 1.5 s → diam → ancang-ancang 1 s → tembak
    animate(obj, dt, t) {
      const d = obj.userData;
      const { player, ball } = d;
      const phase = t % 5;
      if (phase < 0.1 && d.flying) { d.flying = false; player.state = 'idle'; } // siklus baru
      const charging = phase >= 2 && phase < 3 && !d.flying;
      if (phase >= 3 && player.state === 'charge') player.startShot();
      player.hasBall = !d.flying;
      const released = player.update(dt, phase < 1.5, charging, Math.min(1, Math.max(0, phase - 2)));
      if (released) {
        // lempar sederhana ke depan-atas (lokal grup), sekadar visual
        d.flying = true;
        d.vel.set(0, 4.2, 1.6).applyQuaternion(player.root.quaternion);
      }
      if (d.flying) {
        d.vel.y -= 9.81 * dt;
        ball.position.addScaledVector(d.vel, dt);
        ball.rotation.x -= dt * 8;
        ball.visible = ball.position.y > 0;
      } else {
        ball.visible = true;
        player.getBallLocal(ball.position).applyMatrix4(player.root.matrix);
      }
    },
  },
  {
    name: 'Bola Basket',
    file: 'objects/ball.js',
    desc: 'SphereGeometry dengan MeshStandardMaterial dan tekstur prosedural (warna oranye + garis hitam) yang digambar dengan Canvas 2D.',
    create: () => createBall(),
    animate(obj, dt) { obj.rotation.y += dt * 1.5; obj.rotation.x += dt * 0.6; },
  },
  {
    name: 'Ring + Papan + Jaring',
    file: 'objects/hoop.js, objects/net.js',
    desc: 'Papan pantul kaca (MeshPhysicalMaterial, transmisi), ring Torus logam oranye, tiang Cylinder. Jaring dari LineSegments yang vertexnya dianimasikan (osilasi teredam).',
    create: () => createHoop(),
    animate(obj, dt, t) {
      const net = obj.userData.net;
      // goyangkan jaring setiap 2,5 detik, seolah bola baru masuk
      if (Math.floor(t / 2.5) !== net.userData.lastKick) {
        net.userData.lastKick = Math.floor(t / 2.5);
        net.userData.wobble = 1;
        net.userData.time = 0;
      }
      animateNet(net, dt);
    },
  },
  {
    name: 'Lapangan & Arena',
    file: 'objects/court.js',
    desc: 'Lantai kayu (Plane + tekstur kayu prosedural), garis lapangan ukuran FIBA pada plane transparan, dinding bertuliskan GRAFKOM ARENA, dan langit-langit.',
    create: () => createCourt(),
    grid: false,
  },
  {
    name: 'Tribun & Penonton',
    file: 'objects/bleachers.js',
    desc: 'Anak tangga dari Box yang di-scale, tribun kiri dicerminkan (scale x = −1). Penonton memakai InstancedMesh (16 kapsul per baris, 1 draw call) dan bisa melompat bersorak.',
    create: () => createBleachers(),
    animate(obj, dt, t) { animateCrowd(obj, t, 0.5 + 0.5 * Math.sin(t)); },
  },
  {
    name: 'Papan Skor',
    file: 'objects/scoreboard.js',
    desc: 'Rangka Box logam + layar Plane dengan MeshBasicMaterial (tidak terpengaruh cahaya, seperti LED). Isinya tekstur Canvas yang digambar ulang saat skor berubah.',
    create: () => createScoreboard(),
    animate(obj, dt, t) {
      const sec = Math.floor(t);
      if (sec !== obj.userData.lastSec) {
        obj.userData.lastSec = sec;
        const left = 60 - (sec % 61);
        obj.userData.canvas.draw(Math.floor(sec / 3) % 100, Math.floor(sec / 2), String(left).padStart(2, '0'));
      }
    },
  },
  {
    name: 'Bangku Cadangan',
    file: 'objects/bench.js',
    desc: 'Dudukan dan sandaran dari Box dengan material kayu, kaki dari Cylinder dengan material logam (metalness tinggi).',
    create: () => createBench(),
  },
  {
    name: 'Rak Bola',
    file: 'objects/ballRack.js',
    desc: 'Rangka dari Cylinder logam dan 10 bola. Semua bola berbagi satu geometry dan satu material agar hemat memori.',
    create: () => createBallRack(),
  },
  {
    name: 'Garis Prediksi Lintasan',
    file: 'objects/trajectoryLine.js',
    desc: 'Line dengan LineDashedMaterial. Titik-titiknya dihitung dari rumus parabola p(t) = p₀ + v₀t + ½at² (contoh: θ = 55°, v = 7 m/s).',
    create() {
      const group = new THREE.Group();
      const line = createTrajectoryLine();
      const p0 = new THREE.Vector3(0, 2, 0);
      const v0 = launchVelocity(new THREE.Vector3(0, 0, -1), 7, 55);
      updateTrajectoryLine(line, predictTrajectory(p0, v0));
      const ball = createBall();
      ball.position.copy(p0);
      group.add(line, ball);
      return group;
    },
  },
];
