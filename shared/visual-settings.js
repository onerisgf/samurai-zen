export const VISUAL_SETTINGS_KEY = 'samurai_zen_visual_settings_v1';

export const DEFAULT_VISUAL_SETTINGS = Object.freeze({
  graphics: 75,
  lighting: 0,
  effects: 75,
  fireflies: 45,
});

function clampRange(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function normalizeVisualSettings(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    graphics: clampRange(src.graphics, DEFAULT_VISUAL_SETTINGS.graphics),
    lighting: clampRange(src.lighting, DEFAULT_VISUAL_SETTINGS.lighting),
    effects: clampRange(src.effects, DEFAULT_VISUAL_SETTINGS.effects),
    fireflies: clampRange(src.fireflies, DEFAULT_VISUAL_SETTINGS.fireflies),
  };
}

export function loadVisualSettings(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(VISUAL_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_VISUAL_SETTINGS };
    return normalizeVisualSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_VISUAL_SETTINGS };
  }
}

export function saveVisualSettings(settings, storage = globalThis.localStorage) {
  const normalized = normalizeVisualSettings(settings);
  try {
    storage?.setItem?.(VISUAL_SETTINGS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
  return normalized;
}

export function compute3DVisualParams(settings, deviceRatio = 1.5) {
  const s = normalizeVisualSettings(settings);
  const g = s.graphics / 100;
  const l = s.lighting / 100;
  const e = s.effects / 100;
  const f = s.fireflies / 100;
  const maxDpr = Math.max(0.75, Math.min(2, Number(deviceRatio) || 1));

  return {
    pixelRatio: Math.min(maxDpr, 0.75 + g * 1.15),
    hemiIntensity: 0.55 + l * 1.55,
    keyIntensity: 1.7 + l * 1.85,
    rimIntensity: 1.9 + l * 1.15,
    fillIntensity: l * 0.95,
    exposure: 1.05 + l * 0.68,
    fogDensity: 0.016 - l * 0.0075,
    fogLuma: 0.072 + l * 0.25,
    bgLuma: 0.048 + l * 0.21,
    skyTint: 1.0 + l * 0.95,
    moonTint: 0.8 + l * 0.45,
    moonGlowScale: 170 + l * 55 + g * 20,
    waterReflection: 0.42 + g * 0.26 + l * 0.22,
    waterShimmer: 0.006 + g * 0.008 + l * 0.006,
    rimBoost: 0.85 + g * 0.35 + e * 0.35,
    trailDuration: 0.1 + e * 0.22,
    trailIntensity: 0.45 + e * 1.35,
    trailWidth: 0.35 + e * 0.42,
    burstScale: 0.45 + e * 1.25,
    auraIntensity: 0.2 + e * 1.1,
    sparkScale: 0.55 + g * 0.45,
    fireflyCount: Math.round(f * 260),
    fireflyOpacity: f <= 0 ? 0 : 0.45 + f * 0.55,
    fireflySize: 0.18 + g * 0.12 + f * 0.1,
  };
}

export function compute2DVisualParams(settings) {
  const s = normalizeVisualSettings(settings);
  const g = s.graphics / 100;
  const l = s.lighting / 100;
  const e = s.effects / 100;
  const f = s.fireflies / 100;

  return {
    reflectStep: Math.max(3, Math.round(8 - g * 5)),
    isleReflectStep: Math.max(3, Math.round(9 - g * 6)),
    ambientLight: l,
    vignetteAlpha: 0.6 - l * 0.36,
    fogLift: l * 0.4,
    waterLift: l * 0.32,
    rimAlpha: 0.45 + g * 0.2 + l * 0.25,
    trailDuration: 0.1 + e * 0.22,
    trailAlpha: 0.28 + e * 0.68,
    trailGlow: g >= 0.2 ? e * 18 : 0,
    burstScale: 0.45 + e * 1.25,
    afterimageCount: Math.round(1 + e * 4),
    fireflyCount: Math.round(f * 110),
    fireflyAlpha: f <= 0 ? 0 : 0.45 + f * 0.55,
    glowEnabled: g >= 0.25,
    detailLevel: g,
  };
}

/**
 * Pure 2.5D floating rock landing resolver.
 * Ground water level is jy = 0; higher altitude is negative jy (e.g. -110).
 * Falling has vy >= 0 (nextJy >= prevJy).
 */
export function resolveRockPlatform({ x, z, prevJy, nextJy, vy, rocks, zTolerance = 0.26 }) {
  if (vy < 0 || !Array.isArray(rocks) || rocks.length === 0) {
    return { landed: false, jy: nextJy, vy, rock: null };
  }
  let best = null;
  for (const rock of rocks) {
    if (!rock || !rock.playable) continue;
    const zTol = rock.zHalf ?? zTolerance;
    if (Math.abs(x - rock.x) > rock.halfW) continue;
    if (Math.abs(z - rock.z) > zTol) continue;
    const topJy = rock.topJy;
    if (prevJy <= topJy + 18 && nextJy >= topJy - 2) {
      if (!best || topJy < best.topJy) best = rock;
    }
  }
  if (best) {
    return { landed: true, jy: best.topJy, vy: 0, rock: best };
  }
  return { landed: false, jy: nextJy, vy, rock: null };
}

export function getSupportedRock({ x, z, jy, rocks, zTolerance = 0.26 }) {
  if (!Array.isArray(rocks) || rocks.length === 0) return null;
  let best = null;
  for (const rock of rocks) {
    if (!rock || !rock.playable) continue;
    const zTol = rock.zHalf ?? zTolerance;
    if (Math.abs(x - rock.x) > rock.halfW) continue;
    if (Math.abs(z - rock.z) > zTol) continue;
    if (Math.abs(jy - rock.topJy) <= 18) {
      if (!best || rock.topJy < best.topJy) best = rock;
    }
  }
  return best;
}
