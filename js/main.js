// =============================================================
// main.js — Titik masuk aplikasi: menyiapkan renderer, scene,
// semua objek, lalu menjalankan game loop.
// =============================================================
import * as THREE from 'three';
import { CONFIG } from './config.js';

// Sistem (satu file per komponen)
import { createRenderer, createScene, createCamera, handleResize } from './systems/renderer.js';
import {
  BallBody, requiredSpeed, optimalAngle, recommendedAngle, entryAngle, flightTime,
  launchVelocity, predictTrajectory,
} from './systems/physics.js';
import { Lighting } from './systems/lighting.js';
import { Confetti } from './systems/particles.js';
import { CameraRig } from './systems/cameraRig.js';
import { Input } from './systems/input.js';
import { UI } from './systems/ui.js';
import { ObjectViewer } from './systems/objectViewer.js';
import { GameAudio } from './systems/audio.js';

// Objek 3D (folder objects/)
import { createCourt } from './objects/court.js';
import { createHoop } from './objects/hoop.js';
import { animateNet } from './objects/net.js';
import { createBall } from './objects/ball.js';
import { createBleachers, animateCrowd } from './objects/bleachers.js';
import { createScoreboard } from './objects/scoreboard.js';
import { createBench } from './objects/bench.js';
import { createBallRack } from './objects/ballRack.js';
import { createTrajectoryLine, updateTrajectoryLine } from './objects/trajectoryLine.js';
import { Player } from './objects/player.js';

// ---------- Renderer, scene, kamera ----------
const renderer = createRenderer(document.getElementById('app'));
const scene = createScene();
const camera = createCamera();
handleResize(renderer, camera);

// ---------- Objek-objek ----------
scene.add(createCourt());
const hoop = createHoop();
scene.add(hoop);
const bleachers = createBleachers();
scene.add(bleachers);
const scoreboard = createScoreboard();
scene.add(scoreboard);
scene.add(createBench());
scene.add(createBallRack());

const player = new Player();
player.root.position.set(CONFIG.PLAYER_START.x, 0, CONFIG.PLAYER_START.z);
scene.add(player.root);

const ballMesh = createBall();
scene.add(ballMesh);
const ball = new BallBody();

const trajectory = createTrajectoryLine();
scene.add(trajectory);

const lighting = new Lighting(scene);
const confetti = new Confetti(scene);
const rig = new CameraRig(camera, renderer.domElement);
const ui = new UI();
const viewer = new ObjectViewer(renderer);
const audio = new GameAudio();

const RIM = new THREE.Vector3(0, CONFIG.RIM_HEIGHT, 0);

// ---------- Status permainan ----------
const state = {
  started: false,
  angle: CONFIG.ANGLE_DEFAULT,
  speed: 6,
  charging: false,
  pendingShot: null,   // {speed, angle} menunggu animasi sampai titik lepas
  chargeDir: 1,
  mode: 'latihan',      // 'latihan' | 'tantangan'
  score: 0,
  made: 0,
  attempts: 0,
  timeLeft: null,       // null = tanpa batas waktu
  ended: false,
  shot: null,           // info tembakan yang sedang melayang
  excitement: 0,        // semangat penonton (0..1)
  time: 0,
  shake: 0,            // kekuatan getaran kamera (efek saat bola kena ring/papan)
  lastBeep: null,       // detik terakhir yang sudah dibunyikan bip hitung mundur
};

// ---------- Fungsi bantu geometri tembakan ----------
/** Arah horizontal (sudah dinormalisasi) dari pemain ke ring. */
function dirToRim() {
  const v = new THREE.Vector3(RIM.x - player.root.position.x, 0, RIM.z - player.root.position.z);
  if (v.lengthSq() < 1e-6) v.set(0, 0, -1);
  return v.normalize();
}

/** Arah hadap pemain. Mode TPP: arah pandang kamera (bidik sendiri dengan
 *  mouse). Mode kamera lain: otomatis menghadap ring. */
function aimDir() {
  return rig.mode === 'tpp' ? rig.forward() : dirToRim();
}

/** Titik lepas bola: di atas kepala, sedikit ke depan & ke kanan pemain
 *  (sama dengan posisi tangan kanan pada pose release animasi tembak). */
