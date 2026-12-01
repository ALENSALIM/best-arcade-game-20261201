// input.js — keyboard + mouse state for Lumen Harvest.
// One clear job: read the player's controls, nothing else.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    dragging: false,
    // Edge-triggered presses, consumed once by the game loop.
    pressed: new Set(),
    onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    },
    onKeyUp(e) {
      this.keys.delete(e.key.toLowerCase());
    },
    axisX() {
      let x = 0;
      if (this.keys.has('arrowleft') || this.keys.has('a')) x -= 1;
      if (this.keys.has('arrowright') || this.keys.has('d')) x += 1;
      return x;
    },
    axisY() {
      let y = 0;
      if (this.keys.has('arrowup') || this.keys.has('w')) y -= 1;
      if (this.keys.has('arrowdown') || this.keys.has('s')) y += 1;
      return y;
    },
    consume(key) {
      const hit = this.pressed.has(key);
      if (hit) this.pressed.delete(key);
      return hit;
    },
    endFrame() {
      this.pressed.clear();
    },
  };

  window.addEventListener('keydown', (e) => input.onKeyDown(e));
  window.addEventListener('keyup', (e) => input.onKeyUp(e));
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouseDown = true;
    input.dragging = true;
  });
  window.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    input.dragging = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
