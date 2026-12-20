// =============================================================
// objects/player.js — Karakter pemain dari primitif dengan hierarki
// transformasi (scene graph):
//   root -> pinggul -> lutut -> pergelangan kaki (kaki)
//   root -> badan atas -> bahu -> siku -> pergelangan tangan -> telapak
// Animasi prosedural memakai "pose" (kumpulan sudut sendi) yang
// diinterpolasi. Tembakan mengikuti form shooting pemain asli (B.E.E.F.):
//   1. HOLD    : bola dipegang dua tangan di depan pinggang (triple threat)
//   2. DIP/SET : lutut menekuk (dip), bola diangkat ke "set point" di atas
//                dahi, siku ±90° di bawah bola, pergelangan tertekuk ke
//                belakang, tangan kiri (guide hand) di samping bola
//   3. RISE    : kaki meluruskan + lompat, lengan meluruskan ke atas-depan,
//                bola lepas di dekat puncak lompatan (release)
//   4. FOLLOW  : pergelangan "snap" ke bawah (gooseneck), lengan tetap
//                lurus, guide hand diam, lalu mendarat dengan lutut menekuk
// =============================================================
import * as THREE from 'three';

const D = THREE.MathUtils.DEG2RAD;

// Panjang segmen tubuh (meter)
const HIP_Y = 0.95;      // tinggi sendi pinggul dari lantai
const THIGH = 0.44;      // pinggul -> lutut
const SHIN = 0.46;       // lutut -> pergelangan kaki
const UPPER_ARM = 0.29;  // bahu -> siku
const FOREARM = 0.27;    // siku -> pergelangan tangan
const BALL_R = 0.12;

// Lini masa tembakan (detik sejak tombol dilepas)
export const SHOT_TIMING = {
  GATHER: 0.2,       // hanya untuk tembakan cepat (Spasi) tanpa ancang-ancang
  RISE: 0.24,        // dari set point sampai bola lepas
  TAKEOFF: 0.08,     // kaki meninggalkan lantai (di tengah fase rise)
  AIR: 0.32,         // lama di udara -> tinggi lompatan g·T²/8 ≈ 0.126 m
  FOLLOW_HOLD: 0.45, // follow-through ditahan sesudah bola lepas
  RECOVER: 0.35,     // kembali ke posisi siap
};
export const JUMP_H = (9.81 * SHOT_TIMING.AIR * SHOT_TIMING.AIR) / 8;

// ---------- Pose kunci (sudut dalam derajat) ----------
// a = angkat lengan ke depan dari posisi menggantung, c = merapat ke tengah,
// e = tekuk siku, w = tekuk pergelangan (+ ke belakang/cocked, − ke depan)
// hip/knee = tekuk pinggul & lutut, lean = badan condong ke depan
// R = tangan kanan (tangan tembak), L = tangan kiri (guide hand)
export const POSE = {
  relax: {
    lean: 2, hip: 4, knee: 8,
    R: { a: 8, c: 4, e: 12, w: 0 }, L: { a: 8, c: 4, e: 12, w: 0 }, ball: 0,
  },
  hold: { // triple threat: bola di depan pinggang
    lean: 8, hip: 14, knee: 24,
    R: { a: 22, c: 38, e: 62, w: 10 }, L: { a: 22, c: 38, e: 62, w: 10 }, ball: 0,
  },
  set: { // set point (ditambah dip sesuai tenaga, lihat setPose())
    lean: 6, hip: 22, knee: 44,
    R: { a: 108, c: 26, e: 82, w: 60 }, L: { a: 112, c: 42, e: 72, w: 25 }, ball: 1,
  },
  release: { // lengan lurus, bola lepas dari ujung jari
    lean: -2, hip: 0, knee: 2,
    R: { a: 165, c: 16, e: 4, w: 10 }, L: { a: 122, c: 34, e: 42, w: 15 }, ball: 1,
  },
  follow: { // gooseneck: pergelangan "patah" ke bawah setelah snap
    lean: -2, hip: 0, knee: 2,
    R: { a: 162, c: 16, e: 4, w: -85 }, L: { a: 118, c: 34, e: 46, w: 15 }, ball: 1,
  },
  land: { hip: 22, knee: 42, lean: 6 }, // mendarat: lutut meredam
};

