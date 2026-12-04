// VOIDLIGHT — keyboard and mouse.
// Tracks held keys, click-to-fly targets, and single-press actions
// (scan, harvest, dock, pause) so the game loop can consume them once.

export function makeInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    clicked: null, // { x, y } in canvas pixels, consumed by the game
    pressed: new Set(), // action keys pressed since last consume
    anyKey: false,
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function onKeyDown(e) {
    input.anyKey = true;
    const dir = keyMap[e.code];
    if (dir) {
      input[dir] = true;
      e.preventDefault();
      return;
    }
    // One-shot actions: recorded once per press, never held.
    if (['KeyE', 'KeyF', 'KeyP', 'KeyM', 'Enter', 'KeyR', 'Escape', 'Space'].includes(e.code)) {
      if (!e.repeat) input.pressed.add(e.code);
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') e.preventDefault();
    }
  }

  function onKeyUp(e) {
    const dir = keyMap[e.code];
    if (dir) input[dir] = false;
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      button: e.button,
    };
    input.anyKey = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.consumeClick = () => {
    const c = input.clicked;
    input.clicked = null;
    return c;
  };
  input.consumePress = (code) => {
    const had = input.pressed.has(code);
    if (had) input.pressed.delete(code);
    return had;
  };
  input.clearPresses = () => input.pressed.clear();
  return input;
}