function releasePoint() {
  const f = aimDir();
  const right = new THREE.Vector3(-f.z, 0, f.x);
  const p = player.root.position.clone()
    .addScaledVector(f, CONFIG.RELEASE_FORWARD)
    .addScaledVector(right, CONFIG.RELEASE_SIDE);
  p.y = CONFIG.RELEASE_HEIGHT;
  return p;
}

/** Arah horizontal tembakan. Mode TPP: menuju titik yang ditunjuk crosshair,
 *  jadi pemain harus membidik ring sendiri. Mode lain: dari titik lepas ke ring. */
function shotDir(p0) {
  if (rig.mode === 'tpp') {
    // Garis bidik berasal dari kamera (di belakang bahu), sedangkan bola lepas
    // dari tangan pemain. Supaya bola menuju crosshair, arahkan dari titik
    // lepas ke titik pada garis pandang kamera sejauh jarak kamera-ring.
    const cam = camera.position;
    const aim = rig.aimPoint(Math.hypot(RIM.x - cam.x, RIM.z - cam.z));
    return new THREE.Vector3(aim.x - p0.x, 0, aim.z - p0.z).normalize();
  }
  return new THREE.Vector3(RIM.x - p0.x, 0, RIM.z - p0.z).normalize();
}

/** Besaran fisika untuk posisi & bidikan saat ini. */
function shotParams() {
  const p0 = releasePoint();
  const d = Math.hypot(RIM.x - p0.x, RIM.z - p0.z);
  const h = CONFIG.RIM_HEIGHT - CONFIG.RELEASE_HEIGHT;
  const need = requiredSpeed(d, h, state.angle);
  const optAngle = optimalAngle(d, h);
  const optSpeed = requiredSpeed(d, h, optAngle);
  const time = need ? flightTime(d, need, state.angle) : null;
  const entry = need ? entryAngle(d, h, state.angle) : null;
  const recAngle = recommendedAngle(d, h);
  return { p0, d, h, need, optAngle, optSpeed, time, entry, recAngle };
}

// ---------- Aksi ----------
// Menembak dibagi dua tahap supaya bola mengikuti form shooting:
// 1) shoot(): pemain mulai gerakan (set point -> lompat -> lengan lurus)
// 2) releaseBall(): dipanggil saat animasi mencapai titik lepas,
//    barulah bola diluncurkan dengan fisika.
function shoot() {
  if (!state.started || ball.active || player.busy || ui.isOverlayOpen() || state.ended) return;
  state.charging = false;
  audio.stopCharge();
  state.pendingShot = { speed: state.speed, angle: state.angle };
  player.startShot();
}

function releaseBall() {
  const pending = state.pendingShot;
  state.pendingShot = null;
  if (!pending || ball.active) return;
  const { p0, d, need } = shotParams();
  const v0 = launchVelocity(shotDir(p0), pending.speed, pending.angle);
  ball.launch(p0, v0);
  audio.shoot((pending.speed - CONFIG.SPEED_MIN) / (CONFIG.SPEED_MAX - CONFIG.SPEED_MIN));
  state.attempts++;
  // jarak pemain ke ring menentukan 2 atau 3 poin
  const playerDist = Math.hypot(player.root.position.x, player.root.position.z);
  state.shot = {
    d, need, angle: pending.angle, speed: pending.speed,
    points: playerDist >= 6.75 ? 3 : 2,
  };
}

function applySuggestion() {
  if (state.mode !== 'latihan') return;
  // TPP: kamera diarahkan ke ring dulu (bantuan membidik)
  if (rig.mode === 'tpp') aimCameraAtRim();
  const { d, h } = shotParams();
  // sudut disarankan: bola masuk ring dengan sudut 45° (lihat systems/physics.js)
  state.angle = Math.round(recommendedAngle(d, h));
  state.speed = requiredSpeed(d, h, state.angle);
  audio.click();
  ui.toast(`Saran: θ=${state.angle}°, v=${state.speed.toFixed(2)} m/s`, '#80deea');
}

function resetPosition() {
  player.root.position.set(CONFIG.PLAYER_START.x, 0, CONFIG.PLAYER_START.z);
  ball.active = false;
  aimCameraAtRim();
}

