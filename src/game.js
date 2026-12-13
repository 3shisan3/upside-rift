// 世界与状态机：title / playing / dying / result
import { VIEW_W, LANE_H, PHYS, STEP, LIVES, SEGMENT_TOTAL } from './core/config.js';
import { Character } from './core/character.js';

const NO_EDGE = { jump: false, flip: false, restart: false, confirm: false, any: false };

export class Game {
  constructor({ images, audio, ui, input, renderer }) {
    this.images = images;
    this.audio = audio;
    this.ui = ui;
    this.input = input;
    this.renderer = renderer;

    this.level = null;
    this.chars = [];
    this.state = 'title';
    this.g = 1;
    this.camX = 0;
    this.time = 0;
    this.deaths = 0;
    this.lives = LIVES;
    this.relics = 0;
    this.score = 0;
    this.particles = [];
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeMag = 0;
    this.shakeT = 0;
    this.flipCD = 0;
    this.flipBuf = 0;
    this.dyingT = 0;
    this.ambientT = 7;
    this.roomName = '';
    this.roomIndex = -1;
    this.banner = { text: '', t: 0 };
    this.acc = 0;
    this.idleT = 0;
  }

  setLevel(level) {
    this.level = level;
    this.chars = [
      new Character('A', level.spawn.ax, level.spawn.y),
      new Character('B', level.spawn.bx, level.spawn.y),
    ];
    this.resetRun();
    this.state = 'title';
  }

  get totalRelics() { return this.level ? this.level.relics.length : 0; }

  resetRun() {
    this.g = 1;
    this.time = 0;
    this.deaths = 0;
    this.lives = LIVES;
    this.relics = 0;
    this.score = 0;
    this.camX = 0;
    this.particles.length = 0;
    this.flipCD = 0;
    this.flipBuf = 0;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.roomIndex = -1;
    this.banner.t = 0;
    if (this.level) {
      for (const r of this.level.relics) r.taken = false;
      for (const ch of this.chars) ch.reset(1);
      this.updateRoom(true);
    }
  }

  startRun() {
    this.resetRun();
    this.state = 'playing';
    this.ui.showStart(false);
    this.ui.hideResult();
    this.audio.resume();
    this.audio.play('click');
    this.idleT = 0;
  }

  toTitle() {
    this.resetRun();
    this.state = 'title';
    this.ui.hideResult();
    this.ui.showStart(true);
    this.audio.play('click');
  }

  updateRoom(force = false) {
    if (!this.level) return;
    const lead = Math.max(this.chars[0].cx, this.chars[1].cx);
    const room = this.level.roomAt(lead);
    if (force || room.name !== this.roomName) {
      this.roomName = room.name;
      const idx = this.level.rooms.indexOf(room);
      if (this.state === 'playing') {
        this.banner = { text: `第 ${idx + 1} 室 · ${room.name}`, t: 2 };
      }
      this.roomIndex = idx;
    }
  }

  update(dt) {
    // 相机 / 抖动 / 粒子每帧推进
    this.shakeT = Math.max(0, this.shakeT - dt);
    const k = this.shakeT > 0 ? this.shakeMag * (this.shakeT / 0.32) : 0;
    this.shakeX = (Math.random() - 0.5) * 2 * k;
    this.shakeY = (Math.random() - 0.5) * 2 * k;

    if (this.banner.t > 0) this.banner.t -= dt;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.6 * dt;
      p.vy += p.gy * dt;
    }

    if (this.state !== 'playing') {
      const e = this.input.consumeEdges();
      if (this.state === 'title' && (e.confirm || e.jump)) { this.startRun(); return; }
      if (this.state === 'result' && (e.confirm || e.jump || e.restart)) { this.startRun(); return; }
    }

    if (this.state === 'title') {
      this.idleT += dt;
      this.idleUpdate(dt);
      return;
    }

    if (this.state === 'dying') {
      this.dyingT += dt;
      if (this.dyingT > 0.85) {
        if (this.lives <= 0) this.finish(false);
        else this.respawn();
      }
      return;
    }

