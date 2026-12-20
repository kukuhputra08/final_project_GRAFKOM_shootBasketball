(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // global-three:three
  var require_three = __commonJS({
    "global-three:three"(exports, module) {
      module.exports = window.THREE;
    }
  });

  // global-three:../../lib/OrbitControls.js
  var require_OrbitControls = __commonJS({
    "global-three:../../lib/OrbitControls.js"(exports, module) {
      module.exports = window.THREE;
    }
  });

  // js/main.js
  var THREE19 = __toESM(require_three());

  // js/config.js
  var CONFIG = {
    // --- Fisika ---
    GRAVITY: 9.81,
    // percepatan gravitasi (m/s^2)
    PHYSICS_STEP: 1 / 240,
    // langkah integrasi fisika (detik)
    // --- Bola ---
    BALL_RADIUS: 0.12,
    // jari-jari bola basket (diameter ~24 cm)
    // Titik lepas bola = posisi telapak tangan kanan saat pose "release"
    // (lengan lurus, di puncak lompatan) pada animasi di objects/player.js
    RELEASE_HEIGHT: 2.22,
    // tinggi titik lepas bola dari lantai
    RELEASE_FORWARD: 0.23,
    // jarak ke depan dari pusat badan pemain
    RELEASE_SIDE: 0.09,
    // geser ke kanan (bola di depan mata/bahu kanan)
    RESTITUTION_FLOOR: 0.72,
    // koefisien pantul lantai
    RESTITUTION_BOARD: 0.65,
    // koefisien pantul papan
    RESTITUTION_RIM: 0.55,
    // koefisien pantul ring
    FLOOR_FRICTION: 0.92,
    // gesekan horizontal saat menyentuh lantai
    // --- Ring & papan ---
    RIM_HEIGHT: 3.05,
    // tinggi ring dari lantai
    RIM_RADIUS: 0.225,
    // jari-jari ring (diameter 45 cm)
    RIM_TUBE: 0.01,
    // tebal besi ring
    BOARD_OFFSET: 0.375,
    // jarak pusat ring ke permukaan papan
    BOARD_WIDTH: 1.8,
    BOARD_HEIGHT: 1.05,
    BOARD_BOTTOM: 2.9,
    // tinggi sisi bawah papan
    // --- Lapangan ---
    COURT_LENGTH: 28,
    COURT_WIDTH: 15,
    // ring berada di (0, RIM_HEIGHT, 0). Garis baseline di z = -1.575
    BASELINE_Z: -1.575,
    // --- Pemain ---
    PLAYER_SPEED: 3,
    // kecepatan jalan (m/s)
    PLAYER_START: { x: 0, z: 3 },
    // --- Kontrol tembakan ---
    ANGLE_MIN: 20,
    // derajat
    ANGLE_MAX: 80,
    ANGLE_DEFAULT: 52,
    SPEED_MIN: 3,
    // m/s
    SPEED_MAX: 12,
    SPEED_TOLERANCE: 0.05,
    // selisih kecepatan yang masih dianggap "pas" di Info Fisika (m/s)
    CHARGE_RATE: 4,
    // kenaikan kecepatan per detik saat klik ditahan
    // --- Permainan ---
    CHALLENGE_TIME: 60
    // durasi mode tantangan (detik)
  };

  // js/systems/renderer.js
  var THREE = __toESM(require_three());
  function createRenderer(container) {
    const renderer2 = new THREE.WebGLRenderer({ antialias: true });
    renderer2.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer2.setSize(window.innerWidth, window.innerHeight);
    renderer2.shadowMap.enabled = true;
    renderer2.shadowMap.type = THREE.PCFShadowMap;
    renderer2.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer2.domElement);
    return renderer2;
  }
  function createScene() {
    const scene2 = new THREE.Scene();
    scene2.background = new THREE.Color(329485);
    scene2.fog = new THREE.Fog(329485, 25, 45);
    return scene2;
  }
  function createCamera() {
    const camera2 = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 100);
    camera2.position.set(0, 4, 7);
    return camera2;
  }
  function handleResize(renderer2, camera2) {
    window.addEventListener("resize", () => {
      camera2.aspect = window.innerWidth / window.innerHeight;
      camera2.updateProjectionMatrix();
      renderer2.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // js/systems/physics.js
  var THREE2 = __toESM(require_three());
  var g = CONFIG.GRAVITY;
  var DEG = Math.PI / 180;
  function requiredSpeed(d, h, angleDeg) {
    const th = angleDeg * DEG;
    const denom = 2 * Math.cos(th) ** 2 * (d * Math.tan(th) - h);
    if (denom <= 0) return null;
    return Math.sqrt(g * d * d / denom);
  }
  function optimalAngle(d, h) {
    return Math.atan((h + Math.sqrt(h * h + d * d)) / d) / DEG;
  }
  function entryAngle(d, h, angleDeg) {
    return Math.atan(Math.tan(angleDeg * DEG) - 2 * h / d) / DEG;
  }
  function recommendedAngle(d, h, entryDeg = 45) {
    return Math.atan(Math.tan(entryDeg * DEG) + 2 * h / d) / DEG;
  }
  function flightTime(d, v, angleDeg) {
    return d / (v * Math.cos(angleDeg * DEG));
  }
  function launchVelocity(dirXZ, v, angleDeg) {
    const th = angleDeg * DEG;
    const horiz = v * Math.cos(th);
    return new THREE2.Vector3(dirXZ.x * horiz, v * Math.sin(th), dirXZ.z * horiz);
  }
  function predictTrajectory(p0, v0, steps = 60, maxT = 2.5) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps * maxT;
      const y = p0.y + v0.y * t - 0.5 * g * t * t;
      if (y < 0) break;
      pts.push(new THREE2.Vector3(p0.x + v0.x * t, y, p0.z + v0.z * t));
    }
    return pts;
  }
  var RIM_CENTER = new THREE2.Vector3(0, CONFIG.RIM_HEIGHT, 0);
  var BOARD_Z = -CONFIG.BOARD_OFFSET;
  function reflect(vel, normal, e) {
    const vn = vel.dot(normal);
    if (vn < 0) vel.addScaledVector(normal, -(1 + e) * vn);
  }
  var BallBody = class {
    constructor() {
      this.pos = new THREE2.Vector3();
      this.vel = new THREE2.Vector3();
      this.active = false;
      this.scored = false;
      this.time = 0;
      this.events = [];
      this.spin = new THREE2.Vector3();
    }
    launch(p0, v0) {
      this.pos.copy(p0);
      this.vel.copy(v0);
      this.active = true;
      this.scored = false;
      this.time = 0;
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
      this.vel.y -= g * h;
      this.pos.addScaledVector(this.vel, h);
      if (!this.scored && prevY > RIM_CENTER.y && this.pos.y <= RIM_CENTER.y && this.vel.y < 0) {
        const dx = this.pos.x - RIM_CENTER.x;
        const dz = this.pos.z - RIM_CENTER.z;
        if (Math.hypot(dx, dz) < CONFIG.RIM_RADIUS) {
          this.scored = true;
          this.events.push({ type: "score", speed: -this.vel.y });
        }
      }
      if (this.pos.y < r) {
        this.pos.y = r;
        if (this.vel.y < -0.5) this.events.push({ type: "floor", speed: -this.vel.y });
        reflect(this.vel, new THREE2.Vector3(0, 1, 0), CONFIG.RESTITUTION_FLOOR);
        this.vel.x *= CONFIG.FLOOR_FRICTION;
        this.vel.z *= CONFIG.FLOOR_FRICTION;
      }
      const halfW = CONFIG.BOARD_WIDTH / 2;
      const inBoard = Math.abs(this.pos.x) < halfW + r && this.pos.y > CONFIG.BOARD_BOTTOM - r && this.pos.y < CONFIG.BOARD_BOTTOM + CONFIG.BOARD_HEIGHT + r;
      if (inBoard && this.pos.z - r < BOARD_Z && this.pos.z > BOARD_Z - 0.1) {
        this.pos.z = BOARD_Z + r;
        if (this.vel.z < -0.5) this.events.push({ type: "board", speed: -this.vel.z });
        reflect(this.vel, new THREE2.Vector3(0, 0, 1), CONFIG.RESTITUTION_BOARD);
      }
      const toBall = new THREE2.Vector3(this.pos.x - RIM_CENTER.x, 0, this.pos.z - RIM_CENTER.z);
      if (toBall.lengthSq() < 1e-8) toBall.set(1, 0, 0);
      toBall.normalize().multiplyScalar(CONFIG.RIM_RADIUS);
      const closest = RIM_CENTER.clone().add(toBall);
      const diff = this.pos.clone().sub(closest);
      const dist = diff.length();
      const minDist = r + CONFIG.RIM_TUBE;
      if (dist < minDist && dist > 1e-6) {
        const n = diff.divideScalar(dist);
        this.pos.copy(closest).addScaledVector(n, minDist);
        if (this.vel.dot(n) < -0.5) this.events.push({ type: "rim", speed: -this.vel.dot(n) });
        reflect(this.vel, n, CONFIG.RESTITUTION_RIM);
      }
      const lim = 20;
      if (Math.abs(this.pos.x) > lim) {
        this.pos.x = Math.sign(this.pos.x) * lim;
        this.vel.x *= -0.5;
      }
      if (this.pos.z > lim) {
        this.pos.z = lim;
        this.vel.z *= -0.5;
      }
      if (this.pos.z < -4) {
        this.pos.z = -4;
        this.vel.z *= -0.5;
      }
    }
    /** Bola dianggap selesai jika sudah lama atau hampir diam di lantai. */
    isFinished() {
      const resting = this.pos.y <= CONFIG.BALL_RADIUS + 0.01 && this.vel.length() < 0.6;
      return this.active && (this.time > 3.5 || this.time > 1 && resting);
    }
  };

  // js/systems/lighting.js
  var THREE3 = __toESM(require_three());
  var Lighting = class {
    constructor(scene2) {
      this.scene = scene2;
      this.mode = "terang";
      this.hemi = new THREE3.HemisphereLight(14543103, 9067051, 0.9);
      scene2.add(this.hemi);
      this.sun = new THREE3.DirectionalLight(16777215, 1.6);
      this.sun.position.set(6, 14, 10);
      this.sun.target.position.set(0, 0, 3);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      const s = this.sun.shadow.camera;
      s.left = -14;
      s.right = 14;
      s.top = 14;
      s.bottom = -14;
      s.near = 1;
      s.far = 40;
      this.sun.shadow.bias = -5e-4;
      scene2.add(this.sun, this.sun.target);
      this.hoopSpot = new THREE3.SpotLight(16774084, 0, 20, Math.PI / 9, 0.4, 1.2);
      this.hoopSpot.position.set(0, 7.5, 5);
      this.hoopSpot.target.position.set(0, CONFIG.RIM_HEIGHT, 0);
      this.hoopSpot.castShadow = true;
      scene2.add(this.hoopSpot, this.hoopSpot.target);
      this.playerSpot = new THREE3.SpotLight(12902655, 0, 20, Math.PI / 14, 0.5, 1.2);
      this.playerSpot.position.set(0, 7.5, 8);
      this.playerSpot.castShadow = true;
      scene2.add(this.playerSpot, this.playerSpot.target);
      this.points = [];
      const fixtureGeo = new THREE3.CylinderGeometry(0.35, 0.5, 0.25, 16);
      this.fixtureMat = new THREE3.MeshStandardMaterial({
        color: 2236962,
        emissive: 16774869,
        emissiveIntensity: 2
      });
      for (const x of [-7, 7]) for (const z of [-1, 7, 15]) {
        const p = new THREE3.PointLight(16774869, 18, 18, 1.6);
        p.position.set(x, 7.5, z);
        scene2.add(p);
        this.points.push(p);
        const fixture = new THREE3.Mesh(fixtureGeo, this.fixtureMat);
        fixture.position.set(x, 7.8, z);
        scene2.add(fixture);
      }
      this.applyMode();
    }
    toggle() {
      this.mode = this.mode === "terang" ? "malam" : "terang";
      this.applyMode();
      return this.mode;
    }
    applyMode() {
      const night = this.mode === "malam";
      this.hemi.intensity = night ? 0.18 : 0.9;
      this.sun.intensity = night ? 0 : 1.6;
      this.hoopSpot.intensity = night ? 120 : 0;
      this.playerSpot.intensity = night ? 90 : 0;
      for (const p of this.points) p.intensity = night ? 2 : 18;
      this.fixtureMat.emissiveIntensity = night ? 0.15 : 2;
    }
    /** Lampu sorot pemain mengikuti posisi pemain setiap frame. */
    update(playerPos) {
      this.playerSpot.target.position.copy(playerPos);
      this.playerSpot.position.set(playerPos.x * 0.5, 7.5, playerPos.z + 4);
    }
  };

  // js/systems/particles.js
  var THREE4 = __toESM(require_three());
  var MAX = 600;
  var Confetti = class {
    constructor(scene2) {
      this.positions = new Float32Array(MAX * 3);
      this.colors = new Float32Array(MAX * 3);
      this.velocities = Array.from({ length: MAX }, () => new THREE4.Vector3());
      this.life = new Float32Array(MAX);
      this.next = 0;
      const geo = new THREE4.BufferGeometry();
      geo.setAttribute("position", new THREE4.BufferAttribute(this.positions, 3));
      geo.setAttribute("color", new THREE4.BufferAttribute(this.colors, 3));
      this.points = new THREE4.Points(
        geo,
        new THREE4.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, depthWrite: false })
      );
      this.points.frustumCulled = false;
      for (let i = 0; i < MAX; i++) this.positions[i * 3 + 1] = -100;
      scene2.add(this.points);
    }
    burst(origin, count = 250) {
      const palette = [16732754, 16771899, 6942894, 4244735, 14696699, 16777215].map((h) => new THREE4.Color(h));
      for (let k = 0; k < count; k++) {
        const i = this.next;
        this.next = (this.next + 1) % MAX;
        this.positions.set([origin.x, origin.y, origin.z], i * 3);
        const a = Math.random() * Math.PI * 2;
        const up = 2 + Math.random() * 4;
        const out = 1 + Math.random() * 2.5;
        this.velocities[i].set(Math.cos(a) * out, up, Math.sin(a) * out);
        const c = palette[k % palette.length];
        this.colors.set([c.r, c.g, c.b], i * 3);
        this.life[i] = 2 + Math.random() * 1.5;
      }
    }
    update(dt) {
      for (let i = 0; i < MAX; i++) {
        if (this.life[i] <= 0) continue;
        this.life[i] -= dt;
        const v = this.velocities[i];
        v.y -= 4 * dt;
        v.multiplyScalar(0.985);
        const j = i * 3;
        this.positions[j] += v.x * dt;
        this.positions[j + 1] += v.y * dt;
        this.positions[j + 2] += v.z * dt;
        if (this.life[i] <= 0 || this.positions[j + 1] < 0) {
          this.life[i] = 0;
          this.positions[j + 1] = -100;
        }
      }
      this.points.geometry.attributes.position.needsUpdate = true;
      this.points.geometry.attributes.color.needsUpdate = true;
    }
  };

  // js/systems/cameraRig.js
  var THREE5 = __toESM(require_three());
  var import_OrbitControls = __toESM(require_OrbitControls());
  var MODES = ["tpp", "pemain", "bola", "bebas"];
  var RIM = new THREE5.Vector3(0, CONFIG.RIM_HEIGHT, 0);
  var PITCH_UP = THREE5.MathUtils.degToRad(75);
  var PITCH_DOWN = THREE5.MathUtils.degToRad(-60);
  var TPP_DISTANCE = 2.6;
  var TPP_SHOULDER = 0.6;
  var TPP_UP = 0.25;
  var MIN_CAM_Y = 0.25;
  var CameraRig = class {
    constructor(camera2, domElement) {
      this.camera = camera2;
      this.dom = domElement;
      this.modeIndex = 0;
      this.lookTarget = RIM.clone();
      this.yaw = Math.PI;
      this.pitch = 0;
      this.sensitivity = 22e-4;
      this.orbit = new import_OrbitControls.OrbitControls(camera2, domElement);
      this.orbit.enableDamping = true;
      this.orbit.target.copy(RIM);
      this.orbit.maxPolarAngle = Math.PI * 0.49;
      this.orbit.minDistance = 2;
      this.orbit.maxDistance = 30;
      this.orbit.enabled = false;
    }
    get mode() {
      return MODES[this.modeIndex];
    }
    next() {
      this.modeIndex = (this.modeIndex + 1) % MODES.length;
      this.orbit.enabled = this.mode === "bebas";
      if (this.orbit.enabled) this.orbit.target.copy(this.lookTarget);
      if (this.mode !== "tpp") this.unlock();
      return this.mode;
    }
    // ---------- Pointer Lock (kursor disembunyikan, mouse bebas berputar) ----------
    get locked() {
      return document.pointerLockElement === this.dom;
    }
    lock() {
      if (this.mode !== "tpp" || this.locked) return;
      try {
        this.dom.requestPointerLock()?.catch?.(() => {
        });
      } catch {
      }
    }
    unlock() {
      if (this.locked) document.exitPointerLock();
    }
    /** Putar kamera TPP berdasarkan gerakan mouse (piksel). */
    look(dx, dy) {
      this.yaw -= dx * this.sensitivity;
      this.pitch -= dy * this.sensitivity;
      this.pitch = THREE5.MathUtils.clamp(this.pitch, PITCH_DOWN, PITCH_UP);
    }
    /** Arah depan horizontal (dinormalisasi) dari yaw kamera TPP. */
    forward(out = new THREE5.Vector3()) {
      return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    }
    /**
     * Posisi kamera TPP untuk yaw/pitch saat ini:
     *   kamera = pivot − arahPandang·jarak + kanan·bahu + atas
     * arahPandang = (cos(pitch)·sin(yaw), sin(pitch), cos(pitch)·cos(yaw)),
     * jadi saat menengadah kamera turun ke belakang-bawah, saat menunduk naik.
     */
    tppPosition(pivot, out = new THREE5.Vector3()) {
      const cp = Math.cos(this.pitch);
      const look = new THREE5.Vector3(cp * Math.sin(this.yaw), Math.sin(this.pitch), cp * Math.cos(this.yaw));
      const right = new THREE5.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
      out.copy(pivot).addScaledVector(look, -TPP_DISTANCE).addScaledVector(right, TPP_SHOULDER);
      out.y = Math.max(out.y + TPP_UP, MIN_CAM_Y);
      return out;
    }
    /** Putar kamera TPP sampai crosshair (tengah layar) tepat mengarah ke target.
     *  Karena kamera bergeser ke bahu, posisinya ikut berubah saat yaw berubah,
     *  jadi dihitung ulang beberapa kali (iterasi) sampai konvergen. */
    lookAtPoint(pivot, target) {
      const cam = new THREE5.Vector3();
      for (let i = 0; i < 6; i++) {
        this.tppPosition(pivot, cam);
        const dx = target.x - cam.x, dz = target.z - cam.z;
        this.yaw = Math.atan2(dx, dz);
        this.pitch = THREE5.MathUtils.clamp(Math.atan2(target.y - cam.y, Math.hypot(dx, dz)), PITCH_DOWN, PITCH_UP);
      }
    }
    /** Titik yang ditunjuk crosshair pada jarak horizontal `dist` dari kamera. */
    aimPoint(dist, out = new THREE5.Vector3()) {
      return out.copy(this.camera.position).addScaledVector(this.forward(), dist);
    }
    /**
     * @param pivot titik tumpu kamera TPP (kepala pemain, dunia)
     */
    update(dt, playerPos, ballPos, ballActive, pivot) {
      if (this.mode === "bebas") {
        this.orbit.update();
        return;
      }
      if (this.mode === "tpp") {
        this.tppPosition(pivot, this.camera.position);
        this.camera.rotation.set(this.pitch, this.yaw + Math.PI, 0, "YXZ");
        const f = this.forward();
        this.lookTarget.copy(pivot).addScaledVector(f, 5 * Math.cos(this.pitch));
        this.lookTarget.y += 5 * Math.sin(this.pitch);
        return;
      }
      const desired = new THREE5.Vector3();
      const look = new THREE5.Vector3();
      const away = new THREE5.Vector3(playerPos.x - RIM.x, 0, playerPos.z - RIM.z);
      if (away.lengthSq() < 1e-4) away.set(0, 0, 1);
      away.normalize();
      if (this.mode === "bola" && ballActive) {
        const side = new THREE5.Vector3(-away.z, 0, away.x);
        desired.copy(ballPos).addScaledVector(side, 4).add(new THREE5.Vector3(0, 0.8, 0));
        desired.addScaledVector(away, 1.5);
        look.copy(ballPos);
      } else {
        const side = new THREE5.Vector3(-away.z, 0, away.x);
        desired.copy(playerPos).addScaledVector(away, 3.2).addScaledVector(side, -0.9);
        desired.y = 2.9;
        look.copy(RIM).add(new THREE5.Vector3(0, -0.6, 0));
      }
      const k = 1 - Math.exp(-6 * dt);
      this.camera.position.lerp(desired, k);
      this.lookTarget.lerp(look, k);
      this.camera.rotation.order = "XYZ";
      this.camera.lookAt(this.lookTarget);
    }
  };

  // js/systems/input.js
  var Input = class {
    constructor(domElement, actions) {
      this.keys = /* @__PURE__ */ new Set();
      this.mouseDown = false;
      this.actions = actions;
      window.addEventListener("keydown", (e) => {
        if (e.repeat && !["KeyQ", "KeyE", "KeyZ", "KeyX"].includes(e.code)) return;
        this.keys.add(e.code);
        if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
        actions.onKey?.(e.code);
      });
      window.addEventListener("keyup", (e) => this.keys.delete(e.code));
      window.addEventListener("blur", () => {
        this.keys.clear();
        this.mouseDown = false;
      });
      domElement.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        this.mouseDown = true;
        actions.onMouseDown?.();
      });
      window.addEventListener("mouseup", (e) => {
        if (e.button !== 0 || !this.mouseDown) return;
        this.mouseDown = false;
        actions.onMouseUp?.();
      });
      document.addEventListener("mousemove", (e) => {
        if (document.pointerLockElement !== domElement) return;
        actions.onMouseMove?.(e.movementX, e.movementY);
      });
      document.addEventListener("pointerlockchange", () => {
        actions.onLockChange?.(document.pointerLockElement === domElement);
      });
      domElement.addEventListener("wheel", (e) => {
        actions.onWheel?.(Math.sign(e.deltaY));
      }, { passive: true });
    }
    isDown(code) {
      return this.keys.has(code);
    }
    /** Vektor gerak dari WASD: x = kanan/kiri, y = maju/mundur. */
    moveAxis() {
      let x = 0, y = 0;
      if (this.isDown("KeyW")) y += 1;
      if (this.isDown("KeyS")) y -= 1;
      if (this.isDown("KeyA")) x -= 1;
      if (this.isDown("KeyD")) x += 1;
      return { x, y };
    }
  };

  // js/systems/ui.js
  var $ = (id) => document.getElementById(id);
  var UI = class {
    constructor() {
      this.toastTimer = null;
    }
    updatePower(speed, need, angle) {
      $("power-angle").textContent = Math.round(angle);
      const range = CONFIG.SPEED_MAX - CONFIG.SPEED_MIN;
      const pct = (speed - CONFIG.SPEED_MIN) / range * 100;
      $("power-fill").style.width = `${Math.max(0, Math.min(100, pct))}%`;
      $("power-value").textContent = speed.toFixed(2);
      const target = $("power-target");
      if (need == null || need > CONFIG.SPEED_MAX) {
        target.style.display = "none";
      } else {
        target.style.display = "";
        target.style.left = `${(need - CONFIG.SPEED_MIN) / range * 100}%`;
      }
    }
    /**
     * Panel Info Fisika ringkas: jarak, waktu terbang, kecepatan yang pas,
     * dan status apakah kecepatan sekarang kurang / pas / terlalu kuat.
     */
    updatePhysics({ d, time, need, speed }) {
      $("p-dist").textContent = d.toFixed(2);
      $("p-time").textContent = time == null ? "-" : time.toFixed(2);
      $("p-need").textContent = need == null ? "-" : need.toFixed(2);
      const st = $("p-status");
      let cls = "", text;
      if (need == null) text = "Sudut terlalu landai, naikkan sudut (E)";
      else if (need > CONFIG.SPEED_MAX) text = "Terlalu jauh, maju dulu (W)";
      else if (Math.abs(speed - need) <= CONFIG.SPEED_TOLERANCE) {
        cls = "ok";
        text = "\u2713 Pas! Lempar sekarang";
      } else if (speed < need) {
        cls = "low";
        text = `Kurang kuat, tambah ${(need - speed).toFixed(2)} m/s`;
      } else {
        cls = "high";
        text = `Terlalu kuat, kurangi ${(speed - need).toFixed(2)} m/s`;
      }
      st.className = `learn-only ${cls}`;
      st.textContent = text;
    }
    togglePhysics() {
      const show = !$("physics-panel").classList.toggle("hidden");
      const btn = $("btn-physics");
      btn.textContent = show ? "\u{1F4D0} Sembunyikan Fisika (I)" : "\u{1F4D0} Tampilkan Fisika (I)";
      btn.classList.toggle("off", !show);
      return show;
    }
    updateStatus({ score, made, attempts, timeLeft, mode, cam, light }) {
      $("s-score").textContent = score;
      $("s-made").textContent = `${made} / ${attempts}`;
      $("s-acc").textContent = attempts ? `${Math.round(made / attempts * 100)}%` : "-";
      $("s-time").textContent = timeLeft == null ? "\u221E" : `${Math.ceil(timeLeft)} s`;
      $("s-mode").textContent = mode === "latihan" ? "Latihan" : "Tantangan";
      $("s-cam").textContent = cam;
      $("s-light").textContent = light === "terang" ? "Terang" : "Malam";
      document.body.classList.toggle("challenge", mode === "tantangan");
    }
    toast(text, color = "#fff") {
      const el = $("toast");
      el.textContent = text;
      el.style.color = color;
      el.classList.add("show");
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.remove("show"), 1100);
    }
    toggleHelp(force) {
      const el = $("help");
      const show = force ?? el.classList.contains("hidden");
      el.classList.toggle("hidden", !show);
      return show;
    }
    showResult(text) {
      $("result-text").innerHTML = text;
      $("result").classList.remove("hidden");
    }
    /** Ikon tombol musik & suara di HUD. */
    setAudioButtons(musicOn, soundOn) {
      $("btn-music").textContent = musicOn ? "\u{1F3B5} Musik (N)" : "\u{1F3B5} Musik OFF (N)";
      $("btn-music").classList.toggle("off", !musicOn);
      $("btn-sound").textContent = soundOn ? "\u{1F50A} Suara (V)" : "\u{1F507} Suara OFF (V)";
      $("btn-sound").classList.toggle("off", !soundOn);
    }
    hideResult() {
      $("result").classList.add("hidden");
    }
    hideStart() {
      $("start").classList.add("hidden");
    }
    showStart() {
      $("start").classList.remove("hidden");
    }
    isOverlayOpen() {
      return ["start", "help", "result", "viewer"].some((id) => !$(id).classList.contains("hidden"));
    }
  };

  // js/systems/objectViewer.js
  var THREE18 = __toESM(require_three());
  var import_OrbitControls2 = __toESM(require_OrbitControls());

  // js/objects/catalog.js
  var THREE17 = __toESM(require_three());

  // js/objects/player.js
  var THREE6 = __toESM(require_three());
  var D = THREE6.MathUtils.DEG2RAD;
  var HIP_Y = 0.95;
  var THIGH = 0.44;
  var SHIN = 0.46;
  var UPPER_ARM = 0.29;
  var FOREARM = 0.27;
  var BALL_R = 0.12;
  var SHOT_TIMING = {
    GATHER: 0.2,
    // hanya untuk tembakan cepat (Spasi) tanpa ancang-ancang
    RISE: 0.24,
    // dari set point sampai bola lepas
    TAKEOFF: 0.08,
    // kaki meninggalkan lantai (di tengah fase rise)
    AIR: 0.32,
    // lama di udara -> tinggi lompatan g·T²/8 ≈ 0.126 m
    FOLLOW_HOLD: 0.45,
    // follow-through ditahan sesudah bola lepas
    RECOVER: 0.35
    // kembali ke posisi siap
  };
  var JUMP_H = 9.81 * SHOT_TIMING.AIR * SHOT_TIMING.AIR / 8;
  var POSE = {
    relax: {
      lean: 2,
      hip: 4,
      knee: 8,
      R: { a: 8, c: 4, e: 12, w: 0 },
      L: { a: 8, c: 4, e: 12, w: 0 },
      ball: 0
    },
    hold: {
      // triple threat: bola di depan pinggang
      lean: 8,
      hip: 14,
      knee: 24,
      R: { a: 22, c: 38, e: 62, w: 10 },
      L: { a: 22, c: 38, e: 62, w: 10 },
      ball: 0
    },
    set: {
      // set point (ditambah dip sesuai tenaga, lihat setPose())
      lean: 6,
      hip: 22,
      knee: 44,
      R: { a: 108, c: 26, e: 82, w: 60 },
      L: { a: 112, c: 42, e: 72, w: 25 },
      ball: 1
    },
    release: {
      // lengan lurus, bola lepas dari ujung jari
      lean: -2,
      hip: 0,
      knee: 2,
      R: { a: 165, c: 16, e: 4, w: 10 },
      L: { a: 122, c: 34, e: 42, w: 15 },
      ball: 1
    },
    follow: {
      // gooseneck: pergelangan "patah" ke bawah setelah snap
      lean: -2,
      hip: 0,
      knee: 2,
      R: { a: 162, c: 16, e: 4, w: -85 },
      L: { a: 118, c: 34, e: 46, w: 15 },
      ball: 1
    },
    land: { hip: 22, knee: 42, lean: 6 }
    // mendarat: lutut meredam
  };
  var ease = (t) => t * t * (3 - 2 * t);
  var easeOut = (t) => 1 - (1 - t) * (1 - t);
  function clonePose(p) {
    return { lean: p.lean, hip: p.hip, knee: p.knee, R: { ...p.R }, L: { ...p.L }, ball: p.ball };
  }
  function lerpPose(a, b, t, out = clonePose(a)) {
    const L = THREE6.MathUtils.lerp;
    out.lean = L(a.lean, b.lean, t);
    out.hip = L(a.hip, b.hip, t);
    out.knee = L(a.knee, b.knee, t);
    for (const s of ["R", "L"]) for (const k of ["a", "c", "e", "w"]) out[s][k] = L(a[s][k], b[s][k], t);
    out.ball = L(a.ball, b.ball, t);
    return out;
  }
  function setPose(ratio) {
    const p = clonePose(POSE.set);
    p.hip += 18 * ratio;
    p.knee += 36 * ratio;
    p.lean += 4 * ratio;
    return p;
  }
  var _v1 = new THREE6.Vector3();
  var _v2 = new THREE6.Vector3();
  var _inv = new THREE6.Matrix4();
  var Player = class {
    constructor() {
      this.root = new THREE6.Group();
      this.root.name = "Pemain";
      this.state = "idle";
      this.walkPhase = 0;
      this.shotTime = 0;
      this.hasBall = true;
      this.jumpY = 0;
      this.pose = clonePose(POSE.hold);
      this.shotFrom = null;
      const skin = new THREE6.MeshStandardMaterial({ color: 13010498, roughness: 0.6 });
      const jersey = new THREE6.MeshStandardMaterial({ color: 1402304, roughness: 0.7 });
      const shorts = new THREE6.MeshStandardMaterial({ color: 870305, roughness: 0.7 });
      const shoe = new THREE6.MeshStandardMaterial({ color: 16777215, roughness: 0.5 });
      this.legs = [];
      for (const side of [-1, 1]) {
        const hip = new THREE6.Group();
        hip.position.set(side * 0.1, HIP_Y, 0);
        const thigh = new THREE6.Mesh(new THREE6.CapsuleGeometry(0.08, THIGH - 0.1, 4, 8), shorts);
        thigh.position.y = -THIGH / 2;
        const knee = new THREE6.Group();
        knee.position.y = -THIGH;
        const shin = new THREE6.Mesh(new THREE6.CapsuleGeometry(0.065, SHIN - 0.08, 4, 8), skin);
        shin.position.y = -SHIN / 2;
        const ankle = new THREE6.Group();
        ankle.position.y = -SHIN;
        const foot = new THREE6.Mesh(new THREE6.BoxGeometry(0.11, 0.07, 0.24), shoe);
        foot.position.set(0, -0.015, 0.05);
        ankle.add(foot);
        knee.add(shin, ankle);
        hip.add(thigh, knee);
        this.root.add(hip);
        this.legs.push({ hip, knee, ankle });
      }
      this.upper = new THREE6.Group();
      this.upper.position.y = HIP_Y;
      this.root.add(this.upper);
      const torso = new THREE6.Mesh(new THREE6.CapsuleGeometry(0.2, 0.45, 6, 12), jersey);
      torso.position.y = 0.3;
      this.upper.add(torso);
      torso.add(this.makeNumber(8));
      const head = new THREE6.Mesh(new THREE6.SphereGeometry(0.13, 20, 16), skin);
      head.position.y = 0.77;
      this.upper.add(head);
      this.head = head;
      this.arms = {};
      for (const [key, side] of [["R", -1], ["L", 1]]) {
        const shoulder = new THREE6.Group();
        shoulder.position.set(side * 0.27, 0.55, 0);
        const upperArm = new THREE6.Mesh(new THREE6.CapsuleGeometry(0.058, UPPER_ARM - 0.08, 4, 8), skin);
        upperArm.position.y = -UPPER_ARM / 2;
        const elbow = new THREE6.Group();
        elbow.position.y = -UPPER_ARM;
        const forearm = new THREE6.Mesh(new THREE6.CapsuleGeometry(0.05, FOREARM - 0.08, 4, 8), skin);
        forearm.position.y = -FOREARM / 2;
        const wrist = new THREE6.Group();
        wrist.position.y = -FOREARM;
        const hand = new THREE6.Mesh(new THREE6.BoxGeometry(0.08, 0.13, 0.035), skin);
        hand.position.y = -0.065;
        const palm = new THREE6.Object3D();
        palm.position.set(0, -0.08, -(0.02 + BALL_R));
        wrist.add(hand, palm);
        elbow.add(forearm, wrist);
        shoulder.add(upperArm, elbow);
        this.upper.add(shoulder);
        this.arms[key] = { side, shoulder, elbow, wrist, palm };
      }
      this.root.traverse((o) => {
        if (o.isMesh) o.castShadow = true;
      });
      this.applyPose(this.pose);
    }
    makeNumber(n) {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 96px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(n), 64, 70);
      const tex = new THREE6.CanvasTexture(c);
      tex.colorSpace = THREE6.SRGBColorSpace;
      const plane = new THREE6.Mesh(
        new THREE6.PlaneGeometry(0.25, 0.25),
        new THREE6.MeshBasicMaterial({ map: tex, transparent: true })
      );
      plane.position.set(0, 0.05, -0.205);
      plane.rotation.y = Math.PI;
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
    getEyePosition(out = new THREE6.Vector3()) {
      this.root.updateMatrixWorld(true);
      const y = this.head.getWorldPosition(out).y + 0.03;
      return out.set(this.root.position.x, y, this.root.position.z);
    }
    /** Sedang dalam gerakan menembak (bola belum lepas)? */
    get busy() {
      return this.state === "gather" || this.state === "rise";
    }
    /** Mulai gerakan tembak. Dari ancang-ancang langsung naik (rise);
     *  tembakan cepat (Spasi) lewat fase gather dulu ke set point. */
    startShot() {
      this.shotFrom = clonePose(this.pose);
      this.shotTime = 0;
      this.state = this.state === "charge" ? "rise" : "gather";
    }
    /** Terapkan pose ke sendi-sendi (forward kinematics). */
    applyPose(p) {
      this.upper.rotation.x = p.lean * D;
      for (const leg of this.legs) {
        leg.hip.rotation.x = -p.hip * D;
        leg.knee.rotation.x = p.knee * D;
        leg.ankle.rotation.x = -(p.knee - p.hip) * D;
        if (this.jumpY > 0.01) leg.ankle.rotation.x += 0.5;
      }
      for (const key of ["R", "L"]) {
        const arm = this.arms[key];
        const q = p[key];
        arm.shoulder.rotation.set(-q.a * D, 0, -arm.side * q.c * D);
        arm.elbow.rotation.x = -q.e * D;
        arm.wrist.rotation.x = -q.w * D;
      }
      const legH = THIGH * Math.cos(p.hip * D) + SHIN * Math.cos((p.knee - p.hip) * D);
      this.root.position.y = this.jumpY - (THIGH + SHIN - legH);
    }
    /** Posisi bola (koordinat lokal root): di antara dua tangan (pegang)
     *  atau di telapak tangan kanan (set point / release). */
    getBallLocal(out = new THREE6.Vector3()) {
      this.root.updateMatrixWorld(true);
      _inv.copy(this.root.matrixWorld).invert();
      const r = this.arms.R.palm.getWorldPosition(_v1).applyMatrix4(_inv);
      const l = this.arms.L.palm.getWorldPosition(_v2).applyMatrix4(_inv);
      const mx = 0, my = (r.y + l.y) / 2, mz = (r.z + l.z) / 2;
      const t = this.pose.ball;
      return out.set(mx + (r.x - mx) * t, my + (r.y - my) * t, mz + (r.z - mz) * t);
    }
    /** Posisi bola dalam koordinat dunia. */
    getBallPosition(out = new THREE6.Vector3()) {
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
      if (this.state === "gather") {
        this.shotTime += dt;
        const t = Math.min(this.shotTime / T.GATHER, 1);
        lerpPose(this.shotFrom, setPose(0.5), ease(t), this.pose);
        if (t >= 1) {
          this.state = "rise";
          this.shotFrom = clonePose(this.pose);
          this.shotTime = 0;
        }
      } else if (this.state === "rise" || this.state === "follow") {
        this.shotTime += dt;
        const t = this.shotTime;
        const s = (t - T.TAKEOFF) / T.AIR;
        this.jumpY = s > 0 && s < 1 ? 4 * JUMP_H * s * (1 - s) : 0;
        if (t < T.RISE) {
          lerpPose(this.shotFrom, POSE.release, ease(t / T.RISE), this.pose);
        } else {
          if (this.state === "rise") {
            this.state = "follow";
            released = true;
          }
          const f = t - T.RISE;
          lerpPose(POSE.release, POSE.follow, easeOut(Math.min(f / 0.1, 1)), this.pose);
          this.pose.ball = this.hasBall ? 1 : 0;
          const landT = T.TAKEOFF + T.AIR;
          if (t > landT) {
            const k = Math.sin(Math.min((t - landT) / 0.3, 1) * Math.PI);
            this.pose.hip += (POSE.land.hip - this.pose.hip) * k;
            this.pose.knee += (POSE.land.knee - this.pose.knee) * k;
            this.pose.lean += (POSE.land.lean - this.pose.lean) * k;
          }
          const r = (f - T.FOLLOW_HOLD) / T.RECOVER;
          if (r > 0) lerpPose(clonePose(this.pose), base, ease(Math.min(r, 1)), this.pose);
          if (r >= 1) {
            this.state = "idle";
            this.jumpY = 0;
          }
        }
      } else if (charging) {
        this.state = "charge";
        lerpPose(this.pose, setPose(chargeRatio), 1 - Math.exp(-14 * dt), this.pose);
      } else {
        lerpPose(this.pose, base, 1 - Math.exp(-10 * dt), this.pose);
        this.state = moving ? "walk" : "idle";
        if (moving) this.walkPhase += dt * 9;
      }
      this.applyPose(this.pose);
      if (this.state === "walk") {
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
  };

  // js/objects/ball.js
  var THREE8 = __toESM(require_three());

  // js/materials/textures.js
  var THREE7 = __toESM(require_three());
  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d")];
  }
  function toTexture(canvas, repeat = false) {
    const tex = new THREE7.CanvasTexture(canvas);
    tex.colorSpace = THREE7.SRGBColorSpace;
    tex.anisotropy = 8;
    if (repeat) tex.wrapS = tex.wrapT = THREE7.RepeatWrapping;
    return tex;
  }
  function woodFloorTexture() {
    const [c, ctx] = makeCanvas(1024, 1024);
    const plank = 64;
    for (let y = 0; y < 1024; y += plank) {
      let x = -Math.random() * 400;
      while (x < 1024) {
        const len = 300 + Math.random() * 300;
        const l = 55 + Math.random() * 10;
        ctx.fillStyle = `hsl(32, 55%, ${l}%)`;
        ctx.fillRect(x, y, len, plank);
        ctx.strokeStyle = "rgba(90,50,20,0.15)";
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          const yy = y + Math.random() * plank;
          ctx.moveTo(x, yy);
          ctx.bezierCurveTo(x + len / 3, yy + 4, x + 2 * len / 3, yy - 4, x + len, yy);
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(60,30,10,0.5)";
        ctx.strokeRect(x, y, len, plank);
        x += len;
      }
    }
    const tex = toTexture(c, true);
    tex.repeat.set(6, 6);
    return tex;
  }
  function courtLinesTexture(courtW, halfLen, ppm = 40) {
    const W = courtW * ppm, H = halfLen * ppm;
    const [c, ctx] = makeCanvas(W, H);
    const m = (v) => v * ppm;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = m(0.05);
    const cx = W / 2, ringY = m(1.575);
    ctx.strokeRect(m(0.025), m(0.025), W - m(0.05), H - m(0.05));
    ctx.fillStyle = "rgba(180, 40, 40, 0.55)";
    ctx.fillRect(cx - m(2.45), 0, m(4.9), m(5.8));
    ctx.strokeRect(cx - m(2.45), 0, m(4.9), m(5.8));
    ctx.beginPath();
    ctx.arc(cx, m(5.8), m(1.8), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    const r3 = m(6.75);
    const side = m(6.6);
    const a = Math.acos(side / r3);
    ctx.moveTo(cx - side, 0);
    ctx.lineTo(cx - side, ringY + Math.sin(a) * r3);
    ctx.arc(cx, ringY, r3, Math.PI - a, a, true);
    ctx.lineTo(cx + side, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, H, m(1.8), Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = `${m(0.35)}px sans-serif`;
    ctx.textAlign = "center";
    for (let d = 2; d <= 8; d++) {
      ctx.fillRect(cx + m(7), ringY + m(d) - m(0.02), m(0.3), m(0.04));
      ctx.fillText(`${d}m`, cx + m(7.1), ringY + m(d) - m(0.08));
    }
    const tex = toTexture(c);
    return tex;
  }
  function basketballTexture() {
    const [c, ctx] = makeCanvas(1024, 512);
    ctx.fillStyle = "#d9621f";
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 9e3; i++) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
      ctx.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2);
    }
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(1024, 256);
    ctx.stroke();
    for (const u of [0, 256, 512, 768]) {
      ctx.beginPath();
      ctx.moveTo(u + 2, 0);
      ctx.lineTo(u + 2, 512);
      ctx.stroke();
    }
    for (const u0 of [128, 640]) {
      ctx.beginPath();
      for (let y = 0; y <= 512; y += 4) {
        const t = y / 512 * Math.PI;
        const x = u0 + Math.sin(t) * 100 * (y < 256 ? 1 : 1);
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return toTexture(c);
  }
  function backboardTexture() {
    const [c, ctx] = makeCanvas(512, 300);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(0, 0, 512, 300);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 290);
    ctx.strokeStyle = "#d32f2f";
    ctx.lineWidth = 8;
    const w = 512 * (0.59 / 1.8), h = 300 * (0.45 / 1.05);
    ctx.strokeRect(256 - w / 2, 300 - h - 300 * (0.15 / 1.05), w, h);
    return toTexture(c);
  }
  function wallTexture(text = "GRAFKOM ARENA") {
    const [c, ctx] = makeCanvas(1024, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#1b2440");
    grad.addColorStop(1, "#0d1222");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = "#f5a623";
    ctx.fillRect(0, 200, 1024, 12);
    ctx.font = "bold 90px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText(text, 512, 140);
    const tex = toTexture(c, true);
    return tex;
  }
  var ScoreboardCanvas = class {
    constructor() {
      [this.canvas, this.ctx] = makeCanvas(512, 256);
      this.texture = toTexture(this.canvas);
      this.draw(0, 0, "--");
    }
    draw(score, attempts, timeText) {
      const ctx = this.ctx;
      ctx.fillStyle = "#05070d";
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 504, 248);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ff5252";
      ctx.font = "bold 30px monospace";
      ctx.fillText("SKOR", 128, 50);
      ctx.fillText("WAKTU", 384, 50);
      ctx.fillStyle = "#ffeb3b";
      ctx.font = "bold 110px monospace";
      ctx.fillText(String(score).padStart(2, "0"), 128, 160);
      ctx.fillStyle = "#4fc3f7";
      ctx.fillText(timeText, 384, 160);
      ctx.fillStyle = "#aaa";
      ctx.font = "26px monospace";
      ctx.fillText(`Tembakan: ${attempts}`, 256, 225);
      this.texture.needsUpdate = true;
    }
  };

  // js/objects/ball.js
  function createBall() {
    const ball2 = new THREE8.Mesh(
      new THREE8.SphereGeometry(CONFIG.BALL_RADIUS, 48, 32),
      new THREE8.MeshStandardMaterial({ map: basketballTexture(), roughness: 0.7 })
    );
    ball2.castShadow = true;
    ball2.name = "Bola";
    return ball2;
  }

  // js/objects/hoop.js
  var THREE10 = __toESM(require_three());

  // js/objects/net.js
  var THREE9 = __toESM(require_three());
  function createNet() {
    const ropes = 12, rings = 4, depth = 0.42;
    const pts = [];
    for (let j = 0; j <= rings; j++) {
      const t = j / rings;
      const r = CONFIG.RIM_RADIUS * (1 - 0.4 * t);
      for (let i = 0; i < ropes; i++) {
        const a = (i + j % 2 * 0.5) / ropes * Math.PI * 2;
        pts.push(new THREE9.Vector3(Math.cos(a) * r, -t * depth, Math.sin(a) * r));
      }
    }
    const idx = (j, i) => j * ropes + (i + ropes) % ropes;
    const segs = [];
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < ropes; i++) {
        segs.push(idx(j, i), idx(j + 1, i));
        segs.push(idx(j, i), idx(j + 1, i - 1 + j % 2));
      }
    }
    for (let j = 1; j <= rings; j++) for (let i = 0; i < ropes; i++) segs.push(idx(j, i), idx(j, i + 1));
    const geo = new THREE9.BufferGeometry().setFromPoints(pts);
    geo.setIndex(segs);
    const net = new THREE9.LineSegments(geo, new THREE9.LineBasicMaterial({ color: 16777215 }));
    net.userData = { base: pts.map((p) => p.clone()), wobble: 0, depth };
    return net;
  }
  function animateNet(net, dt) {
    const u = net.userData;
    if (u.wobble <= 1e-3) return;
    u.time = (u.time || 0) + dt;
    u.wobble *= Math.exp(-3 * dt);
    const pos = net.geometry.attributes.position;
    for (let k = 0; k < u.base.length; k++) {
      const b = u.base[k];
      const t = -b.y / u.depth;
      const s = Math.sin(u.time * 18 - t * 3) * u.wobble * t;
      pos.setXYZ(k, b.x * (1 - 0.3 * s), b.y - 0.08 * s * t, b.z * (1 - 0.3 * s));
    }
    pos.needsUpdate = true;
  }

  // js/objects/hoop.js
  function createHoop() {
    const group = new THREE10.Group();
    group.name = "Ring";
    const boardZ = -CONFIG.BOARD_OFFSET;
    const boardMat = new THREE10.MeshPhysicalMaterial({
      map: backboardTexture(),
      transparent: true,
      roughness: 0.05,
      metalness: 0,
      transmission: 0.3,
      thickness: 0.03,
      side: THREE10.DoubleSide
    });
    const board = new THREE10.Mesh(
      new THREE10.BoxGeometry(CONFIG.BOARD_WIDTH, CONFIG.BOARD_HEIGHT, 0.03),
      boardMat
    );
    board.position.set(0, CONFIG.BOARD_BOTTOM + CONFIG.BOARD_HEIGHT / 2, boardZ - 0.015);
    board.castShadow = true;
    group.add(board);
    const rimMat = new THREE10.MeshStandardMaterial({ color: 16734751, metalness: 0.8, roughness: 0.3 });
    const rim = new THREE10.Mesh(
      new THREE10.TorusGeometry(CONFIG.RIM_RADIUS, CONFIG.RIM_TUBE, 12, 48),
      rimMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, CONFIG.RIM_HEIGHT, 0);
    rim.castShadow = true;
    group.add(rim);
    const bracket = new THREE10.Mesh(new THREE10.BoxGeometry(0.12, 0.03, CONFIG.BOARD_OFFSET - CONFIG.RIM_RADIUS), rimMat);
    bracket.position.set(0, CONFIG.RIM_HEIGHT, boardZ + (CONFIG.BOARD_OFFSET - CONFIG.RIM_RADIUS) / 2);
    group.add(bracket);
    const poleMat = new THREE10.MeshStandardMaterial({ color: 2308445, metalness: 0.5, roughness: 0.5 });
    const pole = new THREE10.Mesh(new THREE10.CylinderGeometry(0.1, 0.12, 3.6, 16), poleMat);
    pole.position.set(0, 1.8, boardZ - 1.4);
    pole.castShadow = true;
    group.add(pole);
    const arm = new THREE10.Mesh(new THREE10.BoxGeometry(0.15, 0.15, 1.4), poleMat);
    arm.position.set(0, 3.45, boardZ - 0.7);
    group.add(arm);
    const base = new THREE10.Mesh(new THREE10.BoxGeometry(1.2, 0.4, 1.6), poleMat);
    base.position.set(0, 0.2, boardZ - 1.6);
    base.castShadow = true;
    group.add(base);
    const net = createNet();
    net.position.set(0, CONFIG.RIM_HEIGHT, 0);
    group.add(net);
    group.userData.net = net;
    group.userData.rim = rim;
    return group;
  }

  // js/objects/court.js
  var THREE11 = __toESM(require_three());
  function createCourt() {
    const group = new THREE11.Group();
    group.name = "Lapangan";
    const floor = new THREE11.Mesh(
      new THREE11.PlaneGeometry(44, 44),
      new THREE11.MeshStandardMaterial({ map: woodFloorTexture(), roughness: 0.45, metalness: 0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = 6;
    floor.receiveShadow = true;
    group.add(floor);
    const halfLen = CONFIG.COURT_LENGTH / 2;
    const lines = new THREE11.Mesh(
      new THREE11.PlaneGeometry(CONFIG.COURT_WIDTH, halfLen),
      new THREE11.MeshStandardMaterial({
        map: courtLinesTexture(CONFIG.COURT_WIDTH, halfLen),
        transparent: true,
        roughness: 0.4
      })
    );
    lines.rotation.x = -Math.PI / 2;
    lines.position.set(0, 2e-3, CONFIG.BASELINE_Z + halfLen / 2);
    lines.receiveShadow = true;
    group.add(lines);
    const wallMat = new THREE11.MeshStandardMaterial({ map: wallTexture(), roughness: 0.9 });
    wallMat.map.repeat.set(3, 1);
    const wallH = 8;
    const back = new THREE11.Mesh(new THREE11.PlaneGeometry(44, wallH), wallMat);
    back.position.set(0, wallH / 2, -6);
    group.add(back);
    for (const side of [-1, 1]) {
      const w = new THREE11.Mesh(new THREE11.PlaneGeometry(44, wallH), wallMat);
      w.position.set(side * 22, wallH / 2, 16);
      w.rotation.y = -side * Math.PI / 2;
      group.add(w);
    }
    const front = new THREE11.Mesh(new THREE11.PlaneGeometry(44, wallH), wallMat);
    front.position.set(0, wallH / 2, 28);
    front.rotation.y = Math.PI;
    group.add(front);
    const ceil = new THREE11.Mesh(
      new THREE11.PlaneGeometry(44, 34),
      new THREE11.MeshStandardMaterial({ color: 658712, roughness: 1 })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, wallH, 11);
    group.add(ceil);
    return group;
  }

  // js/objects/bleachers.js
  var THREE12 = __toESM(require_three());
  function createBleachers() {
    const group = new THREE12.Group();
    group.name = "Tribun";
    const stepMat = new THREE12.MeshStandardMaterial({ color: 3883602, roughness: 0.8 });
    const seatColors = [2001125, 15022389, 16635957, 4431943, 9315498, 16485376];
    const rows = 6, length = 20;
    for (const side of [-1, 1]) {
      const tribune = new THREE12.Group();
      for (let r = 0; r < rows; r++) {
        const step = new THREE12.Mesh(new THREE12.BoxGeometry(1, 0.45, length), stepMat);
        step.scale.set(1, r + 1, 1);
        step.position.set(r * 1, (r + 1) * 0.45 / 2, 0);
        step.receiveShadow = true;
        tribune.add(step);
        const count = 16;
        const people = new THREE12.InstancedMesh(
          new THREE12.CapsuleGeometry(0.18, 0.35, 4, 8),
          new THREE12.MeshStandardMaterial({ roughness: 0.8 }),
          count
        );
        const m = new THREE12.Matrix4();
        const col = new THREE12.Color();
        for (let i = 0; i < count; i++) {
          const z = -length / 2 + 0.8 + i * ((length - 1.6) / (count - 1));
          m.makeTranslation(r * 1, (r + 1) * 0.45 + 0.35, z + (Math.random() - 0.5) * 0.3);
          people.setMatrixAt(i, m);
          people.setColorAt(i, col.setHex(seatColors[(i + r) % seatColors.length]));
        }
        people.userData.baseY = (r + 1) * 0.45 + 0.35;
        people.userData.row = r;
        tribune.add(people);
      }
      tribune.position.set(side * 10, 0, 8);
      tribune.scale.x = side;
      group.add(tribune);
    }
    return group;
  }
  function animateCrowd(bleachers2, time, excitement) {
    const m = new THREE12.Matrix4();
    const p = new THREE12.Vector3(), q = new THREE12.Quaternion(), s = new THREE12.Vector3();
    bleachers2.traverse((obj) => {
      if (!obj.isInstancedMesh) return;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, m);
        m.decompose(p, q, s);
        const jump = Math.max(0, Math.sin(time * 12 + i * 1.7 + obj.userData.row)) * 0.25 * excitement;
        p.y = obj.userData.baseY + jump;
        m.compose(p, q, s);
        obj.setMatrixAt(i, m);
      }
      obj.instanceMatrix.needsUpdate = true;
    });
  }

  // js/objects/scoreboard.js
  var THREE13 = __toESM(require_three());
  function createScoreboard() {
    const group = new THREE13.Group();
    group.name = "PapanSkor";
    const sb = new ScoreboardCanvas();
    const frame = new THREE13.Mesh(
      new THREE13.BoxGeometry(4.3, 2.3, 0.3),
      new THREE13.MeshStandardMaterial({ color: 1118481, metalness: 0.6, roughness: 0.4 })
    );
    const screen = new THREE13.Mesh(
      new THREE13.PlaneGeometry(4, 2),
      // MeshBasicMaterial: tidak terpengaruh cahaya, seperti layar LED yang menyala
      new THREE13.MeshBasicMaterial({ map: sb.texture })
    );
    screen.position.z = 0.16;
    group.add(frame, screen);
    group.position.set(0, 6, -5.8);
    group.userData.canvas = sb;
    return group;
  }

  // js/objects/bench.js
  var THREE14 = __toESM(require_three());
  function createBench() {
    const group = new THREE14.Group();
    group.name = "Bangku";
    const wood = new THREE14.MeshStandardMaterial({ color: 9263659, roughness: 0.7 });
    const metal = new THREE14.MeshStandardMaterial({ color: 7829367, metalness: 0.9, roughness: 0.3 });
    const seat = new THREE14.Mesh(new THREE14.BoxGeometry(0.45, 0.06, 4), wood);
    seat.position.y = 0.45;
    const backrest = new THREE14.Mesh(new THREE14.BoxGeometry(0.06, 0.4, 4), wood);
    backrest.position.set(-0.2, 0.7, 0);
    group.add(seat, backrest);
    for (const z of [-1.8, 0, 1.8]) {
      const leg = new THREE14.Mesh(new THREE14.CylinderGeometry(0.03, 0.03, 0.45), metal);
      leg.position.set(0, 0.225, z);
      group.add(leg);
    }
    group.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    group.position.set(-8.3, 0, 6);
    return group;
  }

  // js/objects/ballRack.js
  var THREE15 = __toESM(require_three());
  function createBallRack() {
    const group = new THREE15.Group();
    group.name = "RakBola";
    const metal = new THREE15.MeshStandardMaterial({ color: 5592405, metalness: 0.9, roughness: 0.35 });
    const rail = new THREE15.CylinderGeometry(0.02, 0.02, 1.4);
    for (const y of [0.3, 0.75]) for (const x of [-0.15, 0.15]) {
      const r = new THREE15.Mesh(rail, metal);
      r.rotation.x = Math.PI / 2;
      r.position.set(x, y, 0);
      group.add(r);
    }
    for (const z of [-0.7, 0.7]) for (const x of [-0.15, 0.15]) {
      const leg = new THREE15.Mesh(new THREE15.CylinderGeometry(0.02, 0.02, 0.9), metal);
      leg.position.set(x, 0.45, z);
      group.add(leg);
    }
    const ballGeo = new THREE15.SphereGeometry(CONFIG.BALL_RADIUS, 24, 16);
    const ballMat = new THREE15.MeshStandardMaterial({ map: basketballTexture(), roughness: 0.7 });
    for (const y of [0.3 + 0.13, 0.75 + 0.13]) for (let i = 0; i < 5; i++) {
      const b = new THREE15.Mesh(ballGeo, ballMat);
      b.position.set(0, y, -0.55 + i * 0.27);
      b.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      b.castShadow = true;
      group.add(b);
    }
    group.position.set(8.4, 0, 1.5);
    return group;
  }

  // js/objects/trajectoryLine.js
  var THREE16 = __toESM(require_three());
  function createTrajectoryLine() {
    const geo = new THREE16.BufferGeometry();
    geo.setAttribute("position", new THREE16.Float32BufferAttribute(new Float32Array(3 * 64), 3));
    const line = new THREE16.Line(
      geo,
      new THREE16.LineDashedMaterial({ color: 58879, dashSize: 0.12, gapSize: 0.08 })
    );
    line.frustumCulled = false;
    return line;
  }
  function updateTrajectoryLine(line, points) {
    const pos = line.geometry.attributes.position;
    const n = Math.min(points.length, pos.count);
    for (let i = 0; i < n; i++) pos.setXYZ(i, points[i].x, points[i].y, points[i].z);
    line.geometry.setDrawRange(0, n);
    pos.needsUpdate = true;
    line.computeLineDistances();
  }

  // js/objects/catalog.js
  var OBJECT_CATALOG = [
    {
      name: "Pemain (Manusia)",
      file: "objects/player.js",
      desc: "Karakter dari Capsule, Sphere, dan Box yang disusun secara hierarki (scene graph): badan \u2192 bahu \u2192 siku \u2192 pergelangan tangan, pinggul \u2192 lutut \u2192 pergelangan kaki. Animasi tembakan meniru form shooting asli: pegang (triple threat) \u2192 dip & set point \u2192 lompat + lengan lurus \u2192 bola lepas \u2192 follow-through (gooseneck) \u2192 mendarat.",
      create() {
        const group = new THREE17.Group();
        const player2 = new Player();
        const ball2 = createBall();
        group.add(player2.root, ball2);
        group.userData = { player: player2, ball: ball2, vel: new THREE17.Vector3(), flying: false };
        player2.getBallPosition(ball2.position);
        return group;
      },
      // Demo berulang (5 s): jalan 1.5 s → diam → ancang-ancang 1 s → tembak
      animate(obj, dt, t) {
        const d = obj.userData;
        const { player: player2, ball: ball2 } = d;
        const phase = t % 5;
        if (phase < 0.1 && d.flying) {
          d.flying = false;
          player2.state = "idle";
        }
        const charging = phase >= 2 && phase < 3 && !d.flying;
        if (phase >= 3 && player2.state === "charge") player2.startShot();
        player2.hasBall = !d.flying;
        const released = player2.update(dt, phase < 1.5, charging, Math.min(1, Math.max(0, phase - 2)));
        if (released) {
          d.flying = true;
          d.vel.set(0, 4.2, 1.6).applyQuaternion(player2.root.quaternion);
        }
        if (d.flying) {
          d.vel.y -= 9.81 * dt;
          ball2.position.addScaledVector(d.vel, dt);
          ball2.rotation.x -= dt * 8;
          ball2.visible = ball2.position.y > 0;
        } else {
          ball2.visible = true;
          player2.getBallLocal(ball2.position).applyMatrix4(player2.root.matrix);
        }
      }
    },
    {
      name: "Bola Basket",
      file: "objects/ball.js",
      desc: "SphereGeometry dengan MeshStandardMaterial dan tekstur prosedural (warna oranye + garis hitam) yang digambar dengan Canvas 2D.",
      create: () => createBall(),
      animate(obj, dt) {
        obj.rotation.y += dt * 1.5;
        obj.rotation.x += dt * 0.6;
      }
    },
    {
      name: "Ring + Papan + Jaring",
      file: "objects/hoop.js, objects/net.js",
      desc: "Papan pantul kaca (MeshPhysicalMaterial, transmisi), ring Torus logam oranye, tiang Cylinder. Jaring dari LineSegments yang vertexnya dianimasikan (osilasi teredam).",
      create: () => createHoop(),
      animate(obj, dt, t) {
        const net = obj.userData.net;
        if (Math.floor(t / 2.5) !== net.userData.lastKick) {
          net.userData.lastKick = Math.floor(t / 2.5);
          net.userData.wobble = 1;
          net.userData.time = 0;
        }
        animateNet(net, dt);
      }
    },
    {
      name: "Lapangan & Arena",
      file: "objects/court.js",
      desc: "Lantai kayu (Plane + tekstur kayu prosedural), garis lapangan ukuran FIBA pada plane transparan, dinding bertuliskan GRAFKOM ARENA, dan langit-langit.",
      create: () => createCourt(),
      grid: false
    },
    {
      name: "Tribun & Penonton",
      file: "objects/bleachers.js",
      desc: "Anak tangga dari Box yang di-scale, tribun kiri dicerminkan (scale x = \u22121). Penonton memakai InstancedMesh (16 kapsul per baris, 1 draw call) dan bisa melompat bersorak.",
      create: () => createBleachers(),
      animate(obj, dt, t) {
        animateCrowd(obj, t, 0.5 + 0.5 * Math.sin(t));
      }
    },
    {
      name: "Papan Skor",
      file: "objects/scoreboard.js",
      desc: "Rangka Box logam + layar Plane dengan MeshBasicMaterial (tidak terpengaruh cahaya, seperti LED). Isinya tekstur Canvas yang digambar ulang saat skor berubah.",
      create: () => createScoreboard(),
      animate(obj, dt, t) {
        const sec = Math.floor(t);
        if (sec !== obj.userData.lastSec) {
          obj.userData.lastSec = sec;
          const left = 60 - sec % 61;
          obj.userData.canvas.draw(Math.floor(sec / 3) % 100, Math.floor(sec / 2), String(left).padStart(2, "0"));
        }
      }
    },
    {
      name: "Bangku Cadangan",
      file: "objects/bench.js",
      desc: "Dudukan dan sandaran dari Box dengan material kayu, kaki dari Cylinder dengan material logam (metalness tinggi).",
      create: () => createBench()
    },
    {
      name: "Rak Bola",
      file: "objects/ballRack.js",
      desc: "Rangka dari Cylinder logam dan 10 bola. Semua bola berbagi satu geometry dan satu material agar hemat memori.",
      create: () => createBallRack()
    },
    {
      name: "Garis Prediksi Lintasan",
      file: "objects/trajectoryLine.js",
      desc: "Line dengan LineDashedMaterial. Titik-titiknya dihitung dari rumus parabola p(t) = p\u2080 + v\u2080t + \xBDat\xB2 (contoh: \u03B8 = 55\xB0, v = 7 m/s).",
      create() {
        const group = new THREE17.Group();
        const line = createTrajectoryLine();
        const p0 = new THREE17.Vector3(0, 2, 0);
        const v0 = launchVelocity(new THREE17.Vector3(0, 0, -1), 7, 55);
        updateTrajectoryLine(line, predictTrajectory(p0, v0));
        const ball2 = createBall();
        ball2.position.copy(p0);
        group.add(line, ball2);
        return group;
      }
    }
  ];

  // js/systems/objectViewer.js
  var $2 = (id) => document.getElementById(id);
  var ObjectViewer = class {
    constructor(renderer2) {
      this.isOpen = false;
      this.index = 0;
      this.time = 0;
      this.animate = true;
      this.cache = /* @__PURE__ */ new Map();
      this.current = null;
      this.scene = new THREE18.Scene();
      this.scene.background = new THREE18.Color(1712181);
      this.camera = new THREE18.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.01, 500);
      this.scene.add(new THREE18.HemisphereLight(16777215, 4477030, 1.4));
      this.sun = new THREE18.DirectionalLight(16777215, 2.2);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      this.scene.add(this.sun, this.sun.target);
      this.floor = new THREE18.Mesh(
        new THREE18.CircleGeometry(1, 64),
        new THREE18.MeshStandardMaterial({ color: 2765136, roughness: 0.9 })
      );
      this.floor.rotation.x = -Math.PI / 2;
      this.floor.receiveShadow = true;
      this.grid = new THREE18.GridHelper(2, 20, 6056896, 3752811);
      this.grid.position.y = 1e-3;
      this.scene.add(this.floor, this.grid);
      this.pivot = new THREE18.Group();
      this.scene.add(this.pivot);
      this.controls = new import_OrbitControls2.OrbitControls(this.camera, renderer2.domElement);
      this.controls.enableDamping = true;
      this.controls.autoRotateSpeed = 1.5;
      this.controls.enabled = false;
      window.addEventListener("resize", () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
      });
      this.buildMenu();
    }
    // ---------- UI (HTML) ----------
    buildMenu() {
      const list = $2("viewer-list");
      OBJECT_CATALOG.forEach((item, i) => {
        const btn = document.createElement("button");
        btn.textContent = `${i + 1}. ${item.name}`;
        btn.onclick = () => this.show(i);
        list.appendChild(btn);
      });
      $2("viewer-prev").onclick = () => this.prev();
      $2("viewer-next").onclick = () => this.next();
      $2("viewer-rotate").onclick = () => this.toggleAutoRotate();
      $2("viewer-anim").onclick = () => this.toggleAnimation();
      $2("viewer-wire").onclick = () => this.toggleWireframe();
      $2("viewer-reset").onclick = () => this.frame();
    }
    updateMenu() {
      const item = OBJECT_CATALOG[this.index];
      $2("viewer-title").textContent = `${this.index + 1}/${OBJECT_CATALOG.length} \xB7 ${item.name}`;
      $2("viewer-desc").textContent = item.desc;
      $2("viewer-stats").textContent = `File: js/${item.file} \xB7 ${this.stats(this.current)}`;
      [...$2("viewer-list").children].forEach((b, i) => b.classList.toggle("active", i === this.index));
      $2("viewer-rotate").classList.toggle("on", this.controls.autoRotate);
      $2("viewer-anim").classList.toggle("on", this.animate);
      $2("viewer-anim").disabled = !item.animate;
      $2("viewer-wire").classList.toggle("on", !!this.wireframe);
    }
    /** Hitung jumlah mesh dan segitiga (instanced mesh dikali jumlah instance). */
    stats(obj) {
      let meshes = 0, tris = 0;
      obj.traverse((o) => {
        if (!o.isMesh) return;
        const g2 = o.geometry;
        const n = (g2.index ? g2.index.count : g2.attributes.position.count) / 3;
        const copies = o.isInstancedMesh ? o.count : 1;
        meshes += copies;
        tris += n * copies;
      });
      return `${meshes} mesh \xB7 ${Math.round(tris).toLocaleString("id-ID")} segitiga`;
    }
    // ---------- Buka / tutup ----------
    open() {
      this.isOpen = true;
      this.controls.enabled = true;
      document.body.classList.add("viewing");
      $2("viewer").classList.remove("hidden");
      this.show(this.index);
    }
    close() {
      this.isOpen = false;
      this.controls.enabled = false;
      document.body.classList.remove("viewing");
      $2("viewer").classList.add("hidden");
    }
    // ---------- Ganti objek ----------
    next() {
      this.show((this.index + 1) % OBJECT_CATALOG.length);
    }
    prev() {
      this.show((this.index - 1 + OBJECT_CATALOG.length) % OBJECT_CATALOG.length);
    }
    show(i) {
      this.index = i;
      const item = OBJECT_CATALOG[i];
      if (!this.cache.has(i)) {
        const obj = item.create();
        obj.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        this.cache.set(i, obj);
      }
      if (this.current) this.pivot.remove(this.current);
      this.current = this.cache.get(i);
      this.pivot.add(this.current);
      this.setWireframe(this.current, !!this.wireframe);
      this.time = 0;
      this.current.position.set(0, 0, 0);
      this.current.updateMatrixWorld(true);
      const box = new THREE18.Box3().setFromObject(this.current);
      const center = box.getCenter(new THREE18.Vector3());
      this.current.position.set(-center.x, -box.min.y, -center.z);
      this.size = box.getSize(new THREE18.Vector3());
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
      const target = new THREE18.Vector3(0, this.size.y * 0.38, 0);
      const fov = THREE18.MathUtils.degToRad(this.camera.fov);
      const dist = radius / Math.sin(fov / 2) * 1.3;
      const dir = new THREE18.Vector3(0.9, 0.55, 1.2).normalize();
      this.camera.position.copy(target).addScaledVector(dir, dist);
      this.camera.near = dist / 100;
      this.camera.far = dist * 20;
      this.camera.updateProjectionMatrix();
      this.controls.target.copy(target);
      this.controls.minDistance = radius * 0.3;
      this.controls.maxDistance = dist * 4;
      this.controls.update();
      this.sun.position.set(radius * 1.5, radius * 3, radius * 2);
      const cam = this.sun.shadow.camera;
      cam.left = cam.bottom = -radius * 1.5;
      cam.right = cam.top = radius * 1.5;
      cam.near = 0.1;
      cam.far = radius * 8;
      cam.updateProjectionMatrix();
    }
    // ---------- Tombol opsi ----------
    toggleAutoRotate() {
      this.controls.autoRotate = !this.controls.autoRotate;
      this.updateMenu();
    }
    toggleAnimation() {
      this.animate = !this.animate;
      this.updateMenu();
    }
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
  };

  // js/systems/audio.js
  var GameAudio = class {
    constructor() {
      this.ctx = null;
      this.musicOn = true;
      this.muted = false;
      this.step = 0;
      this.nextNoteTime = 0;
      this.chargeOsc = null;
      this.footTimer = 0;
    }
    // ---------- Persiapan ----------
    unlock() {
      if (this.ctx) {
        this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = this.ctx = new AC();
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      const comp = ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(ctx.destination);
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = this.musicOn ? 0.32 : 0;
      this.musicGain.connect(this.master);
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);
      const len = ctx.sampleRate * 2;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.startCrowdAmbience();
      this.nextNoteTime = ctx.currentTime + 0.1;
    }
    get ready() {
      return this.ctx && this.ctx.state === "running";
    }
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
    tone({ type = "sine", freq = 440, freqEnd = null, start = 0, dur = 0.2, vol = 0.3, out = this.sfxGain }) {
      const ctx = this.ctx;
      const t = ctx.currentTime + start;
      const osc = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
      g2.gain.setValueAtTime(1e-4, t);
      g2.gain.exponentialRampToValueAtTime(vol, t + 5e-3);
      g2.gain.exponentialRampToValueAtTime(1e-4, t + dur);
      osc.connect(g2).connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
    /** Semburan noise yang difilter (filter: lowpass / highpass / bandpass). */
    noiseBurst({
      filter = "bandpass",
      freq = 1e3,
      freqEnd = null,
      q = 1,
      start = 0,
      dur = 0.2,
      vol = 0.3,
      attack = 5e-3,
      out = this.sfxGain
    }) {
      const ctx = this.ctx;
      const t = ctx.currentTime + start;
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const f = ctx.createBiquadFilter();
      f.type = filter;
      f.frequency.setValueAtTime(freq, t);
      if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
      f.Q.value = q;
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(1e-4, t);
      g2.gain.exponentialRampToValueAtTime(vol, t + attack);
      g2.gain.exponentialRampToValueAtTime(1e-4, t + dur);
      src.connect(f).connect(g2).connect(out);
      src.start(t, Math.random() * Math.max(0, 1.9 - dur));
      src.stop(t + dur + 0.05);
    }
    // ---------- Efek suara permainan ----------
    /** Lemparan: "wuss" (noise dengan filter yang frekuensinya naik). */
    shoot(power = 0.5) {
      if (!this.ready) return;
      this.stopCharge();
      this.noiseBurst({ filter: "bandpass", freq: 400, freqEnd: 1800 + power * 1500, q: 1.5, dur: 0.35, vol: 0.35, attack: 0.08 });
    }
    /** Pantulan lantai: "dug" (sinus rendah yang turun nadanya). Volume ~ kecepatan tumbukan. */
    bounce(speed = 4) {
      if (!this.ready) return;
      const v = Math.min(1, speed / 7);
      this.tone({ type: "sine", freq: 150, freqEnd: 55, dur: 0.18, vol: 0.6 * v + 0.05 });
      this.noiseBurst({ filter: "lowpass", freq: 900, dur: 0.05, vol: 0.25 * v });
    }
    /** Kena ring: "klang" logam = beberapa nada tidak harmonis yang meluruh lama. */
    rim(speed = 4) {
      if (!this.ready) return;
      const v = Math.min(1, speed / 6) * 0.22 + 0.04;
      for (const [f, d] of [[620, 0.6], [1170, 0.45], [1630, 0.35], [2380, 0.25]]) {
        this.tone({ type: "triangle", freq: f * (0.98 + Math.random() * 0.04), dur: d, vol: v });
      }
      this.noiseBurst({ filter: "highpass", freq: 3e3, dur: 0.04, vol: v });
    }
    /** Kena papan: "tok" kayu/kaca (nada menengah singkat + noise). */
    board(speed = 4) {
      if (!this.ready) return;
      const v = Math.min(1, speed / 7);
      this.tone({ type: "square", freq: 210, freqEnd: 120, dur: 0.09, vol: 0.18 * v + 0.03 });
      this.noiseBurst({ filter: "bandpass", freq: 1200, q: 2, dur: 0.08, vol: 0.3 * v });
    }
    /** Bola masuk jaring: "swish" (noise frekuensi tinggi, naik lalu turun). */
    swish() {
      if (!this.ready) return;
      this.noiseBurst({ filter: "bandpass", freq: 5e3, freqEnd: 2500, q: 0.8, dur: 0.4, vol: 0.4, attack: 0.04 });
    }
    /** Skor: swish + nada kemenangan + sorakan penonton. 3 poin = lebih meriah. */
    score(points = 2) {
      if (!this.ready) return;
      this.swish();
      const notes = points === 3 ? [523, 659, 784, 1047] : [523, 659, 784];
      notes.forEach((f, i) => this.tone({ type: "triangle", freq: f, start: 0.12 + i * 0.09, dur: 0.35, vol: 0.18 }));
      this.cheer(points === 3 ? 1 : 0.7);
      if (points === 3) this.horn(0.1);
    }
    /** Sorakan penonton: banyak noise bandpass bertumpuk dengan frekuensi acak. */
    cheer(amount = 1) {
      if (!this.ready) return;
      for (let i = 0; i < 6; i++) {
        this.noiseBurst({
          filter: "bandpass",
          freq: 500 + Math.random() * 1500,
          q: 3,
          start: Math.random() * 0.15,
          dur: 1.4 + Math.random() * 0.8,
          vol: 0.12 * amount,
          attack: 0.25
        });
      }
      this.crowdBoost(amount);
    }
    /** Meleset: "huu..." penonton kecewa (nada rendah yang turun). */
    miss() {
      if (!this.ready) return;
      this.tone({ type: "sawtooth", freq: 220, freqEnd: 150, dur: 0.6, vol: 0.05 });
      this.noiseBurst({ filter: "bandpass", freq: 400, freqEnd: 250, q: 4, dur: 0.9, vol: 0.12, attack: 0.15 });
    }
    /** Klakson stadion (tiga gelombang kotak sedikit sumbang). */
    horn(start = 0, dur = 0.5) {
      if (!this.ready) return;
      for (const f of [233, 236, 466]) this.tone({ type: "square", freq: f, start, dur, vol: 0.07 });
    }
    /** Buzzer akhir tantangan. */
    buzzer() {
      if (!this.ready) return;
      for (const f of [180, 183]) this.tone({ type: "sawtooth", freq: f, dur: 1.2, vol: 0.15 });
      this.cheer(0.6);
    }
    /** Bip hitung mundur 5 detik terakhir. */
    beep(high = false) {
      if (!this.ready) return;
      this.tone({ type: "square", freq: high ? 1320 : 880, dur: 0.12, vol: 0.08 });
    }
    /** Klik UI / ganti kamera / lampu / mode. */
    click() {
      if (!this.ready) return;
      this.tone({ type: "sine", freq: 1200, freqEnd: 800, dur: 0.06, vol: 0.12 });
    }
    /** Langkah kaki (decitan sepatu kecil), dipanggil tiap frame saat berjalan. */
    footsteps(dt, moving) {
      if (!this.ready || !moving) {
        this.footTimer = 0;
        return;
      }
      this.footTimer -= dt;
      if (this.footTimer <= 0) {
        this.footTimer = 0.32;
        this.noiseBurst({ filter: "lowpass", freq: 500, dur: 0.05, vol: 0.12 });
        if (Math.random() < 0.15) {
          this.tone({ type: "sine", freq: 1800 + Math.random() * 600, freqEnd: 2600, dur: 0.08, vol: 0.03 });
        }
      }
    }
    /** Saat klik ditahan: nada naik-turun mengikuti besar tenaga (0..1). */
    charge(ratio) {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      if (!this.chargeOsc) {
        const osc = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        osc.type = "triangle";
        g2.gain.setValueAtTime(1e-4, t);
        g2.gain.exponentialRampToValueAtTime(0.05, t + 0.05);
        osc.connect(g2).connect(this.sfxGain);
        osc.start();
        this.chargeOsc = { osc, g: g2 };
      }
      this.chargeOsc.osc.frequency.setTargetAtTime(220 + ratio * 660, t, 0.02);
    }
    stopCharge() {
      if (!this.chargeOsc) return;
      const t = this.ctx.currentTime;
      const { osc, g: g2 } = this.chargeOsc;
      g2.gain.setTargetAtTime(1e-4, t, 0.02);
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
      f.type = "bandpass";
      f.frequency.value = 700;
      f.Q.value = 0.7;
      this.crowdGain = ctx.createGain();
      this.crowdGain.gain.value = 0.03;
      src.connect(f).connect(this.crowdGain).connect(this.master);
      src.start();
    }
    crowdBoost(amount) {
      const t = this.ctx.currentTime;
      const g2 = this.crowdGain.gain;
      g2.cancelScheduledValues(t);
      g2.setValueAtTime(g2.value, t);
      g2.linearRampToValueAtTime(0.03 + 0.09 * amount, t + 0.3);
      g2.linearRampToValueAtTime(0.03, t + 3);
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
        this.step = (this.step + 1) % 64;
      }
    }
    playStep(step, start, stepDur) {
      const out = this.musicGain;
      const s = step % 16;
      const bar = Math.floor(step / 16);
      const KICK = [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0];
      const SNARE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1];
      if (KICK[s]) this.tone({ type: "sine", freq: 120, freqEnd: 40, start, dur: 0.25, vol: 0.8, out });
      if (SNARE[s]) this.noiseBurst({ filter: "highpass", freq: 1500, start, dur: 0.15, vol: 0.35, out });
      if (s % 2 === 0) this.noiseBurst({ filter: "highpass", freq: 8e3, start, dur: 0.04, vol: s % 4 === 2 ? 0.18 : 0.1, out });
      const ROOTS = [110, 87.31, 130.81, 98];
      const CHORDS = [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 261.63, 329.63], [196, 246.94, 293.66]];
      const root = ROOTS[bar];
      const BASS = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 0];
      if (BASS[s]) this.tone({ type: "sawtooth", freq: root * (BASS[s] === 2 ? 2 : 1), start, dur: stepDur * 2, vol: 0.22, out });
      if (s === 2 || s === 10) {
        for (const f of CHORDS[bar]) this.tone({ type: "triangle", freq: f, start, dur: stepDur * 1.5, vol: 0.06, out });
      }
    }
  };

  // js/main.js
  var renderer = createRenderer(document.getElementById("app"));
  var scene = createScene();
  var camera = createCamera();
  handleResize(renderer, camera);
  scene.add(createCourt());
  var hoop = createHoop();
  scene.add(hoop);
  var bleachers = createBleachers();
  scene.add(bleachers);
  var scoreboard = createScoreboard();
  scene.add(scoreboard);
  scene.add(createBench());
  scene.add(createBallRack());
  var player = new Player();
  player.root.position.set(CONFIG.PLAYER_START.x, 0, CONFIG.PLAYER_START.z);
  scene.add(player.root);
  var ballMesh = createBall();
  scene.add(ballMesh);
  var ball = new BallBody();
  var trajectory = createTrajectoryLine();
  scene.add(trajectory);
  var lighting = new Lighting(scene);
  var confetti = new Confetti(scene);
  var rig = new CameraRig(camera, renderer.domElement);
  var ui = new UI();
  var viewer = new ObjectViewer(renderer);
  var audio = new GameAudio();
  var RIM2 = new THREE19.Vector3(0, CONFIG.RIM_HEIGHT, 0);
  var state = {
    started: false,
    angle: CONFIG.ANGLE_DEFAULT,
    speed: 6,
    charging: false,
    pendingShot: null,
    // {speed, angle} menunggu animasi sampai titik lepas
    chargeDir: 1,
    mode: "latihan",
    // 'latihan' | 'tantangan'
    score: 0,
    made: 0,
    attempts: 0,
    timeLeft: null,
    // null = tanpa batas waktu
    ended: false,
    shot: null,
    // info tembakan yang sedang melayang
    excitement: 0,
    // semangat penonton (0..1)
    time: 0,
    shake: 0,
    // kekuatan getaran kamera (efek saat bola kena ring/papan)
    lastBeep: null
    // detik terakhir yang sudah dibunyikan bip hitung mundur
  };
  function dirToRim() {
    const v = new THREE19.Vector3(RIM2.x - player.root.position.x, 0, RIM2.z - player.root.position.z);
    if (v.lengthSq() < 1e-6) v.set(0, 0, -1);
    return v.normalize();
  }
  function aimDir() {
    return rig.mode === "tpp" ? rig.forward() : dirToRim();
  }
  function releasePoint() {
    const f = aimDir();
    const right = new THREE19.Vector3(-f.z, 0, f.x);
    const p = player.root.position.clone().addScaledVector(f, CONFIG.RELEASE_FORWARD).addScaledVector(right, CONFIG.RELEASE_SIDE);
    p.y = CONFIG.RELEASE_HEIGHT;
    return p;
  }
  function shotDir(p0) {
    if (rig.mode === "tpp") {
      const cam = camera.position;
      const aim = rig.aimPoint(Math.hypot(RIM2.x - cam.x, RIM2.z - cam.z));
      return new THREE19.Vector3(aim.x - p0.x, 0, aim.z - p0.z).normalize();
    }
    return new THREE19.Vector3(RIM2.x - p0.x, 0, RIM2.z - p0.z).normalize();
  }
  function shotParams() {
    const p0 = releasePoint();
    const d = Math.hypot(RIM2.x - p0.x, RIM2.z - p0.z);
    const h = CONFIG.RIM_HEIGHT - CONFIG.RELEASE_HEIGHT;
    const need = requiredSpeed(d, h, state.angle);
    const optAngle = optimalAngle(d, h);
    const optSpeed = requiredSpeed(d, h, optAngle);
    const time = need ? flightTime(d, need, state.angle) : null;
    const entry = need ? entryAngle(d, h, state.angle) : null;
    const recAngle = recommendedAngle(d, h);
    return { p0, d, h, need, optAngle, optSpeed, time, entry, recAngle };
  }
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
    const playerDist = Math.hypot(player.root.position.x, player.root.position.z);
    state.shot = {
      d,
      need,
      angle: pending.angle,
      speed: pending.speed,
      points: playerDist >= 6.75 ? 3 : 2
    };
  }
  function applySuggestion() {
    if (state.mode !== "latihan") return;
    if (rig.mode === "tpp") aimCameraAtRim();
    const { d, h } = shotParams();
    state.angle = Math.round(recommendedAngle(d, h));
    state.speed = requiredSpeed(d, h, state.angle);
    audio.click();
    ui.toast(`Saran: \u03B8=${state.angle}\xB0, v=${state.speed.toFixed(2)} m/s`, "#80deea");
  }
  function resetPosition() {
    player.root.position.set(CONFIG.PLAYER_START.x, 0, CONFIG.PLAYER_START.z);
    ball.active = false;
    aimCameraAtRim();
  }
  function aimCameraAtRim() {
    const pivot = player.getEyePosition();
    rig.lookAtPoint(pivot, RIM2);
    rig.tppPosition(pivot, camera.position);
  }
  function resetGame() {
    state.score = 0;
    state.made = 0;
    state.attempts = 0;
    state.ended = false;
    state.lastBeep = null;
    state.timeLeft = state.mode === "tantangan" ? CONFIG.CHALLENGE_TIME : null;
    ui.hideResult();
    resetPosition();
  }
  function clampAngle() {
    state.angle = THREE19.MathUtils.clamp(state.angle, CONFIG.ANGLE_MIN, CONFIG.ANGLE_MAX);
  }
  function clampSpeed() {
    state.speed = THREE19.MathUtils.clamp(state.speed, CONFIG.SPEED_MIN, CONFIG.SPEED_MAX);
  }
  function openViewer() {
    if (viewer.isOpen || ball.active) return;
    state.charging = false;
    ui.toggleHelp(false);
    ui.hideStart();
    rig.unlock();
    rig.orbit.enabled = false;
    viewer.open();
    audio.click();
    audio.duck(true);
  }
  function closeViewer() {
    viewer.close();
    audio.click();
    audio.duck(false);
    rig.orbit.enabled = rig.mode === "bebas";
    if (!state.started) ui.showStart();
  }
  var input = new Input(renderer.domElement, {
    onKey(code) {
      if (viewer.isOpen) {
        if (code === "KeyG" || code === "Escape") closeViewer();
        else if (code === "KeyN") toggleMusic();
        else if (code === "KeyV") toggleSound();
        else if (code === "ArrowRight" || code === "KeyD") viewer.next();
        else if (code === "ArrowLeft" || code === "KeyA") viewer.prev();
        return;
      }
      if (code === "KeyN") {
        toggleMusic();
        return;
      }
      if (code === "KeyV") {
        toggleSound();
        return;
      }
      if (code === "KeyG") {
        openViewer();
        return;
      }
      if (code === "KeyH") {
        const open = ui.toggleHelp();
        if (open) rig.unlock();
        else if (state.started) rig.lock();
        audio.duck(open);
        audio.click();
        return;
      }
      if (code === "Escape") {
        ui.toggleHelp(false);
        audio.duck(false);
        return;
      }
      if (code === "KeyR") {
        resetGame();
        return;
      }
      if (ui.isOverlayOpen()) return;
      switch (code) {
        case "Space":
          shoot();
          break;
        case "KeyQ":
          state.angle -= 1;
          clampAngle();
          break;
        case "KeyE":
          state.angle += 1;
          clampAngle();
          break;
        case "KeyZ":
          state.speed -= 0.05;
          clampSpeed();
          break;
        case "KeyX":
          state.speed += 0.05;
          clampSpeed();
          break;
        case "KeyF":
          applySuggestion();
          break;
        case "KeyI":
          togglePhysicsPanel();
          break;
        case "KeyC": {
          audio.click();
          const prev = rig.mode;
          const mode = rig.next();
          if (mode === "tpp") {
            if (prev !== "tpp") aimCameraAtRim();
            rig.lock();
          }
          ui.toast(`Kamera: ${CAM_LABEL[mode]}`);
          break;
        }
        case "KeyL":
          audio.click();
          ui.toast(lighting.toggle() === "malam" ? "Lampu sorot \u{1F319}" : "Lampu terang \u2600\uFE0F");
          break;
        case "KeyM":
          state.mode = state.mode === "latihan" ? "tantangan" : "latihan";
          resetGame();
          audio.click();
          ui.toast(state.mode === "latihan" ? "Mode Latihan" : "Mode Tantangan: 60 detik!", "#ffcc80");
          break;
      }
    },
    onMouseDown() {
      if (rig.mode === "tpp" && !rig.locked) {
        if (state.started && !ui.isOverlayOpen()) rig.lock();
        return;
      }
      if (rig.mode === "bebas" || ball.active || player.busy || ui.isOverlayOpen() || state.ended) return;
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
      if (rig.mode === "tpp" && !ui.isOverlayOpen()) rig.look(dx, dy);
    },
    onLockChange(locked) {
      if (!locked && state.charging) {
        state.charging = false;
        audio.stopCharge();
      }
    },
    onWheel(dir) {
      if (rig.mode === "bebas" || ui.isOverlayOpen()) return;
      state.angle -= dir;
      clampAngle();
    }
  });
  document.getElementById("btn-start").onclick = () => {
    audio.unlock();
    audio.click();
    ui.hideStart();
    state.started = true;
    aimCameraAtRim();
    rig.lock();
  };
  document.getElementById("btn-help-close").onclick = () => {
    ui.toggleHelp(false);
    audio.duck(false);
    rig.lock();
  };
  document.getElementById("btn-music").onclick = (e) => {
    e.currentTarget.blur();
    toggleMusic();
  };
  document.getElementById("btn-sound").onclick = (e) => {
    e.currentTarget.blur();
    toggleSound();
  };
  window.addEventListener("pointerdown", () => audio.unlock(), { once: true });
  function toggleMusic() {
    audio.unlock();
    const on = audio.toggleMusic();
    ui.setAudioButtons(audio.musicOn, !audio.muted);
    ui.toast(on ? "Musik ON \u{1F3B5}" : "Musik OFF", "#ce93d8");
  }
  function toggleSound() {
    audio.unlock();
    const on = audio.toggleMute();
    ui.setAudioButtons(audio.musicOn, !audio.muted);
    ui.toast(on ? "Suara ON \u{1F50A}" : "Suara OFF \u{1F507}", "#ce93d8");
  }
  function togglePhysicsPanel() {
    audio.click();
    ui.toast(ui.togglePhysics() ? "Info Fisika ON" : "Info Fisika OFF", "#80deea");
  }
  document.getElementById("btn-physics").onclick = (e) => {
    e.currentTarget.blur();
    togglePhysicsPanel();
  };
  document.getElementById("btn-retry").onclick = () => {
    resetGame();
    rig.lock();
  };
  document.getElementById("btn-gallery").onclick = () => openViewer();
  document.getElementById("btn-gallery-hud").onclick = (e) => {
    e.currentTarget.blur();
    openViewer();
  };
  document.getElementById("viewer-close").onclick = () => closeViewer();
  function updatePlayer(dt) {
    const axis = input.moveAxis();
    const moving = (axis.x !== 0 || axis.y !== 0) && !state.charging && !player.busy && !ui.isOverlayOpen();
    if (moving) {
      const f = aimDir();
      const right = new THREE19.Vector3(-f.z, 0, f.x);
      const move = f.multiplyScalar(axis.y).addScaledVector(right, axis.x).normalize();
      player.root.position.addScaledVector(move, CONFIG.PLAYER_SPEED * dt);
      const p = player.root.position;
      p.x = THREE19.MathUtils.clamp(p.x, -7.2, 7.2);
      p.z = THREE19.MathUtils.clamp(p.z, CONFIG.BASELINE_Z + 0.4, 12);
      const r = Math.hypot(p.x, p.z);
      if (r < 0.9) {
        p.x *= 0.9 / r;
        p.z *= 0.9 / r;
      }
    }
    if (rig.mode === "tpp") player.root.rotation.y = rig.yaw;
    else player.faceTowards(RIM2);
    const ratio = (state.speed - CONFIG.SPEED_MIN) / (CONFIG.SPEED_MAX - CONFIG.SPEED_MIN);
    player.hasBall = !ball.active;
    if (player.update(dt, moving, state.charging, ratio)) releaseBall();
    audio.footsteps(dt, moving);
  }
  function updateCharge(dt) {
    if (!state.charging) return;
    state.speed += CONFIG.CHARGE_RATE * dt * state.chargeDir;
    if (state.speed >= CONFIG.SPEED_MAX) {
      state.speed = CONFIG.SPEED_MAX;
      state.chargeDir = -1;
    }
    if (state.speed <= CONFIG.SPEED_MIN) {
      state.speed = CONFIG.SPEED_MIN;
      state.chargeDir = 1;
    }
    audio.charge((state.speed - CONFIG.SPEED_MIN) / (CONFIG.SPEED_MAX - CONFIG.SPEED_MIN));
  }
  function updateBall(dt) {
    if (ball.active) {
      ball.update(dt);
      ballMesh.position.copy(ball.pos);
      const w = ball.spin.length();
      if (w > 0) ballMesh.rotateOnWorldAxis(ball.spin.clone().normalize(), w * dt);
      ball.spin.multiplyScalar(0.995);
      for (const e of ball.events) {
        if (e.type === "score") onScore();
        else playImpact(e);
      }
      ball.events.length = 0;
      if (ball.isFinished()) {
        ball.active = false;
        const s = state.shot;
        if (s) {
          if (!ball.scored) {
            ui.toast("Meleset!", "#ff8a80");
            audio.miss();
          }
        }
        state.shot = null;
      }
    } else {
      player.getBallPosition(ballMesh.position);
    }
  }
  function onScore() {
    const pts = state.shot ? state.shot.points : 2;
    state.made++;
    state.score += pts;
    ui.toast(pts === 3 ? "TIGA ANGKA! +3" : "MASUK! +2", "#69f0ae");
    confetti.burst(RIM2.clone().add(new THREE19.Vector3(0, 0.3, 0)));
    hoop.userData.net.userData.wobble = 1;
    hoop.userData.net.userData.time = 0;
    state.excitement = 1;
    audio.score(pts);
    flashScreen(pts === 3 ? "gold" : "green");
  }
  var lastImpact = { floor: 0, rim: 0, board: 0 };
  function playImpact(e) {
    if (state.time - lastImpact[e.type] < 0.05) return;
    lastImpact[e.type] = state.time;
    if (e.type === "floor") audio.bounce(e.speed);
    if (e.type === "rim") {
      audio.rim(e.speed);
      state.shake = Math.max(state.shake, Math.min(1, e.speed / 6));
    }
    if (e.type === "board") {
      audio.board(e.speed);
      state.shake = Math.max(state.shake, Math.min(0.7, e.speed / 8));
    }
  }
  function flashScreen(kind) {
    const el = document.getElementById("flash");
    el.className = "";
    void el.offsetWidth;
    el.className = `show ${kind}`;
  }
  var shakeOffset = new THREE19.Vector3();
  function applyShake(dt) {
    shakeOffset.set(0, 0, 0);
    if (state.shake < 0.01 || rig.mode === "bebas") {
      state.shake = 0;
      return;
    }
    const a = 0.06 * state.shake;
    shakeOffset.set((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
    camera.position.add(shakeOffset);
    state.shake *= Math.exp(-10 * dt);
  }
  function updateTimer(dt) {
    if (state.timeLeft == null || state.ended || !state.started || ui.isOverlayOpen()) return;
    state.timeLeft -= dt;
    const sec = Math.ceil(state.timeLeft);
    if (sec <= 5 && sec > 0 && sec !== state.lastBeep) {
      state.lastBeep = sec;
      audio.beep();
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.ended = true;
      audio.buzzer();
    }
  }
  var lastBoardKey = "";
  function updateHUD(params) {
    ui.updatePower(state.speed, params.need, state.angle);
    ui.updatePhysics({
      d: params.d,
      need: params.need,
      speed: state.speed,
      time: flightTime(params.d, state.speed, state.angle)
    });
    ui.updateStatus({
      score: state.score,
      made: state.made,
      attempts: state.attempts,
      timeLeft: state.timeLeft,
      mode: state.mode,
      cam: CAM_LABEL[rig.mode],
      light: lighting.mode
    });
    const timeText = state.timeLeft == null ? "--" : String(Math.ceil(state.timeLeft)).padStart(2, "0");
    const key = `${state.score}|${state.attempts}|${timeText}`;
    if (key !== lastBoardKey) {
      scoreboard.userData.canvas.draw(state.score, state.attempts, timeText);
      lastBoardKey = key;
    }
  }
  function updateTrajectory(params) {
    const show = state.mode === "latihan" && !ball.active;
    trajectory.visible = show;
    if (!show) return;
    const v0 = launchVelocity(shotDir(params.p0), state.speed, state.angle);
    updateTrajectoryLine(trajectory, predictTrajectory(params.p0, v0));
  }
  var CAM_LABEL = { tpp: "TPP", pemain: "Pemain", bola: "Bola", bebas: "Bebas" };
  function updateTppUI() {
    const tpp = rig.mode === "tpp" && state.started && !ui.isOverlayOpen();
    document.body.classList.toggle("tpp", tpp);
    document.body.classList.toggle("tpp-unlocked", tpp && !rig.locked);
  }
  var timer = new THREE19.Timer();
  function loop(timestamp) {
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.05);
    state.time += dt;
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
    if (state.ended && !ball.active && document.getElementById("result").classList.contains("hidden")) {
      rig.unlock();
      const acc = state.attempts ? Math.round(state.made / state.attempts * 100) : 0;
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
    audio.update();
    applyShake(dt);
    renderer.render(scene, camera);
    camera.position.sub(shakeOffset);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.__game = { state, ball, player, shotParams, shoot, applySuggestion, viewer, audio, rig };
})();
