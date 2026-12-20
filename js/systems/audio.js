// =============================================================
// systems/audio.js — Musik latar + efek suara, SEMUA dibuat sendiri
// dengan Web Audio API (sintesis prosedural). Tidak ada file audio
// eksternal, jadi tidak ada masalah lisensi aset suara.
//
// Konsep dasar Web Audio:
//   sumber (Oscillator / buffer noise) -> filter -> gain (volume) -> output
// Envelope volume dibuat dengan setValueAtTime / exponentialRampToValueAtTime
// agar suara muncul dan menghilang halus (attack - decay).
//
// Kontrol: N = musik on/off, V = semua suara on/off (mute).
// Browser hanya mengizinkan audio setelah ada klik/tombol dari pengguna,
// karena itu unlock() dipanggil dari tombol "Mulai Main".
// =============================================================

export class GameAudio {
  constructor() {
    this.ctx = null;          // AudioContext dibuat saat unlock()
    this.musicOn = true;
    this.muted = false;
    this.step = 0;            // posisi ketukan musik (16 langkah per bar)
    this.nextNoteTime = 0;
    this.chargeOsc = null;    // nada naik saat mengisi tenaga
    this.footTimer = 0;
  }

  // ---------- Persiapan ----------
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());

    // Rantai gain: master -> (music, sfx, ambient)
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    // compressor mencegah suara pecah (clipping) saat banyak bunyi bersamaan
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.musicOn ? 0.32 : 0;
    this.musicGain.connect(this.master);
    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 0.9;
    this.sfxGain.connect(this.master);

    // Buffer white noise 2 detik (bahan dasar suara drum, sorakan, swish)
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.startCrowdAmbience();
    this.nextNoteTime = ctx.currentTime + 0.1;
  }

  get ready() { return this.ctx && this.ctx.state === 'running'; }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.ctx) this.fade(this.musicGain.gain, this.musicOn ? 0.32 : 0, 0.4);
    return this.musicOn;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.fade(this.master.gain, this.muted ? 0 : 0.8, 0.15);
    return !this.muted;
  }

  /** Musik dipelankan (misal saat galeri / bantuan terbuka). */
  duck(on) {
    if (!this.ctx || !this.musicOn) return;
    this.fade(this.musicGain.gain, on ? 0.12 : 0.32, 0.5);
  }

  fade(param, value, time) {
    const t = this.ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(value, t + time);
  }

  // ---------- Blok penyusun suara ----------
  /** Nada oscillator dengan envelope (attack cepat, decay eksponensial). */
  tone({ type = 'sine', freq = 440, freqEnd = null, start = 0, dur = 0.2, vol = 0.3, out = this.sfxGain }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /** Semburan noise yang difilter (filter: lowpass / highpass / bandpass). */
  noiseBurst({ filter = 'bandpass', freq = 1000, freqEnd = null, q = 1, start = 0, dur = 0.2,
    vol = 0.3, attack = 0.005, out = this.sfxGain }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + start;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * Math.max(0, 1.9 - dur)); // ambil potongan noise acak
    src.stop(t + dur + 0.05);
  }

  // ---------- Efek suara permainan ----------
  /** Lemparan: "wuss" (noise dengan filter yang frekuensinya naik). */
  shoot(power = 0.5) {
    if (!this.ready) return;
    this.stopCharge();
    this.noiseBurst({ filter: 'bandpass', freq: 400, freqEnd: 1800 + power * 1500, q: 1.5, dur: 0.35, vol: 0.35, attack: 0.08 });
  }

  /** Pantulan lantai: "dug" (sinus rendah yang turun nadanya). Volume ~ kecepatan tumbukan. */
  bounce(speed = 4) {
    if (!this.ready) return;
    const v = Math.min(1, speed / 7);
    this.tone({ type: 'sine', freq: 150, freqEnd: 55, dur: 0.18, vol: 0.6 * v + 0.05 });
    this.noiseBurst({ filter: 'lowpass', freq: 900, dur: 0.05, vol: 0.25 * v });
  }

  /** Kena ring: "klang" logam = beberapa nada tidak harmonis yang meluruh lama. */
  rim(speed = 4) {
    if (!this.ready) return;
    const v = Math.min(1, speed / 6) * 0.22 + 0.04;
    for (const [f, d] of [[620, 0.6], [1170, 0.45], [1630, 0.35], [2380, 0.25]]) {
      this.tone({ type: 'triangle', freq: f * (0.98 + Math.random() * 0.04), dur: d, vol: v });
    }
    this.noiseBurst({ filter: 'highpass', freq: 3000, dur: 0.04, vol: v });
  }

  /** Kena papan: "tok" kayu/kaca (nada menengah singkat + noise). */
  board(speed = 4) {
    if (!this.ready) return;
    const v = Math.min(1, speed / 7);
    this.tone({ type: 'square', freq: 210, freqEnd: 120, dur: 0.09, vol: 0.18 * v + 0.03 });
    this.noiseBurst({ filter: 'bandpass', freq: 1200, q: 2, dur: 0.08, vol: 0.3 * v });
  }

  /** Bola masuk jaring: "swish" (noise frekuensi tinggi, naik lalu turun). */
  swish() {
    if (!this.ready) return;
    this.noiseBurst({ filter: 'bandpass', freq: 5000, freqEnd: 2500, q: 0.8, dur: 0.4, vol: 0.4, attack: 0.04 });
  }

  /** Skor: swish + nada kemenangan + sorakan penonton. 3 poin = lebih meriah. */
  score(points = 2) {
    if (!this.ready) return;
    this.swish();
    const notes = points === 3 ? [523, 659, 784, 1047] : [523, 659, 784];
    notes.forEach((f, i) => this.tone({ type: 'triangle', freq: f, start: 0.12 + i * 0.09, dur: 0.35, vol: 0.18 }));
    this.cheer(points === 3 ? 1 : 0.7);
    if (points === 3) this.horn(0.1);
  }

  /** Sorakan penonton: banyak noise bandpass bertumpuk dengan frekuensi acak. */
  cheer(amount = 1) {
    if (!this.ready) return;
    for (let i = 0; i < 6; i++) {
      this.noiseBurst({
        filter: 'bandpass', freq: 500 + Math.random() * 1500, q: 3, start: Math.random() * 0.15,
        dur: 1.4 + Math.random() * 0.8, vol: 0.12 * amount, attack: 0.25,
      });
    }
    this.crowdBoost(amount);
  }

  /** Meleset: "huu..." penonton kecewa (nada rendah yang turun). */
  miss() {
    if (!this.ready) return;
    this.tone({ type: 'sawtooth', freq: 220, freqEnd: 150, dur: 0.6, vol: 0.05 });
    this.noiseBurst({ filter: 'bandpass', freq: 400, freqEnd: 250, q: 4, dur: 0.9, vol: 0.12, attack: 0.15 });
  }

  /** Klakson stadion (tiga gelombang kotak sedikit sumbang). */
  horn(start = 0, dur = 0.5) {
    if (!this.ready) return;
    for (const f of [233, 236, 466]) this.tone({ type: 'square', freq: f, start, dur, vol: 0.07 });
  }

  /** Buzzer akhir tantangan. */
  buzzer() {
    if (!this.ready) return;
    for (const f of [180, 183]) this.tone({ type: 'sawtooth', freq: f, dur: 1.2, vol: 0.15 });
    this.cheer(0.6);
  }

  /** Bip hitung mundur 5 detik terakhir. */
  beep(high = false) {
    if (!this.ready) return;
    this.tone({ type: 'square', freq: high ? 1320 : 880, dur: 0.12, vol: 0.08 });
  }

  /** Klik UI / ganti kamera / lampu / mode. */
  click() {
    if (!this.ready) return;
    this.tone({ type: 'sine', freq: 1200, freqEnd: 800, dur: 0.06, vol: 0.12 });
  }

  /** Langkah kaki (decitan sepatu kecil), dipanggil tiap frame saat berjalan. */
  footsteps(dt, moving) {
    if (!this.ready || !moving) { this.footTimer = 0; return; }
    this.footTimer -= dt;
    if (this.footTimer <= 0) {
      this.footTimer = 0.32;
      this.noiseBurst({ filter: 'lowpass', freq: 500, dur: 0.05, vol: 0.12 });
      if (Math.random() < 0.15) {
        this.tone({ type: 'sine', freq: 1800 + Math.random() * 600, freqEnd: 2600, dur: 0.08, vol: 0.03 });
      }
    }
  }

  /** Saat klik ditahan: nada naik-turun mengikuti besar tenaga (0..1). */
  charge(ratio) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    if (!this.chargeOsc) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.05);
      osc.connect(g).connect(this.sfxGain);
      osc.start();
      this.chargeOsc = { osc, g };
    }
    this.chargeOsc.osc.frequency.setTargetAtTime(220 + ratio * 660, t, 0.02);
  }

  stopCharge() {
    if (!this.chargeOsc) return;
    const t = this.ctx.currentTime;
    const { osc, g } = this.chargeOsc;
    g.gain.setTargetAtTime(0.0001, t, 0.02);
    osc.stop(t + 0.1);
    this.chargeOsc = null;
  }

  // ---------- Suasana penonton (latar terus-menerus) ----------
  startCrowdAmbience() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 700;
    f.Q.value = 0.7;
    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0.03;
    src.connect(f).connect(this.crowdGain).connect(this.master);
    src.start();
  }

  crowdBoost(amount) {
    const t = this.ctx.currentTime;
    const g = this.crowdGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.03 + 0.09 * amount, t + 0.3);
    g.linearRampToValueAtTime(0.03, t + 3);
  }

  // ---------- Musik latar prosedural ----------
  // Beat 95 BPM, 16 langkah per bar (1 langkah = not 1/16).
  // Pola drum, bass, dan akor ditulis sebagai array; scheduler menjadwalkan
  // not sedikit ke depan (lookahead) supaya tempo stabil walau FPS naik-turun.
  update() {
    if (!this.ready) return;
    const ctx = this.ctx;
    const stepDur = 60 / 95 / 4;
    while (this.nextNoteTime < ctx.currentTime + 0.15) {
      const start = this.nextNoteTime - ctx.currentTime;
      this.playStep(this.step, Math.max(0, start), stepDur);
      this.nextNoteTime += stepDur;
      this.step = (this.step + 1) % 64; // 4 bar lalu berulang
    }
  }

  playStep(step, start, stepDur) {
    const out = this.musicGain;
    const s = step % 16;
    const bar = Math.floor(step / 16);
    // Drum
    const KICK = [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0];
    const SNARE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1];
    if (KICK[s]) this.tone({ type: 'sine', freq: 120, freqEnd: 40, start, dur: 0.25, vol: 0.8, out });
    if (SNARE[s]) this.noiseBurst({ filter: 'highpass', freq: 1500, start, dur: 0.15, vol: 0.35, out });
    if (s % 2 === 0) this.noiseBurst({ filter: 'highpass', freq: 8000, start, dur: 0.04, vol: s % 4 === 2 ? 0.18 : 0.1, out });

    // Progresi akor: Am - F - C - G (akar dalam Hz)
    const ROOTS = [110, 87.31, 130.81, 98];
    const CHORDS = [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 261.63, 329.63], [196, 246.94, 293.66]];
    const root = ROOTS[bar];
    // Bass
    const BASS = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 0]; // 2 = satu oktaf di atas
    if (BASS[s]) this.tone({ type: 'sawtooth', freq: root * (BASS[s] === 2 ? 2 : 1), start, dur: stepDur * 2, vol: 0.22, out });
    // Akor "stab" pendek
    if (s === 2 || s === 10) {
      for (const f of CHORDS[bar]) this.tone({ type: 'triangle', freq: f, start, dur: stepDur * 1.5, vol: 0.06, out });
    }
  }
}
