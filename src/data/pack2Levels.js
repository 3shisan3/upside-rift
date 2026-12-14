// 资源包 pack2（段 3–4：琥珀钟楼）：引入单向阀 + 镜像组合
import { TILE } from '../core/level.js';
import { createCorridor, STYLE } from './levelHelper.js';

// 第 3 段：单向闸门（引入单向阀：顺向穿过、逆向锁固）
export function buildSegment3() {
  const c = createCorridor(104);

  // 第一室（0..36）：上升单向阀越刺
  c.fill(16, 18, 16, 16, TILE.SPIKE, STYLE.ROCK);
  c.fill(13, 22, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(26, 32, 10, 10, TILE.ONEWAY_UP, STYLE.BEAM);

  // 第二室（36..70）：倒悬单向阀过断桥
  c.fill(44, 54, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(48, 52, 0, 1, TILE.EMPTY, STYLE.BAR);
  c.fill(36, 58, 8, 8, TILE.ONEWAY_DOWN, STYLE.BEAM); // 翻转上浮锁在底面通行
  c.fill(65, 66, 16, 16, TILE.SPIKE, STYLE.ROCK);

  // 第三室（70..104）：双路径钟楼闸梯（既可走单向阀梯，也可翻转走顶梁）
  c.fill(76, 86, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(73, 80, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(81, 89, 11, 11, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(70, 90, 6, 6, TILE.SOLID, STYLE.BEAM);
  c.fill(92, 93, 16, 16, TILE.SOLID, STYLE.STEP);

  return c.build({
    id: 'segment3',
    index: 3,
    pack: 'pack2',
    name: '单向闸门',
    theme: 'amber',
    bgKey: 'bgAmber',
    tip: '新机制·单向阀：从箭头方向可穿过，落下后立即锁实站稳！',
    goalTile: 98,
    rooms: [
      { x0: 0, x1: 36, name: '升阀启程' },
      { x0: 36, x1: 70, name: '倒悬单阀' },
      { x0: 70, x1: 104, name: '钟楼闸梯' },
    ],
    vents: [{ x0: 48, x1: 52 }],
    relics: [
      c.relic(17, 11, '阀碑·一'),
      c.relic(29, 8, '阀碑·二'),
      c.relic(50, 9, '阀碑·三'),
      c.relic(85, 9, '阀碑·四'),
      c.relic(94, 13, '阀碑·五'),
    ],
  });
}

// 第 4 段：错位双桥（镜像平台 + 单向阀协同）
export function buildSegment4() {
  const c = createCorridor(108);

  // 第一室（0..36）：单向阀 + 正向镜像桥
  c.fill(16, 18, 16, 16, TILE.SPIKE, STYLE.ROCK);
  c.fill(13, 22, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(26, 32, 17, 17, TILE.MIRROR_POS, STYLE.STEP);

  // 第二室（36..72）：双相断峡（先青色镜像桥，再无缝衔接倒悬单向阀）
  c.fill(42, 56, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(35, 50, 7, 7, TILE.MIRROR_NEG, STYLE.BEAM);
  c.fill(47, 60, 7, 7, TILE.ONEWAY_DOWN, STYLE.BEAM);
  c.fill(67, 68, 16, 16, TILE.SPIKE, STYLE.ROCK);

  // 第三室（72..108）：钟楼高台
  c.fill(78, 90, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(82, 86, 0, 1, TILE.EMPTY, STYLE.BAR);
  c.fill(77, 84, 14, 14, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(85, 92, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(72, 94, 7, 7, TILE.MIRROR_NEG, STYLE.BEAM);
  c.fill(96, 97, 16, 16, TILE.SOLID, STYLE.STEP);

  return c.build({
    id: 'segment4',
    index: 4,
    pack: 'pack2',
    name: '错位双桥',
    theme: 'amber',
    bgKey: 'bgAmber',
    tip: '镜像桥与单向阀组合：翻转先踩青色桥，再顺势接驳单向闸门。',
    goalTile: 102,
    rooms: [
      { x0: 0, x1: 36, name: '琥珀交错' },
      { x0: 36, x1: 72, name: '双相断峡' },
      { x0: 72, x1: 108, name: '钟楼高台' },
    ],
    vents: [{ x0: 82, x1: 86 }],
    relics: [
      c.relic(18, 11, '钟碑·一'),
      c.relic(28, 9, '钟碑·二'),
      c.relic(45, 8, '钟碑·三'),
      c.relic(57, 8, '钟碑·四'),
      c.relic(84, 11, '钟碑·五'),
    ],
  });
}
