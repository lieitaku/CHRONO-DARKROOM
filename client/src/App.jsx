import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CustomCursor from './components/CustomCursor';
import ShutterFlash from './components/ShutterFlash';
import HudTopLeft from './components/HudTopLeft';
import RadarHud from './components/RadarHud';
import MapView from './components/MapView';
import MapNodes from './components/MapNodes';
import ArchiveButton from './components/ArchiveButton';
import ArchiveLayer from './components/ArchiveLayer';
import Drawer from './components/Drawer';
import GraticuleOverlay from './components/GraticuleOverlay';
import MapDebugPanel from './components/MapDebugPanel';
import { MAP_NODES, COUNTRY_CODES, resolveNodeForLevel } from './data/nodes';
import { NEON_ACCENT, ZOOM_PRESETS } from './data/mapConfig';
import { resolvePresetKey } from './utils/viewPresets';
import { continentAt } from './utils/continent';

function formatClock(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const debugMode =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('debug') === '1';

export default function App() {
  const flashRef = useRef(null);
  const mapApiRef = useRef(null);
  const hoverPrefRef = useRef(null);
  const hoverCountryNodeRef = useRef(null);
  const hoverClearTimerRef = useRef(null);
  const last200NodeRef = useRef(null);

  const [mapReady, setMapReady] = useState(false);
  const [activeLevel, setActiveLevel] = useState(14);
  const [activeNode, setActiveNode] = useState(null);
  const [activeCountry, setActiveCountry] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveMode, setArchiveMode] = useState({ type: 'standard' });
  const [archiveDefocus, setArchiveDefocus] = useState(false);
  const [scrollTargetId, setScrollTargetId] = useState(null);
  const [accent, setAccent] = useState(NEON_ACCENT);
  const [clock, setClock] = useState(() => formatClock(new Date()));
  const [mouseLngLat, setMouseLngLat] = useState(null);
  const [hoverMapCountry, setHoverMapCountry] = useState(null);
  const [hoverNodeCountry, setHoverNodeCountry] = useState(null);
  const [statusLine, setStatusLine] = useState('SYS.STS: AWAKENING...');

  useEffect(() => {
    document.documentElement.style.setProperty('--dynamic-accent', accent);
  }, [accent]);

  useEffect(() => {
    const id = setInterval(() => setClock(formatClock(new Date())), 1000);
    return () => clearInterval(id);
  }, []);

  const visibleIds = useMemo(() => {
    const ids = new Set();
    if (activeLevel === 14) {
      MAP_NODES.filter((n) => n.level === 14).forEach((n) => ids.add(n.id));
    } else if (activeLevel === 50) {
      MAP_NODES.filter((n) => n.level === 50).forEach((n) => ids.add(n.id));
    } else if (activeLevel === 200) {
      const pref = activeNode?.pref || 'tokyo';
      MAP_NODES.filter((n) => n.level === 200 && (!n.pref || n.pref === pref)).forEach((n) =>
        ids.add(n.id)
      );
    } else if (activeLevel >= 500) {
      MAP_NODES.filter((n) => n.level === 500).forEach((n) => ids.add(n.id));
    }
    return ids;
  }, [activeLevel, activeNode]);

  const regionLabel = useMemo(() => {
    if (hoverMapCountry) return hoverMapCountry.toUpperCase();
    if (hoverNodeCountry) return hoverNodeCountry.toUpperCase();
    if (mouseLngLat) return continentAt(mouseLngLat.lat, mouseLngLat.lng);
    return continentAt(38, 142);
  }, [hoverMapCountry, hoverNodeCountry, mouseLngLat]);

  const focalLabel = `${activeLevel}MM`;

  const triggerFlash = useCallback(() => {
    flashRef.current?.trigger();
  }, []);

  const handleMapReady = useCallback((ready) => {
    setMapReady(ready);
    if (ready) setStatusLine('COORD: EAST ASIA SECTOR | SAT: 24 LOCK');
  }, []);

  const applyLevelView = useCallback(async (level, node, country) => {
    const api = mapApiRef.current;
    if (!api) return false;

    const contextNode =
      level === 200 ? resolveNodeForLevel(node, 200) : level === 500 ? resolveNodeForLevel(node, 500) : node;
    const key = resolvePresetKey(level, contextNode, country);
    if (key && api.applyViewPreset(key, { duration: ZOOM_PRESETS[level]?.duration ?? 1000, level })) {
      return true;
    }
    return false;
  }, []);

  const executeZoom = useCallback(
    async (targetLvl, node = null) => {
      const api = mapApiRef.current;
      if (!api) return;

      api.clearSnap();

      if (targetLvl === 14) {
        setDrawerOpen(false);
        setActiveLevel(14);
        setActiveCountry(null);
        setActiveNode(null);
        setAccent(NEON_ACCENT);
        api.setWorldCountryMask?.(null);
        api.setPrefectureBasemap?.(null, false);
        api.setActiveRegionHiRes?.(null, null, false);
        api.setWardBasemap?.(null, false);
        api.setHighlightColor(NEON_ACCENT);
        api.clearHighlight();
        setStatusLine('COORD: EAST ASIA SECTOR | SAT: 24 LOCK');

        if (!applyLevelView(14, null, null)) {
          api.flyToPreset({ ...ZOOM_PRESETS[14], duration: 1000 });
        }
        return;
      }

      if (targetLvl === 50) {
        setDrawerOpen(false);
        setActiveLevel(50);
        if (node) setActiveNode(node);

        const country = activeCountry || node?.countryKey || 'japan';
        setActiveCountry(country);
        setAccent(NEON_ACCENT);
        api.setWorldCountryMask?.(null);
        api.setPrefectureBasemap?.(null, false);
        api.setActiveRegionHiRes?.(null, null, false);
        api.setWardBasemap?.(null, false);
        api.setHighlightColor(NEON_ACCENT);
        api.clearHighlight();
        setStatusLine(`SYS: ${country.toUpperCase()} REGION | CITIES DETECTED`);

        if (!applyLevelView(50, node, country)) {
          api.fitCountry(country, { duration: ZOOM_PRESETS[50].duration });
        }
        return;
      }

      if (targetLvl === 200 && node) {
        const node200 = resolveNodeForLevel(node, 200);
        last200NodeRef.current = node200;

        setDrawerOpen(false);
        setActiveLevel(200);
        setActiveNode(node200);
        const color = node200.color || '#FF2A2A';
        const country = activeCountry || 'japan';
        setAccent(color);
        api.setHighlightColor(color);
        api.clearHighlight();
        api.setWorldCountryMask?.(COUNTRY_CODES[country] ?? null);
        api.setPrefectureBasemap?.(node200.pref, true);
        await api.setActiveRegionHiRes?.(node200.pref, node200.cityKey, true);
        setStatusLine(`TARGET: ${node200.label} | MODE: TRACKING`);

        const usedPreset = await applyLevelView(200, node200, country);
        if (!usedPreset) {
          if (node200.cityKey) {
            await api.fitCity(node200.cityKey, { duration: ZOOM_PRESETS[200].duration });
          } else if (node200.pref) {
            api.fitPrefecture(node200.pref, { duration: ZOOM_PRESETS[200].duration });
          }
        }
        if (node200.pref) {
          await api.highlightActiveRegion200?.(
            node200.pref,
            node200.cityKey,
            color,
            false
          );
        }
        return;
      }

      if (targetLvl === 500 && node) {
        const node500 = resolveNodeForLevel(node, 500) || node;
        if (node?.level === 200) {
          last200NodeRef.current = node;
        }

        setActiveLevel(500);
        setActiveNode(node500);
        const color = node500.color || '#FF2A2A';
        setAccent(color);
        const country = activeCountry || 'japan';
        api.setWorldCountryMask?.(COUNTRY_CODES[country] ?? null);
        api.setPrefectureBasemap?.(null, false);
        api.setActiveRegionHiRes?.(null, null, false);
        api.setHighlightColor(color);
        api.clearHighlight();
        if (node500.ward) {
          await api.setWardBasemap?.(node500.ward, true);
        }
        setDrawerOpen(true);
        setStatusLine(`MACRO: ${node500.label} | DRAWER OPEN`);

        await api.waitForMapResize();

        const usedPreset = await applyLevelView(500, node500, country);
        if (!usedPreset) {
          if (node500.ward) {
            await api.fitWard(node500.ward, { duration: ZOOM_PRESETS[500].duration });
          } else if (node500.pref) {
            api.fitPrefecture(node500.pref, {
              padding: api.getMapPadding(72),
              maxZoom: 13.2,
              duration: ZOOM_PRESETS[500].duration,
              level: 500,
            });
          }
        }
        if (node500.ward) {
          await api.highlightWard(node500.ward, color, false);
        }
        return;
      }

      if (targetLvl === 'follow-spot' && node) {
        setStatusLine(`SPOT: ${node.label} | TRACKING`);
        api.panToPoint([node.lng, node.lat], {
          duration: 700,
          padding: api.getMapPadding(72),
        });
        if (node.photoTarget) setScrollTargetId(node.photoTarget);
      }
    },
    [activeCountry, applyLevelView]
  );

  const handleNodeClick = useCallback(
    (node, el) => {
      el.classList.add('recoil');
      setTimeout(() => el.classList.remove('recoil'), 300);

      if (node.level === 14) {
        triggerFlash();
        setActiveCountry(node.countryKey);
        setTimeout(() => executeZoom(50, node), 80);
        return;
      }

      if (node.level === 50) {
        triggerFlash();
        setTimeout(() => executeZoom(200, node), 80);
        return;
      }

      if (node.level === 200) {
        triggerFlash();
        setTimeout(() => executeZoom(500, node), 80);
        return;
      }

      if (node.level === 500) {
        executeZoom('follow-spot', node);
      }
    },
    [executeZoom, triggerFlash]
  );

  const handleNodeHover = useCallback(
    (node, entering) => {
      const api = mapApiRef.current;
      if (!api) return;

      if (node.level === 14 && node.countryKey) {
        if (entering) {
          hoverCountryNodeRef.current = node.id;
          setHoverNodeCountry(node.countryKey.toUpperCase());
          api.setHighlightColor(NEON_ACCENT);
          api.highlightCountry(COUNTRY_CODES[node.countryKey], NEON_ACCENT, false);
        } else if (hoverCountryNodeRef.current === node.id) {
          hoverCountryNodeRef.current = null;
          setHoverNodeCountry(null);
          api.clearHighlight();
        }
        return;
      }

      if (node.level === 50 && activeLevel === 50) {
        const hoverKey = node.cityKey || node.pref;
        if (entering && hoverKey) {
          if (hoverClearTimerRef.current) {
            clearTimeout(hoverClearTimerRef.current);
            hoverClearTimerRef.current = null;
          }
          hoverPrefRef.current = hoverKey;
          const stroke = node.color || NEON_ACCENT;
          api.setHighlightColor(stroke);
          api.highlightRegionAt50?.(node, stroke, false);
        } else if (!entering) {
          const leaving = hoverKey;
          hoverClearTimerRef.current = setTimeout(() => {
            if (hoverPrefRef.current === leaving) {
              hoverPrefRef.current = null;
              api.clearHighlight();
            }
            hoverClearTimerRef.current = null;
          }, 48);
        }
        return;
      }

      if (node.level === 200 && activeLevel === 200) {
        const color = node.color || NEON_ACCENT;
        const hoverKey = node.ward || node.id;
        if (entering && node.ward) {
          if (hoverClearTimerRef.current) {
            clearTimeout(hoverClearTimerRef.current);
            hoverClearTimerRef.current = null;
          }
          hoverPrefRef.current = hoverKey;
          api.setHighlightColor(color);
          api.highlightWard(node.ward, color, false);
        } else if (!entering) {
          const leaving = hoverKey;
          hoverClearTimerRef.current = setTimeout(() => {
            if (hoverPrefRef.current === leaving) {
              hoverPrefRef.current = null;
              if (activeNode?.pref) {
                api.highlightActiveRegion200?.(
                  activeNode.pref,
                  activeNode.cityKey,
                  activeNode.color || color,
                  false
                );
              } else {
                api.clearHighlight();
              }
            }
            hoverClearTimerRef.current = null;
          }, 48);
        }
      }
    },
    [activeLevel]
  );

  const handleArchiveOpen = useCallback(() => {
    if (activeLevel === 14) {
      setArchiveMode({ type: 'standard', scope: 'world' });
      setArchiveOpen(true);
      return;
    }

    if (activeLevel === 50) {
      setArchiveMode({ type: 'standard', scope: 'country', countryKey: activeCountry || 'japan' });
      setArchiveOpen(true);
      return;
    }

    if (activeLevel === 200 && activeNode?.archiveEgg) {
      setArchiveMode({ type: 'egg', eggKey: activeNode.archiveEgg });
      setAccent(activeNode.color || NEON_ACCENT);
      setArchiveOpen(true);
      return;
    }

    setArchiveDefocus(true);
    setStatusLine('ARCHIVE: NO LOCK | AF FAILED');
    setTimeout(() => setArchiveDefocus(false), 1400);
  }, [activeLevel, activeCountry, activeNode]);

  const handleFocalBack = useCallback(
    (lvl) => {
      if (lvl === 200) {
        const node200 = last200NodeRef.current || resolveNodeForLevel(activeNode, 200);
        executeZoom(200, node200);
        return;
      }
      executeZoom(lvl, activeNode);
    },
    [executeZoom, activeNode]
  );

  const handleCloseDrawer = useCallback(() => {
    const node200 = last200NodeRef.current || resolveNodeForLevel(activeNode, 200);
    if (node200) executeZoom(200, node200);
    else executeZoom(50, activeNode);
  }, [executeZoom, activeNode]);

  const handleCloseArchive = useCallback(() => {
    setArchiveOpen(false);
    if (archiveMode.type === 'egg' && activeLevel === 200 && activeNode) {
      setAccent(activeNode.color || NEON_ACCENT);
    } else if (activeLevel <= 50) {
      setAccent(NEON_ACCENT);
    }
  }, [archiveMode, activeLevel, activeNode]);

  return (
    <>
      <div className="grid-bg" />
      <CustomCursor />
      <ShutterFlash ref={flashRef} />

      <HudTopLeft
        activeLevel={activeLevel}
        onFocalClick={handleFocalBack}
        onReset={() => executeZoom(14)}
      />

      <ArchiveButton
        defocus={archiveDefocus}
        enabled={activeLevel === 14 || activeLevel === 50 || (activeLevel === 200 && !!activeNode?.archiveEgg)}
        onOpen={handleArchiveOpen}
      />

      {!mapReady && <div className="loading-uplink">[ SATELLITE UPLINK... ]</div>}

      <div className={`map-shell${drawerOpen ? ' drawer-open' : ''}`}>
        <RadarHud
          clock={clock}
          mouseLngLat={mouseLngLat}
          regionLabel={regionLabel}
          statusLine={statusLine}
          focalLabel={focalLabel}
        />

        <MapView
          drawerOpen={drawerOpen}
          mapReady={mapReady}
          debugMode={debugMode}
          onMapReady={handleMapReady}
          onMouseGeo={setMouseLngLat}
          onHoverCountry={setHoverMapCountry}
          highlightRef={mapApiRef}
        />

        <GraticuleOverlay mapReady={mapReady} highlightRef={mapApiRef} />

        <MapNodes
          nodes={MAP_NODES}
          visibleIds={visibleIds}
          mapReady={mapReady}
          highlightRef={mapApiRef}
          drawerOpen={drawerOpen}
          onNodeClick={handleNodeClick}
          onNodeHover={handleNodeHover}
        />
      </div>

      {debugMode && (
        <MapDebugPanel
          activeLevel={activeLevel}
          activeNode={activeNode}
          activeCountry={activeCountry}
          mapApiRef={mapApiRef}
        />
      )}

      <Drawer open={drawerOpen} scrollTargetId={scrollTargetId} />

      <button
        type="button"
        className={`close-btn${drawerOpen ? ' visible' : ''}`}
        onClick={handleCloseDrawer}
      >
        [ CLOSE ]
      </button>

      <ArchiveLayer open={archiveOpen} mode={archiveMode} onClose={handleCloseArchive} />
    </>
  );
}
