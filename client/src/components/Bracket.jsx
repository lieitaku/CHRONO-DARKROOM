/** 相机取景器角标 — size: compact(ARCHIVE) | node(地图节点) | default */
export default function Bracket({ children, className = '', size = 'default' }) {
  return (
    <span className={`focus-frame focus-frame--${size} ${className}`.trim()}>
      <span className="focus-frame__inner">
        <span className="focus-corner focus-corner--tl" aria-hidden />
        <span className="focus-corner focus-corner--tr" aria-hidden />
        <span className="focus-corner focus-corner--bl" aria-hidden />
        <span className="focus-corner focus-corner--br" aria-hidden />
        <span className="focus-frame__label">{children}</span>
      </span>
    </span>
  );
}
