export function formatKey(code) {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return { Space: 'Espacio', ShiftLeft: 'Mayús I', ShiftRight: 'Mayús D',
    ControlLeft: 'Ctrl I', ControlRight: 'Ctrl D', ArrowUp: '↑', ArrowDown: '↓',
    ArrowLeft: '←', ArrowRight: '→' }[code] || code;
}

export function readGamepad(pad, deadzone = 0.18) {
  const neutral = { throttle: 0, steer: 0, boost: false, drift: false,
    jump: false, ballCamera: false, firstPerson: false, pause: false, power: false,
    trainingServe: false, trainingReset: false, confirm: false,
    left: false, right: false, up: false, down: false };
  if (!pad || !pad.connected) return neutral;
  const button = (index) => pad.buttons[index]?.pressed || (pad.buttons[index]?.value ?? 0) > 0.5;
  const axis = (index) => {
    const value = pad.axes[index] || 0;
    return Math.abs(value) < deadzone ? 0 : Math.sign(value) * (Math.abs(value) - deadzone) / (1 - deadzone);
  };
  const triggersPresent = pad.buttons.length > 7;
  const throttle = triggersPresent
    ? (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0)
    : -axis(1);
  return { throttle, steer: axis(0), boost: button(1) || button(5), drift: button(2) || button(4),
    jump: button(0), ballCamera: button(3), firstPerson: button(11), pause: button(9), power: button(10),
    trainingServe: button(12), trainingReset: button(13), confirm: button(0),
    left: button(14), right: button(15), up: button(12), down: button(13) };
}
