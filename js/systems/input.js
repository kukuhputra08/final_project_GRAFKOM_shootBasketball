// =============================================================
// systems/input.js — Interaksi pengguna: keyboard + mouse.
// Menyimpan status tombol yang sedang ditekan dan memanggil callback
// untuk aksi sekali tekan.
// =============================================================

export class Input {
  constructor(domElement, actions) {
    this.keys = new Set();
    this.mouseDown = false;
    this.actions = actions; // { onKey, onMouseDown, onMouseUp, onWheel, onMouseMove, onLockChange }

    window.addEventListener('keydown', (e) => {
      if (e.repeat && !['KeyQ', 'KeyE', 'KeyZ', 'KeyX'].includes(e.code)) return;
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      actions.onKey?.(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });

    domElement.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.mouseDown = true;
      actions.onMouseDown?.();
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button !== 0 || !this.mouseDown) return;
      this.mouseDown = false;
      actions.onMouseUp?.();
    });
    // Gerakan mouse saat Pointer Lock aktif (kamera TPP): movementX/Y = selisih piksel
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== domElement) return;
      actions.onMouseMove?.(e.movementX, e.movementY);
    });
    document.addEventListener('pointerlockchange', () => {
      actions.onLockChange?.(document.pointerLockElement === domElement);
    });
    domElement.addEventListener('wheel', (e) => {
      actions.onWheel?.(Math.sign(e.deltaY));
    }, { passive: true });
  }

  isDown(code) { return this.keys.has(code); }

  /** Vektor gerak dari WASD: x = kanan/kiri, y = maju/mundur. */
  moveAxis() {
    let x = 0, y = 0;
    if (this.isDown('KeyW')) y += 1;
    if (this.isDown('KeyS')) y -= 1;
    if (this.isDown('KeyA')) x -= 1;
    if (this.isDown('KeyD')) x += 1;
    return { x, y };
  }
}
