// Keyboard remains independent: releasing a pad never releases a keyboard key.
export function deadzone(x = 0, y = 0, threshold = 0.18) {
  const length = Math.hypot(x, y);
  if (length <= threshold) return { x: 0, y: 0 };
  const scale = Math.min(1, (length - threshold) / (1 - threshold)) / length;
  return { x: x * scale, y: y * scale };
}

export function createControls({ pressed, state, clearKeyboard }) {
  const root = document.getElementById('touchControls');
  const toggle = document.getElementById('touchToggle');
  let touchEnabled = navigator.maxTouchPoints > 0 || !!globalThis.matchMedia?.('(any-pointer: coarse)').matches;
  let manualTouchChoice = false;
  function showTouch(enabled) {
    touchEnabled = enabled;
    document.documentElement.classList.toggle('touch-mode', enabled);
    toggle.textContent = enabled ? 'Toque: ligado' : 'Toque: ativar';
    toggle.setAttribute('aria-pressed', String(enabled));
  }
  showTouch(touchEnabled);
  toggle.addEventListener('click', () => {
    manualTouchChoice = true;
    showTouch(!touchEnabled);
    reset();
  });
  // Some mobile browsers report a fine pointer (desktop mode / paired mouse).
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && !manualTouchChoice) showTouch(true);
  });
  const status = document.getElementById('padStatus');
  const profile = document.getElementById('padProfile');
  const touch = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 } };
  const held = new Set(), resets = [];
  let previous = new Set(), activeId = null, focused = true;
  const input = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, running: false };
  for (const el of root.querySelectorAll('[data-stick]')) {
    let owner = null;
    const knob = el.querySelector('i'), name = el.dataset.stick;
    const reset = () => { owner = null; touch[name] = { x: 0, y: 0 }; knob.style.transform = ''; };
    resets.push(reset);
    const move = e => {
      if (owner !== e.pointerId) return;
      const r = el.getBoundingClientRect(), radius = r.width * .34;
      const x = (e.clientX - r.left - r.width / 2) / radius;
      const y = (e.clientY - r.top - r.height / 2) / radius;
      const length = Math.max(1, Math.hypot(x, y));
      touch[name] = deadzone(x / length, y / length, .08);
      knob.style.transform = `translate(${x / length * radius}px, ${y / length * radius}px)`;
    };
    el.addEventListener('pointerdown', e => {
      if (owner !== null || state() !== 'play') return;
      e.preventDefault(); owner = e.pointerId; el.setPointerCapture(owner); move(e);
    });
    el.addEventListener('pointermove', move);
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(event, e => { if (e.pointerId === owner) reset(); });
    }
  }
  for (const el of root.querySelectorAll('[data-action]')) {
    let owner = null;
    const reset = () => { owner = null; held.delete(el.dataset.action); el.classList.remove('held'); };
    resets.push(reset);
    el.addEventListener('pointerdown', e => {
      if (owner !== null || state() !== 'play') return;
      e.preventDefault(); owner = e.pointerId; el.setPointerCapture(owner);
      held.add(el.dataset.action); pressed[el.dataset.action] = true; el.classList.add('held');
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(event, e => { if (owner === e.pointerId) reset(); });
    }
  }
  function reset() {
    resets.forEach(fn => fn()); clearKeyboard();
    input.move = input.look = { x: 0, y: 0 }; input.running = false;
  }
  addEventListener('blur', () => { focused = false; reset(); });
  addEventListener('focus', () => { focused = true; });
  document.addEventListener('visibilitychange', () => { focused = !document.hidden; if (!focused) reset(); });
  return Object.assign(input, {
    reset,
    poll() {
      let pads = [];
      try { pads = Array.from(navigator.getGamepads?.() || []).filter(p => p?.connected); } catch (_) {}
      const pad = pads.find(p => p.index === activeId) || pads[0];
      if ((pad?.index ?? null) !== activeId) { previous.clear(); activeId = pad?.index ?? null; }
      status.textContent = pad ? `Controle: ${pad.id}${pad.mapping === 'standard' ? '' : ' · ajuste o perfil se necessário'}` : 'Controle USB/Bluetooth: conecte e pressione um botão';
      profile.hidden = !pad || pad.mapping === 'standard';
      const buttons = new Set();
      const b = i => !!pad?.buttons[i]?.pressed;
      const playing = state() === 'play';
      const bindings = playing ? { 0: 'Space', 2: 'KeyJ', 1: 'KeyK', 3: 'KeyC', 4: 'KeyL', 9: 'KeyP', 11: 'KeyM' }
        : state() === 'pause' ? { 0: 'Enter', 9: 'KeyP' }
        : { 0: 'Enter', 9: 'Enter', 12: 'Digit1', 13: 'Digit2', 3: 'Digit3', 14: 'Digit4', 15: 'Digit5' };
      // Track physical edges even when unfocused or changing screens.
      pad?.buttons.forEach((button, i) => {
        if (!button.pressed) return;
        buttons.add(i);
        if (focused && !previous.has(i) && bindings[i]) pressed[bindings[i]] = true;
      });
      previous = buttons;
      root.hidden = !playing;
      if (!playing || !focused) { resets.forEach(fn => fn()); input.move = input.look = { x: 0, y: 0 }; input.running = false; return; }
      const axes = pad?.axes || [];
      const move = deadzone(axes[0], axes[1]);
      const look = deadzone(axes[2], axes[pad?.mapping !== 'standard' && profile.value === 'alternate' ? 5 : 3]);
      if (b(14) || b(15)) move.x = Number(b(15)) - Number(b(14));
      if (b(12) || b(13)) move.y = Number(b(13)) - Number(b(12));
      const dpadX = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
      const dpadY = Number(held.has('ArrowDown')) - Number(held.has('ArrowUp'));
      const dpadMove = (dpadX || dpadY) ? deadzone(dpadX, dpadY, 0) : { x: 0, y: 0 };
      const touchMove = Math.hypot(touch.move.x, touch.move.y) > 0 ? touch.move : dpadMove;
      input.move = Math.hypot(touchMove.x, touchMove.y) > 0 ? touchMove : move;
      input.look = Math.hypot(touch.look.x, touch.look.y) > 0 ? touch.look : look;
      input.running = held.has('ShiftLeft') || b(10) || b(5);
    }
  });
}