/** Arahkan crosshair kamera TPP ke ring, lalu langsung pasang kamera di posisi
 *  barunya (supaya perhitungan arah tembakan di frame ini sudah benar). */
function aimCameraAtRim() {
  const pivot = player.getEyePosition();
  rig.lookAtPoint(pivot, RIM);
  rig.tppPosition(pivot, camera.position);
}

function resetGame() {
  state.score = 0;
  state.made = 0;
  state.attempts = 0;
  state.ended = false;
  state.lastBeep = null;
  state.timeLeft = state.mode === 'tantangan' ? CONFIG.CHALLENGE_TIME : null;
  ui.hideResult();
  resetPosition();
}

function clampAngle() {
  state.angle = THREE.MathUtils.clamp(state.angle, CONFIG.ANGLE_MIN, CONFIG.ANGLE_MAX);
}
function clampSpeed() {
  state.speed = THREE.MathUtils.clamp(state.speed, CONFIG.SPEED_MIN, CONFIG.SPEED_MAX);
}

// ---------- Galeri Objek 3D ----------
function openViewer() {
  if (viewer.isOpen || ball.active) return;
  state.charging = false;
  ui.toggleHelp(false);
  ui.hideStart();
  rig.unlock();                        // lepas kunci mouse TPP
  rig.orbit.enabled = false;           // kamera arena tidak ikut bergerak
  viewer.open();
  audio.click();
  audio.duck(true);
}

function closeViewer() {
  viewer.close();
  audio.click();
  audio.duck(false);
  rig.orbit.enabled = rig.mode === 'bebas';
  if (!state.started) ui.showStart();  // dibuka dari layar awal -> kembali ke sana
}

// ---------- Input ----------
const input = new Input(renderer.domElement, {
  onKey(code) {
    if (viewer.isOpen) {
      if (code === 'KeyG' || code === 'Escape') closeViewer();
      else if (code === 'KeyN') toggleMusic();
      else if (code === 'KeyV') toggleSound();
      else if (code === 'ArrowRight' || code === 'KeyD') viewer.next();
      else if (code === 'ArrowLeft' || code === 'KeyA') viewer.prev();
      return;
    }
    // N / V bisa dipakai kapan saja (juga saat galeri terbuka, ditangani di bawah)
    if (code === 'KeyN') { toggleMusic(); return; }
    if (code === 'KeyV') { toggleSound(); return; }
    if (code === 'KeyG') { openViewer(); return; }
    if (code === 'KeyH') {
      const open = ui.toggleHelp();
      if (open) rig.unlock(); else if (state.started) rig.lock();
      audio.duck(open); audio.click(); return;
    }
    if (code === 'Escape') { ui.toggleHelp(false); audio.duck(false); return; }
    if (code === 'KeyR') { resetGame(); return; }
    if (ui.isOverlayOpen()) return;
    switch (code) {
      case 'Space': shoot(); break;
      case 'KeyQ': state.angle -= 1; clampAngle(); break;
      case 'KeyE': state.angle += 1; clampAngle(); break;
      case 'KeyZ': state.speed -= 0.05; clampSpeed(); break;
      case 'KeyX': state.speed += 0.05; clampSpeed(); break;
      case 'KeyF': applySuggestion(); break;
      case 'KeyI': togglePhysicsPanel(); break;
      case 'KeyC': {
        audio.click();
        const prev = rig.mode;
        const mode = rig.next();
        if (mode === 'tpp') {
          if (prev !== 'tpp') aimCameraAtRim();
          rig.lock();
        }
        ui.toast(`Kamera: ${CAM_LABEL[mode]}`);
        break;
      }
      case 'KeyL': audio.click(); ui.toast(lighting.toggle() === 'malam' ? 'Lampu sorot 🌙' : 'Lampu terang ☀️'); break;
      case 'KeyM':
        state.mode = state.mode === 'latihan' ? 'tantangan' : 'latihan';
        resetGame();
        audio.click();
        ui.toast(state.mode === 'latihan' ? 'Mode Latihan' : 'Mode Tantangan: 60 detik!', '#ffcc80');
        break;
    }
  },
  onMouseDown() {
    // TPP: klik pertama hanya mengunci mouse (belum mengisi tenaga)
    if (rig.mode === 'tpp' && !rig.locked) {
      if (state.started && !ui.isOverlayOpen()) rig.lock();
      return;
    }
    if (rig.mode === 'bebas' || ball.active || player.busy || ui.isOverlayOpen() || state.ended) return;
    state.charging = true;
    state.chargeDir = 1;
    state.speed = CONFIG.SPEED_MIN;
  },
  onMouseUp() {
    if (!state.charging) return;
    state.charging = false;
    audio.stopCharge();
    shoot();
  },
  onMouseMove(dx, dy) {
    if (rig.mode === 'tpp' && !ui.isOverlayOpen()) rig.look(dx, dy);
  },
  onLockChange(locked) {
    // Esc melepas kunci mouse otomatis (aturan browser); batalkan ancang-ancang
    if (!locked && state.charging) { state.charging = false; audio.stopCharge(); }
  },
  onWheel(dir) {
    if (rig.mode === 'bebas' || ui.isOverlayOpen()) return;
    state.angle -= dir;
    clampAngle();
  },
});

