// 关卡网格与碰撞查询：支持实心/地刺/镜像平台/单向阀/移动尖刺/反向重力区
import { TS } from './config.js';

export const TILE = {
  EMPTY: 0,
  SOLID: 1,
  SPIKE: 2,
  MIRROR_POS: 3,   // 仅在 worldG > 0 时实心（金色机关块）
  MIRROR_NEG: 4,   // 仅在 worldG < 0 时实心（青色晶石块）
  ONEWAY_UP: 5,    // 单向阀：向上可穿过，向下落地实心
  ONEWAY_DOWN: 6,  // 单向阀：向下可穿过，向上贴顶实心
};

export class Level {
  constructor(def) {
    this.id = def.id;
    this.index = def.index || 1;
    this.pack = def.pack || 'pack1';
    this.name = def.name;
    this.theme = def.theme || 'moss';
    this.bgKey = def.bgKey || 'bgSky';
    this.tip = def.tip || '';
    this.w = def.w;
    this.h = def.h;
    this.grid = def.grid;
    this.style = def.style;       // 0 岩土 1 木梁 2 裂隙内侧条 3 台阶
    this.spawn = def.spawn;       // { ax, bx, y }
    this.goalTile = def.goalTile;
    this.goalX = def.goalTile * TS;
    this.rooms = def.rooms;       // [{x0,x1,name}]
    this.vents = def.vents || []; // [{x0,x1}]
    this.relics = (def.relics || []).map((r, i) => ({ ...r, id: i, taken: false }));
    this.revZones = (def.revZones || []).map((z, i) => ({
      id: i,
      x: z.x0 * TS,
      y: z.y0 * TS,
      w: (z.x1 - z.x0 + 1) * TS,
      h: (z.y1 - z.y0 + 1) * TS,
      x0: z.x0, x1: z.x1, y0: z.y0, y1: z.y1,
    }));
    this.movingSpikes = (def.movingSpikes || []).map((m, i) => {
      const x0 = m.x0 * TS + TS / 2;
      const y0 = m.y0 * TS + TS / 2;
      const x1 = m.x1 * TS + TS / 2;
      const y1 = m.y1 * TS + TS / 2;
      const dist = Math.hypot(x1 - x0, y1 - y0) || 1;
      const speedPx = (m.speed || 2.4) * TS;
      return {
        id: i,
        x0, y0, x1, y1,
        x: x0, y: y0,
        vx: 0, vy: 0,
        omega: (Math.PI * speedPx) / dist,
        phase: m.phase || 0,
        kind: m.kind || 'saw', // 'saw' | 'crawler' | 'drone'
        radius: m.radius || 6.5,
        angle: 0,
      };
    });
    this.widthPx = this.w * TS;
    this.updateDynamic(0);
  }

  at(cx, cy) {
    if (cy < 0 || cy >= this.h || cx < 0 || cx >= this.w) return TILE.EMPTY;
    return this.grid[cy * this.w + cx];
  }

  styleAt(cx, cy) {
    if (cy < 0 || cy >= this.h || cx < 0 || cx >= this.w) return 0;
    return this.style[cy * this.w + cx];
  }

  solid(cx, cy, worldG = 1) {
    const t = this.at(cx, cy);
    if (t === TILE.SOLID) return true;
    if (t === TILE.MIRROR_POS) return worldG > 0;
    if (t === TILE.MIRROR_NEG) return worldG < 0;
    return false;
  }

  isAnyMirror(t) {
    return t === TILE.MIRROR_POS || t === TILE.MIRROR_NEG;
  }

  spike(cx, cy) { return this.at(cx, cy) === TILE.SPIKE; }

