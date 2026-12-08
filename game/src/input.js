// Input handling - keyboard, gamepad, touch
export const ACTION_LEFT = 1;
export const ACTION_RIGHT = 2;
export const ACTION_UP = 4;
export const ACTION_DOWN = 8;
export const ACTION_KICK = 16;
export const ACTION_PASS = 32;
export const ACTION_SPRINT = 64;
export const ACTION_SWITCH = 128;
export const ACTION_PAUSE = 256;
export const ACTION_CONFIRM = 512;

const KEY_MAP = {
  ArrowLeft: ACTION_LEFT,
  ArrowRight: ACTION_RIGHT,
  ArrowUp: ACTION_UP,
  ArrowDown: ACTION_DOWN,
  KeyW: ACTION_UP,
  KeyA: ACTION_LEFT,
  KeyS: ACTION_DOWN,
  KeyD: ACTION_RIGHT,
  Space: ACTION_KICK,
  KeyX: ACTION_PASS,
  ShiftLeft: ACTION_SPRINT,
  ShiftRight: ACTION_SPRINT,
  KeyC: ACTION_SWITCH,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  Enter: ACTION_CONFIRM,
};

const GAMEPAD_BUTTONS = {
  0: ACTION_KICK,      // A - kick/shoot
  1: ACTION_PASS,      // B - pass
  2: ACTION_SWITCH,    // X - switch player
  3: ACTION_SPRINT,    // Y - sprint
  4: ACTION_PAUSE,     // LB
  5: ACTION_PAUSE,     // RB
  6: ACTION_PAUSE,     // LT
  7: ACTION_PAUSE,     // RT
  8: ACTION_PAUSE,     // Select
  9: ACTION_PAUSE,     // Start
};

let pressed = 0;
let justPressed = 0;
let justReleased = 0;
let gamepadState = null;

function updateGamepad() {
  const gp = navigator.getGamepads?.()[0];
  if (!gp) { gamepadState = null; return; }
  gamepadState = {
    axes: gp.axes,
    buttons: gp.buttons.map(b => b.pressed),
  };
}

export function createInput(canvas) {
  function onDown(e) {
    const action = KEY_MAP[e.code];
    if (action) {
      if (!(pressed & action)) justPressed |= action;
      pressed |= action;
      e.preventDefault();
    }
  }
  function onUp(e) {
    const action = KEY_MAP[e.code];
    if (action) {
      pressed &= ~action;
      justReleased |= action;
      e.preventDefault();
    }
  }
  canvas.addEventListener('keydown', onDown);
  canvas.addEventListener('keyup', onUp);
  canvas.setAttribute('tabindex', '0');
  canvas.focus();

  return {
    update() {
      updateGamepad();
      justPressed = 0;
      justReleased = 0;
    },
    isDown(action) { return !!(pressed & action); },
    isPressed(action) { return !!(justPressed & action); },
    isReleased(action) { return !!(justReleased & action); },
    direction() {
      let x = 0, y = 0;
      if (pressed & ACTION_LEFT) x -= 1;
      if (pressed & ACTION_RIGHT) x += 1;
      if (pressed & ACTION_UP) y -= 1;
      if (pressed & ACTION_DOWN) y += 1;
      if (gamepadState) {
        x += gamepadState.axes[0] || 0;
        y += gamepadState.axes[1] || 0;
      }
      const len = Math.hypot(x, y);
      return len > 1 ? { x: x / len, y: y / len } : { x, y };
    },
    getGamepadButtons() {
      if (!gamepadState) return { kick: false, pass: false, switch: false, sprint: false, pause: false };
      return {
        kick: gamepadState.buttons[0],
        pass: gamepadState.buttons[1],
        switch: gamepadState.buttons[2],
        sprint: gamepadState.buttons[3],
        pause: gamepadState.buttons[4] || gamepadState.buttons[5] || gamepadState.buttons[6] || gamepadState.buttons[7] || gamepadState.buttons[8] || gamepadState.buttons[9],
      };
    },
  };
}