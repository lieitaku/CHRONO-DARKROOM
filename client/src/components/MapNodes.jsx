import { useEffect, useState } from 'react';
import Bracket from './Bracket';

export default function MapNodes({
  nodes,
  visibleIds,
  mapReady,
  highlightRef,
  drawerOpen,
  onNodeClick,
  onNodeHover,
}) {
  const [positions, setPositions] = useState({});

  useEffect(() => {
    const map = highlightRef?.current?.getMap?.();
    if (!map || !mapReady) return;

    const update = () => {
      const next = {};
      nodes.forEach((n) => {
        const p = map.project([n.lng, n.lat]);
        next[n.id] = { x: p.x, y: p.y };
      });
      setPositions(next);
    };

    update();
    map.on('move', update);
    map.on('zoom', update);
    map.on('resize', update);

    return () => {
      map.off('move', update);
      map.off('zoom', update);
      map.off('resize', update);
    };
  }, [nodes, highlightRef, mapReady, drawerOpen]);

  return (
    <div className="nodes-layer">
      {nodes.map((node) => {
        const pos = positions[node.id];
        if (!pos) return null;
        const visible = visibleIds.has(node.id);

        return (
          <button
            key={node.id}
            type="button"
            className={`map-node level-${node.level}${visible ? ' visible' : ''}`}
            style={{ left: pos.x, top: pos.y }}
            onClick={(e) => onNodeClick(node, e.currentTarget)}
            onMouseEnter={() => onNodeHover?.(node, true)}
            onMouseLeave={() => onNodeHover?.(node, false)}
          >
            <span className="node-dot" />
            <span className="node-label">
              <Bracket size="node">
                <span>{node.label}</span>
              </Bracket>
            </span>
          </button>
        );
      })}
    </div>
  );
}
