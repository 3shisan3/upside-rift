// 角色：重力方向由外部（世界）统一给出，两侧角色共用一条重力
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
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  doJump(power, out) {
    this.vy = -this.g * power;
    this.grounded = false;
    this.coyote = 0;
    this.animT = 0;
    out.jumps.push({ lane: this.lane, power, x: this.cx, y: this.cy });
  }

  // 翻转：换重力方向，并朝新地面试探吸附（容错窗口）
  applyGravityFlip(g, level) {
    this.g = g;
    const wasGrounded = this.grounded;
    this.vy = 0;
    const hit = moveY(this, level, g > 0 ? PHYS.SNAP : -PHYS.SNAP);
    if (hit) {
      this.grounded = true;
      this.jumpsLeft = 2;
      this.coyote = PHYS.COYOTE;
    } else if (wasGrounded) {
      this.grounded = false;
    }
  }

  update(dt, level, g, ctl, out) {
    if (this.dead) return;
    this.g = g;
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
    this.vy += g * PHYS.GRAV * dt;
    if (this.vy > PHYS.MAX_FALL) this.vy = PHYS.MAX_FALL;
    if (this.vy < -PHYS.MAX_FALL) this.vy = -PHYS.MAX_FALL;

    if (moveX(this, level, this.vx * dt)) this.vx = 0;

    const wasGrounded = this.grounded;
    this.grounded = false;
    const hitY = moveY(this, level, this.vy * dt);
    if (hitY) {
      if (this.vy * g > 0) {          // 撞在重力指向的一面 = 落地/贴顶
        this.grounded = true;
        this.jumpsLeft = 2;
        this.coyote = PHYS.COYOTE;
        if (!wasGrounded) {
          out.lands.push({ lane: this.lane, x: this.cx, y: this.cy, speed: Math.abs(this.vy) });
        }
      }
      this.vy = 0;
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

    // 危险：地刺 / 掉出边界（外侧断桥或内侧通风口）
    if (level.spikeAt(this.x + 2, this.y + 2, this.w - 4, this.h - 4)) {
      this.die('spike', out);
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

  // 供渲染：当前帧列
  frameCol() {
    if (!this.grounded) return this.frames.x1;
    const moving = Math.abs(this.vx) > 20;
    if (!moving) return this.frames.x0;
    return Math.floor(this.animT / 0.12) % 2 === 0 ? this.frames.x0 : this.frames.x1;
  }
}

export { TS };
