import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../jogo-samurai-3d/controls.js', import.meta.url), 'utf8');
const { deadzone, createControls } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
test('analog deadzone preserves proportional magnitude and limits diagonals', () => {
  assert.deepEqual(deadzone(.1, .1), { x: 0, y: 0 });
  assert.ok(deadzone(.5, 0).x > 0 && deadzone(.5, 0).x < .5);
  assert.ok(Math.abs(Math.hypot(...Object.values(deadzone(1, 1))) - 1) < 1e-10);
});
test('pad edges, menus, disconnect, focus and simultaneous touch', () => {
  const events = {};
  globalThis.addEventListener = (name, fn) => events[name] = fn;
  function element(dataset = {}) {
    return { dataset, style: {}, events: {}, setAttribute() {}, classList: { add() {}, remove() {} },
      addEventListener(n, f) { this.events[n] = f; }, setPointerCapture() {},
      getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; },
      querySelector() { return this.knob ||= element(); } };
  }
  const move = element({ stick: 'move' }), look = element({ stick: 'look' }), jump = element({ action: 'Space' });
  const root = { querySelectorAll: s => s === '[data-stick]' ? [move, look] : [jump] };
  const els = { touchControls: root, touchToggle: element(), padStatus: {}, padProfile: { value: 'standard' } };
  const classes = new Set();
  globalThis.document = { documentElement: { classList: { toggle(c, on) { if (on) classes.add(c); else classes.delete(c); } } }, getElementById: id => els[id], addEventListener() {} };
  let pads = [], state = 'title';
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { maxTouchPoints: 5, getGamepads: () => pads } });
  const pressed = {}, controls = createControls({ pressed, state: () => state, clearKeyboard() { for (const k in pressed) delete pressed[k]; } });
  assert.ok(classes.has('touch-mode'), 'touch hardware enables controls without CSS media query');
  els.touchToggle.events.click(); assert.equal(classes.has('touch-mode'), false);
  els.touchToggle.events.click(); assert.equal(classes.has('touch-mode'), true);
  const pad = { index: 0, connected: true, id: 'Test Xbox', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
  pads = [pad]; pad.buttons[0].pressed = true; controls.poll(); assert.equal(pressed.Enter, true);
  delete pressed.Enter; state = 'play'; controls.poll(); assert.equal(root.hidden, false); assert.equal(pressed.Space, undefined);
  pad.buttons[0].pressed = false; controls.poll(); pad.buttons[0].pressed = true; controls.poll(); assert.equal(pressed.Space, true);
  delete pressed.Space; controls.poll(); assert.equal(pressed.Space, undefined);
  pad.axes = [.7, 0, .8, 0]; controls.poll(); assert.ok(controls.move.x > 0); assert.ok(controls.look.x > 0);
  pads = []; controls.poll(); assert.equal(controls.move.x, 0); assert.equal(controls.look.x, 0);
  const pointer = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y, preventDefault() {} });
  move.events.pointerdown(pointer(1, 84, 50)); look.events.pointerdown(pointer(2, 50, 16)); jump.events.pointerdown(pointer(3, 0, 0));
  controls.poll(); assert.equal(controls.move.x, 1); assert.equal(controls.look.y, -1); assert.equal(pressed.Space, true);
  move.events.pointercancel(pointer(1)); controls.poll(); assert.equal(controls.move.x, 0); assert.equal(controls.look.y, -1);
  events.blur(); controls.poll(); assert.equal(controls.look.y, 0); assert.equal(pressed.Space, undefined);
  events.focus(); state = 'pause'; pad.buttons[0].pressed = false; pads = [pad]; controls.poll(); pad.buttons[0].pressed = true; controls.poll(); assert.equal(pressed.Enter, true);
});
