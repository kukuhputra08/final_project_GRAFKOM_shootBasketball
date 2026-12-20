// =============================================================
// systems/objectViewer.js — Menu "Galeri Objek 3D" (tombol G).
// Menampilkan setiap objek dari objects/catalog.js satu per satu di
// scene terpisah, dengan kamera orbit yang bisa diputar, digeser,
// dan di-zoom. Dipakai untuk demo/presentasi aset.
// =============================================================
import * as THREE from 'three';
import { OrbitControls } from '../../lib/OrbitControls.js';
import { OBJECT_CATALOG } from '../objects/catalog.js';

const $ = (id) => document.getElementById(id);

export class ObjectViewer {
  constructor(renderer) {
    this.isOpen = false;
    this.index = 0;
    this.time = 0;
    this.animate = true;
    this.cache = new Map();   // objek dibuat sekali lalu disimpan
    this.current = null;

    // ----- Scene sendiri, terpisah dari arena -----
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a2035);
    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.01, 500);

    // Cahaya: hemisphere (cahaya lingkungan) + directional (bayangan)
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.4));
    this.sun = new THREE.DirectionalLight(0xffffff, 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(this.sun, this.sun.target);

    // Alas: lantai penerima bayangan + grid
    this.floor = new THREE.Mesh(
      new THREE.CircleGeometry(1, 64),
      new THREE.MeshStandardMaterial({ color: 0x2a3150, roughness: 0.9 })
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.grid = new THREE.GridHelper(2, 20, 0x5c6bc0, 0x39436b);
    this.grid.position.y = 0.001;
    this.scene.add(this.floor, this.grid);

    // Pivot: objek diletakkan di sini dan dipusatkan di titik (0, 0, 0)
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);

    // Kamera orbit: drag kiri = putar, drag kanan = geser, scroll = zoom
    this.controls = new OrbitControls(this.camera, renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.autoRotateSpeed = 1.5;
    this.controls.enabled = false;

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });

    this.buildMenu();
  }

  // ---------- UI (HTML) ----------
  buildMenu() {
    const list = $('viewer-list');
    OBJECT_CATALOG.forEach((item, i) => {
      const btn = document.createElement('button');
      btn.textContent = `${i + 1}. ${item.name}`;
      btn.onclick = () => this.show(i);
      list.appendChild(btn);
    });
    $('viewer-prev').onclick = () => this.prev();
    $('viewer-next').onclick = () => this.next();
    $('viewer-rotate').onclick = () => this.toggleAutoRotate();
    $('viewer-anim').onclick = () => this.toggleAnimation();
    $('viewer-wire').onclick = () => this.toggleWireframe();
    $('viewer-reset').onclick = () => this.frame();
  }

  updateMenu() {
    const item = OBJECT_CATALOG[this.index];
    $('viewer-title').textContent = `${this.index + 1}/${OBJECT_CATALOG.length} · ${item.name}`;
    $('viewer-desc').textContent = item.desc;
    $('viewer-stats').textContent = `File: js/${item.file} · ${this.stats(this.current)}`;
    [...$('viewer-list').children].forEach((b, i) => b.classList.toggle('active', i === this.index));
    $('viewer-rotate').classList.toggle('on', this.controls.autoRotate);
    $('viewer-anim').classList.toggle('on', this.animate);
    $('viewer-anim').disabled = !item.animate;
    $('viewer-wire').classList.toggle('on', !!this.wireframe);
  }

  /** Hitung jumlah mesh dan segitiga (instanced mesh dikali jumlah instance). */
  stats(obj) {
    let meshes = 0, tris = 0;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      const n = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const copies = o.isInstancedMesh ? o.count : 1;
      meshes += copies;
      tris += n * copies;
    });
    return `${meshes} mesh · ${Math.round(tris).toLocaleString('id-ID')} segitiga`;
  }

  // ---------- Buka / tutup ----------
  open() {
    this.isOpen = true;
    this.controls.enabled = true;
    document.body.classList.add('viewing');
    $('viewer').classList.remove('hidden');
    this.show(this.index);
  }

  close() {
    this.isOpen = false;
    this.controls.enabled = false;
    document.body.classList.remove('viewing');
    $('viewer').classList.add('hidden');
  }

  // ---------- Ganti objek ----------
  next() { this.show((this.index + 1) % OBJECT_CATALOG.length); }
  prev() { this.show((this.index - 1 + OBJECT_CATALOG.length) % OBJECT_CATALOG.length); }

  show(i) {
    this.index = i;
    const item = OBJECT_CATALOG[i];
    if (!this.cache.has(i)) {
      const obj = item.create();
      obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.cache.set(i, obj);
    }
    if (this.current) this.pivot.remove(this.current);
    this.current = this.cache.get(i);
    this.pivot.add(this.current);
    this.setWireframe(this.current, !!this.wireframe);
    this.time = 0;

    // Pusatkan objek: tengah di x/z = 0 dan bagian bawah tepat di lantai (translasi)
    this.current.position.set(0, 0, 0);
    this.current.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.current);
    const center = box.getCenter(new THREE.Vector3());
    this.current.position.set(-center.x, -box.min.y, -center.z);
    this.size = box.getSize(new THREE.Vector3());

    const showGrid = item.grid !== false;
    this.floor.visible = this.grid.visible = showGrid;
    const r = Math.max(this.size.x, this.size.z) * 0.75 + 0.5;
    this.floor.scale.setScalar(r);
    this.grid.scale.setScalar(r);

    this.frame();
    this.updateMenu();
  }

  /** Atur posisi kamera agar seluruh objek terlihat (berdasarkan bounding sphere). */
  frame() {
    const radius = this.size.length() / 2;
    // target sedikit di bawah tengah agar objek tampil di atas panel info
    const target = new THREE.Vector3(0, this.size.y * 0.38, 0);
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = (radius / Math.sin(fov / 2)) * 1.3;
    const dir = new THREE.Vector3(0.9, 0.55, 1.2).normalize();
    this.camera.position.copy(target).addScaledVector(dir, dist);
    this.camera.near = dist / 100;
    this.camera.far = dist * 20;
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(target);
    this.controls.minDistance = radius * 0.3;
    this.controls.maxDistance = dist * 4;
    this.controls.update();

    // cahaya matahari dan area bayangannya mengikuti ukuran objek
    this.sun.position.set(radius * 1.5, radius * 3, radius * 2);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -radius * 1.5;
    cam.right = cam.top = radius * 1.5;
    cam.near = 0.1;
    cam.far = radius * 8;
    cam.updateProjectionMatrix();
  }

  // ---------- Tombol opsi ----------
  toggleAutoRotate() { this.controls.autoRotate = !this.controls.autoRotate; this.updateMenu(); }
  toggleAnimation() { this.animate = !this.animate; this.updateMenu(); }
  toggleWireframe() {
    this.wireframe = !this.wireframe;
    this.setWireframe(this.current, this.wireframe);
    this.updateMenu();
  }

  setWireframe(obj, on) {
    obj.traverse((o) => {
      if (o.isMesh) for (const m of [].concat(o.material)) m.wireframe = on;
    });
  }

  // ---------- Per frame ----------
  update(dt) {
    this.controls.update();
    const item = OBJECT_CATALOG[this.index];
    if (this.animate && item.animate) {
      this.time += dt;
      item.animate(this.current, dt, this.time);
    }
  }
}
