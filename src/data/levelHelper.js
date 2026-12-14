// 关卡构建辅助工具：网格填充、边界保护、基础回廊骨架
import { LANE_ROWS, TS, PHYS } from '../core/config.js';
import { Level, TILE } from '../core/level.js';

export const STYLE = {
  ROCK: 0,
  BEAM: 1,
  BAR: 2,
  STEP: 3,
};

export function createCorridor(w) {
  const h = LANE_ROWS;
  const grid = new Uint8Array(w * h);
  const style = new Uint8Array(w * h);

  const set = (x, y, v, st) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    grid[y * w + x] = v;
    if (st !== undefined) style[y * w + x] = st;
  };
  const fill = (x0, x1, y0, y1, v, st) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) set(x, y, v, st);
    }
  };

  // 默认顶底封边：行 0..1 内侧裂隙条，行 17 外侧地面
  fill(0, w - 1, 0, 1, TILE.SOLID, STYLE.BAR);
  fill(0, w - 1, 17, 17, TILE.SOLID, STYLE.ROCK);

  const spawnY = 17 * TS - PHYS.CHAR_H;
  const relic = (cx, cy, name) => ({ x: cx * TS + TS / 2, y: cy * TS + TS / 2, name });

  return {
    w, h, grid, style, set, fill, spawnY, relic,
    build(meta) {
      return new Level({
        w, h, grid, style,
        spawn: meta.spawn || { ax: 2 * TS + 3, bx: 5 * TS + 3, y: spawnY },
        ...meta,
      });
    },
  };
}
