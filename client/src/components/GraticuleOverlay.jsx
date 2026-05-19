import { useEffect, useState } from 'react';
import { MAP_THEME } from '../data/mapConfig';

const STEP = 15;

function formatLng(lng) {
  const a = Math.abs(Math.round(lng));
  if (lng === 0) return '0°';
  return `${a}°${lng < 0 ? 'W' : 'E'}`;
}

function formatLat(lat) {
  const a = Math.abs(Math.round(lat));
  if (lat === 0) return '0°';
  return `${a}°${lat < 0 ? 'S' : 'N'}`;
}

export default function GraticuleOverlay({ mapReady, highlightRef }) {
  const [frame, setFrame] = useState({ meridians: [], parallels: [], labels: [] });

  useEffect(() => {
    const map = highlightRef?.current?.getMap?.();
    if (!map || !mapReady) return;

    const update = () => {
      const b = map.getBounds();
      const west = b.getWest();
      const east = b.getEast();
      const south = b.getSouth();
      const north = b.getNorth();

      const lngStart = Math.floor(west / STEP) * STEP;
      const lngEnd = Math.ceil(east / STEP) * STEP;
      const latStart = Math.floor(south / STEP) * STEP;
      const latEnd = Math.ceil(north / STEP) * STEP;

      const meridians = [];
      for (let lng = lngStart; lng <= lngEnd; lng += STEP) {
        const top = map.project([lng, north]);
        const bottom = map.project([lng, south]);
        meridians.push({ lng, x1: top.x, y1: top.y, x2: bottom.x, y2: bottom.y });
      }

      const parallels = [];
      for (let lat = latStart; lat <= latEnd; lat += STEP) {
        const left = map.project([west, lat]);
        const right = map.project([east, lat]);
        parallels.push({ lat, x1: left.x, y1: left.y, x2: right.x, y2: right.y });
      }

      const labels = [];
      const pad = 18;
      const w = map.getContainer().clientWidth;
      const h = map.getContainer().clientHeight;

      for (let lng = lngStart; lng <= lngEnd; lng += STEP) {
        const p = map.project([lng, north]);
        if (p.x >= pad && p.x <= w - pad) {
          labels.push({ text: formatLng(lng), x: p.x, y: pad, anchor: 'top' });
        }
        const pb = map.project([lng, south]);
        if (pb.x >= pad && pb.x <= w - pad) {
          labels.push({ text: formatLng(lng), x: pb.x, y: h - pad, anchor: 'bottom' });
        }
      }

      for (let lat = latStart; lat <= latEnd; lat += STEP) {
        const pl = map.project([west, lat]);
        if (pl.y >= pad + 8 && pl.y <= h - pad) {
          labels.push({ text: formatLat(lat), x: pad, y: pl.y, anchor: 'left' });
        }
        const pr = map.project([east, lat]);
        if (pr.y >= pad + 8 && pr.y <= h - pad) {
          labels.push({ text: formatLat(lat), x: w - pad, y: pr.y, anchor: 'right' });
        }
      }

      setFrame({ meridians, parallels, labels });
    };

    update();
    map.on('move', update);
    map.on('resize', update);
    map.on('zoom', update);

    return () => {
      map.off('move', update);
      map.off('resize', update);
      map.off('zoom', update);
    };
  }, [mapReady, highlightRef]);

  if (!mapReady) return null;

  return (
    <svg className="map-graticule" aria-hidden>
      <g className="map-graticule__lines">
        {frame.meridians.map((m) => (
          <line
            key={`m-${m.lng}`}
            x1={m.x1}
            y1={m.y1}
            x2={m.x2}
            y2={m.y2}
            stroke={MAP_THEME.grid}
            strokeWidth="0.5"
          />
        ))}
        {frame.parallels.map((p) => (
          <line
            key={`p-${p.lat}`}
            x1={p.x1}
            y1={p.y1}
            x2={p.x2}
            y2={p.y2}
            stroke={MAP_THEME.grid}
            strokeWidth="0.5"
          />
        ))}
      </g>
      <g className="map-graticule__labels">
        {frame.labels.map((lb, i) => (
          <text
            key={`${lb.text}-${lb.x}-${lb.y}-${i}`}
            x={lb.x}
            y={lb.y}
            textAnchor={
              lb.anchor === 'top'
                ? 'middle'
                : lb.anchor === 'bottom'
                  ? 'middle'
                  : lb.anchor === 'left'
                    ? 'start'
                    : 'end'
            }
            dominantBaseline={
              lb.anchor === 'top'
                ? 'hanging'
                : lb.anchor === 'bottom'
                  ? 'auto'
                  : 'middle'
            }
          >
            {lb.text}
          </text>
        ))}
      </g>
    </svg>
  );
}
