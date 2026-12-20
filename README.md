# 🏀 Physics Hoops 3D

Final Project Grafika Komputer — game tembakan basket 3D interaktif berbasis **Three.js** yang
menerapkan rumus **gerak parabola** untuk menghitung sudut dan kecepatan lemparan.

## Cara menjalankan

Cukup **double-click `index.html`** (Chrome / Edge / Firefox). Tidak butuh internet maupun server.

`index.html` memuat dua file hasil build:

- `dist/three.js`: library Three.js r187 + OrbitControls (bukan kode kami, tidak perlu dijelaskan)
- `dist/game.js`: gabungan semua file di `js/` (kode game kami). Di dalamnya setiap bagian diberi
  penanda asal filenya, misalnya `// js/objects/ball.js`.

Yang dijelaskan saat presentasi adalah file-file di folder `js/`, bukan isi `dist/`.
Setelah mengubah kode di folder `js/`, buat ulang hasil build-nya:

```bash
npm install      # sekali saja (butuh Node.js)
npm run build    # atau double-click build.bat
```

## Kontrol

| Tombol | Fungsi |
|---|---|
| W / S | maju / mundur (mendekat / menjauh ring) |
| A / D | geser kiri / kanan |
| Q / E atau scroll | ubah sudut lempar |
| Z / X | ubah kecepatan ±0.05 m/s |
| Tahan klik kiri | isi tenaga, lepas untuk melempar |
| Spasi | lempar dengan kecepatan saat ini |
| F | pakai saran sudut & kecepatan (mode Latihan) |
| Mouse | (kamera TPP) putar kamera di belakang pemain ke segala arah; pemain & arah tembakan mengikuti kamera. Klik layar untuk mengunci mouse, Esc untuk melepas |
| C | ganti kamera: TPP (orang ketiga, di belakang bahu) / Pemain / Bola / Bebas (orbit) |
| L | ganti lampu: Terang / Malam (lampu sorot) |
| M | ganti mode: Latihan / Tantangan 60 detik |
| G | buka / tutup **Galeri Objek 3D** |
| N | musik latar on / off |
| V | semua suara on / off (mute) |
| R | ulang |
| H | bantuan |

## Galeri Objek 3D (untuk demo)

Klik **🔍 Galeri Objek 3D** di layar awal atau tekan **G** saat bermain. Setiap objek ditampilkan
sendiri di scene terpisah, lengkap dengan nama, penjelasan, nama file, dan jumlah mesh/segitiga.

- Drag kiri = putar, drag kanan = geser, scroll = zoom
- ← / → atau tombol Sebelumnya/Berikutnya = ganti objek
- Tombol: Putar otomatis, Animasi (pemain jalan & melempar, jaring bergoyang, penonton bersorak),
  Wireframe (lihat susunan segitiga), Reset kamera
- G / Esc / tombol Tutup = kembali ke game (game dijeda selama galeri terbuka)

## Musik & efek suara (lihat `js/systems/audio.js`)

Semua suara **disintesis sendiri** dengan Web Audio API: tidak ada file audio, jadi tidak ada aset suara
yang perlu dicantumkan lisensinya. Prinsipnya: sumber (oscillator / white noise) → filter → gain dengan
envelope (attack cepat, decay eksponensial).

| Suara | Cara dibuat | Dipicu oleh |
|---|---|---|
| Musik latar 95 BPM (drum, bass, akor Am–F–C–G) | scheduler lookahead 16 langkah/bar | berjalan terus, dipelankan saat galeri/bantuan |
| Lemparan "wuss" | noise bandpass yang frekuensinya naik | `shoot()` |
| Pantulan lantai | sinus 150→55 Hz, volume ∝ kecepatan tumbukan | event `floor` dari fisika |
| Dentang ring | 4 nada tak harmonis (logam) | event `rim` |
| Papan pantul | nada kotak pendek + noise | event `board` |
| Swish + nada menang + sorakan | noise frekuensi tinggi, arpeggio, noise bertumpuk | event `score` (3 poin + klakson) |
| "Huu" meleset, langkah kaki, nada isi tenaga, bip 5 detik terakhir, buzzer, klik UI | oscillator / noise | aksi pemain & timer |

