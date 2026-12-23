// Keyboard + mouse input for play and menu actions.

export function createInput(canvas, onAction) {
  const keys = new Set();
  let pointerJustPressed = false;

  function isDown(...names) {
    return names.some((n) => keys.has(n));
  }

  function clearPointer() {
    pointerJustPressed = false;
  }

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    keys.add(key);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key) || key === 'spacebar') {
      e.preventDefault();
    }
    if (key === ' ' || key === 'spacebar') {
      onAction?.('useItem');
    }
    if (key === 'enter') onAction?.('confirm');
    if (key === 'r') onAction?.('restart');
    if (key === 'm') onAction?.('toggleMute');
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
  });

  const handlePointer = (e) => {
    pointerJustPressed = true;
    onAction?.('pointer', { x: e.offsetX, y: e.offsetY });
    e.preventDefault();
  };

  canvas.addEventListener('pointerdown', handlePointer);
  canvas.addEventListener('mousedown', (e) => {
    // fallback for environments without pointer events
    if (window.PointerEvent) return;
    handlePointer(e);
  });

  return {
    get move() {
      return {
        left: isDown('arrowleft', 'a'),
        right: isDown('arrowright', 'd'),
        up: isDown('arrowup', 'w'),
        down: isDown('arrowdown', 's'),
      };
    },
    consumePointer() {
      const v = pointerJustPressed;
      pointerJustPressed = false;
      return v;
    },
    clearPointer,
  };
}