// Audio baru boleh berbunyi setelah klik pengguna (aturan autoplay browser)
document.getElementById('btn-start').onclick = () => {
  audio.unlock(); audio.click(); ui.hideStart(); state.started = true;
  aimCameraAtRim();
  rig.lock(); // kamera awal = TPP: langsung kunci mouse
};
document.getElementById('btn-help-close').onclick = () => { ui.toggleHelp(false); audio.duck(false); rig.lock(); };
document.getElementById('btn-music').onclick = (e) => { e.currentTarget.blur(); toggleMusic(); };
document.getElementById('btn-sound').onclick = (e) => { e.currentTarget.blur(); toggleSound(); };
// klik pertama di mana saja juga mengaktifkan audio (misal saat galeri dibuka dari layar awal)
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

function toggleMusic() {
  audio.unlock();
  const on = audio.toggleMusic();
  ui.setAudioButtons(audio.musicOn, !audio.muted);
  ui.toast(on ? 'Musik ON 🎵' : 'Musik OFF', '#ce93d8');
}
function toggleSound() {
  audio.unlock();
  const on = audio.toggleMute();
  ui.setAudioButtons(audio.musicOn, !audio.muted);
  ui.toast(on ? 'Suara ON 🔊' : 'Suara OFF 🔇', '#ce93d8');
}
function togglePhysicsPanel() {
  audio.click();
  ui.toast(ui.togglePhysics() ? 'Info Fisika ON' : 'Info Fisika OFF', '#80deea');
}
document.getElementById('btn-physics').onclick = (e) => { e.currentTarget.blur(); togglePhysicsPanel(); };
document.getElementById('btn-retry').onclick = () => { resetGame(); rig.lock(); };
document.getElementById('btn-gallery').onclick = () => openViewer();
document.getElementById('btn-gallery-hud').onclick = (e) => { e.currentTarget.blur(); openViewer(); };
document.getElementById('viewer-close').onclick = () => closeViewer();

// ---------- Update per frame ----------
function updatePlayer(dt) {
  const axis = input.moveAxis();
  const moving = (axis.x !== 0 || axis.y !== 0) && !state.charging && !player.busy && !ui.isOverlayOpen();
  if (moving) {
    // Translasi relatif terhadap arah hadap: mode TPP = arah pandang kamera
    // (W maju, A/D geser samping / strafe); mode lain = arah ring
    const f = aimDir();
    const right = new THREE.Vector3(-f.z, 0, f.x);
    const move = f.multiplyScalar(axis.y).addScaledVector(right, axis.x).normalize();
    player.root.position.addScaledVector(move, CONFIG.PLAYER_SPEED * dt);
    // Batasi area: dalam setengah lapangan dan tidak terlalu dekat ring
    const p = player.root.position;
    p.x = THREE.MathUtils.clamp(p.x, -7.2, 7.2);
    p.z = THREE.MathUtils.clamp(p.z, CONFIG.BASELINE_Z + 0.4, 12);
    const r = Math.hypot(p.x, p.z);
    if (r < 0.9) { p.x *= 0.9 / r; p.z *= 0.9 / r; }
  }
  // Rotasi badan: TPP mengikuti yaw kamera, mode lain menghadap ring
  if (rig.mode === 'tpp') player.root.rotation.y = rig.yaw;
  else player.faceTowards(RIM);
  const ratio = (state.speed - CONFIG.SPEED_MIN) / (CONFIG.SPEED_MAX - CONFIG.SPEED_MIN);
  player.hasBall = !ball.active;
  if (player.update(dt, moving, state.charging, ratio)) releaseBall();
  audio.footsteps(dt, moving);
}

