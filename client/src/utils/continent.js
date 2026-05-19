/** 根据经纬度返回大洲标签（14mm 无国家命中时的兜底） */
export function continentAt(lat, lng) {
  if (lat == null || lng == null) return 'EAST ASIA';

  if (lat >= 15 && lng >= 60 && lng <= 150) return 'ASIA';
  if (lat >= -10 && lng >= 95 && lng <= 145) return 'ASIA';
  if (lat >= 35 && lng >= -25 && lng <= 60) return 'EUROPE';
  if (lat >= -35 && lng >= -20 && lng <= 55) return 'AFRICA';
  if (lat >= 15 && lng >= -170 && lng <= -50) return 'N. AMERICA';
  if (lat >= -56 && lng >= -82 && lng <= -34) return 'S. AMERICA';
  if (lat >= -50 && lng >= 110 && lng <= 180) return 'OCEANIA';
  if (lat < -60) return 'ANTARCTICA';
  if (lng >= -170 && lng <= -30 && lat > -60) return 'AMERICAS';

  return 'PACIFIC';
}
