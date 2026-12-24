// Input keyboard + mouse: WASD, Shift, E, M, P, H, dan seret kamera orbit.
export function createInputControls(canvas, handlers) {
  const keys = new Set();
  const input = {
    forward: 0, strafe: 0, turn: 0, boost: false, interactHeld: false,
    cameraYaw: 0, cameraPitch: 0.34, cameraDistance: 26,
  };
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function refreshAxes() {
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    input.forward = (up ? 1 : 0) - (down ? 1 : 0);
    input.strafe = (right ? 1 : 0) - (left ? 1 : 0);
    input.turn = (left ? 1 : 0) - (right ? 1 : 0);
    input.boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    input.interactHeld = keys.has('KeyE');
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) { refreshAxes(); return; }
    keys.add(event.code);
    refreshAxes();
    if (event.code === 'KeyE') handlers.onInteractPress();
    if (event.code === 'KeyM') handlers.onToggleMap();
    if (event.code === 'KeyP' || event.code === 'Escape') handlers.onPauseKey(event.code);
    if (event.code === 'KeyH') handlers.onToggleHelp();
    if (event.code === 'KeyN') handlers.onToggleMute();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refreshAxes();
  });
  window.addEventListener('blur', () => { keys.clear(); refreshAxes(); });

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    handlers.onFirstGesture();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    input.cameraYaw -= dx * 0.0052;
    input.cameraPitch = Math.max(0.06, Math.min(1.12, input.cameraPitch + dy * 0.0042));
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    input.cameraDistance = Math.max(13, Math.min(52, input.cameraDistance + event.deltaY * 0.03));
  }, { passive: false });
  canvas.addEventListener('touchstart', () => handlers.onFirstGesture(), { passive: true });

  return {
    input,
    setCamera(yaw, pitch, distance) {
      input.cameraYaw = yaw;
      input.cameraPitch = pitch;
      if (distance) input.cameraDistance = distance;
    },
    pressKeyForTest(code, down) {
      if (down) keys.add(code); else keys.delete(code);
      refreshAxes();
      if (down && code === 'KeyE') handlers.onInteractPress();
    },
  };
}
