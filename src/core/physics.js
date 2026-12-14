// 通用物理：数值趋近 + 轴分离瓦片碰撞（支持镜像平台与单向阀）
import { TS } from './config.js';

export function approach(cur, target, delta) {
  if (cur < target) return Math.min(cur + delta, target);
  if (cur > target) return Math.max(cur - delta, target);
  return target;
}

// 水平推进；返回是否撞墙
export function moveX(ch, level, dx, worldG = 1) {
  if (!dx) return false;
  ch.x += dx;
  let hit = level.hitsSolid(ch.x, ch.y, ch.w, ch.h, worldG, ch.ignoreMirror);
  if (!hit) return false;
  let guard = 0;
  while (hit && guard++ < 8) {
    if (dx > 0) ch.x = hit.c * TS - ch.w - 0.01;
    else ch.x = (hit.c + 1) * TS + 0.01;
    hit = level.hitsSolid(ch.x, ch.y, ch.w, ch.h, worldG, ch.ignoreMirror);
  }
  return true;
}

// 竖直推进；返回碰撞对象或 null（含单向阀判定）
export function moveY(ch, level, dy, worldG = 1) {
  if (!dy) return null;
  const prevY = ch.y;
  ch.y += dy;
  let hit = level.hitsVertical(ch.x, ch.y, ch.w, ch.h, dy, prevY, worldG, ch.ignoreMirror);
  if (!hit) return null;
  let guard = 0;
  const firstHit = hit;
  while (hit && guard++ < 8) {
    if (dy > 0) ch.y = hit.r * TS - ch.h - 0.01;
    else ch.y = (hit.r + 1) * TS + 0.01;
    hit = level.hitsVertical(ch.x, ch.y, ch.w, ch.h, dy, prevY, worldG, ch.ignoreMirror);
  }
  return firstHit;
}
