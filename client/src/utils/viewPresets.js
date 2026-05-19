import basePresets from '../data/viewPresets.json';

const SESSION_KEY = 'viewPresetsOverride';

/** @returns {Record<string, { center: [number, number], zoom: number, padding?: object }>} */
function getSessionOverrides() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getViewPreset(key, opts = {}) {
  if (!key) return null;
  const useSession = opts.useSession !== false;
  const overrides = useSession ? getSessionOverrides() : {};
  return overrides[key] ?? basePresets[key] ?? null;
}

export function setSessionPresetOverride(key, preset) {
  const overrides = getSessionOverrides();
  overrides[key] = preset;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(overrides));
}

export function clearSessionPresetOverrides() {
  sessionStorage.removeItem(SESSION_KEY);
}

/**
 * 解析预设键
 * @param {number} level - 14 | 50 | 200 | 500
 * @param {object|null} node
 * @param {string|null} country
 */
export function resolvePresetKey(level, node, country) {
  if (level === 14) return '14';

  if (level === 50) {
    const c = country || node?.countryKey || 'japan';
    return `50:${c}`;
  }

  if (level === 200 && node) {
    if (node.cityKey && node.pref) return `200:${node.pref}:${node.cityKey}`;
    if (node.pref) return `200:${node.pref}`;
    return null;
  }

  if (level === 500 && node?.ward) {
    return `500:${node.ward}`;
  }

  return null;
}

export function getAllBasePresets() {
  return { ...basePresets };
}
