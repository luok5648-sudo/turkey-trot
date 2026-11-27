// Keyboard, mouse and touch, read as edge-triggered actions plus a held duck.
// Space / Up / W / click / tap all jump; Down / S ducks; P or Esc pauses; M mutes.
export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  let queued = 0;
  let duckHeld = false;

  function queue(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        event.preventDefault();
        queue(ACTION_JUMP | ACTION_CONFIRM);
        break;
      case 'ArrowDown':
      case 'KeyS':
        event.preventDefault();
        duckHeld = true;
        break;
      case 'Enter':
        queue(ACTION_CONFIRM);
        break;
      case 'KeyP':
      case 'Escape':
        queue(ACTION_PAUSE);
        break;
      case 'KeyM':
        queue(ACTION_MUTE);
        break;
      default:
        break;
    }
  }

  function onKeyUp(event) {
    if (event.code === 'ArrowDown' || event.code === 'KeyS') duckHeld = false;
  }

  function onPointerDown(event) {
    event.preventDefault();
    queue(ACTION_JUMP | ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Edge-triggered actions since the last call; reading clears them. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** True while the player is holding the duck key. */
    isDucking() {
      return duckHeld;
    },
  };
}
