// 资源包 pack3（段 5–6：翠影机枢）：引入移动尖刺巡航（履带/锯齿/无人机）
import { TILE } from '../core/level.js';
import { createCorridor, STYLE } from './levelHelper.js';

// 第 5 段：巡刃回廊（引入移动尖刺）
export function buildSegment5() {
  const c = createCorridor(108);

  // 第一室（0..36）：履带初现 + 单向绕行台
  c.fill(13, 26, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);

  // 第二室（36..72）：锯齿断桥
  c.fill(44, 56, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(36, 60, 7, 7, TILE.SOLID, STYLE.BEAM);
  c.fill(61, 69, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);

  // 第三室（72..108）：双轨巡航
  c.fill(74, 92, 7, 7, TILE.SOLID, STYLE.BEAM);
  c.fill(95, 96, 16, 16, TILE.SOLID, STYLE.STEP);

  return c.build({
    id: 'segment5',
    index: 5,
    pack: 'pack3',
    name: '巡刃回廊',
    theme: 'emerald',
    bgKey: 'bgEmerald',
    tip: '新机制·移动尖刺：观察锯齿与履带巡航节奏，借高台或翻转错位避开！',
    goalTile: 102,
    rooms: [
      { x0: 0, x1: 36, name: '履带初现' },
      { x0: 36, x1: 72, name: '锯齿断桥' },
      { x0: 72, x1: 108, name: '双轨巡航' },
    ],
    vents: [],
    movingSpikes: [
      { x0: 15, y0: 16, x1: 25, y1: 16, speed: 2.2, phase: 0, kind: 'crawler' },
      { x0: 42, y0: 12, x1: 56, y1: 12, speed: 2.6, phase: 0.6, kind: 'saw' },
      { x0: 65, y0: 13, x1: 65, y1: 16, speed: 1.8, phase: 1.2, kind: 'saw' },
      { x0: 78, y0: 16, x1: 88, y1: 16, speed: 2.4, phase: 0.3, kind: 'crawler' },
      { x0: 76, y0: 4, x1: 90, y1: 4, speed: 2.8, phase: 1.8, kind: 'drone' },
    ],
    relics: [
      c.relic(20, 10, '刃碑·一'),
      c.relic(32, 13, '刃碑·二'),
      c.relic(49, 8, '刃碑·三'),
      c.relic(65, 10, '刃碑·四'),
      c.relic(83, 8, '刃碑·五'),
    ],
  });
}

// 第 6 段：机枢裂谷（移动尖刺 + 镜像平台 + 单向阀）
export function buildSegment6() {
  const c = createCorridor(112);

  // 第一室（0..38）：翡翠锯阵
  c.fill(13, 24, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(35, 35, 16, 16, TILE.SPIKE, STYLE.ROCK);

  // 第二室（38..76）：相位裂谷
  c.fill(46, 62, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(39, 66, 7, 7, TILE.MIRROR_NEG, STYLE.BEAM);
  c.fill(69, 73, 0, 1, TILE.EMPTY, STYLE.BAR);

  // 第三室（76..112）：机枢终阀
  c.fill(82, 94, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(79, 97, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(78, 96, 6, 6, TILE.MIRROR_NEG, STYLE.BEAM);
  c.fill(100, 101, 16, 16, TILE.SOLID, STYLE.STEP);

  return c.build({
    id: 'segment6',
    index: 6,
    pack: 'pack3',
    name: '机枢裂谷',
    theme: 'emerald',
    bgKey: 'bgEmerald',
    tip: '移动锯齿会封锁下层：翻转凝实青色桥或走单向阀上层通过！',
    goalTile: 106,
    rooms: [
      { x0: 0, x1: 38, name: '翡翠锯阵' },
      { x0: 38, x1: 76, name: '相位裂谷' },
      { x0: 76, x1: 112, name: '机枢终阀' },
    ],
    vents: [{ x0: 69, x1: 73 }],
    movingSpikes: [
      { x0: 14, y0: 16, x1: 24, y1: 16, speed: 2.6, phase: 0, kind: 'crawler' },
      { x0: 47, y0: 12, x1: 61, y1: 12, speed: 3.0, phase: 0.9, kind: 'drone' },
      { x0: 84, y0: 9, x1: 92, y1: 9, speed: 2.3, phase: 1.5, kind: 'saw' },
      { x0: 86, y0: 15, x1: 91, y1: 15, speed: 2.2, phase: 0.2, kind: 'saw' },
    ],
    relics: [
      c.relic(21, 11, '枢碑·一'),
      c.relic(45, 8, '枢碑·二'),
      c.relic(56, 8, '枢碑·三'),
      c.relic(75, 13, '枢碑·四'),
      c.relic(88, 11, '枢碑·五'),
    ],
  });
}