Efek visual tambahan: **kilatan layar** (hijau = 2 poin, emas = 3 poin) dan **getaran kamera** saat bola
menghantam ring/papan. Browser baru mengizinkan audio setelah klik, jadi audio aktif saat tombol
**Mulai Main** ditekan.

## Rumus fisika (lihat `js/systems/physics.js`)

- x(t) = v·cosθ·t,  y(t) = y₀ + v·sinθ·t − ½·g·t²
- Kecepatan yang dibutuhkan: **v = √( g·d² / (2·cos²θ·(d·tanθ − h)) )**
- Sudut kecepatan minimum: **tanθ = (h + √(h² + d²)) / d**
- Sudut masuk ring: **tanφ = tanθ − 2h/d** → saran memakai φ = 45°: **tanθ = 1 + 2h/d**
- Simulasi numerik: Euler semi-implisit (dt = 1/240 s), pantulan v' = v − (1+e)(v·n)n

Contoh: jarak 3 m, ring 3,05 m, bola dilepas di 2,22 m (h = 0,83 m) → θ ≈ 57°, v ≈ 6,27 m/s.

## Animasi form shooting

Gerakan tembak pemain meniru form shooting pemain basket asli (prinsip B.E.E.F.:
Balance, Eyes, Elbow, Follow-through). Tubuh pemain berupa rantai sendi
(pinggul → lutut → pergelangan kaki, bahu → siku → pergelangan tangan → telapak),
dan setiap fase adalah "pose" (kumpulan sudut sendi) yang diinterpolasi:

1. **Hold / triple threat**: bola dipegang dua tangan di depan pinggang.
2. **Dip + set point** (selama klik ditahan): lutut menekuk (makin besar tenaga, makin dalam),
   bola naik ke atas dahi, siku di bawah bola, pergelangan tertekuk ke belakang, tangan kiri jadi guide hand.
3. **Rise** (0,24 s setelah klik dilepas): kaki meluruskan dan melompat bersamaan dengan lengan
   meluruskan ke atas. Tinggi lompatan dari rumus parabola h = g·T²/8.
4. **Release**: bola baru diluncurkan oleh fisika tepat saat tangan sampai di titik lepas
   (2,22 m, sedikit di kanan depan kepala), jadi titik awal lintasan sama dengan posisi tangan.
5. **Follow-through**: pergelangan "snap" ke bawah (gooseneck), lengan ditahan lurus, lalu mendarat dengan lutut menekuk.

Bola selama dipegang selalu mengikuti posisi telapak tangan (forward kinematics), bukan titik tetap.


## Pemetaan ke syarat tugas

