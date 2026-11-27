// Keyboard and mouse input. The turkey walks with WASD or the arrow
// keys, dashes with Space or Shift, hides with H, and a mouse click
// sets a walk target; menus take Enter, R and clicks.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    dash: false,
    hide: false,
    target: null,
    mouse: { x: 0, y: 0 },
    clicked: false,
    pressed: new Set(),
  };

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (!e.repeat) state.pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    state.mouse.x = x;
    state.mouse.y = y;
    state.clicked = true;
    state.target = { x, y };
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    state.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });

  function poll() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    state.moveX = x;
    state.moveY = y;
    state.dash = keys.has(' ') || keys.has('Shift');
    state.hide = keys.has('h');
    if (x !== 0 || y !== 0) state.target = null;
    return state;
  }

  // Edge-triggered keys, consumed once per poll by the game loop.
  function wasPressed(name) {
    if (state.pressed.has(name)) {
      state.pressed.delete(name);
      return true;
    }
    return false;
  }

  function consumeClick() {
    const c = state.clicked;
    state.clicked = false;
    return c;
  }

  return { state, poll, wasPressed, consumeClick };
}
