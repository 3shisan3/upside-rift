// 通用物理：数值趋近 + 轴分离的瓦片碰撞
import { TS } from './config.js';

export function approach(cur, target, delta) {
  if (cur < target) return Math.min(cur + delta, target);
  if (cur > target) return Math.max(cur - delta, target);
  return target;
}

// 水平推进；返回是否撞墙
export function moveX(ch, level, dx) {
  if (!dx) return false;
  ch.x += dx;
  let hit = level.hitsSolid(ch.x, ch.y, ch.w, ch.h);
  if (!hit) return false;
  let guard = 0;
  while (hit && guard++ < 8) {
    if (dx > 0) ch.x = hit.c * TS - ch.w - 0.01;
    else ch.x = (hit.c + 1) * TS + 0.01;
    hit = level.hitsSolid(ch.x, ch.y, ch.w, ch.h);
  }
  return true;
}

// 竖直推进；返回是否撞到东西（不区分地面/顶面，由调用方按重力方向判定）
export function moveY(ch, level, dy) {
  if (!dy) return false;
  ch.y += dy;
  let hit = level.hitsSolid(ch.x, ch.y, ch.w, ch.h);
  if (!hit) return false;
  let guard = 0;
  while (hit && guard++ < 8) {
    if (dy > 0) ch.y = hit.r * TS - ch.h - 0.01;
    else ch.y = (hit.r + 1) * TS + 0.01;
    hit = level.hitsSolid(ch.x, ch.y, ch.w, ch.h);
  }
  return true;
}
