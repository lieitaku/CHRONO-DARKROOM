export const COUNTRY_CODES = { japan: '392', china: '156', korea: '410' };

/** 500mm 点位 → 对应的 200mm 父节点（缩回 200 时用） */
export function findParent200Node(node) {
  if (!node) return null;
  if (node.level === 200) return node;
  if (node.level !== 500) return null;
  return (
    MAP_NODES.find(
      (n) => n.level === 200 && n.pref === node.pref && n.ward && n.ward === node.ward
    ) ||
    MAP_NODES.find((n) => n.level === 200 && n.pref === node.pref) ||
    null
  );
}

/** 将任意档位节点解析为目标焦段的上下文节点 */
export function resolveNodeForLevel(node, targetLevel) {
  if (!node) return null;
  if (node.level === targetLevel) return node;

  if (targetLevel === 200) {
    if (node.level === 500) return findParent200Node(node) || node;
    if (node.level === 50) {
      return MAP_NODES.find((n) => n.level === 200 && n.pref === node.pref) || node;
    }
  }

  if (targetLevel === 500 && node.level === 200) {
    return (
      MAP_NODES.find(
        (n) => n.level === 500 && n.pref === node.pref && n.ward && n.ward === node.ward
      ) || MAP_NODES.find((n) => n.level === 500 && n.pref === node.pref) || node
    );
  }

  return node;
}

export const MAP_NODES = [
  { id: 'node-japan', level: 14, label: 'JAPAN', lng: 138.2529, lat: 36.2048, countryKey: 'japan' },
  { id: 'node-china', level: 14, label: 'CHINA', lng: 104.1954, lat: 35.8617, countryKey: 'china' },
  { id: 'node-korea', level: 14, label: 'KOREA', lng: 127.7669, lat: 35.9078, countryKey: 'korea' },
  {
    id: 'node-tokyo',
    level: 50,
    label: 'TOKYO',
    lng: 139.6917,
    lat: 35.6895,
    color: '#FF2A2A',
    pref: 'tokyo',
  },
  {
    id: 'node-kamakura',
    level: 50,
    label: 'KAMAKURA',
    lng: 139.5467,
    lat: 35.3192,
    color: '#007791',
    pref: 'kanagawa',
    cityKey: 'kamakura',
    archiveEgg: 'kanagawa',
  },
  {
    id: 'node-shinjuku',
    level: 200,
    label: 'SHINJUKU',
    lng: 139.7034,
    lat: 35.6938,
    color: '#FF2A2A',
    pref: 'tokyo',
    ward: 'shinjuku',
  },
  {
    id: 'node-shibuya',
    level: 200,
    label: 'SHIBUYA',
    lng: 139.7016,
    lat: 35.658,
    color: '#FF2A2A',
    pref: 'tokyo',
    ward: 'shibuya',
  },
  {
    id: 'spot-station',
    level: 500,
    label: 'SHINJUKU STATION',
    lng: 139.7,
    lat: 35.69,
    color: '#FF2A2A',
    pref: 'tokyo',
    ward: 'shinjuku',
    photoTarget: 'photo-shinjuku-station',
  },
  {
    id: 'spot-omoide',
    level: 500,
    label: 'OMOIDE YOKOCHO',
    lng: 139.699,
    lat: 35.6925,
    color: '#FF2A2A',
    pref: 'tokyo',
    ward: 'shinjuku',
    photoTarget: 'photo-omoide',
  },
];

/** scope: world = 14mm 全球；country = 50mm 按国家筛选 */
export const ARCHIVE_ITEMS = [
  {
    year: '2024',
    coords: '35.3192° N, 139.5467° E',
    title: 'THE SHONAN SUMMER / 镰仓海风',
    img: 'https://images.unsplash.com/photo-1542108226-0e86b3ccdbd1?q=80&w=2000&auto=format&fit=crop',
    scope: 'world',
    countryKey: 'japan',
  },
  {
    year: '2023',
    coords: '35.6895° N, 139.6917° E',
    title: 'NEON LONELINESS / 剥离的霓虹灯',
    img: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=2000&auto=format&fit=crop',
    scope: 'world',
    countryKey: 'japan',
  },
  {
    year: '2022',
    coords: '39.9042° N, 116.4074° E',
    title: 'STATIC GRID / 静止网格',
    img: 'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?q=80&w=2000&auto=format&fit=crop',
    scope: 'world',
    countryKey: 'china',
  },
];

/** 200mm 彩蛋区域 — archiveEgg 键对应 */
export const ARCHIVE_EASTER_EGGS = {
  kanagawa: {
    title: 'KAMAKURA VAULT / 镰仓秘档',
    color: '#007791',
    items: [
      {
        year: '2024',
        coords: '35.3192° N, 139.5467° E',
        title: 'TEMPLE RAIN / 雨中的大佛',
        img: 'https://images.unsplash.com/photo-1493976040374-85c8e322f1fb?q=80&w=2000&auto=format&fit=crop',
      },
      {
        year: '2022',
        coords: '35.3260° N, 139.5463° E',
        title: 'COASTAL FOG / 海岸雾',
        img: 'https://images.unsplash.com/photo-1528164344721-00cdeca4aa1b?q=80&w=2000&auto=format&fit=crop',
      },
    ],
  },
};