| Syarat | Implementasi | File |
|---|---|---|
| Objek 3D | lapangan, ring+papan+jaring, bola, pemain, tribun+penonton, papan skor, bangku, rak bola, lampu | `js/objects/` (satu file per objek) |
| Transformasi T/R/S | pemain berjalan (translasi), menghadap ring & bola berputar (rotasi), tribun di-scale & dicerminkan | `main.js`, `objects/player.js`, `objects/bleachers.js` |
| Kamera & navigasi | 4 mode kamera: TPP orang ketiga over-the-shoulder (Pointer Lock API, yaw/pitch dengan Euler YXZ, posisi kamera dari koordinat bola/spherical) + OrbitControls, perpindahan halus (lerp); kamera orbit di Galeri Objek | `systems/cameraRig.js`, `systems/objectViewer.js` |
| Material & tekstur | MeshStandard/Physical (kayu, logam, kaca), tekstur prosedural Canvas | `materials/textures.js` |
| Pencahayaan (≥2 jenis) | Hemisphere, Directional (bayangan), Spot (sorot ring & pemain), Point | `systems/lighting.js` |
| Animasi | form shooting pemain (dip → set point → lompat → release → follow-through), jalan, jaring bergoyang, penonton bersorak, confetti | `objects/player.js`, `objects/net.js`, `objects/bleachers.js`, `systems/particles.js` |
| Interaksi (≥2 jenis) | keyboard + mouse (klik tahan, scroll, drag orbit), tombol HUD | `systems/input.js` |
| Audio | musik latar + efek suara prosedural, tombol musik/suara | `systems/audio.js` |
| UI informatif | panel skor & status, sudut + power bar kecepatan, garis prediksi, notifikasi | `systems/ui.js`, `index.html` |
| Bantuan | layar petunjuk (H) + Galeri Objek 3D (G) untuk melihat tiap aset | `index.html`, `systems/objectViewer.js` |
| **Bonus** | **Physics simulation** (ditulis sendiri) + **Particle system** confetti + audio prosedural | `systems/physics.js`, `systems/particles.js` |

## Struktur folder

Kode dipisah per komponen: satu file untuk satu tugas. Objek 3D ada di `js/objects/`,
komponen pendukung (cahaya, kamera, fisika, input, UI, dll.) ada di `js/systems/`.

```
index.html                UI (memuat dist/three.js + dist/game.js)
dist/three.js             hasil build library Three.js, jangan diedit
dist/game.js              hasil build kode js/, jangan diedit langsung
build.mjs                 skrip build (esbuild)
css/style.css             gaya HUD
lib/                      Three.js r187 + OrbitControls (lisensi MIT), vendor.js
js/
├── main.js               titik masuk: menyusun scene, status game, game loop
├── config.js             konstanta (ukuran standar FIBA)
├── objects/              OBJEK 3D (aset), satu file per objek
│   ├── player.js         manusia/pemain + animasi jalan & lempar
│   ├── ball.js           bola basket
│   ├── hoop.js           ring + papan pantul + tiang
│   ├── net.js            jaring ring + animasi goyang
│   ├── court.js          lantai, garis lapangan, dinding arena
│   ├── bleachers.js      tribun + penonton + animasi sorak
│   ├── scoreboard.js     papan skor 3D
│   ├── bench.js          bangku cadangan
│   ├── ballRack.js       rak bola
│   ├── trajectoryLine.js garis prediksi lintasan
│   └── catalog.js        daftar objek + deskripsi untuk Galeri Objek
├── systems/              KOMPONEN PENDUKUNG
│   ├── renderer.js       renderer WebGL, scene, kamera dasar, resize
│   ├── lighting.js       4 jenis cahaya + mode malam
│   ├── cameraRig.js      4 mode kamera (TPP, Pemain, Bola, Bebas)
│   ├── physics.js        rumus parabola + simulasi bola & tabrakan
│   ├── particles.js      confetti
│   ├── input.js          keyboard & mouse
│   ├── ui.js             HUD
│   ├── audio.js          musik & efek suara (Web Audio API)
│   └── objectViewer.js   Galeri Objek 3D (scene terpisah + kamera orbit)
└── materials/
    └── textures.js       tekstur prosedural (Canvas 2D)
```

## Sumber aset

Semua model 3D dibuat dari primitif Three.js dan semua tekstur digambar prosedural dengan Canvas 2D
di dalam kode (tanpa file aset eksternal). Musik dan efek suara juga dibuat di dalam kode
(sintesis Web Audio API), bukan rekaman dari internet. Library: [Three.js](https://threejs.org) — MIT License.

## Penggunaan AI

Kerangka awal kode dibuat dengan bantuan Claude (Anthropic) sebagai alat bantu; seluruh kode telah
dipelajari dan dapat dijelaskan oleh anggota kelompok.
