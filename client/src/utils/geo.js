import { feature } from 'topojson-client';

/** 节点 pref / ward 与 GeoJSON 属性别名 */
export const GEO_ALIASES = {
  tokyo: ['tokyo', 'tokyo to', 'tokyo-to', '東京都', 'tokyo-to'],
  kanagawa: ['kanagawa', 'kanagawa ken', '神奈川', '神奈川县'],
  shinjuku: ['shinjuku', 'shinjuku ku', 'shinjuku-ku', '新宿', '新宿区'],
  shibuya: ['shibuya', 'shibuya ku', 'shibuya-ku', '渋谷', '渋谷区'],
  kamakura: ['kamakura', '鎌倉', 'kamakura shi'],
};

/** Geolonia 高精度区划（国土地理院） */
export const GEOLONIA_WARD_URLS = {
  shinjuku: 'https://geolonia.github.io/japanese-admins/13/13104.json',
  shibuya: 'https://geolonia.github.io/japanese-admins/13/13113.json',
};

export const GEOLONIA_CITY_URLS = {
  kamakura: 'https://geolonia.github.io/japanese-admins/14/14204.json',
};

export async function loadTopoCollection(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  const topology = await res.json();
  const key = Object.keys(topology.objects)[0];
  return feature(topology, topology.objects[key]);
}

export async function loadWorldCountries(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  const topology = await res.json();
  return feature(topology, topology.objects.countries);
}

export async function loadLand(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  const topology = await res.json();
  return feature(topology, topology.objects.land);
}

export async function loadGeoJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  return res.json();
}

export async function loadJapanPrefectures(url) {
  const fc = await loadGeoJson(url);
  const features = fc.features.filter(
    (f) => f.properties?.admin === 'Japan' || f.properties?.iso_a2 === 'JP'
  );
  return { type: 'FeatureCollection', features };
}

export async function loadGeoloniaFeature(url) {
  const fc = await loadGeoJson(url);
  return fc.features?.[0] || null;
}

export function matchFeature(features, key) {
  if (!features?.length || !key) return [];
  const aliases = GEO_ALIASES[key] || [key];
  const patterns = aliases.map((a) => new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));

  return features.filter((f) => {
    const p = f.properties || {};
    const haystack = [
      p.nam,
      p.nam_ja,
      p.name,
      p.name_ja,
      p.name_en,
      p.name_local,
      p.pref,
      p.ward_en,
      p.ward_ja,
      p.N03_001,
      p.N03_004,
    ]
      .filter(Boolean)
      .join('|');
    return patterns.some((re) => re.test(haystack));
  });
}

export function featureCollection(features) {
  return { type: 'FeatureCollection', features };
}

/** [[west, south], [east, north]] */
export function bboxFromFeatures(features) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const extendCoords = (coords) => {
    if (typeof coords[0] === 'number') {
      const [x, y] = coords;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      return;
    }
    coords.forEach(extendCoords);
  };

  for (const f of features) {
    const g = f?.geometry;
    if (!g) continue;
    extendCoords(g.coordinates);
  }

  if (!Number.isFinite(minX)) return null;

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  if (spanX > 30 || spanY > 30 || spanX < 1e-6 || spanY < 1e-6) return null;

  return [
    [minX, minY],
    [maxX, maxY],
  ];
}

export function centerOfBbox(bounds) {
  return [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
}
