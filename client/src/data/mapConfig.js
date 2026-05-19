/**
 * 地图底图 — 米色线框；UI / 交互描边使用 NEON_ACCENT
 */
export const MAP_THEME = {
  background: '#060504',
  land: '#11100d',
  water: '#060504',
  /** 海岸线 */
  coast: 'rgba(201, 188, 158, 0.52)',
  /** 国境线 */
  border: 'rgba(201, 188, 158, 0.68)',
  lineFaint: 'rgba(201, 188, 158, 0.14)',
  grid: 'rgba(201, 188, 158, 0.07)',
  gridLabel: 'rgba(201, 188, 158, 0.42)',
  road: 'rgba(201, 188, 158, 0.1)',
  prefFill: 'rgba(201, 188, 158, 0.04)',
  prefFillActive: 'rgba(201, 188, 158, 0.08)',
  wardBasemap: 'rgba(201, 188, 158, 0.38)',
};

/** 日本本州四岛范围（北海道北端 — 九州南端，不含冲绳） */
export const JAPAN_MAIN_BOUNDS = [
  [128.2, 30.8],
  [146.2, 45.85],
];

export const MAP_INITIAL_VIEW = {
  center: [142, 38],
  zoom: 3.35,
};

export const MAP_STYLE = {
  version: 8,
  sources: {
    openmaptiles: {
      type: 'vector',
      url: 'https://tiles.openfreemap.org/planet',
    },
  },
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': MAP_THEME.background },
    },
    {
      id: 'water',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      filter: [
        'all',
        ['match', ['geometry-type'], ['MultiPolygon', 'Polygon'], true, false],
        ['!=', ['get', 'brunnel'], 'tunnel'],
      ],
      paint: {
        'fill-antialias': false,
        'fill-color': MAP_THEME.water,
      },
    },
    {
      id: 'roads_subtle',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      minzoom: 10,
      filter: [
        'all',
        ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false],
        [
          'match',
          ['get', 'class'],
          ['primary', 'secondary', 'tertiary', 'trunk', 'motorway'],
          true,
          false,
        ],
      ],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': MAP_THEME.road,
        'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.15, 16, 1.2],
        'line-opacity': 0.85,
      },
    },
  ],
};

export const GEO_URLS = {
  world: 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json',
  land: 'https://cdn.jsdelivr.net/npm/world-atlas@2/land-50m.json',
  japanPrefs:
    'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson',
  japanLegacy: 'https://cdn.jsdelivr.net/gh/dataofjapan/land@master/japan.topojson',
  tokyoLegacy: 'https://cdn.jsdelivr.net/gh/dataofjapan/land@master/tokyo.topojson',
};

export const ZOOM_PRESETS = {
  14: { ...MAP_INITIAL_VIEW, duration: 1000 },
  50: { duration: 1000 },
  200: { duration: 1000 },
  500: { duration: 1000 },
};

export const COUNTRY_CENTERS = {
  japan: [137.4, 38.5],
  china: [104, 36],
  korea: [128, 36],
};

export const NEON_ACCENT = '#D4FF00';

/** 拖动后回弹 — 最大偏离（度） */
export const SNAP_DRIFT = {
  50: 1.4,
  200: 0.12,
  500: 0.025,
};

/** fitBounds 失败时的备用范围 [[west,south],[east,north]] */
export const FALLBACK_BOUNDS = {
  japan: JAPAN_MAIN_BOUNDS,
  tokyo: [
    [138.8, 35.5],
    [140.0, 36.1],
  ],
  kanagawa: [
    [138.9, 35.1],
    [139.8, 35.7],
  ],
  shinjuku: [
    [139.68, 35.65],
    [139.76, 35.72],
  ],
  shibuya: [
    [139.68, 35.64],
    [139.74, 35.67],
  ],
  kamakura: [
    [139.48, 35.28],
    [139.62, 35.36],
  ],
};
