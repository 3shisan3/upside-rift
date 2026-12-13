// 第 1 段回廊：入口长廊 → 断桥 → 裂隙尽头
// 行 0 是内侧（中线）一侧，行 17 是外侧地面；上行世界由同一份数据镜像渲染。
import { LANE_ROWS, TS, PHYS } from '../core/config.js';
import { Level, TILE } from '../core/level.js';

const W = 96;
const H = LANE_ROWS;

const STYLE_ROCK = 0;
const STYLE_BEAM = 1;
const STYLE_BAR = 2;
const STYLE_STEP = 3;

export function buildSegment1() {
  const grid = new Uint8Array(W * H);
  const style = new Uint8Array(W * H);

  const set = (x, y, v, st) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    grid[y * W + x] = v;
    if (st !== undefined) style[y * W + x] = st;
  };
  const fill = (x0, x1, y0, y1, v, st) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, v, st);
  };

  // 中线裂隙条（行 0..1）：翻转后的落脚面；64..69 是通风口，从缺口翻上去会掉进虚空
  fill(0, W - 1, 0, 1, TILE.SOLID, STYLE_BAR);
  fill(64, 69, 0, 1, TILE.EMPTY, STYLE_BAR);

  // 外侧地面（行 17）：断桥 40..50 整段掏空，掉下去即出界
  fill(0, W - 1, 17, 17, TILE.SOLID, STYLE_ROCK);
  fill(40, 50, 17, 17, TILE.EMPTY, STYLE_ROCK);

  // 悬空木梁（行 7）：翻转后可以在梁底倒挂行走
  fill(16, 20, 7, 7, TILE.SOLID, STYLE_BEAM);   // 第一室：练习翻转
  fill(32, 52, 7, 7, TILE.SOLID, STYLE_BEAM);   // 断桥正上方：跨桥主线（提前 4 格，给翻转留窗口）
  fill(70, 76, 7, 7, TILE.SOLID, STYLE_BEAM);   // 裂隙尽头：绕开通风口

  // 地刺（行 16，踩中立死）。两簇之间至少留 11 格，否则落地就踩到下一簇
  const spikeRuns = [[16, 16], [27, 27], [58, 59], [74, 75]];
  for (const [a, b] of spikeRuns) fill(a, b, 16, 16, TILE.SPIKE, STYLE_ROCK);

  // 门厅台阶：第一室与第二室之间、尽头前
  fill(34, 35, 16, 16, TILE.SOLID, STYLE_STEP);
  fill(84, 86, 16, 16, TILE.SOLID, STYLE_STEP);

  const spawnY = 17 * TS - PHYS.CHAR_H;

  return new Level({
    id: 'segment1',
    name: '入口长廊',
    w: W,
    h: H,
    grid,
    style,
    spawn: { ax: 2 * TS + 3, bx: 5 * TS + 3, y: spawnY },
    goalTile: 90,
    rooms: [
      { x0: 0, x1: 34, name: '入口长廊' },
      { x0: 34, x1: 64, name: '断桥' },
      { x0: 64, x1: 96, name: '裂隙尽头' },
    ],
    vents: [{ x0: 64, x1: 69 }],
    relics: [
      { x: 8 * TS + TS / 2, y: 13 * TS + TS / 2, name: '残碑·一' },
      { x: 18 * TS + TS / 2, y: 8 * TS + TS / 2, name: '残碑·二' },
      { x: 46 * TS + TS / 2, y: 8 * TS + TS / 2, name: '残碑·三' },
      { x: 73 * TS + TS / 2, y: 8 * TS + TS / 2, name: '残碑·四' },
      { x: 87 * TS + TS / 2, y: 13 * TS + TS / 2, name: '残碑·五' },
    ],
  });
}

export const SEGMENT1_META = {
  id: 'segment1',
  index: 1,
  pack: 'segment1',
  name: '入口长廊',
  rooms: 3,
};
