import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../jogo-samurai/controls2d.js', import.meta.url), 'utf8');
const { deadzone, createControls2D } = await import(
  'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
);

test('2D analog deadzone zeroes small drift and normalizes diagonals', () => {
  assert.deepEqual(deadzone(0.1, 0.1), { x: 0, y: 0 });
  assert.ok(deadzone(0.6, 0).x > 0 && deadzone(0.6, 0).x < 0.6);
  const diag = deadzone(1, 1);
  assert.ok(Math.abs(Math.hypot(diag.x, diag.y) - 1) < 1e-10);
});

test('2D controls handle D-pad, twin sticks, action buttons, and focus reset', () => {
  const events = {};
  globalThis.addEventListener = (name, fn) => { events[name] = fn; };
  function makeEl(dataset = {}) {
    return {
      dataset,
      style: {},
      events: {},
      textContent: '',
      setAttribute() {},
      classList: { add() {}, remove() {} },
      addEventListener(n, f) { this.events[n] = f; },
      setPointerCapture() {},
      getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; },
      querySelector() { return (this.knob ||= makeEl()); },
    };
  }

  const move = makeEl({ stick: 'move' });
  const aim = makeEl({ stick: 'aim' });
  const right = makeEl({ action: 'ArrowRight' });
  const attack = makeEl({ action: 'KeyJ' });
  const jump = makeEl({ action: 'Space' });
  const root = {
    hidden: true,
    querySelectorAll: s => (s === '[data-stick]' ? [move, aim] : [right, attack, jump]),
  };
  const els = { touchControls: root, touchToggle: makeEl() };
  const classes = new Set();
  globalThis.document = {
    hidden: false,
    documentElement: {
      classList: {
        toggle(c, on) {
          if (on) classes.add(c);
          else classes.delete(c);
        },
      },
    },
    getElementById: id => els[id],
    addEventListener() {},
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { maxTouchPoints: 5, getGamepads: () => [] },
  });

  let state = 'title';
  const pressed = {};
  const controls = createControls2D({
    pressed,
    state: () => state,
    clearKeyboard() {
      for (const k in pressed) delete pressed[k];
    },
  });

  assert.ok(classes.has('touch-mode'));
  controls.poll();
  assert.equal(root.hidden, true);

  state = 'play';
  controls.poll();
  assert.equal(root.hidden, false);

  const ptr = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y, preventDefault() {} });

  // D-pad right moves player right
  right.events.pointerdown(ptr(1, 50, 50));
  controls.poll();
  assert.equal(controls.move.x, 1);
  right.events.pointerup(ptr(1, 50, 50));
  controls.poll();
  assert.equal(controls.move.x, 0);

  // Left stick + attack + jump simultaneous multitouch
  move.events.pointerdown(ptr(2, 84, 50));
  attack.events.pointerdown(ptr(3, 10, 10));
  jump.events.pointerdown(ptr(4, 10, 10));
  controls.poll();
  assert.equal(controls.move.x, 1);
  assert.equal(pressed.KeyJ, true);
  assert.equal(pressed.Space, true);

  // Right stick flick triggers slash
  delete pressed.KeyJ;
  aim.events.pointerdown(ptr(5, 84, 50));
  assert.equal(pressed.KeyJ, true);
  assert.equal(controls.aim.x, 0);
  controls.poll();
  assert.equal(controls.aim.x, 1);

  // Blur resets everything cleanly
  events.blur();
  controls.poll();
  assert.equal(controls.move.x, 0);
  assert.equal(controls.aim.x, 0);
  assert.equal(pressed.KeyJ, undefined);
});