function updateCharge(dt) {
  if (!state.charging) return;
  // tenaga naik-turun (ping-pong) selama klik ditahan
  state.speed += CONFIG.CHARGE_RATE * dt * state.chargeDir;
  if (state.speed >= CONFIG.SPEED_MAX) { state.speed = CONFIG.SPEED_MAX; state.chargeDir = -1; }
  if (state.speed <= CONFIG.SPEED_MIN) { state.speed = CONFIG.SPEED_MIN; state.chargeDir = 1; }
  audio.charge((state.speed - CONFIG.SPEED_MIN) / (CONFIG.SPEED_MAX - CONFIG.SPEED_MIN));
}

function updateBall(dt) {
  if (ball.active) {
    ball.update(dt);
    ballMesh.position.copy(ball.pos);
    // rotasi bola (spin) di sekitar sumbu tegak lurus arah gerak
    const w = ball.spin.length();
    if (w > 0) ballMesh.rotateOnWorldAxis(ball.spin.clone().normalize(), w * dt);
    ball.spin.multiplyScalar(0.995);

    for (const e of ball.events) {
      if (e.type === 'score') onScore();
      else playImpact(e);
    }
    ball.events.length = 0;

    if (ball.isFinished()) {
      ball.active = false;
      const s = state.shot;
      if (s) {
        if (!ball.scored) { ui.toast('Meleset!', '#ff8a80'); audio.miss(); }
      }
      state.shot = null;
    }
  } else {
    // bola dipegang pemain: ikut tangan (dua tangan di pinggang / tangan
    // kanan di set point) sesuai pose animasi saat ini
    player.getBallPosition(ballMesh.position);
  }
}

function onScore() {
  const pts = state.shot ? state.shot.points : 2;
  state.made++;
  state.score += pts;
  ui.toast(pts === 3 ? 'TIGA ANGKA! +3' : 'MASUK! +2', '#69f0ae');
  confetti.burst(RIM.clone().add(new THREE.Vector3(0, 0.3, 0)));
  hoop.userData.net.userData.wobble = 1;
  hoop.userData.net.userData.time = 0;
  state.excitement = 1;
  audio.score(pts);
  flashScreen(pts === 3 ? 'gold' : 'green');
}

// ---------- Efek suara & visual saat bola menabrak sesuatu ----------
const lastImpact = { floor: 0, rim: 0, board: 0 };
function playImpact(e) {
  // batasi agar suara yang sama tidak berbunyi puluhan kali dalam sekejap
  if (state.time - lastImpact[e.type] < 0.05) return;
  lastImpact[e.type] = state.time;
  if (e.type === 'floor') audio.bounce(e.speed);
  if (e.type === 'rim') { audio.rim(e.speed); state.shake = Math.max(state.shake, Math.min(1, e.speed / 6)); }
  if (e.type === 'board') { audio.board(e.speed); state.shake = Math.max(state.shake, Math.min(0.7, e.speed / 8)); }
}

/** Kilatan warna di layar saat skor (elemen #flash, animasi lewat CSS). */
function flashScreen(kind) {
  const el = document.getElementById('flash');
  el.className = '';
  void el.offsetWidth; // paksa reflow supaya animasi CSS bisa diulang
  el.className = `show ${kind}`;
}