const ease = (t) => t * t * (3 - 2 * t);   // smoothstep
const easeOut = (t) => 1 - (1 - t) * (1 - t);

function clonePose(p) {
  return { lean: p.lean, hip: p.hip, knee: p.knee, R: { ...p.R }, L: { ...p.L }, ball: p.ball };
}
/** Interpolasi linear setiap sudut: out = a + (b − a)·t */
function lerpPose(a, b, t, out = clonePose(a)) {
  const L = THREE.MathUtils.lerp;
  out.lean = L(a.lean, b.lean, t); out.hip = L(a.hip, b.hip, t); out.knee = L(a.knee, b.knee, t);
  for (const s of ['R', 'L']) for (const k of ['a', 'c', 'e', 'w']) out[s][k] = L(a[s][k], b[s][k], t);
  out.ball = L(a.ball, b.ball, t);
  return out;
}
/** Pose set point; makin besar tenaga, makin dalam dip (tekuk lutut). */
function setPose(ratio) {
  const p = clonePose(POSE.set);
  p.hip += 18 * ratio;
  p.knee += 36 * ratio;
  p.lean += 4 * ratio;
  return p;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _inv = new THREE.Matrix4();

export class Player {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'Pemain';
    this.state = 'idle';      // idle | walk | charge | gather | rise | follow
    this.walkPhase = 0;
    this.shotTime = 0;
    this.hasBall = true;      // diatur dari main.js (bola sedang dipegang?)
    this.jumpY = 0;
    this.pose = clonePose(POSE.hold);
    this.shotFrom = null;     // pose awal fase gather / rise

    const skin = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6 });
    const jersey = new THREE.MeshStandardMaterial({ color: 0x1565c0, roughness: 0.7 });
    const shorts = new THREE.MeshStandardMaterial({ color: 0x0d47a1, roughness: 0.7 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

    // ---------- Kaki: pinggul -> lutut -> pergelangan kaki ----------
    this.legs = [];
    for (const side of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.1, HIP_Y, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, THIGH - 0.1, 4, 8), shorts);
      thigh.position.y = -THIGH / 2;
      const knee = new THREE.Group();
      knee.position.y = -THIGH;
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, SHIN - 0.08, 4, 8), skin);
      shin.position.y = -SHIN / 2;
      const ankle = new THREE.Group();
      ankle.position.y = -SHIN;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24), shoe);
      foot.position.set(0, -0.015, 0.05);
      ankle.add(foot);
      knee.add(shin, ankle);
      hip.add(thigh, knee);
      this.root.add(hip);
      this.legs.push({ hip, knee, ankle });
    }

    // ---------- Badan atas (berputar dari pinggul untuk condong) ----------
    this.upper = new THREE.Group();
    this.upper.position.y = HIP_Y;
    this.root.add(this.upper);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.45, 6, 12), jersey);
    torso.position.y = 0.3;
    this.upper.add(torso);
    torso.add(this.makeNumber(8));

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), skin);
    head.position.y = 0.77;
    this.upper.add(head);
    this.head = head; // acuan titik tumpu kamera TPP

    // ---------- Lengan: bahu -> siku -> pergelangan -> telapak ----------
    // Pemain menghadap +z, jadi tangan KANAN ada di x negatif.
    this.arms = {};
    for (const [key, side] of [['R', -1], ['L', 1]]) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.27, 0.55, 0);
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, UPPER_ARM - 0.08, 4, 8), skin);
      upperArm.position.y = -UPPER_ARM / 2;
      const elbow = new THREE.Group();
      elbow.position.y = -UPPER_ARM;
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, FOREARM - 0.08, 4, 8), skin);
      forearm.position.y = -FOREARM / 2;
      const wrist = new THREE.Group();
      wrist.position.y = -FOREARM;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.035), skin);
      hand.position.y = -0.065;
      // titik tumpu bola di depan telapak (telapak menghadap −z lokal tangan)
      const palm = new THREE.Object3D();
      palm.position.set(0, -0.08, -(0.02 + BALL_R));
      wrist.add(hand, palm);
      elbow.add(forearm, wrist);
      shoulder.add(upperArm, elbow);
      this.upper.add(shoulder);
      this.arms[key] = { side, shoulder, elbow, wrist, palm };
    }

    this.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.applyPose(this.pose);
  }

  makeNumber(n) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), 64, 70);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.25, 0.25),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    plane.position.set(0, 0.05, -0.205);
    plane.rotation.y = Math.PI; // menghadap ke belakang (punggung)
    return plane;
  }

  /** Arahkan badan pemain ke titik target (rotasi sumbu Y). */
  faceTowards(target) {
    const dx = target.x - this.root.position.x;
    const dz = target.z - this.root.position.z;
    this.root.rotation.y = Math.atan2(dx, dz);
  }

  /** Titik tumpu kamera TPP (dunia). Tinggi diambil dari kepala, jadi
   *  ikut naik-turun saat jalan, dip, dan lompat. Posisi x/z tepat di atas
   *  pusat badan supaya tidak bergeser saat badan berputar (yaw). */
  getEyePosition(out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    const y = this.head.getWorldPosition(out).y + 0.03;
    return out.set(this.root.position.x, y, this.root.position.z);
  }

  /** Sedang dalam gerakan menembak (bola belum lepas)? */
  get busy() { return this.state === 'gather' || this.state === 'rise'; }

  /** Mulai gerakan tembak. Dari ancang-ancang langsung naik (rise);
   *  tembakan cepat (Spasi) lewat fase gather dulu ke set point. */
  startShot() {
    this.shotFrom = clonePose(this.pose);
    this.shotTime = 0;
    this.state = this.state === 'charge' ? 'rise' : 'gather';
  }

  /** Terapkan pose ke sendi-sendi (forward kinematics). */
  applyPose(p) {
    this.upper.rotation.x = p.lean * D;
    for (const leg of this.legs) {
      leg.hip.rotation.x = -p.hip * D;               // paha ke depan
      leg.knee.rotation.x = p.knee * D;              // tulang kering ke belakang
      leg.ankle.rotation.x = -(p.knee - p.hip) * D;  // telapak kaki tetap datar
      if (this.jumpY > 0.01) leg.ankle.rotation.x += 0.5; // melayang: jinjit
    }
    for (const key of ['R', 'L']) {
      const arm = this.arms[key];
      const q = p[key];
      arm.shoulder.rotation.set(-q.a * D, 0, -arm.side * q.c * D); // angkat + rapat ke tengah
      arm.elbow.rotation.x = -q.e * D;
      arm.wrist.rotation.x = -q.w * D;
    }
    // Pinggul turun saat lutut menekuk supaya kaki tetap menapak lantai:
    // tinggi kaki = THIGH·cos(hip) + SHIN·cos(knee − hip)
    const legH = THIGH * Math.cos(p.hip * D) + SHIN * Math.cos((p.knee - p.hip) * D);
    this.root.position.y = this.jumpY - (THIGH + SHIN - legH);
  }

  /** Posisi bola (koordinat lokal root): di antara dua tangan (pegang)
   *  atau di telapak tangan kanan (set point / release). */
  getBallLocal(out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    _inv.copy(this.root.matrixWorld).invert();
    const r = this.arms.R.palm.getWorldPosition(_v1).applyMatrix4(_inv);
    const l = this.arms.L.palm.getWorldPosition(_v2).applyMatrix4(_inv);
    // pegang dua tangan: bola di tengah, kedua telapak di sisi bola
    const mx = 0, my = (r.y + l.y) / 2, mz = (r.z + l.z) / 2;
    const t = this.pose.ball;
    return out.set(mx + (r.x - mx) * t, my + (r.y - my) * t, mz + (r.z - mz) * t);
  }
  /** Posisi bola dalam koordinat dunia. */
  getBallPosition(out = new THREE.Vector3()) {
    return this.root.localToWorld(this.getBallLocal(out));
  }

  /**
   * Update animasi. Mengembalikan true tepat pada frame bola dilepas
   * (main.js lalu meluncurkan bola dengan fisika).
   */
  update(dt, moving, charging, chargeRatio) {
    const T = SHOT_TIMING;
    let released = false;
    const base = this.hasBall ? POSE.hold : POSE.relax;

    if (this.state === 'gather') {
      // tembakan cepat: angkat bola ke set point dalam 0.2 s
      this.shotTime += dt;
      const t = Math.min(this.shotTime / T.GATHER, 1);
      lerpPose(this.shotFrom, setPose(0.5), ease(t), this.pose);
      if (t >= 1) { this.state = 'rise'; this.shotFrom = clonePose(this.pose); this.shotTime = 0; }
    } else if (this.state === 'rise' || this.state === 'follow') {
      this.shotTime += dt;
      const t = this.shotTime;
      // lompatan: parabola y = 4H·s(1−s), s = waktu di udara / AIR
      const s = (t - T.TAKEOFF) / T.AIR;
      this.jumpY = s > 0 && s < 1 ? 4 * JUMP_H * s * (1 - s) : 0;

      if (t < T.RISE) {
        // kaki & lengan meluruskan bersamaan (satu irama, "one motion")
        lerpPose(this.shotFrom, POSE.release, ease(t / T.RISE), this.pose);
      } else {
        if (this.state === 'rise') { this.state = 'follow'; released = true; }
        const f = t - T.RISE;
        // snap pergelangan (0.1 s) -> gooseneck
        lerpPose(POSE.release, POSE.follow, easeOut(Math.min(f / 0.1, 1)), this.pose);
        this.pose.ball = this.hasBall ? 1 : 0;
        // mendarat: lutut menekuk lalu berdiri lagi
        const landT = T.TAKEOFF + T.AIR;
        if (t > landT) {
          const k = Math.sin(Math.min((t - landT) / 0.3, 1) * Math.PI);
          this.pose.hip += (POSE.land.hip - this.pose.hip) * k;
          this.pose.knee += (POSE.land.knee - this.pose.knee) * k;
          this.pose.lean += (POSE.land.lean - this.pose.lean) * k;
        }
        // kembali ke posisi siap
        const r = (f - T.FOLLOW_HOLD) / T.RECOVER;
        if (r > 0) lerpPose(clonePose(this.pose), base, ease(Math.min(r, 1)), this.pose);
        if (r >= 1) { this.state = 'idle'; this.jumpY = 0; }
      }
    } else if (charging) {
      // ancang-ancang: dip + bola naik ke set point (smoothing eksponensial)
      this.state = 'charge';
      lerpPose(this.pose, setPose(chargeRatio), 1 - Math.exp(-14 * dt), this.pose);
    } else {
      // jalan / diam sambil memegang bola
      lerpPose(this.pose, base, 1 - Math.exp(-10 * dt), this.pose);
      this.state = moving ? 'walk' : 'idle';
      if (moving) this.walkPhase += dt * 9;
    }

    this.applyPose(this.pose);

    // Siklus jalan ditambahkan di atas pose (kaki berayun berlawanan fase)
    if (this.state === 'walk') {
      const sw = Math.sin(this.walkPhase);
      this.legs.forEach((leg, i) => {
        const s = i === 0 ? sw : -sw;
        leg.hip.rotation.x += -s * 0.5;
        leg.knee.rotation.x += Math.max(0, s) * 0.6;
      });
      this.root.position.y += Math.abs(Math.cos(this.walkPhase)) * 0.03;
      if (!this.hasBall) {
        this.arms.R.shoulder.rotation.x += sw * 0.5;
        this.arms.L.shoulder.rotation.x -= sw * 0.5;
      }
    }
    return released;
  }
}
