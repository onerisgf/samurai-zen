// 2D touch & gamepad controls module (mirrors 3D handheld ergonomics)
export function deadzone(x = 0, y = 0, threshold = 0.18) {
  const length = Math.hypot(x, y);
  if (length <= threshold) return { x: 0, y: 0 };
  const scale = Math.min(1, (length - threshold) / (1 - threshold)) / length;
  return { x: x * scale, y: y * scale };
}

export function createControls2D({ pressed, state, clearKeyboard, onToggleTouch }) {
  const root = document.getElementById('touchControls');
  const toggle = document.getElementById('touchToggle');
  let touchEnabled =
    navigator.maxTouchPoints > 0 ||
    !!globalThis.matchMedia?.('(any-pointer: coarse)').matches ||
    (typeof innerWidth === 'number' && innerWidth <= 820);
  let manualTouchChoice = false;

  function showTouch(enabled) {
    touchEnabled = enabled;
    document.documentElement.classList.toggle('touch-mode', enabled);
    if (toggle) {
      toggle.textContent = enabled ? 'Toque: ligado' : 'Toque: ativar';
      toggle.setAttribute('aria-pressed', String(enabled));
    }
    onToggleTouch?.(enabled);
  }

  showTouch(touchEnabled);

  if (toggle) {
    toggle.addEventListener('click', e => {
      e?.stopPropagation?.();
      manualTouchChoice = true;
      showTouch(!touchEnabled);
      reset();
    });
  }

  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && !manualTouchChoice && !touchEnabled) {
      showTouch(true);
    }
  });

  const touch = { move: { x: 0, y: 0 }, aim: { x: 0, y: 0 } };
  const held = new Set();
  const resets = [];
  let previous = new Set();
  let activeId = null;
  let focused = true;
  let aimAttackLatched = false;

  const input = {
    move: { x: 0, y: 0 },
    aim: { x: 0, y: 0 },
    isTouchEnabled: () => touchEnabled,
  };

  for (const el of root.querySelectorAll('[data-stick]')) {
    let owner = null;
    const knob = el.querySelector('i');
    const name = el.dataset.stick;
    const resetStick = () => {
      owner = null;
      touch[name] = { x: 0, y: 0 };
      if (knob) knob.style.transform = '';
      if (name === 'aim') aimAttackLatched = false;
    };
    resets.push(resetStick);

    const moveStick = e => {
      if (owner !== e.pointerId) return;
      const r = el.getBoundingClientRect();
      const radius = r.width * 0.34;
      const x = (e.clientX - r.left - r.width / 2) / radius;
      const y = (e.clientY - r.top - r.height / 2) / radius;
      const length = Math.max(1, Math.hypot(x, y));
      const vec = deadzone(x / length, y / length, 0.08);
      touch[name] = vec;
      if (knob) {
        knob.style.transform = `translate(${(x / length) * radius}px, ${(y / length) * radius}px)`;
      }
      if (name === 'aim') {
        const mag = Math.hypot(vec.x, vec.y);
        if (mag > 0.55 && !aimAttackLatched) {
          aimAttackLatched = true;
          pressed.KeyJ = true;
        } else if (mag < 0.25) {
          aimAttackLatched = false;
        }
      }
    };

    el.addEventListener('pointerdown', e => {
      if (owner !== null || state() !== 'play') return;
      e.preventDefault();
      owner = e.pointerId;
      el.setPointerCapture?.(owner);
      moveStick(e);
    });
    el.addEventListener('pointermove', moveStick);
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(event, e => {
        if (e.pointerId === owner) resetStick();
      });
    }
  }

  for (const el of root.querySelectorAll('[data-action]')) {
    let owner = null;
    const action = el.dataset.action;
    const resetBtn = () => {
      owner = null;
      held.delete(action);
      el.classList.remove('held');
    };
    resets.push(resetBtn);

    el.addEventListener('pointerdown', e => {
      if (owner !== null) return;
      const st = state();
      // Allow Enter/Pause on menus, and all actions while playing
      if (st !== 'play' && action !== 'KeyP' && action !== 'Enter') return;
      e.preventDefault();
      owner = e.pointerId;
      el.setPointerCapture?.(owner);
      held.add(action);
      pressed[action] = true;
      el.classList.add('held');
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(event, e => {
        if (owner === e.pointerId) resetBtn();
      });
    }
  }

  function reset() {
    resets.forEach(fn => fn());
    clearKeyboard?.();
    input.move = { x: 0, y: 0 };
    input.aim = { x: 0, y: 0 };
  }

  addEventListener('blur', () => {
    focused = false;
    reset();
  });
  addEventListener('focus', () => {
    focused = true;
  });
  document.addEventListener('visibilitychange', () => {
    focused = !document.hidden;
    if (!focused) reset();
  });

  return Object.assign(input, {
    reset,
    showTouch,
    poll() {
      let pads = [];
      try {
        pads = Array.from(navigator.getGamepads?.() || []).filter(p => p?.connected);
      } catch (_) {}
      const pad = pads.find(p => p.index === activeId) || pads[0];
      if ((pad?.index ?? null) !== activeId) {
        previous.clear();
        activeId = pad?.index ?? null;
      }

      const buttons = new Set();
      const b = i => !!pad?.buttons[i]?.pressed;
      const st = state();
      const playing = st === 'play';
      const bindings = playing
        ? { 0: 'Space', 2: 'KeyJ', 1: 'KeyK', 3: 'ShiftLeft', 9: 'KeyP' }
        : st === 'pause'
          ? { 0: 'Enter', 9: 'KeyP' }
          : { 0: 'Enter', 9: 'Enter' };

      pad?.buttons.forEach((button, i) => {
        if (!button.pressed) return;
        buttons.add(i);
        if (focused && !previous.has(i) && bindings[i]) {
          pressed[bindings[i]] = true;
        }
      });
      previous = buttons;

      root.hidden = !playing;
      if (!playing || !focused) {
        resets.forEach(fn => fn());
        input.move = { x: 0, y: 0 };
        input.aim = { x: 0, y: 0 };
        return;
      }

      const axes = pad?.axes || [];
      const padMove = deadzone(axes[0], axes[1]);
      if (b(14) || b(15)) padMove.x = Number(b(15)) - Number(b(14));
      if (b(12) || b(13)) padMove.y = Number(b(13)) - Number(b(12));

      const dpadX = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
      const dpadY = Number(held.has('ArrowDown')) - Number(held.has('ArrowUp'));
      const dpadMove = dpadX || dpadY ? deadzone(dpadX, dpadY, 0) : { x: 0, y: 0 };

      const touchMove = Math.hypot(touch.move.x, touch.move.y) > 0 ? touch.move : dpadMove;
      input.move = Math.hypot(touchMove.x, touchMove.y) > 0 ? touchMove : padMove;
      input.aim = touch.aim;
    },
  });
}