/** Getaran kamera: geser acak sementara, dikembalikan setelah render. */
const shakeOffset = new THREE.Vector3();
function applyShake(dt) {
  shakeOffset.set(0, 0, 0);
  if (state.shake < 0.01 || rig.mode === 'bebas') { state.shake = 0; return; }
  const a = 0.06 * state.shake;
  shakeOffset.set((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
  camera.position.add(shakeOffset);
  state.shake *= Math.exp(-10 * dt);
}

function updateTimer(dt) {
  if (state.timeLeft == null || state.ended || !state.started || ui.isOverlayOpen()) return;
  state.timeLeft -= dt;
  // bip 5 detik terakhir
  const sec = Math.ceil(state.timeLeft);
  if (sec <= 5 && sec > 0 && sec !== state.lastBeep) { state.lastBeep = sec; audio.beep(); }
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.ended = true;
    audio.buzzer();
  }
}

let lastBoardKey = '';
function updateHUD(params) {
  ui.updatePower(state.speed, params.need, state.angle);
  // waktu terbang dihitung dari kecepatan pemain sekarang (bukan kecepatan pas)
  ui.updatePhysics({
    d: params.d, need: params.need, speed: state.speed,
    time: flightTime(params.d, state.speed, state.angle),
  });
  ui.updateStatus({
    score: state.score, made: state.made, attempts: state.attempts, timeLeft: state.timeLeft,
    mode: state.mode, cam: CAM_LABEL[rig.mode], light: lighting.mode,
  });
  // papan skor 3D hanya digambar ulang jika isinya berubah
  const timeText = state.timeLeft == null ? '--' : String(Math.ceil(state.timeLeft)).padStart(2, '0');
  const key = `${state.score}|${state.attempts}|${timeText}`;
  if (key !== lastBoardKey) {
    scoreboard.userData.canvas.draw(state.score, state.attempts, timeText);
    lastBoardKey = key;
  }
}

function updateTrajectory(params) {
  const show = state.mode === 'latihan' && !ball.active;
  trajectory.visible = show;
  if (!show) return;
  const v0 = launchVelocity(shotDir(params.p0), state.speed, state.angle);
  updateTrajectoryLine(trajectory, predictTrajectory(params.p0, v0));
}

// ---------- Crosshair & petunjuk kunci mouse (mode TPP) ----------
const CAM_LABEL = { tpp: 'TPP', pemain: 'Pemain', bola: 'Bola', bebas: 'Bebas' };
function updateTppUI() {
  const tpp = rig.mode === 'tpp' && state.started && !ui.isOverlayOpen();
  document.body.classList.toggle('tpp', tpp);
  document.body.classList.toggle('tpp-unlocked', tpp && !rig.locked);
}

// ---------- Game loop ----------
const timer = new THREE.Timer();
function loop(timestamp) {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.05);
  state.time += dt;

  // Saat galeri terbuka, game dijeda dan yang dirender adalah scene galeri
  if (viewer.isOpen) {
    viewer.update(dt);
    audio.update();
    renderer.render(viewer.scene, viewer.camera);
    requestAnimationFrame(loop);
    return;
  }

  updateCharge(dt);
  updatePlayer(dt);
  updateBall(dt);
  updateTimer(dt);

  if (state.ended && !ball.active && document.getElementById('result').classList.contains('hidden')) {
    rig.unlock(); // kursor kembali agar tombol "Main lagi" bisa diklik
    const acc = state.attempts ? Math.round((state.made / state.attempts) * 100) : 0;
    ui.showResult(`Skor: <b>${state.score}</b> poin<br/>Masuk ${state.made} dari ${state.attempts} tembakan (${acc}%)`);
  }

  const params = shotParams();
  updateTrajectory(params);
  updateHUD(params);

  animateNet(hoop.userData.net, dt);
  state.excitement *= Math.exp(-0.8 * dt);
  animateCrowd(bleachers, state.time, state.excitement);
  confetti.update(dt);
  lighting.update(player.root.position);
  rig.update(dt, player.root.position, ball.pos, ball.active, player.getEyePosition());
  updateTppUI();
  audio.update(); // jadwalkan not musik berikutnya

  applyShake(dt);
  renderer.render(scene, camera);
  camera.position.sub(shakeOffset);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// akses untuk debugging dari console browser
window.__game = { state, ball, player, shotParams, shoot, applySuggestion, viewer, audio, rig };
