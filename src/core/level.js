// 关卡网格与碰撞查询
import { TS } from './config.js';

export const TILE = { EMPTY: 0, SOLID: 1, SPIKE: 2 };

export class Level {
  constructor(def) {
    this.id = def.id;
    this.name = def.name;
    this.w = def.w;
    this.h = def.h;
    this.grid = def.grid;
    this.style = def.style;       // 0 岩土 1 木梁 2 裂隙内侧条
    this.spawn = def.spawn;       // { ax, bx, y }
    this.goalTile = def.goalTile;
    this.goalX = def.goalTile * TS;
    this.rooms = def.rooms;       // [{x0,x1,name}]
    this.vents = def.vents;       // [{x0,x1}] 只为渲染标注
    this.relics = def.relics.map((r, i) => ({ ...r, id: i, taken: false }));
    this.widthPx = this.w * TS;
  }

  at(cx, cy) {
    if (cy < 0 || cy >= this.h || cx < 0 || cx >= this.w) return TILE.EMPTY;
    return this.grid[cy * this.w + cx];
  }

  styleAt(cx, cy) {
    if (cy < 0 || cy >= this.h || cx < 0 || cx >= this.w) return 0;
    return this.style[cy * this.w + cx];
  }

  solid(cx, cy) { return this.at(cx, cy) === TILE.SOLID; }
  spike(cx, cy) { return this.at(cx, cy) === TILE.SPIKE; }

  // 矩形是否与实心瓦片重叠
  hitsSolid(x, y, w, h) {
    const c0 = Math.floor(x / TS);
    const c1 = Math.floor((x + w - 0.001) / TS);
    const r0 = Math.floor(y / TS);
    const r1 = Math.floor((y + h - 0.001) / TS);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (this.solid(c, r)) return { c, r };
      }
    }
    return null;
  }

  spikeAt(x, y, w, h) {
    const c0 = Math.floor(x / TS);
    const c1 = Math.floor((x + w - 0.001) / TS);
    const r0 = Math.floor(y / TS);
    const r1 = Math.floor((y + h - 0.001) / TS);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (this.spike(c, r)) return { c, r };
      }
    }
    return null;
  }

  // 该 x 处属于第几室
  roomAt(px) {
    const t = px / TS;
    for (let i = 0; i < this.rooms.length; i++) {
      if (t >= this.rooms[i].x0 && t < this.rooms[i].x1) return this.rooms[i];
    }
    return this.rooms[this.rooms.length - 1];
  }
}
