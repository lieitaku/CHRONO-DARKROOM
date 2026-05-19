import { useMemo, useState } from 'react';
import Bracket from './Bracket';
import { ARCHIVE_EASTER_EGGS, ARCHIVE_ITEMS } from '../data/nodes';

export default function ArchiveLayer({ open, onClose, mode = { type: 'standard' } }) {
  const [ghostImg, setGhostImg] = useState(null);

  const { items, heading } = useMemo(() => {
    if (mode.type === 'egg' && mode.eggKey && ARCHIVE_EASTER_EGGS[mode.eggKey]) {
      const egg = ARCHIVE_EASTER_EGGS[mode.eggKey];
      return { items: egg.items, heading: egg.title };
    }

    if (mode.scope === 'country' && mode.countryKey) {
      return {
        items: ARCHIVE_ITEMS.filter((i) => i.countryKey === mode.countryKey),
        heading: `ARCHIVE / ${mode.countryKey.toUpperCase()}`,
      };
    }

    return {
      items: ARCHIVE_ITEMS.filter((i) => i.scope === 'world'),
      heading: 'ARCHIVE / GLOBAL',
    };
  }, [mode]);

  return (
    <div className={`archive-layer${open ? ' active' : ''}`}>
      <div
        className={`archive-ghost-bg${ghostImg ? ' visible' : ''}`}
        style={ghostImg ? { backgroundImage: `url('${ghostImg}')` } : undefined}
      />
      <div className="archive-close-wrap">
        <button type="button" className="archive-close" onClick={onClose}>
          <Bracket size="compact">
            <span>[ ESC ]</span>
          </Bracket>
        </button>
      </div>
      <p className="archive-heading">{heading}</p>
      <ul className="archive-list">
        {items.map((item) => (
          <li key={`${item.year}-${item.title}`}>
            <button
              type="button"
              className="archive-item"
              onMouseEnter={() => setGhostImg(item.img)}
              onMouseLeave={() => setGhostImg(null)}
            >
              <span style={{ fontSize: 14 }}>{item.year}</span>
              <span>{item.coords}</span>
              <span style={{ fontWeight: 'bold' }}>{item.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
