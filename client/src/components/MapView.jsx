import { useEffect, useRef, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  MAP_STYLE,
  MAP_INITIAL_VIEW,
  MAP_THEME,
  GEO_URLS,
  NEON_ACCENT,
  JAPAN_MAIN_BOUNDS,
  SNAP_DRIFT,
  FALLBACK_BOUNDS,
} from '../data/mapConfig';
import {
  loadWorldCountries,
  loadLand,
  loadJapanPrefectures,
  loadGeoloniaFeature,
  matchFeature,
  featureCollection,
  bboxFromFeatures,
  centerOfBbox,
  GEOLONIA_WARD_URLS,
  GEOLONIA_CITY_URLS,
} from '../utils/geo';
import { getViewPreset } from '../utils/viewPresets';
import { COUNTRY_CODES } from '../data/nodes';

function useLatestRef(value) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

const HIGHLIGHT_SOURCE = 'region-highlight';
const HIGHLIGHT_LAYER = 'region-highlight-line';
const WORLD_LAND_SOURCE = 'world-land';
const LAND_FILL_LAYER = 'land-fill';
const COASTLINE_SOURCE = 'coastline';
const COASTLINE_LAYER = 'coastline-line';
const WORLD_BORDER_LAYER = 'world-border-line';
const JAPAN_PREFS_SOURCE = 'japan-prefs-all';
const JAPAN_PREFS_FILL_LAYER = 'japan-prefs-all-fill';
const JAPAN_PREFS_LAYER = 'japan-prefs-all-line';
const ACTIVE_REGION_SOURCE = 'active-region-hires';
const ACTIVE_REGION_LAYER = 'active-region-hires-line';
const WARD_BASEMAP_SOURCE = 'ward-basemap';
const WARD_BASEMAP_LAYER = 'ward-basemap-line';

/** 200mm 时用 Geolonia 高精度拼合的都道府县/市界 */
const PREF_HIRES_WARDS = {
  tokyo: ['shinjuku', 'shibuya'],
};
const PREF_HIRES_CITIES = {
  kanagawa: ['kamakura'],
};

const COUNTRY_NAME_BY_ISO = {
  392: 'Japan',
  156: 'China',
  410: 'Korea',
};

const EASE_OUT_EXPO = (t) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));

function setupStaticLayers(map, worldFc, landFc, japanPrefsFc) {
  const lineBefore = map.getLayer('roads_subtle') ? 'roads_subtle' : undefined;

  if (!map.getSource(WORLD_LAND_SOURCE)) {
    map.addSource(WORLD_LAND_SOURCE, { type: 'geojson', data: worldFc });
    map.addLayer(
      {
        id: LAND_FILL_LAYER,
        type: 'fill',
        source: WORLD_LAND_SOURCE,
        paint: { 'fill-color': MAP_THEME.land, 'fill-opacity': 1 },
      },
      'water'
    );
    map.addLayer({
      id: WORLD_BORDER_LAYER,
      type: 'line',
      source: WORLD_LAND_SOURCE,
      paint: {
        'line-color': MAP_THEME.border,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 6, 1.1, 12, 1.6],
        'line-opacity': 0.95,
        'line-dasharray': [4, 2],
      },
    }, lineBefore);
  }

  if (landFc && !map.getSource(COASTLINE_SOURCE)) {
    map.addSource(COASTLINE_SOURCE, { type: 'geojson', data: landFc });
    map.addLayer(
      {
        id: COASTLINE_LAYER,
        type: 'line',
        source: COASTLINE_SOURCE,
        paint: {
          'line-color': MAP_THEME.coast,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.45, 8, 0.85, 14, 1.2],
          'line-opacity': 0.9,
        },
      },
      lineBefore
    );
  }

  if (japanPrefsFc && !map.getSource(JAPAN_PREFS_SOURCE)) {
    map.addSource(JAPAN_PREFS_SOURCE, { type: 'geojson', data: japanPrefsFc });
    map.addLayer(
      {
        id: JAPAN_PREFS_FILL_LAYER,
        type: 'fill',
        source: JAPAN_PREFS_SOURCE,
        layout: { visibility: 'none' },
        paint: {
          'fill-color': MAP_THEME.prefFill,
          'fill-opacity': [
            'case',
            ['==', ['get', 'prefKey'], '__none__'],
            0.03,
            0.07,
          ],
        },
      },
      lineBefore
    );
    map.addLayer(
      {
        id: JAPAN_PREFS_LAYER,
        type: 'line',
        source: JAPAN_PREFS_SOURCE,
        layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': MAP_THEME.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.8, 10, 1.6, 12, 2.2, 14, 2.8],
          'line-opacity': 0.2,
        },
      },
      lineBefore
    );
    map.addSource(ACTIVE_REGION_SOURCE, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
    map.addLayer(
      {
        id: ACTIVE_REGION_LAYER,
        type: 'line',
        source: ACTIVE_REGION_SOURCE,
        layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': MAP_THEME.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.2, 12, 2, 14, 2.6],
          'line-opacity': 0.42,
        },
      },
      lineBefore
    );
    map.addSource(WARD_BASEMAP_SOURCE, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
    map.addLayer(
      {
        id: WARD_BASEMAP_LAYER,
        type: 'line',
        source: WARD_BASEMAP_SOURCE,
        layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': MAP_THEME.wardBasemap,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.4, 14, 2.4, 16, 3],
          'line-opacity': 0.45,
        },
      },
      lineBefore
    );
  }
}

