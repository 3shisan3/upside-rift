// 角色：全局共享重力 + 反向重力区局部翻转 + 单向阀/镜像块/移动尖刺交互 + 弹性动效状态
import { PHYS, TS, LANE_H } from './config.js';
import { approach, moveX, moveY } from './physics.js';

// chars.png 为 9x3 的 24px 帧，每格两帧走路
const FRAMES = {
  A: { x0: 0, y0: 0, x1: 1, y1: 0, tint: '#8ef0a8' },
  B: { x0: 4, y0: 0, x1: 5, y1: 0, tint: '#f79ac8' },
};

export class Character {
  constructor(lane, spawnX, spawnY) {
    this.lane = lane;
    this.name = lane === 'A' ? '青架' : '绛架';
    this.frames = FRAMES[lane];
    this.w = PHYS.CHAR_W;
    this.h = PHYS.CHAR_H;
    this.spawnX = spawnX;
    this.spawnY = spawnY;
    this.reset(1);
  }

  reset(g = 1) {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.g = g;
    this.inRevZone = false;
    this.ignoreMirror = null;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.jumpsLeft = 2;
    this.face = 1;
    this.animT = 0;
    this.stepT = 0;
    this.dead = false;
    this.flash = 0;
    this.airTime = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.trails = [];
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  effectiveG(worldG, level) {
    const z = level ? level.inRevZone(this.cx, this.cy) : null;
    return z ? -worldG : worldG;
  }

  doJump(power, out) {
    this.vy = -this.g * power;
    this.grounded = false;
    this.coyote = 0;
    this.animT = 0;
    this.squashX = 0.82;
    this.squashY = 1.24;
    out.jumps.push({ lane: this.lane, power, x: this.cx, y: this.cy });
  }

  // 全局翻转：按当前所在反向重力区计算有效重力，并防卡镜像块 + 新地面吸附
  applyGravityFlip(worldG, level) {
    const effG = this.effectiveG(worldG, level);
    this.g = effG;
    this.ignoreMirror = level.overlappingMirrors(this.x, this.y, this.w, this.h, worldG);
    const wasGrounded = this.grounded;
    this.vy = 0;
    this.squashX = 0.78;
    this.squashY = 1.28;
    this.trails.push({ x: this.cx, y: this.cy, face: this.face, g: -effG, life: 0.16, max: 0.16 });
    const hit = moveY(this, level, effG > 0 ? PHYS.SNAP : -PHYS.SNAP, worldG);
    if (hit) {
      this.grounded = true;
      this.jumpsLeft = 2;
      this.coyote = PHYS.COYOTE;
    } else if (wasGrounded) {
      this.grounded = false;
    }
  }

  update(dt, level, worldG, ctl, out) {
    if (this.dead) return;

    // 弹性缩放平滑回复
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 16);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 16);
    for (let i = this.trails.length - 1; i >= 0; i--) {
      this.trails[i].life -= dt;
      if (this.trails[i].life <= 0) this.trails.splice(i, 1);
    }

    // 反向重力区检测
    const z = level.inRevZone(this.cx, this.cy);
    const nowInZone = Boolean(z);
    const effG = nowInZone ? -worldG : worldG;
    if (nowInZone !== this.inRevZone) {
      this.inRevZone = nowInZone;
      this.g = effG;
      this.grounded = false;
      this.vy *= 0.25;
      this.jumpsLeft = Math.max(this.jumpsLeft, 1);
      this.squashX = 0.8;
      this.squashY = 1.25;
      this.trails.push({ x: this.cx, y: this.cy, face: this.face, g: -effG, life: 0.16, max: 0.16 });
      if (out.zones) out.zones.push({ lane: this.lane, x: this.cx, y: this.cy, entered: nowInZone });
    } else {
      this.g = effG;
    }

    // 离开曾重叠的镜像格后清除容错集
    if (this.ignoreMirror) {
      const still = level.overlappingMirrors(this.x, this.y, this.w, this.h, worldG);
      if (!still) {
        this.ignoreMirror = null;
      } else {
        for (const k of this.ignoreMirror) {
          if (!still.has(k)) this.ignoreMirror.delete(k);
        }
        if (this.ignoreMirror.size === 0) this.ignoreMirror = null;
      }
    }

