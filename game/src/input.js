// Input keyboard + mouse. Mengumpulkan status mentah; main.js yang
// menafsirkan (bergerak, menyerang, membuka menu, memakai item).
export function createInput(canvas) {
  const input = {
    x: 0, y: 0, sprint: false,
    mouseX: 0, mouseY: 0, mouseDown: false, clicked: false,
    keys: new Set(),
    pressed: new Set(), // tombol yang baru ditekan frame ini
  };
  const keymap = {
    KeyW: [0, -1], ArrowUp: [0, -1],
    KeyS: [0, 1], ArrowDown: [0, 1],
    KeyA: [-1, 0], ArrowLeft: [-1, 0],
    KeyD: [1, 0], ArrowRight: [1, 0],
  };
  function recompute() {
    let x = 0, y = 0;
    for (const k of input.keys) {
      const d = keymap[k];
      if (d) { x += d[0]; y += d[1]; }
    }
    input.x = x; input.y = y;
    input.sprint = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
  }
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(e.code);
      input.pressed.add(e.code);
    }
    recompute();
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    recompute();
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    recompute();
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    input.clicked = true;
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  return input;
}

export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