    if (this.state === 'playing') {
      this.acc += dt;
      let edges = null;
      if (this.acc >= STEP) edges = this.input.consumeEdges();
      let used = false;
      let guard = 0;
      while (this.acc >= STEP && guard++ < 8) {
        this.step(STEP, used ? NO_EDGE : (edges || NO_EDGE));
        used = true;
        this.acc -= STEP;
      }
      if (this.acc > STEP * 8) this.acc = 0;

      const lead = Math.max(this.chars[0].cx, this.chars[1].cx);
      const target = Math.max(0, Math.min(lead - VIEW_W * 0.4, this.level.widthPx - VIEW_W));
      this.camX += (target - this.camX) * Math.min(1, dt * 7);

      this.ambientT -= dt;
      if (this.ambientT <= 0) {
        this.ambientT = 9 + Math.random() * 6;
        this.audio.play('ambient');
      }
      this.updateHud();
    }
  }

  idleUpdate(dt) {
    // 标题界面让角色静置在起点，画面不是死的
    const out = { jumps: [], lands: [], steps: [], deaths: [] };
    for (const ch of this.chars) ch.update(Math.min(dt, 0.05), this.level, 1, { axis: 0, jump: false }, out);
  }

  step(dt, edges) {
    if (edges.restart) {
      this.startRun();
      return;
    }

    // 翻转：带 0.1s 输入缓冲 + 0.18s 冷却，避免连点误触
    if (edges.flip) this.flipBuf = 0.1;
    this.flipCD -= dt;
    this.flipBuf -= dt;
    if (this.flipBuf > 0 && this.flipCD <= 0) {
      this.flipBuf = 0;
      this.flipCD = PHYS.FLIP_CD;
      this.doFlip();
    }

    const out = { jumps: [], lands: [], steps: [], deaths: [] };
    const ctl = { axis: this.input.axis, jump: edges.jump };
    for (const ch of this.chars) ch.update(dt, this.level, this.g, ctl, out);
    this.time += dt;
    this.updateRoom();

    this.handleEvents(out);
    this.collectRelics();

    if (this.state !== 'playing') return;

    if (this.chars[0].cx >= this.level.goalX && this.chars[1].cx >= this.level.goalX) {
      this.finish(true);
    }
  }

  doFlip() {
    this.g = -this.g;
    for (const ch of this.chars) {
      ch.applyGravityFlip(this.g, this.level);
      this.burst(ch.lane, ch.cx, ch.cy, this.g > 0 ? '#ffd27a' : '#a9c8ff', 8, 90);
    }
    this.audio.play('flip');
    this.ui.flash('flip');
    this.shake(0.12, 2.2);
  }

  handleEvents(out) {
    if (out.jumps.length) this.audio.play('jump');
    if (out.lands.length) {
      const land = out.lands[0];
      this.audio.play('land', Math.min(1, 0.4 + land.speed / 900));
      if (land.speed > 260) this.burst(land.lane, land.x, land.y + 6, '#e8d0a8', 5, 60);
    }
    if (out.steps.length) this.audio.play('footstep');
    if (out.deaths.length) this.onDeath(out.deaths[0]);
  }

  collectRelics() {
    for (const r of this.level.relics) {
      if (r.taken) continue;
      for (const ch of this.chars) {
        if (Math.abs(ch.cx - r.x) < 16 && Math.abs(ch.cy - r.y) < 18) {
          r.taken = true;
          this.relics++;
          this.score += 100;
          this.audio.play('pickup');
          this.burst(ch.lane, r.x, r.y, '#ffe9a8', 12, 120);
          break;
        }
      }
    }
  }

  onDeath(ev) {
    if (this.state !== 'playing') return;
    this.state = 'dying';
    this.dyingT = 0;
    this.lastDeath = ev;
    this.deaths++;
    this.lives = Math.max(0, this.lives - 1);
    this.audio.play('hurt');
    setTimeout(() => this.audio.play('death'), 90);
    this.burst(ev.lane, ev.x, ev.y, '#ff6d8a', 18, 170);
    this.ui.flash('dead');
    this.shake(0.32, 6);
    for (const ch of this.chars) ch.flash = 0.32;
    this.updateHud();
  }

  respawn() {
    for (const ch of this.chars) ch.reset(1);
    this.g = 1;
    this.camX = 0;
    this.particles.length = 0;
    this.flipCD = 0;
    this.flipBuf = 0;
    this.state = 'playing';
    this.ui.flash('fade');
    this.updateHud();
  }

  finish(win) {
    this.state = 'result';
    const timeBonus = win ? Math.max(0, Math.round(180 - this.time) * 8) + this.lives * 80 : 0;
    this.score = this.relics * 100 + timeBonus;
    this.audio.play(win ? 'clear' : 'fail');
    this.updateHud();
    this.ui.showResult({
      win,
      time: this.time,
      deaths: this.deaths,
      relics: this.relics,
      totalRelics: this.totalRelics,
      score: this.score,
      room: this.roomName,
      segment: 1,
    });
  }

  burst(lane, x, y, color, n, spread) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = spread * (0.35 + Math.random() * 0.9);
      this.particles.push({
        lane,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        gy: 260,
        life: 0.24 + Math.random() * 0.4,
        max: 0.6,
        color,
        size: 2 + Math.random() * 2,
      });
    }
  }

  shake(t, mag) {
    this.shakeT = t;
    this.shakeMag = mag;
  }

  updateHud() {
    this.ui.setHud({
      segment: 1,
      total: SEGMENT_TOTAL,
      room: this.roomName,
      deaths: this.deaths,
      time: this.time,
      relics: this.relics,
      totalRelics: this.totalRelics,
      lives: this.lives,
      maxLives: LIVES,
    });
  }

  render() {
    this.renderer.draw(this);
  }
}