    this.animT += dt;
    if (this.flash > 0) this.flash -= dt;

    if (this.grounded) this.coyote = PHYS.COYOTE;
    else this.coyote -= dt;

    if (ctl.jump) this.jumpBuf = PHYS.BUFFER;
    else this.jumpBuf -= dt;

    // 水平：两人共用同一组输入
    const dir = ctl.axis;
    if (dir !== 0) this.face = dir > 0 ? 1 : -1;
    const target = dir * PHYS.MOVE;
    const rate = dir !== 0 ? PHYS.ACCEL : PHYS.FRICTION;
    this.vx = approach(this.vx, target, rate * dt);

    // 起跳：地面 / 土狼时间 / 二段跳
    if (this.jumpBuf > 0) {
      if (this.coyote > 0 || this.grounded) {
        this.doJump(PHYS.JUMP, out);
        this.jumpBuf = 0;
        this.jumpsLeft = 1;
      } else if (this.jumpsLeft > 0) {
        this.doJump(PHYS.DJUMP, out);
        this.jumpBuf = 0;
        this.jumpsLeft = 0;
      }
    }

    // 重力
    this.vy += effG * PHYS.GRAV * dt;
    if (this.vy > PHYS.MAX_FALL) this.vy = PHYS.MAX_FALL;
    if (this.vy < -PHYS.MAX_FALL) this.vy = -PHYS.MAX_FALL;

    if (moveX(this, level, this.vx * dt, worldG)) this.vx = 0;
    // 左/右边界墙保护
    if (this.x < TS) { this.x = TS; if (this.vx < 0) this.vx = 0; }
    if (this.x + this.w > level.widthPx - TS) { this.x = level.widthPx - TS - this.w; if (this.vx > 0) this.vx = 0; }

    const prevY = this.y;
    const wasGrounded = this.grounded;
    this.grounded = false;
    const hitY = moveY(this, level, this.vy * dt, worldG);
    if (hitY) {
      if (this.vy * effG > 0) { // 撞在重力指向的一面 = 落地/贴顶
        this.grounded = true;
        this.jumpsLeft = 2;
        this.coyote = PHYS.COYOTE;
        if (!wasGrounded) {
          const spd = Math.abs(this.vy);
          if (spd > 140) {
            this.squashX = Math.min(1.28, 1 + spd / 1600);
            this.squashY = Math.max(0.74, 1 - spd / 1800);
          }
          out.lands.push({ lane: this.lane, x: this.cx, y: this.cy, speed: spd });
        }
      }
      this.vy = 0;
    } else if (out.valves) {
      const crossed = level.crossedValve(this.x, prevY, this.y, this.w, this.h);
      if (crossed) out.valves.push({ lane: this.lane, x: this.cx, y: this.cy });
    }

    // 脚步
    if (this.grounded && Math.abs(this.vx) > 40) {
      this.stepT += dt;
      if (this.stepT > 0.26) {
        this.stepT = 0;
        out.steps.push({ lane: this.lane });
      }
    } else {
      this.stepT = 0.14;
    }

    // 危险：静态地刺 / 移动尖刺 / 掉出边界（断桥或通风口）
    if (level.spikeAt(this.x + 2, this.y + 2, this.w - 4, this.h - 4)) {
      this.die('spike', out);
      return;
    }
    if (level.movingSpikeAt(this.x + 1, this.y + 1, this.w - 2, this.h - 2)) {
      this.die('moving_spike', out);
      return;
    }
    if (this.y > LANE_H + 6 || this.y + this.h < -6) {
      this.die('rift', out);
    }
  }

  die(reason, out) {
    if (this.dead) return;
    this.dead = true;
    out.deaths.push({ lane: this.lane, reason, x: this.cx, y: this.cy });
  }

  frameCol() {
    if (!this.grounded) return this.frames.x1;
    const moving = Math.abs(this.vx) > 20;
    if (!moving) return this.frames.x0;
    return Math.floor(this.animT / 0.12) % 2 === 0 ? this.frames.x0 : this.frames.x1;
  }
}

export { TS };