  // 水平/通用实心碰撞（忽略单向阀；可选跳过角色初始已重叠的镜像块防卡死）
  hitsSolid(x, y, w, h, worldG = 1, ignoreMirror = null) {
    const c0 = Math.floor(x / TS);
    const c1 = Math.floor((x + w - 0.001) / TS);
    const r0 = Math.floor(y / TS);
    const r1 = Math.floor((y + h - 0.001) / TS);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = this.at(c, r);
        if (t === TILE.SOLID) return { c, r, tile: t };
        if ((t === TILE.MIRROR_POS && worldG > 0) || (t === TILE.MIRROR_NEG && worldG < 0)) {
          if (ignoreMirror && ignoreMirror.has(r * this.w + c)) continue;
          return { c, r, tile: t };
        }
      }
    }
    return null;
  }

  // 竖直碰撞（含单向阀：仅从锁定方向撞击且之前在阀外侧时拦截）
  hitsVertical(x, y, w, h, dy, prevY, worldG = 1, ignoreMirror = null) {
    const c0 = Math.floor(x / TS);
    const c1 = Math.floor((x + w - 0.001) / TS);
    const r0 = Math.floor(y / TS);
    const r1 = Math.floor((y + h - 0.001) / TS);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = this.at(c, r);
        if (t === TILE.SOLID) return { c, r, tile: t };
        if ((t === TILE.MIRROR_POS && worldG > 0) || (t === TILE.MIRROR_NEG && worldG < 0)) {
          if (ignoreMirror && ignoreMirror.has(r * this.w + c)) continue;
          return { c, r, tile: t };
        }
        if (t === TILE.ONEWAY_UP && dy > 0 && prevY + h <= r * TS + 2.5) {
          return { c, r, tile: t };
        }
        if (t === TILE.ONEWAY_DOWN && dy < 0 && prevY >= (r + 1) * TS - 2.5) {
          return { c, r, tile: t };
        }
      }
    }
    return null;
  }

  // 检查是否刚刚从开放方向穿过单向阀
  crossedValve(x, prevY, y, w, h) {
    const c0 = Math.floor(x / TS);
    const c1 = Math.floor((x + w - 0.001) / TS);
    const r0 = Math.floor(Math.min(prevY, y) / TS);
    const r1 = Math.floor((Math.max(prevY, y) + h - 0.001) / TS);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = this.at(c, r);
        if (t === TILE.ONEWAY_UP && y < prevY && prevY + h > r * TS + 2 && y + h <= r * TS + 2) {
          return { c, r, tile: t };
        }
        if (t === TILE.ONEWAY_DOWN && y > prevY && prevY < (r + 1) * TS - 2 && y >= (r + 1) * TS - 2) {
          return { c, r, tile: t };
        }
      }
    }
    return null;
  }

  // 收集与矩形重叠的当前实心镜像格（用于刚翻转重叠时的容错防卡墙）
  overlappingMirrors(x, y, w, h, worldG) {
    const c0 = Math.floor(x / TS);
    const c1 = Math.floor((x + w - 0.001) / TS);
    const r0 = Math.floor(y / TS);
    const r1 = Math.floor((y + h - 0.001) / TS);
    let set = null;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = this.at(c, r);
        if ((t === TILE.MIRROR_POS && worldG > 0) || (t === TILE.MIRROR_NEG && worldG < 0)) {
          if (!set) set = new Set();
          set.add(r * this.w + c);
        }
      }
    }
    return set;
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

  movingSpikeAt(x, y, w, h) {
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const hw = w * 0.5;
    const hh = h * 0.5;
    for (let i = 0; i < this.movingSpikes.length; i++) {
      const m = this.movingSpikes[i];
      const dx = Math.max(0, Math.abs(m.x - cx) - hw);
      const dy = Math.max(0, Math.abs(m.y - cy) - hh);
      if (dx * dx + dy * dy <= m.radius * m.radius) return m;
    }
    return null;
  }

  inRevZone(cx, cy) {
    for (let i = 0; i < this.revZones.length; i++) {
      const z = this.revZones[i];
      if (cx >= z.x && cx <= z.x + z.w && cy >= z.y && cy <= z.y + z.h) return z;
    }
    return null;
  }

  updateDynamic(t) {
    for (let i = 0; i < this.movingSpikes.length; i++) {
      const m = this.movingSpikes[i];
      const u = 0.5 - 0.5 * Math.cos(t * m.omega + m.phase);
      const nx = m.x0 + (m.x1 - m.x0) * u;
      const ny = m.y0 + (m.y1 - m.y0) * u;
      m.vx = nx - m.x;
      m.vy = ny - m.y;
      m.x = nx;
      m.y = ny;
      m.angle = t * 6.5;
    }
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
