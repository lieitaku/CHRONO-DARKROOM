function formatCoord(n, isLat) {
  const abs = Math.abs(n).toFixed(4);
  const dir = isLat ? (n >= 0 ? 'N' : 'S') : n >= 0 ? 'E' : 'W';
  return `${abs}° ${dir}`;
}

export default function RadarHud({
  clock,
  mouseLngLat,
  regionLabel,
  statusLine,
  focalLabel,
}) {
  const lat = mouseLngLat?.lat;
  const lng = mouseLngLat?.lng;

  return (
    <div className="radar-data">
      <div className="radar-data__top">
        <div>TIME: {clock}</div>
        <div>
          CURSOR:{' '}
          {lat != null && lng != null
            ? `${formatCoord(lat, true)}, ${formatCoord(lng, false)}`
            : '— —'}
        </div>
        {focalLabel && <div>FOCAL: {focalLabel}</div>}
        {statusLine && <div className="radar-data__status">{statusLine}</div>}
      </div>
      <div className="radar-data__region">当前地区: {regionLabel}</div>
    </div>
  );
}
