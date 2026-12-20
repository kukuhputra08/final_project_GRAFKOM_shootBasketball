// =============================================================
// config.js — Semua konstanta (ukuran dalam meter, waktu dalam detik)
// Ukuran mengikuti standar lapangan basket FIBA.
// =============================================================

export const CONFIG = {
  // --- Fisika ---
  GRAVITY: 9.81,            // percepatan gravitasi (m/s^2)
  PHYSICS_STEP: 1 / 240,    // langkah integrasi fisika (detik)

  // --- Bola ---
  BALL_RADIUS: 0.12,        // jari-jari bola basket (diameter ~24 cm)
  // Titik lepas bola = posisi telapak tangan kanan saat pose "release"
  // (lengan lurus, di puncak lompatan) pada animasi di objects/player.js
  RELEASE_HEIGHT: 2.22,     // tinggi titik lepas bola dari lantai
  RELEASE_FORWARD: 0.23,    // jarak ke depan dari pusat badan pemain
  RELEASE_SIDE: 0.09,       // geser ke kanan (bola di depan mata/bahu kanan)
  RESTITUTION_FLOOR: 0.72,  // koefisien pantul lantai
  RESTITUTION_BOARD: 0.65,  // koefisien pantul papan
  RESTITUTION_RIM: 0.55,    // koefisien pantul ring
  FLOOR_FRICTION: 0.92,     // gesekan horizontal saat menyentuh lantai

  // --- Ring & papan ---
  RIM_HEIGHT: 3.05,         // tinggi ring dari lantai
  RIM_RADIUS: 0.225,        // jari-jari ring (diameter 45 cm)
  RIM_TUBE: 0.01,           // tebal besi ring
  BOARD_OFFSET: 0.375,      // jarak pusat ring ke permukaan papan
  BOARD_WIDTH: 1.8,
  BOARD_HEIGHT: 1.05,
  BOARD_BOTTOM: 2.9,        // tinggi sisi bawah papan

  // --- Lapangan ---
  COURT_LENGTH: 28,
  COURT_WIDTH: 15,
  // ring berada di (0, RIM_HEIGHT, 0). Garis baseline di z = -1.575
  BASELINE_Z: -1.575,

  // --- Pemain ---
  PLAYER_SPEED: 3.0,        // kecepatan jalan (m/s)
  PLAYER_START: { x: 0, z: 3 },

  // --- Kontrol tembakan ---
  ANGLE_MIN: 20,            // derajat
  ANGLE_MAX: 80,
  ANGLE_DEFAULT: 52,
  SPEED_MIN: 3,             // m/s
  SPEED_MAX: 12,
  SPEED_TOLERANCE: 0.05,    // selisih kecepatan yang masih dianggap "pas" di Info Fisika (m/s)
  CHARGE_RATE: 4,           // kenaikan kecepatan per detik saat klik ditahan

  // --- Permainan ---
  CHALLENGE_TIME: 60,       // durasi mode tantangan (detik)
};
