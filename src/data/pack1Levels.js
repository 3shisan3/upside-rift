// 资源包 pack1（段 1–2：苔石回廊）：基础重力翻转 + 镜像平台初识
import { TILE } from '../core/level.js';
import { createCorridor, STYLE } from './levelHelper.js';

// 第 1 段：入口长廊 → 断桥 → 裂隙尽头（核心机制教学段）
export function buildSegment1() {
  const c = createCorridor(96);
  // 裂隙通风口 & 断桥缺口
  c.fill(64, 69, 0, 1, TILE.EMPTY, STYLE.BAR);
  c.fill(40, 50, 17, 17, TILE.EMPTY, STYLE.ROCK);

  // 悬空木梁（翻转后可在梁底倒挂通行）
  c.fill(16, 21, 7, 7, TILE.SOLID, STYLE.BEAM);
  c.fill(32, 53, 7, 7, TILE.SOLID, STYLE.BEAM);
  c.fill(70, 77, 7, 7, TILE.SOLID, STYLE.BEAM);

  // 地刺
  for (const [a, b] of [[16, 16], [27, 27], [58, 59], [74, 75]]) {
    c.fill(a, b, 16, 16, TILE.SPIKE, STYLE.ROCK);
  }

  // 门厅台阶
  c.fill(34, 35, 16, 16, TILE.SOLID, STYLE.STEP);
  c.fill(84, 86, 16, 16, TILE.SOLID, STYLE.STEP);

  return c.build({
    id: 'segment1',
    index: 1,
    pack: 'pack1',
    name: '入口长廊',
    theme: 'moss',
    bgKey: 'bgSky',
    tip: '按 Shift / F 翻转重力，倒挂木梁跨过断桥。',
    goalTile: 90,
    rooms: [
      { x0: 0, x1: 34, name: '入口长廊' },
      { x0: 34, x1: 64, name: '断桥' },
      { x0: 64, x1: 96, name: '裂隙尽头' },
    ],
    vents: [{ x0: 64, x1: 69 }],
    relics: [
      c.relic(8, 13, '残碑·一'),
      c.relic(18, 8, '残碑·二'),
      c.relic(46, 8, '残碑·三'),
      c.relic(73, 8, '残碑·四'),
      c.relic(87, 13, '残碑·五'),
    ],
  });
}

// 第 2 段：镜像浅廊（引入镜像平台：随重力方向切换虚实）
export function buildSegment2() {
  const c = createCorridor(102);

  // 第一室（0..34）：镜像初识
  // 青色镜像梁（翻转 g=-1 时实体），金色镜像桥（正向 g=+1 时凝实跨过浅坑）
  c.fill(14, 23, 8, 8, TILE.MIRROR_NEG, STYLE.BEAM);
  c.fill(25, 30, 17, 17, TILE.MIRROR_POS, STYLE.STEP);
  c.fill(16, 16, 16, 16, TILE.SPIKE, STYLE.ROCK);

  // 第二室（34..68）：虚实断桥
  c.fill(40, 52, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(33, 55, 7, 7, TILE.MIRROR_NEG, STYLE.BEAM); // 翻转瞬间凝实成桥
  c.fill(45, 49, 13, 13, TILE.MIRROR_POS, STYLE.STEP);
  c.fill(64, 65, 16, 16, TILE.SPIKE, STYLE.ROCK);

  // 第三室（68..102）：镜像双阶 + 裂隙通风口
  c.fill(75, 84, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(77, 82, 0, 1, TILE.EMPTY, STYLE.BAR);
  c.fill(68, 88, 8, 8, TILE.MIRROR_NEG, STYLE.BEAM); // 兜住通风口下方，安全翻转渡桥
  c.fill(90, 91, 16, 16, TILE.SOLID, STYLE.STEP);

  return c.build({
    id: 'segment2',
    index: 2,
    pack: 'pack1',
    name: '镜像浅廊',
    theme: 'moss',
    bgKey: 'bgSky',
    tip: '新机制·镜像平台：金色块正向凝实，青色块翻转凝实！',
    goalTile: 96,
    rooms: [
      { x0: 0, x1: 34, name: '相位初识' },
      { x0: 34, x1: 68, name: '虚实断桥' },
      { x0: 68, x1: 102, name: '镜像双阶' },
    ],
    vents: [{ x0: 77, x1: 82 }],
    relics: [
      c.relic(10, 13, '镜碑·一'),
      c.relic(19, 9, '镜碑·二'),
      c.relic(47, 8, '镜碑·三'),
      c.relic(65, 13, '镜碑·四'),
      c.relic(80, 9, '镜碑·五'),
    ],
  });
}
