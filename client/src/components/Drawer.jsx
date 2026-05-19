import { useEffect, useRef } from 'react';

const PHOTOS = [
  {
    id: 'photo-shinjuku-station',
    caption: '[ SHINJUKU STATION / 19:42 PM ]',
    src: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=2000&auto=format&fit=crop',
    alt: 'Shinjuku Station',
  },
  {
    id: 'photo-omoide',
    caption: '[ OMOIDE YOKOCHO / 21:15 PM ]',
    src: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?q=80&w=2000&auto=format&fit=crop',
    alt: 'Omoide Yokocho',
  },
];

export default function Drawer({ open, scrollTargetId }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!open || !scrollTargetId) return;
    const el = document.getElementById(scrollTargetId);
    if (!el) return;
    const t = setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('photo-flash');
      setTimeout(() => el.classList.remove('photo-flash'), 400);
    }, 500);
    return () => clearTimeout(t);
  }, [open, scrollTargetId]);

  return (
    <>
      <div className={`drawer-layer${open ? ' open' : ''}`} ref={scrollRef}>
        <div className="drawer-content">
          <div className="layout-grid">
            <div className="poem-text">
              新宿的夜色，
              <br />
              是赛博朋克的雨。
              <br />
              霓虹剥落。
            </div>
            <div className="spec-text">
              SONY A7R4 | 35mm | F/1.4
              <br />
              TOKYO, JAPAN
            </div>
          </div>

          {PHOTOS.map((p) => (
            <div key={p.id} className="photo-wrapper" id={p.id}>
              <div className="spec-text" style={{ marginBottom: 10 }}>
                {p.caption}
              </div>
              <img src={p.src} alt={p.alt} />
            </div>
          ))}

          <div className="spec-text" style={{ textAlign: 'right', marginBottom: 60 }}>
            THE END OF ARCHIVE
          </div>
        </div>
      </div>
    </>
  );
}