function japanPrefsWithKeys(features) {
  return {
    type: 'FeatureCollection',
    features: features.map((f) => {
      const prefKey = resolvePrefKeyFromFeature(f);
      return {
        ...f,
        properties: { ...f.properties, prefKey, dimOpacity: 0.22 },
      };
    }),
  };
}

function resolvePrefKeyFromFeature(f) {
  const p = f.properties || {};
  const name = (p.name_en || p.name || p.nam || '').toLowerCase();
  if (name.includes('tokyo')) return 'tokyo';
  if (name.includes('kanagawa')) return 'kanagawa';
  return name.replace(/\s+/g, '-').slice(0, 32);
}

export default function MapView({
  drawerOpen,
  mapReady,
  onMapReady,
  onMouseGeo,
  onHoverCountry,
  highlightRef,
  debugMode = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const onMapReadyRef = useLatestRef(onMapReady);
  const onMouseGeoRef = useLatestRef(onMouseGeo);
  const onHoverCountryRef = useLatestRef(onHoverCountry);
  const worldFeaturesRef = useRef([]);
  const japanPrefsRef = useRef([]);
  const hiResCacheRef = useRef({});
  const highlightColorRef = useRef(NEON_ACCENT);
  const snapRef = useRef(null);
  const levelZoomRef = useRef(null);
  const pulseRafRef = useRef(null);
  const highlightGenRef = useRef(0);
  const cameraOpIdRef = useRef(0);
  const isProgrammaticMoveRef = useRef(false);
  const programmaticTimerRef = useRef(null);
  const drawerOpenRef = useLatestRef(drawerOpen);
  const debugModeRef = useLatestRef(debugMode);
  const blockWheelRef = useRef(null);

  const getMapPadding = useCallback((extra = 48) => {
    const right = drawerOpenRef.current ? Math.round(window.innerWidth * 0.5) + extra : extra;
    return { top: extra, bottom: extra, left: extra, right };
  }, [drawerOpenRef]);

  const beginCameraOp = useCallback(() => {
    const map = mapRef.current;
    if (map) map.stop();
    if (programmaticTimerRef.current) {
      clearTimeout(programmaticTimerRef.current);
      programmaticTimerRef.current = null;
    }
    cameraOpIdRef.current += 1;
    isProgrammaticMoveRef.current = true;
    return cameraOpIdRef.current;
  }, []);

  const endCameraOp = useCallback((delayMs = 80) => {
    if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
    programmaticTimerRef.current = setTimeout(() => {
      isProgrammaticMoveRef.current = false;
      programmaticTimerRef.current = null;
    }, delayMs);
  }, []);

  const cancelPulse = useCallback(() => {
    if (pulseRafRef.current != null) {
      cancelAnimationFrame(pulseRafRef.current);
      pulseRafRef.current = null;
    }
  }, []);

  const setHighlightColor = useCallback((color) => {
    const map = mapRef.current;
    highlightColorRef.current = color || NEON_ACCENT;
    if (map?.getLayer(HIGHLIGHT_LAYER)) {
      map.setPaintProperty(HIGHLIGHT_LAYER, 'line-color', highlightColorRef.current);
    }
  }, []);

  const applyHighlightData = useCallback((features, color) => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded() || !features?.length) return;
    const stroke = color || highlightColorRef.current || NEON_ACCENT;
    highlightColorRef.current = stroke;

    const fc = featureCollection(features);
    const src = map.getSource(HIGHLIGHT_SOURCE);
    if (src) {
      src.setData(fc);
    } else {
      map.addSource(HIGHLIGHT_SOURCE, { type: 'geojson', data: fc });
      map.addLayer({
        id: HIGHLIGHT_LAYER,
        type: 'line',
        source: HIGHLIGHT_SOURCE,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': stroke,
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1.4, 10, 2.2, 14, 3],
          'line-opacity': 0.95,
        },
      });
    }
    if (map.getLayer(HIGHLIGHT_LAYER)) {
      map.setPaintProperty(HIGHLIGHT_LAYER, 'line-color', stroke);
    }
  }, []);

  const pulseHighlightLine = useCallback(
    (map, gen) => {
      if (!map.getLayer(HIGHLIGHT_LAYER)) return;
      cancelPulse();
      const start = performance.now();
      const tick = (now) => {
        if (gen !== highlightGenRef.current) {
          pulseRafRef.current = null;
          return;
        }
        const t = Math.min(1, (now - start) / 400);
        const opacity = 0.25 + Math.sin(t * Math.PI) * 0.7;
        try {
          map.setPaintProperty(HIGHLIGHT_LAYER, 'line-opacity', opacity);
        } catch {
          pulseRafRef.current = null;
          return;
        }
        if (t < 1) {
          pulseRafRef.current = requestAnimationFrame(tick);
        } else if (gen === highlightGenRef.current) {
          map.setPaintProperty(HIGHLIGHT_LAYER, 'line-opacity', 0.95);
          pulseRafRef.current = null;
        }
      };
      pulseRafRef.current = requestAnimationFrame(tick);
    },
    [cancelPulse]
  );

  const setHighlight = useCallback(
    (features, color) => {
      const gen = ++highlightGenRef.current;
      applyHighlightData(features, color);
      const map = mapRef.current;
      if (map?.getLayer(HIGHLIGHT_LAYER)) pulseHighlightLine(map, gen);
    },
    [applyHighlightData, pulseHighlightLine]
  );

  const setHighlightImmediate = useCallback(
    (features, color) => {
      ++highlightGenRef.current;
      cancelPulse();
      applyHighlightData(features, color);
      const map = mapRef.current;
      if (map?.getLayer(HIGHLIGHT_LAYER)) {
        map.setPaintProperty(HIGHLIGHT_LAYER, 'line-opacity', 0.95);
      }
    },
    [cancelPulse, applyHighlightData]
  );

  const clearHighlight = useCallback(() => {
    cancelPulse();
    const map = mapRef.current;
    if (!map?.getSource(HIGHLIGHT_SOURCE)) return;
    map.getSource(HIGHLIGHT_SOURCE).setData({ type: 'FeatureCollection', features: [] });
  }, [cancelPulse]);

  const setSnapAnchor = useCallback((anchor) => {
    snapRef.current = anchor;
  }, []);

  const clearSnap = useCallback(() => {
    snapRef.current = null;
  }, []);

  const resolvePresetPadding = useCallback(
    (preset, extra = 48) => {
      const base = getMapPadding(extra);
      if (preset?.padding?.right != null && preset.padding.right <= 1) {
        return {
          ...base,
          right: Math.round(window.innerWidth * preset.padding.right) + extra,
        };
      }
      return base;
    },
    [getMapPadding]
  );

  const applyViewPreset = useCallback(
    (key, opts = {}) => {
      const preset = getViewPreset(key, { useSession: !debugModeRef.current });
      if (!preset) return false;

      const map = mapRef.current;
      if (!map) return false;

      const opId = beginCameraOp();
      const duration = opts.duration ?? 1000;
      const padding = resolvePresetPadding(preset, opts.paddingExtra ?? 48);
      const drift =
        opts.level != null && SNAP_DRIFT[opts.level] != null ? SNAP_DRIFT[opts.level] : 0.5;

      map.flyTo({
        center: preset.center,
        zoom: preset.zoom,
        duration,
        padding,
        essential: true,
        easing: EASE_OUT_EXPO,
      });

      levelZoomRef.current = preset.zoom;

      map.once('moveend', () => {
        if (cameraOpIdRef.current !== opId) return;
        const c = map.getCenter();
        levelZoomRef.current = map.getZoom();
        if (!debugModeRef.current) {
          setSnapAnchor({ center: [c.lng, c.lat], maxDrift: drift });
        }
        endCameraOp();
      });

      return true;
    },
    [beginCameraOp, endCameraOp, resolvePresetPadding, setSnapAnchor]
  );

  const fitBounds = useCallback(
    (bounds, opts = {}) => {
      const map = mapRef.current;
      if (!map || !bounds) return null;

      const spanX = bounds[1][0] - bounds[0][0];
      const spanY = bounds[1][1] - bounds[0][1];
      if (spanX > 30 || spanY > 30 || spanX < 1e-6) {
        console.warn('[MapView] invalid fitBounds, skipped', bounds);
        return null;
      }

      const opId = beginCameraOp();
      const {
        padding = getMapPadding(),
        maxZoom = 14,
        duration = 1000,
        level,
      } = opts;

      map.fitBounds(bounds, {
        padding,
        maxZoom,
        duration,
        essential: true,
        easing: EASE_OUT_EXPO,
      });

      const center = centerOfBbox(bounds);
      const drift = level != null && SNAP_DRIFT[level] != null ? SNAP_DRIFT[level] : 0.5;

      map.once('moveend', () => {
        if (cameraOpIdRef.current !== opId) return;
        const c = map.getCenter();
        levelZoomRef.current = map.getZoom();
        if (!debugModeRef.current) {
          setSnapAnchor({ center: [c.lng, c.lat], maxDrift: drift });
        }
        endCameraOp();
      });

      return center;
    },
    [beginCameraOp, endCameraOp, getMapPadding, setSnapAnchor]
  );

  const fitToFeatures = useCallback(
    (features, opts = {}) => {
      const bounds = bboxFromFeatures(features);
      if (!bounds) {
        if (opts.fallbackBounds) return fitBounds(opts.fallbackBounds, opts);
        return null;
      }
      return fitBounds(bounds, opts);
    },
    [fitBounds]
  );

  const flyToPreset = useCallback(
    (opts) => {
      const map = mapRef.current;
      if (!map) return;

      const opId = beginCameraOp();
      const { center, zoom, duration = 1000, offset, padding } = opts;
      const flyOpts = { center, zoom, duration, essential: true, easing: EASE_OUT_EXPO };
      if (offset) flyOpts.offset = offset;
      if (padding) flyOpts.padding = padding;
      map.flyTo(flyOpts);
      if (zoom != null) levelZoomRef.current = zoom;

      map.once('moveend', () => {
        if (cameraOpIdRef.current !== opId) return;
        if (center && !debugModeRef.current) {
          const c = map.getCenter();
          setSnapAnchor({ center: [c.lng, c.lat], maxDrift: 0.6 });
        }
        endCameraOp();
      });
    },
    [beginCameraOp, endCameraOp, setSnapAnchor]
  );

  const setWorldCountryMask = useCallback((isoId) => {
    const map = mapRef.current;
    if (!map?.getLayer(LAND_FILL_LAYER)) return;
    const filter = isoId != null ? ['!=', ['id'], Number(isoId)] : null;
    map.setFilter(LAND_FILL_LAYER, filter);
    if (map.getLayer(WORLD_BORDER_LAYER)) {
      map.setFilter(WORLD_BORDER_LAYER, filter);
    }
  }, []);

  const setPrefectureBasemap = useCallback((activePref, visible) => {
    const map = mapRef.current;
    if (!map?.getLayer(JAPAN_PREFS_LAYER)) return;
    const vis = visible ? 'visible' : 'none';
    map.setLayoutProperty(JAPAN_PREFS_LAYER, 'visibility', vis);
    if (map.getLayer(JAPAN_PREFS_FILL_LAYER)) {
      map.setLayoutProperty(JAPAN_PREFS_FILL_LAYER, 'visibility', vis);
    }
    if (!visible) return;
    const key = activePref || '__none__';
    map.setPaintProperty(JAPAN_PREFS_FILL_LAYER, 'fill-opacity', [
      'case',
      ['==', ['get', 'prefKey'], key],
      0.09,
      0.03,
    ]);
    map.setPaintProperty(JAPAN_PREFS_LAYER, 'line-opacity', [
      'case',
      ['==', ['get', 'prefKey'], key],
      0.32,
      0.14,
    ]);
  }, []);

  const panToPoint = useCallback(
    (lngLat, opts = {}) => {
      const map = mapRef.current;
      if (!map) return;

      const opId = beginCameraOp();
      const zoom = levelZoomRef.current ?? map.getZoom();
      map.easeTo({
        center: lngLat,
        zoom,
        duration: opts.duration ?? 700,
        padding: opts.padding ?? getMapPadding(),
        essential: true,
        easing: EASE_OUT_EXPO,
      });

      map.once('moveend', () => {
        if (cameraOpIdRef.current !== opId) return;
        endCameraOp();
      });
    },
    [beginCameraOp, endCameraOp, getMapPadding]
  );

  const waitForMapResize = useCallback(() => {
    return new Promise((resolve) => {
      const map = mapRef.current;
      if (!map) {
        resolve();
        return;
      }
      requestAnimationFrame(() => {
        map.resize();
        requestAnimationFrame(() => {
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            resolve();
          };
          map.once('resize', finish);
          setTimeout(finish, 150);
        });
      });
    });
  }, []);

  const setDebugScrollZoom = useCallback((enabled) => {
    const map = mapRef.current;
    if (!map) return;
    const canvas = map.getCanvas();
    if (enabled) {
      map.scrollZoom.enable();
      if (blockWheelRef.current) {
        canvas.removeEventListener('wheel', blockWheelRef.current);
      }
    } else {
      map.scrollZoom.disable();
      if (blockWheelRef.current) {
        canvas.addEventListener('wheel', blockWheelRef.current, { passive: false });
      }
    }
  }, []);

  const getCameraState = useCallback(() => {
    const map = mapRef.current;
    if (!map) return null;
    const c = map.getCenter();
    return { center: [c.lng, c.lat], zoom: map.getZoom() };
  }, []);

  const highlightCountry = useCallback(
    (isoCode, color = NEON_ACCENT, immediate = false) => {
      if (!isoCode) {
        clearHighlight();
        return;
      }
      const f = worldFeaturesRef.current.find((x) => String(x.id) === String(isoCode));
      if (!f) return;
      if (immediate) setHighlightImmediate([f], color);
      else setHighlight([f], color);
    },
    [setHighlight, setHighlightImmediate, clearHighlight]
  );

  const highlightPrefecture = useCallback(
    (prefKey, color = NEON_ACCENT, immediate = false) => {
      const matched = matchFeature(japanPrefsRef.current, prefKey);
      if (!matched.length) return;
      if (immediate) setHighlightImmediate(matched, color);
      else setHighlight(matched, color);
    },
    [setHighlight, setHighlightImmediate]
  );

  const getHiResFeatures = useCallback(async (key, kind) => {
    const cacheKey = `${kind}:${key}`;
    if (hiResCacheRef.current[cacheKey]) return hiResCacheRef.current[cacheKey];

    let url;
    if (kind === 'ward') url = GEOLONIA_WARD_URLS[key];
    if (kind === 'city') url = GEOLONIA_CITY_URLS[key];
    if (!url) return [];

    try {
      const feat = await loadGeoloniaFeature(url);
      const list = feat ? [feat] : [];
      hiResCacheRef.current[cacheKey] = list;
      return list;
    } catch (e) {
      console.warn('Hi-res boundary:', e.message);
      return [];
    }
  }, []);

  const highlightWard = useCallback(
    async (wardKey, color = NEON_ACCENT, immediate = false) => {
      const cacheKey = `ward:${wardKey}`;
      let hi = hiResCacheRef.current[cacheKey];
      if (!hi?.length) hi = await getHiResFeatures(wardKey, 'ward');
      if (hi.length) {
        if (immediate) setHighlightImmediate(hi, color);
        else setHighlight(hi, color);
        return hi;
      }
      return [];
    },
    [setHighlight, setHighlightImmediate, getHiResFeatures]
  );

  const highlightCity = useCallback(
    async (cityKey, color = NEON_ACCENT, immediate = false) => {
      const hi = await getHiResFeatures(cityKey, 'city');
      let features = hi;
      if (!features.length) {
        features = matchFeature(japanPrefsRef.current, cityKey);
      }
      if (!features.length) return [];
      if (immediate) setHighlightImmediate(features, color);
      else setHighlight(features, color);
      return features;
    },
    [setHighlight, setHighlightImmediate, getHiResFeatures]
  );

  const highlightRegionAt50 = useCallback(
    async (node, color = NEON_ACCENT, immediate = false) => {
      if (node?.cityKey) {
        await highlightCity(node.cityKey, color, immediate);
        return;
      }
      if (node?.pref) {
        highlightPrefecture(node.pref, color, immediate);
      }
    },
    [highlightCity, highlightPrefecture]
  );

  const loadPrefectureHiRes = useCallback(
    async (prefKey, cityKey) => {
      const wards = PREF_HIRES_WARDS[prefKey] || [];
      const cities = cityKey ? [cityKey] : PREF_HIRES_CITIES[prefKey] || [];
      const chunks = await Promise.all([
        ...wards.map((w) => getHiResFeatures(w, 'ward')),
        ...cities.map((c) => getHiResFeatures(c, 'city')),
      ]);
      const merged = chunks.flat().filter(Boolean);
      if (merged.length) return merged;
      return matchFeature(japanPrefsRef.current, prefKey);
    },
    [getHiResFeatures]
  );

  const setActiveRegionHiRes = useCallback(
    async (prefKey, cityKey, visible) => {
      const map = mapRef.current;
      if (!map?.getSource(ACTIVE_REGION_SOURCE)) return;
      if (!visible || !prefKey) {
        map.setLayoutProperty(ACTIVE_REGION_LAYER, 'visibility', 'none');
        map.getSource(ACTIVE_REGION_SOURCE).setData({ type: 'FeatureCollection', features: [] });
        return;
      }
      const features = await loadPrefectureHiRes(prefKey, cityKey);
      map.getSource(ACTIVE_REGION_SOURCE).setData(featureCollection(features));
      map.setLayoutProperty(ACTIVE_REGION_LAYER, 'visibility', features.length ? 'visible' : 'none');
    },
    [loadPrefectureHiRes]
  );

  const setWardBasemap = useCallback(
    async (wardKey, visible) => {
      const map = mapRef.current;
      if (!map?.getSource(WARD_BASEMAP_SOURCE)) return;
      if (!visible || !wardKey) {
        map.setLayoutProperty(WARD_BASEMAP_LAYER, 'visibility', 'none');
        map.getSource(WARD_BASEMAP_SOURCE).setData({ type: 'FeatureCollection', features: [] });
        return;
      }
      const features = await getHiResFeatures(wardKey, 'ward');
      map.getSource(WARD_BASEMAP_SOURCE).setData(featureCollection(features));
      map.setLayoutProperty(
        WARD_BASEMAP_LAYER,
        'visibility',
        features.length ? 'visible' : 'none'
      );
    },
    [getHiResFeatures]
  );

  const highlightActiveRegion200 = useCallback(
    async (prefKey, cityKey, color = NEON_ACCENT, immediate = false) => {
      const features = await loadPrefectureHiRes(prefKey, cityKey);
      if (!features.length) return;
      if (immediate) setHighlightImmediate(features, color);
      else setHighlight(features, color);
    },
    [loadPrefectureHiRes, setHighlight, setHighlightImmediate]
  );

  const fitJapanMain = useCallback(
    (opts = {}) =>
      fitBounds(JAPAN_MAIN_BOUNDS, {
        padding: getMapPadding(56),
        maxZoom: 5.4,
        duration: opts.duration ?? 1000,
        level: 50,
        fallbackBounds: FALLBACK_BOUNDS.japan,
      }),
    [fitBounds, getMapPadding]
  );

  const fitCountry = useCallback(
    (countryKey, opts = {}) => {
      if (countryKey === 'japan') return fitJapanMain(opts);
      const iso = COUNTRY_CODES[countryKey];
      const f = worldFeaturesRef.current.find((x) => String(x.id) === String(iso));
      if (!f) return null;
      return fitToFeatures([f], {
        padding: getMapPadding(56),
        maxZoom: 5.2,
        duration: opts.duration ?? 1000,
        level: 50,
      });
    },
    [fitJapanMain, fitToFeatures, getMapPadding]
  );

  const fitPrefecture = useCallback(
    (prefKey, opts = {}) => {
      const matched = matchFeature(japanPrefsRef.current, prefKey);
      const fallback = FALLBACK_BOUNDS[prefKey];
      if (!matched.length && !fallback) return null;
      if (matched.length) {
        return fitToFeatures(matched, {
          padding: opts.padding ?? getMapPadding(64),
          maxZoom: opts.maxZoom ?? 9.8,
          duration: opts.duration ?? 1000,
          level: opts.level ?? 200,
          fallbackBounds: fallback,
        });
      }
      return fitBounds(fallback, {
        padding: opts.padding ?? getMapPadding(64),
        maxZoom: opts.maxZoom ?? 9.8,
        duration: opts.duration ?? 1000,
        level: opts.level ?? 200,
      });
    },
    [fitToFeatures, fitBounds, getMapPadding]
  );

  const fitWard = useCallback(
    async (wardKey, opts = {}) => {
      const hi = await getHiResFeatures(wardKey, 'ward');
      const features = hi.length ? hi : [];
      const fallback = FALLBACK_BOUNDS[wardKey];
      if (!features.length && !fallback) return null;
      return fitToFeatures(features.length ? features : [], {
        padding: opts.padding ?? getMapPadding(72),
        maxZoom: opts.maxZoom ?? 13.2,
        duration: opts.duration ?? 1000,
        level: opts.level ?? 500,
        fallbackBounds: fallback,
      });
    },
    [getHiResFeatures, fitToFeatures, getMapPadding]
  );

  const fitCity = useCallback(
    async (cityKey, opts = {}) => {
      const hi = await getHiResFeatures(cityKey, 'city');
      let features = hi;
      if (!features.length) {
        features = matchFeature(japanPrefsRef.current, cityKey);
      }
      const fallback = FALLBACK_BOUNDS[cityKey];
      if (!features.length && !fallback) return null;
      return fitToFeatures(features.length ? features : [], {
        padding: getMapPadding(64),
        maxZoom: opts.maxZoom ?? 10.5,
        duration: opts.duration ?? 1000,
        level: opts.level ?? 200,
        fallbackBounds: fallback,
      });
    },
    [getHiResFeatures, fitToFeatures, getMapPadding]
  );

  const queryCountryAtPoint = useCallback((lngLat) => {
    const map = mapRef.current;
    if (!map || !worldFeaturesRef.current.length) return null;
    const [lng, lat] = lngLat;
    for (const f of worldFeaturesRef.current) {
      if (pointInFeature(lng, lat, f)) {
        const name =
          f.properties?.name ||
          COUNTRY_NAME_BY_ISO[f.id] ||
          (f.id && COUNTRY_NAME_BY_ISO[String(f.id)]) ||
          'Unknown';
        return { id: String(f.id), name };
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!highlightRef) return;
    highlightRef.current = {
      highlightCountry,
      highlightPrefecture,
      highlightWard,
      highlightCity,
      setHighlight,
      setHighlightImmediate,
      clearHighlight,
      setHighlightColor,
      flyToPreset,
      applyViewPreset,
      fitJapanMain,
      fitCountry,
      fitPrefecture,
      fitWard,
      fitCity,
      fitToFeatures,
      panToPoint,
      setSnapAnchor,
      clearSnap,
      getMapPadding,
      waitForMapResize,
      setDebugScrollZoom,
      getCameraState,
      setPrefectureBasemap,
      setWorldCountryMask,
      setActiveRegionHiRes,
      setWardBasemap,
      highlightRegionAt50,
      highlightActiveRegion200,
      getMap: () => mapRef.current,
    };
  }, [
    highlightRef,
    highlightCountry,
    highlightPrefecture,
    highlightWard,
    highlightCity,
    setHighlight,
    setHighlightImmediate,
    clearHighlight,
    setHighlightColor,
    flyToPreset,
    applyViewPreset,
    fitJapanMain,
    fitCountry,
    fitPrefecture,
    fitWard,
    fitCity,
    fitToFeatures,
    panToPoint,
    setSnapAnchor,
    clearSnap,
    getMapPadding,
    waitForMapResize,
    setDebugScrollZoom,
    getCameraState,
    setPrefectureBasemap,
    setWorldCountryMask,
    setActiveRegionHiRes,
    setWardBasemap,
    highlightRegionAt50,
    highlightActiveRegion200,
  ]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: MAP_INITIAL_VIEW.center,
      zoom: MAP_INITIAL_VIEW.zoom,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
      fadeDuration: 0,
      scrollZoom: false,
      boxZoom: false,
      dragRotate: false,
      dragPan: { linearity: 0.15, easing: EASE_OUT_EXPO, maxSpeed: 1400, deceleration: 2600 },
      keyboard: false,
      doubleClickZoom: false,
      touchZoomRotate: false,
      touchPitch: false,
    });

    map.scrollZoom.disable();
    map.boxZoom.disable();
    map.doubleClickZoom.disable();
    map.touchZoomRotate.disable();
    map.keyboard.disable();

    const blockWheel = (e) => {
      if (!debugModeRef.current) e.preventDefault();
    };
    blockWheelRef.current = blockWheel;
    map.getCanvas().addEventListener('wheel', blockWheel, { passive: false });

    mapRef.current = map;

    const onMoveEndSnap = () => {
      if (debugModeRef.current || isProgrammaticMoveRef.current) return;
      const snap = snapRef.current;
      if (!snap?.center) return;
      const c = map.getCenter();
      const dx = c.lng - snap.center[0];
      const dy = c.lat - snap.center[1];
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > snap.maxDrift) {
        const opId = beginCameraOp();
        map.easeTo({
          center: snap.center,
          duration: 1100,
          easing: (t) => 1 - (1 - t) ** 4,
        });
        map.once('moveend', () => {
          if (cameraOpIdRef.current === opId) endCameraOp();
        });
      }
    };

    map.on('moveend', onMoveEndSnap);

    map.on('load', async () => {
      try {
        const [world, land, japanPrefs] = await Promise.all([
          loadWorldCountries(GEO_URLS.world),
          loadLand(GEO_URLS.land),
          loadJapanPrefectures(GEO_URLS.japanPrefs),
        ]);

        worldFeaturesRef.current = world.features;
        japanPrefsRef.current = japanPrefs.features;

        setupStaticLayers(map, world, land, japanPrefsWithKeys(japanPrefs.features));

        const preset14 = getViewPreset('14', { useSession: !debugModeRef.current });
        if (preset14) {
          map.jumpTo({ center: preset14.center, zoom: preset14.zoom });
          levelZoomRef.current = preset14.zoom;
          if (!debugModeRef.current) {
            setSnapAnchor({ center: preset14.center, maxDrift: 0.6 });
          }
        }

        await Promise.all([
          getHiResFeatures('shinjuku', 'ward'),
          getHiResFeatures('shibuya', 'ward'),
          getHiResFeatures('kamakura', 'city'),
        ]);

        onMapReadyRef.current?.(true);
      } catch (err) {
        console.error('Boundary data failed:', err);
        onMapReadyRef.current?.(true);
      }
    });

    const onMove = (e) => {
      onMouseGeoRef.current?.({ lng: e.lngLat.lng, lat: e.lngLat.lat });
      const hit = queryCountryAtPoint([e.lngLat.lng, e.lngLat.lat]);
      onHoverCountryRef.current?.(hit?.name ?? null);
    };

    const onLeave = () => {
      onHoverCountryRef.current?.(null);
    };

    map.on('mousemove', onMove);
    map.on('mouseleave', onLeave);

    return () => {
      map.off('moveend', onMoveEndSnap);
      if (blockWheelRef.current) {
        map.getCanvas().removeEventListener('wheel', blockWheelRef.current);
      }
      map.off('mousemove', onMove);
      map.off('mouseleave', onLeave);
      cancelPulse();
      if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
      map.remove();
      mapRef.current = null;
    };
  }, [queryCountryAtPoint, getHiResFeatures, setSnapAnchor, cancelPulse]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = setTimeout(() => map.resize(), 1300);
    return () => clearTimeout(t);
  }, [drawerOpen]);

  useEffect(() => {
    const api = highlightRef?.current;
    if (!api) return;
    api.setDebugScrollZoom?.(!!debugMode);
    if (debugMode) {
      api.clearSnap?.();
    }
  }, [debugMode, highlightRef, mapReady]);

  return (
    <div ref={containerRef} className="maplibre-map" style={{ visibility: mapReady ? 'visible' : 'hidden' }} />
  );
}

function pointInFeature(lng, lat, feature) {
  const geom = feature.geometry;
  if (!geom) return false;
  if (geom.type === 'Polygon') {
    return pointInPolygon(lng, lat, geom.coordinates[0]);
  }
  if (geom.type === 'MultiPolygon') {
    return geom.coordinates.some((poly) => pointInPolygon(lng, lat, poly[0]));
  }
  return false;
}

function pointInPolygon(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export { COUNTRY_CODES };
