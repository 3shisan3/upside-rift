// 世界与状态机：title / loading / playing / paused / dying / segclear / result
import { VIEW_W, LANE_H, PHYS, STEP, LIVES, SEGMENT_TOTAL, SCORE, VERSION } from './core/config.js';
import { Character } from './core/character.js';
import { loadPack, getLoadedPacks } from './core/loader.js';
import { getSegmentMeta, SEGMENTS } from './data/segments.js';

const NO_EDGE = {
  jump: false, flip: false, restart: false, confirm: false,
  pause: false, mute: false, guide: false, any: false,
};

const MAX_PARTICLES = 180;

export class Game {
  constructor({ images, audio, ui, input, renderer, storage }) {
    this.images = images;
    this.audio = audio;
    this.ui = ui;
    this.input = input;
    this.renderer = renderer;
    this.storage = storage;
    this.version = VERSION;

    this.level = null;
    this.segmentIndex = 1;
    this.chars = [];
    this.state = 'title';
    this.pauseReason = 'manual';
    this.g = 1;
    this.camX = 0;

    // 计时与计分（当段 + 全局累计）
    this.time = 0;       // 当段耗时
    this.totalTime = 0;  // 本局累计耗时
    this.deaths = 0;     // 当段死亡
    this.totalDeaths = 0;
    this.lives = LIVES;
    this.relics = 0;     // 当段残碑
    this.totalRelics = 0;
    this.score = 0;      // 当前本局总分（实时刷新）
    this.segStartScore = 0;
    this.lastSegBonus = 0;
    this.newBest = false;
    this.visitedRooms = new Set();
    this.runRecap = [];
    this.lastDeath = null;

    // 动效与物理辅助（预分配粒子与冲击波对象池，避免 GC 卡顿）
    this.particles = this._createParticlePool(MAX_PARTICLES);
    this.particleCount = 0;
    this.rings = this._createRingPool(24);
    this.ringCount = 0;
    this.ambientEntities = this._createAmbientEntities(56);
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeMag = 0;
    this.shakeT = 0;
    this.flipCD = 0;
    this.flipBuf = 0;
    this.flipPulse = 0;
    this.clearFlareT = 0;
    this.hitstopT = 0;
    this.dyingT = 0;
    this.deathSfxT = -1;
    this.ambientT = 7;
    this.roomName = '';
    this.roomIndex = -1;
    this.banner = { text: '', t: 0 };
    this.acc = 0;
    this.idleT = 0;

    // 首次引导与防连点状态
    this.guideStep = 0;
    this.guideMoveT = 0;
    this.guideDoneT = 0;
    this.guideDismissedThisSeg = false;
    this._loadingPromise = null;
    this._actionLockUntil = 0;
  }

  _createParticlePool(max) {
    const pool = new Array(max);
    for (let i = 0; i < max; i++) {
      pool[i] = { lane: 'A', x: 0, y: 0, vx: 0, vy: 0, gy: 260, life: 0, max: 0.6, color: '#fff', size: 2 };
    }
    return pool;
  }

  _createRingPool(max) {
    const pool = new Array(max);
    for (let i = 0; i < max; i++) {
      pool[i] = { lane: 'A', x: 0, y: 0, r: 4, maxR: 28, life: 0, max: 0.24, color: '#fff', width: 2 };
    }
    return pool;
  }

  _canAct(cooldownMs = 120) {
    const now = performance.now();
    if (now < this._actionLockUntil) return false;
    this._actionLockUntil = now + cooldownMs;
    return true;
  }

