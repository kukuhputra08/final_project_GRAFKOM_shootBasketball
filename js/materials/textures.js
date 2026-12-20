// =============================================================
// materials/textures.js — Tekstur dibuat sendiri secara prosedural memakai
// Canvas 2D (tidak perlu file gambar, bebas lisensi).
// =============================================================
import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(canvas, repeat = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Lantai kayu: papan-papan memanjang dengan variasi warna + serat. */
export function woodFloorTexture() {
  const [c, ctx] = makeCanvas(1024, 1024);
  const plank = 64;
  for (let y = 0; y < 1024; y += plank) {
    let x = -Math.random() * 400;
    while (x < 1024) {
      const len = 300 + Math.random() * 300;
      const l = 55 + Math.random() * 10;
      ctx.fillStyle = `hsl(32, 55%, ${l}%)`;
      ctx.fillRect(x, y, len, plank);
      // serat kayu
      ctx.strokeStyle = 'rgba(90,50,20,0.15)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        const yy = y + Math.random() * plank;
        ctx.moveTo(x, yy);
        ctx.bezierCurveTo(x + len / 3, yy + 4, x + (2 * len) / 3, yy - 4, x + len, yy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(60,30,10,0.5)';
      ctx.strokeRect(x, y, len, plank);
      x += len;
    }
  }
  const tex = toTexture(c, true);
  tex.repeat.set(6, 6);
  return tex;
}

/** Garis lapangan (setengah lapangan) digambar di atas kanvas transparan. */
export function courtLinesTexture(courtW, halfLen, ppm = 40) {
  // ppm = piksel per meter
  const W = courtW * ppm, H = halfLen * ppm;
  const [c, ctx] = makeCanvas(W, H);
  const m = (v) => v * ppm;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = m(0.05);

  // origin kanvas (0,0) = pojok baseline kiri. Ring berada 1.575 m dari baseline.
  const cx = W / 2, ringY = m(1.575);

  ctx.strokeRect(m(0.025), m(0.025), W - m(0.05), H - m(0.05)); // batas
  // area kunci (paint) 4.9 x 5.8 m
  ctx.fillStyle = 'rgba(180, 40, 40, 0.55)';
  ctx.fillRect(cx - m(2.45), 0, m(4.9), m(5.8));
  ctx.strokeRect(cx - m(2.45), 0, m(4.9), m(5.8));
  // lingkaran free throw
  ctx.beginPath();
  ctx.arc(cx, m(5.8), m(1.8), 0, Math.PI * 2);
  ctx.stroke();
  // garis tiga angka (6.75 m) + garis lurus di samping
  ctx.beginPath();
  const r3 = m(6.75);
  const side = m(6.6);
  const a = Math.acos(side / r3);
  ctx.moveTo(cx - side, 0);
  ctx.lineTo(cx - side, ringY + Math.sin(a) * r3);
  ctx.arc(cx, ringY, r3, Math.PI - a, a, true);
  ctx.lineTo(cx + side, 0);
  ctx.stroke();
  // lingkaran tengah (setengah)
  ctx.beginPath();
  ctx.arc(cx, H, m(1.8), Math.PI, 0);
  ctx.stroke();

  // penanda jarak 1 m dari ring (membantu memahami rumus)
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = `${m(0.35)}px sans-serif`;
  ctx.textAlign = 'center';
  for (let d = 2; d <= 8; d++) {
    ctx.fillRect(cx + m(7.0), ringY + m(d) - m(0.02), m(0.3), m(0.04));
    ctx.fillText(`${d}m`, cx + m(7.1), ringY + m(d) - m(0.08));
  }
  const tex = toTexture(c);
  return tex;
}

/** Bola basket: oranye dengan garis hitam (UV sphere: u = bujur, v = lintang). */
export function basketballTexture() {
  const [c, ctx] = makeCanvas(1024, 512);
  // warna dasar + bintik kulit
  ctx.fillStyle = '#d9621f';
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2);
  }
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 10;
  // ekuator
  ctx.beginPath(); ctx.moveTo(0, 256); ctx.lineTo(1024, 256); ctx.stroke();
  // dua meridian (garis vertikal pada u = 0, 0.25, 0.5, 0.75)
  for (const u of [0, 256, 512, 768]) {
    ctx.beginPath(); ctx.moveTo(u + 2, 0); ctx.lineTo(u + 2, 512); ctx.stroke();
  }
  // dua lengkung samping
  for (const u0 of [128, 640]) {
    ctx.beginPath();
    for (let y = 0; y <= 512; y += 4) {
      const t = (y / 512) * Math.PI;
      const x = u0 + Math.sin(t) * 100 * (y < 256 ? 1 : 1);
      if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return toTexture(c);
}

/** Papan pantul: putih transparan dengan kotak target merah. */
export function backboardTexture() {
  const [c, ctx] = makeCanvas(512, 300);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 0, 512, 300);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 290);
  ctx.strokeStyle = '#d32f2f';
  ctx.lineWidth = 8;
  // kotak target 59 x 45 cm (proporsional terhadap papan 180 x 105 cm)
  const w = 512 * (0.59 / 1.8), h = 300 * (0.45 / 1.05);
  ctx.strokeRect(256 - w / 2, 300 - h - 300 * (0.15 / 1.05), w, h);
  return toTexture(c);
}

/** Dinding arena: panel gelap dengan logo teks. */
export function wallTexture(text = 'GRAFKOM ARENA') {
  const [c, ctx] = makeCanvas(1024, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#1b2440');
  grad.addColorStop(1, '#0d1222');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(0, 200, 1024, 12);
  ctx.font = 'bold 90px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(text, 512, 140);
  const tex = toTexture(c, true);
  return tex;
}

/** Papan skor: kanvas yang digambar ulang setiap skor/waktu berubah. */
export class ScoreboardCanvas {
  constructor() {
    [this.canvas, this.ctx] = makeCanvas(512, 256);
    this.texture = toTexture(this.canvas);
    this.draw(0, 0, '--');
  }

  draw(score, attempts, timeText) {
    const ctx = this.ctx;
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 248);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5252';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('SKOR', 128, 50);
    ctx.fillText('WAKTU', 384, 50);
    ctx.fillStyle = '#ffeb3b';
    ctx.font = 'bold 110px monospace';
    ctx.fillText(String(score).padStart(2, '0'), 128, 160);
    ctx.fillStyle = '#4fc3f7';
    ctx.fillText(timeText, 384, 160);
    ctx.fillStyle = '#aaa';
    ctx.font = '26px monospace';
    ctx.fillText(`Tembakan: ${attempts}`, 256, 225);
    this.texture.needsUpdate = true;
  }
}
