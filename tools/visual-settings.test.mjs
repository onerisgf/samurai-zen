import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VISUAL_SETTINGS,
  normalizeVisualSettings,
  loadVisualSettings,
  saveVisualSettings,
  compute3DVisualParams,
  compute2DVisualParams,
  resolveRockPlatform,
  getSupportedRock,
} from '../shared/visual-settings.js';

test('lighting defaults to lowest dark baseline (0) and scales upward cleanly', () => {
  assert.equal(DEFAULT_VISUAL_SETTINGS.lighting, 0);
  const dark3d = compute3DVisualParams({ ...DEFAULT_VISUAL_SETTINGS, lighting: 0 });
  const bright3d = compute3DVisualParams({ ...DEFAULT_VISUAL_SETTINGS, lighting: 100 });
  assert.equal(dark3d.hemiIntensity, 0.55);
  assert.equal(dark3d.keyIntensity, 1.7);
  assert.equal(dark3d.exposure, 1.05);
  assert.ok(bright3d.hemiIntensity > dark3d.hemiIntensity * 2.5);
  assert.ok(bright3d.exposure > dark3d.exposure);
  assert.ok(bright3d.fogDensity < dark3d.fogDensity);
});

test('normalizeVisualSettings clamps out-of-range and invalid inputs', () => {
  const s = normalizeVisualSettings({ graphics: 180, lighting: -20, effects: 'abc', fireflies: 55.6 });
  assert.deepEqual(s, { graphics: 100, lighting: 0, effects: 75, fireflies: 56 });
});

test('fireflies and effects sliders scale 3D and 2D parameters monotonically', () => {
  const low3 = compute3DVisualParams({ graphics: 0, lighting: 0, effects: 0, fireflies: 0 });
  const high3 = compute3DVisualParams({ graphics: 100, lighting: 100, effects: 100, fireflies: 100 });
  assert.equal(low3.fireflyCount, 0);
  assert.equal(low3.fireflyOpacity, 0);
  assert.ok(high3.fireflyCount >= 200);
  assert.ok(high3.trailIntensity > low3.trailIntensity * 2);

  const low2 = compute2DVisualParams({ graphics: 0, lighting: 0, effects: 0, fireflies: 0 });
  const high2 = compute2DVisualParams({ graphics: 100, lighting: 100, effects: 100, fireflies: 100 });
  assert.equal(low2.fireflyCount, 0);
  assert.ok(high2.fireflyCount >= 90);
  assert.ok(high2.reflectStep < low2.reflectStep);
  assert.ok(high2.ambientLight > low2.ambientLight);
});

test('saveVisualSettings and loadVisualSettings round-trip via storage', () => {
  const map = new Map();
  const fakeStorage = {
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
  saveVisualSettings({ graphics: 90, lighting: 60, effects: 85, fireflies: 70 }, fakeStorage);
  assert.deepEqual(loadVisualSettings(fakeStorage), {
    graphics: 90,
    lighting: 60,
    effects: 85,
    fireflies: 70,
  });
});

test('resolveRockPlatform lands player on floating rock top and detects walking off edge', () => {
  const rocks = [
    { id: 'r1', playable: true, x: 1200, z: 0.5, halfW: 90, zHalf: 0.25, topJy: -110 },
    { id: 'bg', playable: false, x: 1200, z: 0.5, halfW: 200, zHalf: 0.5, topJy: -80 },
  ];
  // Falling from above onto playable rock
  const hit = resolveRockPlatform({ x: 1230, z: 0.55, prevJy: -130, nextJy: -95, vy: 280, rocks });
  assert.equal(hit.landed, true);
  assert.equal(hit.jy, -110);
  assert.equal(hit.vy, 0);
  assert.equal(hit.rock?.id, 'r1');

  // Rising through rock from below should not land
  const rising = resolveRockPlatform({ x: 1200, z: 0.5, prevJy: -60, nextJy: -120, vy: -450, rocks });
  assert.equal(rising.landed, false);

  // Standing check on rock vs stepping off edge
  assert.equal(getSupportedRock({ x: 1280, z: 0.5, jy: -110, rocks })?.id, 'r1');
  assert.equal(getSupportedRock({ x: 1320, z: 0.5, jy: -110, rocks }), null);
});
