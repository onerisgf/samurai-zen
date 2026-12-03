const STORAGE_KEY = 'samurai-zen-3d-touch-layout-v2';

export function createTouchLayout({ resetInput, onOpen }) {
  const root = document.getElementById('touchControls');
  const panel = document.getElementById('touchLayoutPanel');
  const items = document.getElementById('touchLayoutItems');
  const toggle = document.getElementById('toggleLayoutItem');
  const opacity = document.getElementById('touchBackgroundOpacity');
  const size = document.getElementById('touchControlSize');
  const sizeValue = document.getElementById('touchControlSizeValue');
  const controls = new Map();
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {}
  let legacy = saved.legacy ?? Object.values(saved).some(value => value?.x || value?.y);
  root.classList.toggle('legacy-touch-layout', legacy);

  let editing = false;
  let wasHidden;
  let drag;
  function applyOpacity() {
    root.style.setProperty('--touch-background', Number(opacity.value) / 100);
  }
  opacity.value = saved.opacity ?? 100;
  applyOpacity();
  opacity.addEventListener('input', () => { applyOpacity(); save(); });

  const idOf = el => el.dataset.layoutGroup ?? el.dataset.action ?? el.dataset.stick;
  function apply(control) {
    const { el, x, y, hidden, scale } = control;
    el.hidden = hidden;
    el.style.translate = x || y ? `${x}vw ${y}vh` : '';
    el.style.scale = scale === 100 ? '' : String(scale / 100);
    control.renderedX = x;
    control.renderedY = y;
    if (hidden || !el.getClientRects().length) return;
    const bounds = el.getBoundingClientRect();
    const dx = Math.max(0, -bounds.left) + Math.min(0, innerWidth - bounds.right);
    const dy = Math.max(0, -bounds.top) + Math.min(0, innerHeight - bounds.bottom);
    if (dx || dy) {
      control.renderedX += dx / innerWidth * 100;
      control.renderedY += dy / innerHeight * 100;
      el.style.translate = `${control.renderedX}vw ${control.renderedY}vh`;
    }
  }
  for (const el of root.querySelectorAll('[data-action], [data-stick], [data-layout-group]')) {
    if (el.parentElement.closest('[data-layout-group]')) continue;
    const id = idOf(el);
    const value = saved[id];
    const control = {
      el,
      x: Number.isFinite(value?.x) ? value.x : 0,
      y: Number.isFinite(value?.y) ? value.y : 0,
      scale: Number.isFinite(value?.scale) ? Math.min(160, Math.max(65, value.scale)) : 100,
      defaultHidden: el.hidden,
      hidden: value?.hidden ?? el.hidden
    };
    controls.set(id, control);
    items.add(new Option(el.getAttribute('aria-label') ?? id, id));
    apply(control);
  }
  const fitControls = () => controls.forEach(apply);
  new ResizeObserver(fitControls).observe(root);
  addEventListener('resize', fitControls);

  function save() {
    const layout = Object.fromEntries([...controls].map(([id, { x, y, hidden, scale }]) => [id, { x, y, hidden, scale }]));
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...layout, legacy, opacity: Number(opacity.value) })); } catch {}
  }
  function syncToggle() {
    const control = controls.get(items.value);
    toggle.textContent = control.hidden ? 'Adicionar' : 'Remover';
    size.value = control.scale;
    sizeValue.value = `${control.scale}%`;
  }
  items.addEventListener('change', syncToggle);
  size.addEventListener('input', () => {
    const control = controls.get(items.value);
    control.scale = Number(size.value);
    sizeValue.value = `${control.scale}%`;
    apply(control);
    save();
  });
  toggle.addEventListener('click', () => {
    const control = controls.get(items.value);
    control.hidden = !control.hidden;
    apply(control);
    syncToggle();
    save();
  });
  document.getElementById('resetTouchLayout').addEventListener('click', () => {
    legacy = false;
    root.classList.remove('legacy-touch-layout');
    for (const control of controls.values()) {
      Object.assign(control, { x: 0, y: 0, scale: 100, hidden: control.defaultHidden });
      apply(control);
    }
    syncToggle();
    opacity.value = 100;
    applyOpacity();
    save();
  });
  document.getElementById('editTouchLayout').addEventListener('click', () => {
    onOpen();
    resetInput();
    editing = true;
    wasHidden = root.hidden;
    root.hidden = false;
    root.classList.add('editing');
    panel.hidden = false;
    syncToggle();
  });
  document.getElementById('finishTouchLayout').addEventListener('click', () => {
    if (drag && root.hasPointerCapture(drag.id)) root.releasePointerCapture(drag.id);
    drag = undefined;
    panel.hidden = true;
    root.classList.remove('editing');
    root.hidden = wasHidden;
    resetInput();
    editing = false;
    save();
  });

  root.addEventListener('pointerdown', event => {
    if (!editing) return;
    const el = event.target.closest('[data-layout-group]') ?? event.target.closest('[data-action], [data-stick]');
    if (!el) return;
    event.stopPropagation();
    event.preventDefault();
    if (drag || event.button !== 0) return;
    items.value = idOf(el);
    syncToggle();
    const control = controls.get(items.value);
    drag = { id: event.pointerId, control, x: event.clientX, y: event.clientY };
    root.setPointerCapture(event.pointerId);
  }, true);
  root.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const { control } = drag;
    const bounds = control.el.getBoundingClientRect();
    const dx = Math.max(-bounds.left, Math.min(innerWidth - bounds.right, event.clientX - drag.x));
    const dy = Math.max(-bounds.top, Math.min(innerHeight - bounds.bottom, event.clientY - drag.y));
    if (!dx && !dy) return;
    control.x = control.renderedX + dx / innerWidth * 100;
    control.y = control.renderedY + dy / innerHeight * 100;
    drag.x = event.clientX;
    drag.y = event.clientY;
    apply(control);
  });
  root.addEventListener('lostpointercapture', event => {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    save();
  });

  return { get editing() { return editing; } };
}
