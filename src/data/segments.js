// 8 段回廊注册表：每 2 段共享一个资源包（pack1–pack4），按需懒加载
export const SEGMENTS = [
  { id: 'segment1', index: 1, pack: 'pack1', name: '入口长廊', biome: '苔石回廊', build: async () => (await import('./pack1Levels.js')).buildSegment1() },
  { id: 'segment2', index: 2, pack: 'pack1', name: '镜像浅廊', biome: '苔石回廊', build: async () => (await import('./pack1Levels.js')).buildSegment2() },
  { id: 'segment3', index: 3, pack: 'pack2', name: '单向闸门', biome: '琥珀钟楼', build: async () => (await import('./pack2Levels.js')).buildSegment3() },
  { id: 'segment4', index: 4, pack: 'pack2', name: '错位双桥', biome: '琥珀钟楼', build: async () => (await import('./pack2Levels.js')).buildSegment4() },
  { id: 'segment5', index: 5, pack: 'pack3', name: '巡刃回廊', biome: '翠影机枢', build: async () => (await import('./pack3Levels.js')).buildSegment5() },
  { id: 'segment6', index: 6, pack: 'pack3', name: '机枢裂谷', biome: '翠影机枢', build: async () => (await import('./pack3Levels.js')).buildSegment6() },
  { id: 'segment7', index: 7, pack: 'pack4', name: '逆流禁区', biome: '倒悬圣殿', build: async () => (await import('./pack4Levels.js')).buildSegment7() },
  { id: 'segment8', index: 8, pack: 'pack4', name: '倒悬终章', biome: '倒悬圣殿', build: async () => (await import('./pack4Levels.js')).buildSegment8() },
];

export function segmentCount() {
  return SEGMENTS.length;
}

export function getSegmentMeta(index) {
  return SEGMENTS[Math.max(0, Math.min(SEGMENTS.length - 1, index - 1))];
}
