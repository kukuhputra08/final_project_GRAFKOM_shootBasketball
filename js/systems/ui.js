// =============================================================
// systems/ui.js — Mengatur elemen HTML (HUD, power bar, overlay bantuan).
// =============================================================
import { CONFIG } from '../config.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor() {
    this.toastTimer = null;
  }

  updatePower(speed, need, angle) {
    $('power-angle').textContent = Math.round(angle);
    const range = CONFIG.SPEED_MAX - CONFIG.SPEED_MIN;
    const pct = ((speed - CONFIG.SPEED_MIN) / range) * 100;
    $('power-fill').style.width = `${Math.max(0, Math.min(100, pct))}%`;
    $('power-value').textContent = speed.toFixed(2);
    const target = $('power-target');
    if (need == null || need > CONFIG.SPEED_MAX) {
      target.style.display = 'none';
    } else {
      target.style.display = '';
      target.style.left = `${((need - CONFIG.SPEED_MIN) / range) * 100}%`;
    }
  }

  /**
   * Panel Info Fisika ringkas: jarak, waktu terbang, kecepatan yang pas,
   * dan status apakah kecepatan sekarang kurang / pas / terlalu kuat.
   */
  updatePhysics({ d, time, need, speed }) {
    $('p-dist').textContent = d.toFixed(2);
    $('p-time').textContent = time == null ? '-' : time.toFixed(2);
    $('p-need').textContent = need == null ? '-' : need.toFixed(2);
    const st = $('p-status');
    let cls = '', text;
    if (need == null) text = 'Sudut terlalu landai, naikkan sudut (E)';
    else if (need > CONFIG.SPEED_MAX) text = 'Terlalu jauh, maju dulu (W)';
    else if (Math.abs(speed - need) <= CONFIG.SPEED_TOLERANCE) { cls = 'ok'; text = '✓ Pas! Lempar sekarang'; }
    else if (speed < need) { cls = 'low'; text = `Kurang kuat, tambah ${(need - speed).toFixed(2)} m/s`; }
    else { cls = 'high'; text = `Terlalu kuat, kurangi ${(speed - need).toFixed(2)} m/s`; }
    st.className = `learn-only ${cls}`;
    st.textContent = text;
  }

  togglePhysics() {
    const show = !$('physics-panel').classList.toggle('hidden');
    const btn = $('btn-physics');
    btn.textContent = show ? '📐 Sembunyikan Fisika (I)' : '📐 Tampilkan Fisika (I)';
    btn.classList.toggle('off', !show);
    return show;
  }

  updateStatus({ score, made, attempts, timeLeft, mode, cam, light }) {
    $('s-score').textContent = score;
    $('s-made').textContent = `${made} / ${attempts}`;
    $('s-acc').textContent = attempts ? `${Math.round((made / attempts) * 100)}%` : '-';
    $('s-time').textContent = timeLeft == null ? '∞' : `${Math.ceil(timeLeft)} s`;
    $('s-mode').textContent = mode === 'latihan' ? 'Latihan' : 'Tantangan';
    $('s-cam').textContent = cam;
    $('s-light').textContent = light === 'terang' ? 'Terang' : 'Malam';
    document.body.classList.toggle('challenge', mode === 'tantangan');
  }

  toast(text, color = '#fff') {
    const el = $('toast');
    el.textContent = text;
    el.style.color = color;
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 1100);
  }

  toggleHelp(force) {
    const el = $('help');
    const show = force ?? el.classList.contains('hidden');
    el.classList.toggle('hidden', !show);
    return show;
  }

  showResult(text) {
    $('result-text').innerHTML = text;
    $('result').classList.remove('hidden');
  }

  /** Ikon tombol musik & suara di HUD. */
  setAudioButtons(musicOn, soundOn) {
    $('btn-music').textContent = musicOn ? '🎵 Musik (N)' : '🎵 Musik OFF (N)';
    $('btn-music').classList.toggle('off', !musicOn);
    $('btn-sound').textContent = soundOn ? '🔊 Suara (V)' : '🔇 Suara OFF (V)';
    $('btn-sound').classList.toggle('off', !soundOn);
  }

  hideResult() { $('result').classList.add('hidden'); }

  hideStart() { $('start').classList.add('hidden'); }

  showStart() { $('start').classList.remove('hidden'); }

  isOverlayOpen() {
    return ['start', 'help', 'result', 'viewer'].some((id) => !$(id).classList.contains('hidden'));
  }
}
