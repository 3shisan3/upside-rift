// 段注册表：每段一个资源包，按需懒加载
export const SEGMENTS = [
  { id: 'segment1', index: 1, pack: 'segment1', name: '入口长廊', build: () => import('./segment1.js') },
];

export function segmentCount() { return 8; }