  _createAmbientEntities(count) {
    const colors = ['#b083ff', '#8ef0a8', '#ffc36b', '#8cd8ff'];
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        lane: i % 2 === 0 ? 'A' : 'B',
        x: (i * 37) % VIEW_W,
        y: 36 + ((i * 53) % (LANE_H - 72)),
        vx: (i % 2 === 0 ? 1 : -1) * (8 + (i % 5) * 3.5),
        vy: ((i % 3) - 1) * 6,
        phase: i * 0.7,
        size: i % 4 === 0 ? 2.5 : 1.5,
        alpha: 0.16 + (i % 4) * 0.06,
        color: colors[i % colors.length],
      });
    }
    return arr;
  }

  get totalRelicsInSeg() { return this.level ? this.level.relics.length : 5; }
  get bestScore() { return this.storage.bestScore; }
  get bestSeg() { return this.storage.bestSeg; }
  get guideEnabled() { return this.storage.guideEnabled; }
  get loadedPacks() { return getLoadedPacks(); }
  get dynamicEntityCount() {
    const spikes = this.level ? this.level.movingSpikes.length : 0;
    const relics = this.level ? this.level.relics.filter((r) => !r.taken).length : 0;
    return this.ambientEntities.length + this.particleCount + this.ringCount + spikes + relics + this.chars.length;
  }

  async loadSegment(index, autoPlay = false) {
    if (this._loadingPromise) return this._loadingPromise;
    const targetIdx = Math.max(1, Math.min(SEGMENT_TOTAL, index));
    const meta = getSegmentMeta(targetIdx);
    const prevState = this.state;

    this._loadingPromise = (async () => {
      this.state = 'loading';
      this.ui.showLoading(true, `载入第 ${targetIdx} 段 · ${meta.biome}…`);
      try {
        const pack = await loadPack(meta.pack, this.audio);
        Object.assign(this.images, pack.images);
        this.renderer.images = this.images;

        const level = await meta.build();
        this.segmentIndex = targetIdx;
        this.level = level;
        this.chars = [
          new Character('A', level.spawn.ax, level.spawn.y),
          new Character('B', level.spawn.bx, level.spawn.y),
        ];
        this._resetSegmentState();
        this.ui.showLoading(false);

        if (autoPlay) {
          this.state = 'playing';
          this.ui.showStart(false);
          this.ui.hidePause();
          this.ui.hideResult();
          this.banner = { text: `第 ${targetIdx}/8 段 · ${level.name}`, t: 2.2 };
          this._refreshGuide();
        } else {
          this.state = prevState === 'loading' ? 'title' : prevState;
          this.ui.setGuide(null);
        }
        this.updateHud();
        return level;
      } catch (err) {
        this.ui.showLoading(true, `资源包加载失败：${err.message}`);
        this.state = 'title';
        throw err;
      } finally {
        this._loadingPromise = null;
      }
    })();

    return this._loadingPromise;
  }

  _resetSegmentState() {
    this.g = 1;
    this.time = 0;
    this.deaths = 0;
    this.lives = LIVES;
    this.relics = 0;
    this.camX = 0;
    this.particleCount = 0;
    this.ringCount = 0;
    this.flipCD = 0;
    this.flipBuf = 0;
    this.flipPulse = 0;
    this.clearFlareT = 0;
    this.hitstopT = 0;
    this.dyingT = 0;
    this.deathSfxT = -1;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.roomIndex = -1;
    this.roomName = '';
    this.banner.t = 0;
    this.visitedRooms.clear();
    this.acc = 0;
    this.guideStep = 0;
    this.guideMoveT = 0;
    this.guideDoneT = 0;
    this.guideDismissedThisSeg = false;
    this.input.releaseAll();
    this.input.clearEdges();
    if (this.level) {
      for (const r of this.level.relics) r.taken = false;
      this.level.updateDynamic(0);
      for (const ch of this.chars) ch.reset(1);
      this.updateRoom(true);
    }
  }

  async startRun(startSeg = 1) {
    if (this._loadingPromise || !this._canAct(120)) return;
    this.score = 0;
    this.segStartScore = 0;
    this.totalTime = 0;
    this.totalDeaths = 0;
    this.totalRelics = 0;
    this.newBest = false;
    this.runRecap = [];
    this.lastDeath = null;
    this.audio.resume();
    this.audio.play('click');
    this.idleT = 0;
    await this.loadSegment(startSeg, true);
  }

  restartSegment() {
    if (this._loadingPromise || !this.level || !this._canAct(100)) return;
    this.score = this.segStartScore;
    this._resetSegmentState();
    this.state = 'playing';
    this.ui.showStart(false);
    this.ui.hidePause();
    this.ui.hideResult();
    this.ui.flash('fade');
    this.audio.resume();
    this.audio.play('click');
    this.banner = { text: `第 ${this.segmentIndex}/8 段 · ${this.level.name}`, t: 1.8 };
    this._refreshGuide();
    this.updateHud();
  }

  async nextSegment() {
    if (this._loadingPromise || this.state !== 'segclear' || !this._canAct(160)) return;
    if (this.segmentIndex >= SEGMENT_TOTAL) {
      await this.startRun(1);
      return;
    }
    this.segStartScore = this.score;
    this.audio.resume();
    this.audio.play('click');
    await this.loadSegment(this.segmentIndex + 1, true);
  }

  toTitle() {
    if (this._loadingPromise || !this._canAct(120)) return;
    this._resetSegmentState();
    this.state = 'title';
    this.ui.hidePause();
    this.ui.hideResult();
    this.ui.setGuide(null);
    this.ui.showStart(true, this._titleMeta());
    this.audio.play('click');
    this.updateHud();
  }

  _titleMeta() {
    return {
      version: this.version,
      bestScore: this.storage.bestScore,
      bestSeg: this.storage.bestSeg,
      bestTime: this.storage.bestTime,
      totalBestRelics: this.storage.totalBestRelics,
      segRecords: this.storage.segRecords,
      guideEnabled: this.storage.guideEnabled,
      segments: SEGMENTS,
    };
  }

  _calcSegRank(deaths, relics, time) {
    if (deaths === 0 && (relics >= 3 || time <= 22)) return 'S';
    if (deaths === 0 || (deaths === 1 && relics >= 2)) return 'A';
    if (deaths <= 2) return 'B';
    return 'C';
  }

  _calcCampaignRank(deaths, relics) {
    if (deaths === 0 && relics >= 16) return 'S';
    if (deaths <= 2) return 'A';
    if (deaths <= 6) return 'B';
    return 'C';
  }

  _formatDeathDiagnosis() {
    const ev = this.lastDeath;
    const tip = this.level && this.level.tip ? this.level.tip : '留意上下两世界错位 3 格，起跳与翻转留出提前量。';
    if (!ev) return { cause: '体力耗尽，回到段首重新尝试', tip };
    const who = ev.lane === 'A' ? '下界·青架' : '上界·绛架';
    const causeMap = {
      spike: `${who} 触碰了地刺：提前二段跳或翻转至上梁避让`,
      moving_spike: `${who} 撞上了巡航尖刺：观察轨道节奏，借单向阀或翻转错位绕行`,
      rift: `${who} 坠入断桥或中线裂隙：跨缺口前确认另一侧脚下有承重梁`,
    };
    return { cause: causeMap[ev.reason] || `${who} 失足受挫`, tip };
  }

  pause(reason = 'manual') {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.pauseReason = reason;
    this.acc = 0;
    this.input.releaseAll();
    this.input.clearEdges();
    if (reason === 'manual') this.audio.play('pauseIn');
    this.ui.showPause({
      version: this.version,
      reason,
      segment: this.segmentIndex,
      total: SEGMENT_TOTAL,
      segName: this.level ? this.level.name : '',
      room: this.roomName,
      score: this.score,
      bestScore: this.bestScore,
      muted: this.audio.muted,
      guideEnabled: this.storage.guideEnabled,
    });
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.acc = 0;
    this.input.clearEdges();
    this.ui.hidePause();
    this.audio.resume();
    this.audio.play('pauseOut');
    this._refreshGuide();
  }

  togglePause() {
    if (this.state === 'playing') this.pause('manual');
    else if (this.state === 'paused') this.resume();
  }

  toggleMute() {
    this.audio.setMuted(!this.audio.muted);
    this.ui.setMuted(this.audio.muted);
    if (!this.audio.muted) this.audio.play('click');
  }

  toggleGuide(forceVal) {
    const next = typeof forceVal === 'boolean' ? forceVal : !this.storage.guideEnabled;
    this.storage.setGuideEnabled(next);
    this.guideDismissedThisSeg = !next;
    this.ui.setGuideToggle(next);
    this.audio.play('toggle');
    this._refreshGuide();
  }

  dismissCurrentGuide() {
    this.guideDismissedThisSeg = true;
    this.ui.setGuide(null);
    this.audio.play('toggle');
  }

  _addScore(pts) {
    if (pts <= 0) return;
    this.score += pts;
    if (this.storage.recordScore(this.score)) {
      this.newBest = true;
    }
  }

  updateRoom(force = false) {
    if (!this.level) return;
    const lead = Math.max(this.chars[0].cx, this.chars[1].cx);
    const room = this.level.roomAt(lead);
    const idx = this.level.rooms.indexOf(room);
    if (force || room.name !== this.roomName) {
      this.roomName = room.name;
      if (this.state === 'playing' && idx > 0 && !this.visitedRooms.has(idx)) {
        this._addScore(SCORE.ROOM);
      }
      this.visitedRooms.add(idx);
      if (this.state === 'playing' && !force) {
        this.banner = { text: `第 ${idx + 1} 室 · ${room.name}`, t: 2 };
      }
      this.roomIndex = idx;
    }
  }

  _refreshGuide() {
    if (this.state !== 'playing' || !this.storage.guideEnabled || this.guideDismissedThisSeg || !this.level) {
      this.ui.setGuide(null);
      return;
    }
    if (this.segmentIndex === 1) {
      const steps = [
        '引导 1/3：按 ← → / A D（或左下方向键）移动，双角色错开 3 格同步前进',
        '引导 2/3：前方地刺！按 Space / 跳跃 越过（空中可连按二段跳）',
        '引导 3/3：前方断桥！按 Shift / F / 翻转 颠倒重力，踩木梁跨过去',
        '完成引导！走向右侧蓝光门通关本段，收集残碑可获高分',
      ];
      if (this.guideStep >= 4) {
        this.ui.setGuide(null);
      } else {
        this.ui.setGuide(steps[this.guideStep]);
      }
    } else if (this.level.tip) {
      this.ui.setGuide(this.level.tip);
    } else {
      this.ui.setGuide(null);
    }
  }

  _updateGuideProgress(dt, didJump, didFlip) {
    if (!this.storage.guideEnabled || this.guideDismissedThisSeg) return;
    if (this.segmentIndex !== 1) return;
    const leadX = Math.max(this.chars[0].x, this.chars[1].x);
    let changed = false;
    if (this.guideStep === 0) {
      if (this.input.axis !== 0) this.guideMoveT += dt;
      if (this.guideMoveT >= 0.25 || leadX > 180) { this.guideStep = 1; changed = true; }
    } else if (this.guideStep === 1) {
      if (didJump || leadX > 480) { this.guideStep = 2; changed = true; }
    } else if (this.guideStep === 2) {
      if (didFlip || leadX > 920) {
        this.guideStep = 3;
        this.guideDoneT = 4.5;
        this.storage.markGuideSeen();
        changed = true;
      }
    } else if (this.guideStep === 3) {
      this.guideDoneT -= dt;
      if (this.guideDoneT <= 0) { this.guideStep = 4; changed = true; }
    }
    if (changed) this._refreshGuide();
  }

  update(dt) {
    // 加载中或暂停中不推进物理和计时器
    if (this.state === 'loading') return;

    if (this.state === 'paused') {
      const e = this.input.consumeEdges();
      if (e.pause || e.confirm) this.resume();
      else if (e.mute) this.toggleMute();
      else if (e.restart) this.restartSegment();
      else if (e.guide) this.toggleGuide();
      return;
    }

    // 受击顿帧
    if (this.hitstopT > 0) {
      this.hitstopT = Math.max(0, this.hitstopT - dt);
      return;
    }

    // 托管死亡音效延迟（防止快速重开残留幽灵音效）
    if (this.deathSfxT >= 0) {
      this.deathSfxT -= dt;
      if (this.deathSfxT <= 0) {
        this.deathSfxT = -1;
        this.audio.play('death');
      }
    }

    this.shakeT = Math.max(0, this.shakeT - dt);
    const k = this.shakeT > 0 ? this.shakeMag * (this.shakeT / 0.32) : 0;
    this.shakeX = (Math.random() - 0.5) * 2 * k;
    this.shakeY = (Math.random() - 0.5) * 2 * k;

    if (this.flipPulse > 0) this.flipPulse = Math.max(0, this.flipPulse - dt);
    if (this.clearFlareT > 0) this.clearFlareT = Math.max(0, this.clearFlareT - dt);
    if (this.banner.t > 0) this.banner.t = Math.max(0, this.banner.t - dt);

    // 推进环境浮尘实体
    for (let i = 0; i < this.ambientEntities.length; i++) {
      const e = this.ambientEntities[i];
      e.x += e.vx * dt;
      e.y += (e.vy + Math.sin(this.time * 1.4 + e.phase) * 4) * dt;
      if (e.x < 0) e.x += VIEW_W;
      else if (e.x >= VIEW_W) e.x -= VIEW_W;
      if (e.y < 36) e.y = LANE_H - 36;
      else if (e.y > LANE_H - 36) e.y = 36;
    }

    // 粒子池推进（零分配 swap-pop）
    for (let i = this.particleCount - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particleCount--;
        if (i !== this.particleCount) {
          const tmp = this.particles[i];
          this.particles[i] = this.particles[this.particleCount];
          this.particles[this.particleCount] = tmp;
        }
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.6 * dt;
      p.vy += p.gy * dt;
    }

    // 冲击波环推进（零分配 swap-pop）
    for (let i = this.ringCount - 1; i >= 0; i--) {
      const rg = this.rings[i];
      rg.life -= dt;
      if (rg.life <= 0) {
        this.ringCount--;
        if (i !== this.ringCount) {
          const tmp = this.rings[i];
          this.rings[i] = this.rings[this.ringCount];
          this.rings[this.ringCount] = tmp;
        }
      }
    }

    if (this.state !== 'playing') {
      const e = this.input.consumeEdges();
      if (e.mute) this.toggleMute();
      if (e.guide) this.toggleGuide();
      if (this.state === 'title' && (e.confirm || e.jump)) { this.startRun(1); return; }
      if (this.state === 'segclear') {
        if (e.confirm || e.jump) { this.nextSegment(); return; }
        if (e.restart) { this.restartSegment(); return; }
      }
      if (this.state === 'result') {
        if (e.confirm || e.jump || e.restart) {
          if (this.lives <= 0) this.restartSegment();
          else this.startRun(1);
          return;
        }
      }
    }

    if (this.state === 'title') {
      this.idleT += dt;
      this.idleUpdate(dt);
      return;
    }

    if (this.state === 'dying') {
      this.dyingT += dt;
      if (this.dyingT > 0.72) {
        if (this.lives <= 0) this.finishSegment(false);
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
        if (this.state !== 'playing') break;
      }
      if (this.acc > STEP * 8) this.acc = 0;

      if (this.state === 'playing' && this.level) {
        const lead = Math.max(this.chars[0].cx, this.chars[1].cx);
        const target = Math.max(0, Math.min(lead - VIEW_W * 0.4, this.level.widthPx - VIEW_W));
        this.camX += (target - this.camX) * Math.min(1, dt * 7);

        this.ambientT -= dt;
        if (this.ambientT <= 0) {
          this.ambientT = 9 + Math.random() * 6;
          if (this.segmentIndex >= 3 && this.audio.has('ambient2') && Math.random() < 0.5) {
            this.audio.play('ambient2');
          } else {
            this.audio.play('ambient');
          }
        }
        this.updateHud();
      }
    }
  }

  idleUpdate(dt) {
    if (!this.level) return;
    this.level.updateDynamic(this.idleT);
    const out = { jumps: [], lands: [], steps: [], deaths: [], valves: [], zones: [] };
    for (const ch of this.chars) ch.update(Math.min(dt, 0.05), this.level, 1, { axis: 0, jump: false }, out);
  }

  step(dt, edges) {
    if (edges.mute) this.toggleMute();
    if (edges.guide) this.toggleGuide();
    if (edges.pause) { this.pause('manual'); return; }
    if (edges.restart) { this.restartSegment(); return; }

    let didFlip = false;
    if (edges.flip) this.flipBuf = 0.1;
    this.flipCD -= dt;
    this.flipBuf -= dt;
    if (this.flipBuf > 0 && this.flipCD <= 0) {
      this.flipBuf = 0;
      this.flipCD = PHYS.FLIP_CD;
      this.doFlip();
      didFlip = true;
    }

    this.time += dt;
    this.totalTime += dt;
    this.level.updateDynamic(this.time);

    const out = { jumps: [], lands: [], steps: [], deaths: [], valves: [], zones: [] };
    const ctl = { axis: this.input.axis, jump: edges.jump };
    for (const ch of this.chars) ch.update(dt, this.level, this.g, ctl, out);
    this.updateRoom();

    this.handleEvents(out);
    this.collectRelics();
    this._updateGuideProgress(dt, out.jumps.length > 0, didFlip);

    if (this.state !== 'playing') return;

    if (this.chars[0].cx >= this.level.goalX && this.chars[1].cx >= this.level.goalX) {
      this.finishSegment(true);
    }
  }

  doFlip() {
    this.g = -this.g;
    this.flipPulse = 0.24;
    const col = this.g > 0 ? '#ffd27a' : '#a9c8ff';
    for (const ch of this.chars) {
      ch.applyGravityFlip(this.g, this.level);
      this.burst(ch.lane, ch.cx, ch.cy, col, 10, 108);
      this.spawnRing(ch.lane, ch.cx, ch.cy, col, 26, 0.22, 2);
    }
    const flipEv = this.segmentIndex >= 7 && this.audio.has('flip3')
      ? 'flip3'
      : (this.segmentIndex >= 5 && this.audio.has('flip2') ? 'flip2' : 'flip');
    this.audio.play(flipEv);
    if (this.segmentIndex >= 2 && this.audio.has('mirror')) this.audio.play('mirror', 0.65);
    this.ui.flash('flip');
    this.shake(0.12, 2.4);
  }

  handleEvents(out) {
    if (out.jumps.length) {
      this.audio.play('jump');
      for (const j of out.jumps) this.burst(j.lane, j.x, j.y + 6, '#e2f5ff', 4, 52);
    }
    if (out.lands.length) {
      const land = out.lands[0];
      this.audio.play('land', Math.min(1, 0.4 + land.speed / 900));
      if (land.speed > 170) {
        this.burst(land.lane, land.x, land.y + 6, '#e8d0a8', 6, 68);
        if (land.speed > 260) this.spawnRing(land.lane, land.x, land.y + 7, '#f2dfb8', 18, 0.16, 1.5);
      }
    }
    if (out.steps.length) this.audio.play('footstep');
    if (out.valves.length) {
      this.audio.play(this.audio.has('valve') ? 'valve' : 'click', 0.8);
      for (const v of out.valves) {
        this.burst(v.lane, v.x, v.y, '#8ef8ba', 5, 58);
        this.spawnRing(v.lane, v.x, v.y, '#8ef8ba', 20, 0.18, 1.5);
      }
    }
    if (out.zones.length) {
      this.audio.play(this.audio.has('zone') ? 'zone' : 'flip', 0.72);
      for (const z of out.zones) {
        this.burst(z.lane, z.x, z.y, '#d698ff', 9, 95);
        this.spawnRing(z.lane, z.x, z.y, '#d698ff', 28, 0.24, 2);
      }
    }
    if (out.deaths.length) this.onDeath(out.deaths[0]);
  }

  collectRelics() {
    for (const r of this.level.relics) {
      if (r.taken) continue;
      for (const ch of this.chars) {
        if (Math.abs(ch.cx - r.x) < 16 && Math.abs(ch.cy - r.y) < 18) {
          r.taken = true;
          this.relics++;
          this.totalRelics++;
          this._addScore(SCORE.RELIC);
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
    this.hitstopT = 0.055;
    this.deathSfxT = 0.09;
    this.lastDeath = ev;
    this.deaths++;
    this.totalDeaths++;
    this.lives = Math.max(0, this.lives - 1);
    this.audio.play('hurt');
    this.burst(ev.lane, ev.x, ev.y, '#ff6d8a', 20, 175);
    this.spawnRing(ev.lane, ev.x, ev.y, '#ff5c7c', 36, 0.28, 2.5);
    this.ui.flash('dead');
    this.shake(0.32, 6.2);
    for (const ch of this.chars) ch.flash = 0.34;
    this.updateHud();
  }

  respawn() {
    for (const ch of this.chars) ch.reset(1);
    this.g = 1;
    this.camX = 0;
    this.particleCount = 0;
    this.ringCount = 0;
    this.flipCD = 0;
    this.flipBuf = 0;
    this.deathSfxT = -1;
    this.state = 'playing';
    this.ui.flash('fade');
    this.updateHud();
  }

  finishSegment(win) {
    this.ui.setGuide(null);
    this.input.releaseAll();
    this.input.clearEdges();

    if (!win) {
      this.state = 'result';
      this.storage.recordScore(this.score);
      this.audio.play('fail');
      this.updateHud();
      this.ui.showResult({
        version: this.version,
        mode: 'fail',
        win: false,
        segment: this.segmentIndex,
        totalSegments: SEGMENT_TOTAL,
        segName: this.level.name,
        room: this.roomName,
        time: this.time,
        deaths: this.deaths,
        relics: this.relics,
        totalRelics: this.totalRelicsInSeg,
        score: this.score,
        bestScore: this.bestScore,
        newBest: this.newBest,
        diagnosis: this._formatDeathDiagnosis(),
      });
      return;
    }

    // 结算本段得分与评级
    const timeBonus = Math.max(0, Math.round(SCORE.TIME_PAR - this.time) * SCORE.TIME_RATE);
    const lifeBonus = this.lives * SCORE.LIFE_BONUS;
    const noDeath = this.deaths === 0 ? SCORE.NO_DEATH_BONUS : 0;
    this.lastSegBonus = SCORE.SEG_BASE + timeBonus + lifeBonus + noDeath;
    this._addScore(this.lastSegBonus);

    const segRank = this._calcSegRank(this.deaths, this.relics, this.time);
    const { improved } = this.storage.recordSegmentResult(this.segmentIndex, {
      rank: segRank,
      time: this.time,
      relics: this.relics,
      deaths: this.deaths,
    });
    const recapEntry = {
      segment: this.segmentIndex,
      name: this.level.name,
      rank: segRank,
      time: Math.round(this.time * 10) / 10,
      deaths: this.deaths,
      relics: this.relics,
      totalRelics: this.totalRelicsInSeg,
    };
    const existingIdx = this.runRecap.findIndex((x) => x.segment === this.segmentIndex);
    if (existingIdx >= 0) this.runRecap[existingIdx] = recapEntry;
    else this.runRecap.push(recapEntry);

    const breakdown = {
      base: SCORE.SEG_BASE,
      timeBonus,
      lifeBonus,
      noDeath,
    };

    this.clearFlareT = 0.55;
    for (const ch of this.chars) {
      this.burst(ch.lane, ch.cx, ch.cy, '#ffe48a', 18, 150);
      this.spawnRing(ch.lane, ch.cx, ch.cy, '#ffe48a', 40, 0.36, 2.5);
    }
    this.ui.flash('room');

    if (this.segmentIndex < SEGMENT_TOTAL) {
      this.storage.recordSeg(this.segmentIndex + 1);
      this.state = 'segclear';
      this.audio.play(this.audio.has('segClear') ? 'segClear' : 'clear');
      this.updateHud();
      this.ui.showResult({
        version: this.version,
        mode: 'segclear',
        win: true,
        rank: segRank,
        improved,
        breakdown,
        segment: this.segmentIndex,
        totalSegments: SEGMENT_TOTAL,
        segName: this.level.name,
        nextSegName: getSegmentMeta(this.segmentIndex + 1).name,
        room: this.roomName,
        time: this.time,
        deaths: this.deaths,
        relics: this.relics,
        totalRelics: this.totalRelicsInSeg,
        score: this.score,
        segBonus: this.lastSegBonus,
        bestScore: this.bestScore,
        newBest: this.newBest,
      });
    } else {
      // 8 段全通！
      this._addScore(SCORE.CAMPAIGN_CLEAR);
      const fasterCampaign = this.storage.recordClearTime(this.totalTime);
      const campaignRank = this._calcCampaignRank(this.totalDeaths, this.totalRelics);
      this.state = 'result';
      this.audio.play(this.audio.has('grandClear') ? 'grandClear' : 'clear');
      this.updateHud();
      this.ui.showResult({
        version: this.version,
        mode: 'campaign',
        win: true,
        rank: campaignRank,
        improved: { ...improved, fasterCampaign },
        breakdown: { ...breakdown, campaignBonus: SCORE.CAMPAIGN_CLEAR },
        runRecap: [...this.runRecap],
        segment: SEGMENT_TOTAL,
        totalSegments: SEGMENT_TOTAL,
        segName: this.level.name,
        room: this.roomName,
        time: this.totalTime,
        deaths: this.totalDeaths,
        relics: this.totalRelics,
        totalRelics: SEGMENT_TOTAL * 5,
        score: this.score,
        bestScore: this.bestScore,
        newBest: this.newBest,
      });
    }
  }

  burst(lane, x, y, color, n, spread) {
    for (let i = 0; i < n; i++) {
      let p;
      if (this.particleCount < this.particles.length) {
        p = this.particles[this.particleCount++];
      } else {
        p = this.particles[i % this.particles.length];
      }
      const a = Math.random() * Math.PI * 2;
      const sp = spread * (0.35 + Math.random() * 0.9);
      p.lane = lane;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.gy = 260;
      p.life = 0.24 + Math.random() * 0.36;
      p.max = 0.6;
      p.color = color;
      p.size = 2 + Math.random() * 2;
    }
  }

  spawnRing(lane, x, y, color, maxR, duration = 0.22, width = 2) {
    let rg;
    if (this.ringCount < this.rings.length) {
      rg = this.rings[this.ringCount++];
    } else {
      rg = this.rings[0];
    }
    rg.lane = lane;
    rg.x = x;
    rg.y = y;
    rg.r = 4;
    rg.maxR = maxR;
    rg.life = duration;
    rg.max = duration;
    rg.color = color;
    rg.width = width;
  }

  shake(t, mag) {
    this.shakeT = t;
    this.shakeMag = mag;
  }

  updateHud() {
    this.ui.setHud({
      segment: this.segmentIndex,
      total: SEGMENT_TOTAL,
      room: this.roomName,
      score: this.score,
      bestScore: this.bestScore,
      time: this.time,
      relics: this.relics,
      totalRelics: this.totalRelicsInSeg,
      lives: this.lives,
      maxLives: LIVES,
      paused: this.state === 'paused',
    });
  }

  render() {
    this.renderer.draw(this);
  }
}
