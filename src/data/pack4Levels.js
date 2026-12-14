// 资源包 pack4（段 7–8：倒悬圣殿）：引入反向重力区 + 全机制终章
import { TILE } from '../core/level.js';
import { createCorridor, STYLE } from './levelHelper.js';

// 第 7 段：逆流禁区（引入反向重力区：区内角色局部重力反向）
export function buildSegment7() {
  const c = createCorridor(112);

  // 第一室（0..38）：逆流试炼（走入紫色逆流区自动上浮越过地刺，离开自动回落）
  c.fill(18, 26, 16, 16, TILE.SPIKE, STYLE.ROCK);

  // 第二室（38..76）：裂隙逆渡（逆流区自动托起两人沿顶梁跨越大断桥）
  c.fill(46, 60, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(42, 62, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);

  // 第三室（76..112）：双逆交错（区内顶部有通风口，需提前翻转使区内落回实心地面！）
  c.fill(82, 92, 0, 1, TILE.EMPTY, STYLE.BAR);
  c.fill(71, 82, 7, 7, TILE.SOLID, STYLE.BEAM);
  c.fill(99, 100, 16, 16, TILE.SOLID, STYLE.STEP);

  return c.build({
    id: 'segment7',
    index: 7,
    pack: 'pack4',
    name: '逆流禁区',
    theme: 'sanctum',
    bgKey: 'bgSanctum',
    tip: '新机制·反向重力区：进入紫色力场局部重力反转；前方顶有裂口时请提前翻转！',
    goalTile: 106,
    rooms: [
      { x0: 0, x1: 38, name: '逆流试炼' },
      { x0: 38, x1: 76, name: '裂隙逆渡' },
      { x0: 76, x1: 112, name: '双逆交错' },
    ],
    vents: [{ x0: 82, x1: 92 }],
    revZones: [
      { x0: 15, x1: 28, y0: 2, y1: 16 },
      { x0: 41, x1: 62, y0: 2, y1: 16 },
      { x0: 80, x1: 94, y0: 2, y1: 16 },
    ],
    movingSpikes: [
      { x0: 50, y0: 9, x1: 58, y1: 9, speed: 2.2, phase: 0.4, kind: 'saw' },
    ],
    relics: [
      c.relic(22, 4, '逆碑·一'),
      c.relic(34, 13, '逆碑·二'),
      c.relic(52, 4, '逆碑·三'),
      c.relic(87, 14, '逆碑·四'),
      c.relic(101, 13, '逆碑·五'),
    ],
  });
}

// 第 8 段：倒悬终章（镜像平台 + 单向阀 + 移动尖刺 + 反向重力区 四合一大考）
export function buildSegment8() {
  const c = createCorridor(120);

  // 第一室（0..40）：四相序幕（单向阀越履带 + 镜像梁越地刺）
  c.fill(13, 24, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);
  c.fill(32, 33, 16, 16, TILE.SPIKE, STYLE.ROCK);
  c.fill(26, 39, 8, 8, TILE.MIRROR_NEG, STYLE.BEAM);

  // 第二室（40..80）：逆流机枢（反向重力区渡断桥 + 无人机封中层 + 单向阀越锯齿）
  c.fill(46, 62, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(70, 77, 13, 13, TILE.ONEWAY_UP, STYLE.BEAM);

  // 第三室（80..120）：圣殿归位（青色镜像桥衔接倒悬单向阀，跨过终章锯谷直达圣殿门）
  c.fill(86, 102, 17, 17, TILE.EMPTY, STYLE.ROCK);
  c.fill(79, 96, 7, 7, TILE.MIRROR_NEG, STYLE.BEAM);
  c.fill(92, 106, 7, 7, TILE.ONEWAY_DOWN, STYLE.BEAM);
  c.fill(108, 110, 16, 16, TILE.SOLID, STYLE.STEP);

  return c.build({
    id: 'segment8',
    index: 8,
    pack: 'pack4',
    name: '倒悬终章',
    theme: 'sanctum',
    bgKey: 'bgSanctum',
    tip: '最终回廊：灵活衔接单向阀、逆流区与镜像桥，抵达倒悬圣殿终点！',
    goalTile: 114,
    rooms: [
      { x0: 0, x1: 40, name: '四相序幕' },
      { x0: 40, x1: 80, name: '逆流机枢' },
      { x0: 80, x1: 120, name: '圣殿归位' },
    ],
    vents: [],
    revZones: [
      { x0: 42, x1: 64, y0: 2, y1: 16 },
    ],
    movingSpikes: [
      { x0: 14, y0: 16, x1: 24, y1: 16, speed: 2.5, phase: 0, kind: 'crawler' },
      { x0: 47, y0: 10, x1: 61, y1: 10, speed: 2.8, phase: 0.7, kind: 'drone' },
      { x0: 74, y0: 14, x1: 74, y1: 16, speed: 2.0, phase: 1.1, kind: 'saw' },
      { x0: 88, y0: 13, x1: 100, y1: 13, speed: 2.9, phase: 0.5, kind: 'saw' },
    ],
    relics: [
      c.relic(19, 11, '圣碑·一'),
      c.relic(32, 9, '圣碑·二'),
      c.relic(53, 4, '圣碑·三'),
      c.relic(71, 10, '圣碑·四'),
      c.relic(96, 8, '圣碑·五'),
    ],
  });
}
