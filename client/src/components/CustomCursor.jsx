import { useEffect } from 'react';

export default function CustomCursor() {
  useEffect(() => {
    const el = document.getElementById('custom-cursor');
    if (!el) return;

    let curX = window.innerWidth / 2;
    let curY = window.innerHeight / 2;
    let mouseX = curX;
    let mouseY = curY;

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    let raf;
    const tick = () => {
      curX += (mouseX - curX) * 0.15;
      curY += (mouseY - curY) * 0.15;
      el.style.left = `${curX}px`;
      el.style.top = `${curY}px`;
      raf = requestAnimationFrame(tick);
    };

    document.addEventListener('mousemove', onMove);
    raf = requestAnimationFrame(tick);

    return () => {
      document.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div id="custom-cursor" aria-hidden />;
}
