// 渲染：上下双镜像世界 + 4 套生态主题 + 镜像平台/单向阀/移动尖刺/反向重力区 + 动效优化
import { TS, LANE_H, VIEW_W, VIEW_H } from '../core/config.js';
import { TILE } from '../core/level.js';

const THEMES = {
  moss: {
    topBg: '#150f2a', botBg: '#1e1526',
    groundTop: [1, 0], fill1: [4, 0], fill2: [5, 0],
    barTint: 'rgba(96,44,140,0.42)',
    riftColor: 'rgba(190,110,255,0.28)',
    riftLine: 'rgba(230,190,255,0.55)',
  },
  amber: {
    topBg: '#221318', botBg: '#2a1912',
    groundTop: [1, 2], fill1: [4, 0], fill2: [5, 0],
    barTint: 'rgba(148,74,34,0.42)',
    riftColor: 'rgba(255,175,90,0.28)',
    riftLine: 'rgba(255,215,150,0.6)',
  },
  emerald: {
    topBg: '#0b1e1c', botBg: '#11241c',
    groundTop: [17, 0], fill1: [17, 1], fill2: [18, 1],
    barTint: 'rgba(24,118,98,0.42)',
    riftColor: 'rgba(92,240,185,0.26)',
    riftLine: 'rgba(162,255,220,0.55)',
  },
  sanctum: {
    topBg: '#150d28', botBg: '#200f2e',
    groundTop: [1, 4], fill1: [4, 5], fill2: [5, 5],
    barTint: 'rgba(116,42,160,0.48)',
    riftColor: 'rgba(216,120,255,0.34)',
    riftLine: 'rgba(242,196,255,0.68)',
  },
};

const T = {
  beamL: [8, 2],
  beamM: [9, 2],
  beamR: [10, 2],
  mirrorPos: [10, 0],
  mirrorPosAlt: [9, 0],
  mirrorNeg: [14, 5],
  mirrorNegAlt: [13, 5],
  valveL: [12, 6],
  valveM: [13, 6],
  valveR: [14, 6],
  spike: [8, 3],
  doorTop: [10, 6],
  doorBot: [10, 7],
  emitterA: [8, 7],
  emitterB: [9, 7],
  flag: [11, 5],
};

const hash = (c, r) => ((c * 73856093) ^ (r * 19349663)) >>> 0;

export class Renderer {
  constructor(canvas, images) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.images = images;
    this.dpr = 1;
    this._laneGrads = null;
    this._riftGrad = null;
    this.resize();
  }

  _ensureGradients() {
    if (this._laneGrads) return;
    const ctx = this.ctx;
    const gTop = ctx.createLinearGradient(0, 0, 0, LANE_H);
    gTop.addColorStop(0, 'rgba(8,6,16,0.72)');
    gTop.addColorStop(0.55, 'rgba(26,16,44,0.22)');
    gTop.addColorStop(1, 'rgba(60,26,70,0.08)');
    const gBot = ctx.createLinearGradient(0, 0, 0, LANE_H);
    gBot.addColorStop(0, 'rgba(60,24,40,0.08)');
    gBot.addColorStop(0.55, 'rgba(26,14,26,0.22)');
    gBot.addColorStop(1, 'rgba(8,6,8,0.7)');
    this._laneGrads = { top: gTop, bot: gBot };
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = Math.round(VIEW_W * dpr);
    this.canvas.height = Math.round(VIEW_H * dpr);
    this.ctx.imageSmoothingEnabled = false;
    const wrap = this.canvas.parentElement;
    if (wrap) {
      const cw = wrap.clientWidth;
      const ch = wrap.clientHeight;
      const k = Math.max(0.2, Math.min(cw / VIEW_W, ch / VIEW_H));
      this.canvas.style.width = Math.round(VIEW_W * k) + 'px';
      this.canvas.style.height = Math.round(VIEW_H * k) + 'px';
    }
  }

  draw(game) {
    const ctx = this.ctx;
    const dpr = this.dpr;
    if (!game.level) return;
    this._ensureGradients();
    const theme = THEMES[game.level.theme] || THEMES.moss;
    const shakeX = game.shakeX;
    const shakeY = game.shakeY;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#08070f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    this.drawLane(game, theme, 'B', 0, shakeX, shakeY);
    this.drawLane(game, theme, 'A', LANE_H, shakeX, shakeY);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawRift(game, theme);
    this.drawTether(game);
    this.drawBanner(game);
  }

  drawLane(game, theme, lane, top, shakeX, shakeY) {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const camX = game.camX;
    const flip = lane === 'B';
    const originY = flip ? top + LANE_H : top;

    ctx.setTransform(dpr, 0, 0, flip ? -dpr : dpr, (-camX + shakeX) * dpr, (originY + shakeY) * dpr);

    // 生态底色
    ctx.fillStyle = flip ? theme.topBg : theme.botBg;
    ctx.fillRect(camX, 0, VIEW_W, LANE_H);

    // 生态远景真素材背景条
    const bg = this.images[game.level.bgKey] || this.images.bgSky;
    if (bg) {
      const sw = Math.max(96, bg.width * 2);
      const sh = Math.max(128, bg.height * 2);
      const off = camX - ((camX * 0.25) % sw);
      ctx.globalAlpha = flip ? 0.26 : 0.3;
      for (let y = 0; y < LANE_H; y += sh) {
        for (let x = off - sw; x < camX + VIEW_W + sw; x += sw) {
          ctx.drawImage(bg, x, y, sw, sh);
        }
      }
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = flip ? this._laneGrads.top : this._laneGrads.bot;
    ctx.fillRect(camX, 0, VIEW_W, LANE_H);

    this.drawRuins(game, theme);
    this.drawRevZones(game);
    this.drawTiles(game, theme);
    this.drawVents(game);
    this.drawGate(game);
    this.drawRelics(game);
    this.drawMovingSpikes(game);
    this.drawAmbientEntities(game, lane);
    this.drawParticles(game, lane);
    this.drawRings(game, lane);
    this.drawChars(game, lane);
  }

  drawRuins(game, theme) {
    const ctx = this.ctx;
    const par = game.camX * 0.45;
    const period = 214;
    const baseOff = game.camX - (par % period);
    ctx.globalAlpha = 0.11;
    for (let k = -1; k <= 2; k++) {
      const bx = baseOff + k * period;
      const colH = 6 + ((k + 4) % 3);
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < colH; j++) this.tile(bx + i * TS, 17 * TS - (j + 1) * TS, theme.fill1);
      }
      for (let i = 2; i < 9; i++) this.tile(bx + i * TS, 17 * TS - (colH + 1) * TS, T.beamM);
      for (let j = 0; j < 3; j++) this.tile(bx + 9 * TS, 17 * TS - (j + 4) * TS, theme.fill2);
    }
    ctx.globalAlpha = 1;
  }

  // 反向重力区：紫青能量场 + 上下真实发射器垫片 + 流动方向箭头
  drawRevZones(game) {
    const zones = game.level.revZones;
    if (!zones.length) return;
    const ctx = this.ctx;
    const camX = game.camX;
    const t = game.time;
    const effDir = -game.g; // 区内引力方向（>0 向下，<0 向上）
    const arrowImg = this.images['arrow-up'];

    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      if (z.x + z.w < camX - 20 || z.x > camX + VIEW_W + 20) continue;

      const pulse = 0.14 + Math.sin(t * 3.2 + i) * 0.04;
      ctx.fillStyle = effDir < 0
        ? `rgba(170, 92, 255, ${pulse})`
        : `rgba(74, 210, 255, ${pulse})`;
      ctx.fillRect(z.x, z.y, z.w, z.h);

      ctx.strokeStyle = effDir < 0 ? 'rgba(214, 150, 255, 0.52)' : 'rgba(130, 232, 255, 0.52)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(z.x + 0.5, z.y + 0.5, z.w - 1, z.h - 1);
      ctx.setLineDash([]);

      // 发射器真实贴图（顶底边缘）
      for (let c = z.x0; c <= z.x1; c += 2) {
        this.tile(c * TS, z.y + z.h - TS, T.emitterA);
        ctx.save();
        ctx.translate(c * TS + TS / 2, z.y + TS / 2);
        ctx.scale(1, -1);
        this.tile(-TS / 2, -TS / 2, T.emitterB);
        ctx.restore();
      }

      // 区内流动的真实方向图标
      if (arrowImg) {
        ctx.globalAlpha = 0.45;
        const cols = Math.max(1, Math.floor(z.w / 54));
        for (let k = 0; k < cols; k++) {
          const ax = z.x + (k + 0.5) * (z.w / cols);
          const phase = ((t * 58 + k * 41) % (z.h - 24));
          const ay = effDir < 0 ? (z.y + z.h - 12 - phase) : (z.y + 12 + phase);
          ctx.save();
          ctx.translate(ax, ay);
          ctx.scale(1, effDir < 0 ? 1 : -1);
          ctx.drawImage(arrowImg, -7, -7, 14, 14);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  drawTiles(game, theme) {
    const ctx = this.ctx;
    const level = game.level;
    const worldG = game.g;
    const arrowImg = this.images['arrow-up'];
    const c0 = Math.max(0, Math.floor(game.camX / TS) - 1);
    const c1 = Math.min(level.w - 1, Math.floor((game.camX + VIEW_W) / TS) + 1);

    for (let r = 0; r < level.h; r++) {
      const y = r * TS;
      for (let c = c0; c <= c1; c++) {
        const t = level.at(c, r);
        if (t === TILE.EMPTY) continue;
        const x = c * TS;

        if (t === TILE.SPIKE) {
          this.tile(x, y, T.spike);
          continue;
        }

        if (t === TILE.MIRROR_POS || t === TILE.MIRROR_NEG) {
          const isPos = t === TILE.MIRROR_POS;
          const active = isPos ? worldG > 0 : worldG < 0;
          const spr = isPos
            ? (c % 2 === 0 ? T.mirrorPos : T.mirrorPosAlt)
            : (c % 2 === 0 ? T.mirrorNeg : T.mirrorNegAlt);
          ctx.globalAlpha = active ? 1 : 0.24;
          this.tile(x, y, spr);
          ctx.globalAlpha = 1;
          if (!active) {
            ctx.strokeStyle = isPos ? 'rgba(255,204,96,0.55)' : 'rgba(108,226,255,0.55)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 1.5, y + 1.5, TS - 3, TS - 3);
          } else {
            ctx.fillStyle = isPos ? 'rgba(255,220,120,0.16)' : 'rgba(110,235,255,0.18)';
            ctx.fillRect(x, y, TS, 3);
          }
          continue;
        }

        if (t === TILE.ONEWAY_UP || t === TILE.ONEWAY_DOWN) {
          const isUp = t === TILE.ONEWAY_UP;
          const l = level.at(c - 1, r) === t;
          const rr = level.at(c + 1, r) === t;
          this.tile(x, y, !l ? T.valveL : !rr ? T.valveR : T.valveM);
          // 醒目单向边线 + 方向图标
          ctx.fillStyle = isUp ? 'rgba(130,248,186,0.85)' : 'rgba(255,186,108,0.85)';
          ctx.fillRect(x, isUp ? y : y + TS - 2.5, TS, 2.5);
          if (arrowImg && c % 2 === 0) {
            ctx.save();
            ctx.globalAlpha = 0.85;
            ctx.translate(x + TS / 2, y + TS / 2);
            ctx.scale(1, isUp ? 1 : -1);
            ctx.drawImage(arrowImg, -5, -5, 10, 10);
            ctx.restore();
          }
          continue;
        }

        const style = level.styleAt(c, r);
        if (style === 1) {
          const l = level.solid(c - 1, r, worldG);
          const rr = level.solid(c + 1, r, worldG);
          this.tile(x, y, !l ? T.beamL : !rr ? T.beamR : T.beamM);
        } else if (style === 2) {
          this.tile(x, y, hash(c, r) % 3 === 0 ? theme.fill2 : theme.fill1);
          ctx.fillStyle = theme.barTint;
          ctx.fillRect(x, y, TS, TS);
        } else {
          const above = level.at(c, r - 1) === TILE.SOLID;
          if (!above) this.tile(x, y, theme.groundTop);
          else this.tile(x, y, hash(c, r) % 3 === 0 ? theme.fill2 : theme.fill1);
        }
      }
    }
  }

  tile(x, y, src) {
    const img = this.images.tiles;
    if (!img) return;
    this.ctx.drawImage(img, src[0] * 18, src[1] * 18, 18, 18, x, y, TS, TS);
  }

  drawMovingSpikes(game) {
    const list = game.level.movingSpikes;
    if (!list.length) return;
    const ctx = this.ctx;
    const chars = this.images.chars;
    const camX = game.camX;
    const frame2 = Math.floor(game.time * 8) % 3;

    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      const minX = Math.min(m.x0, m.x1);
      const maxX = Math.max(m.x0, m.x1);
      if (maxX < camX - 32 || minX > camX + VIEW_W + 32) continue;

      // 巡航轨道引导线与端点铆钉
      ctx.strokeStyle = 'rgba(255, 128, 148, 0.34)';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(m.x0, m.y0);
      ctx.lineTo(m.x1, m.y1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 165, 180, 0.65)';
      ctx.fillRect(m.x0 - 2, m.y0 - 2, 4, 4);
      ctx.fillRect(m.x1 - 2, m.y1 - 2, 4, 4);

      if (!chars) continue;
      ctx.save();
      ctx.translate(m.x, m.y);
      if (m.kind === 'saw') {
        ctx.rotate(m.angle);
        ctx.drawImage(chars, 8 * 24, 0, 24, 24, -12, -12, 24, 24);
      } else if (m.kind === 'crawler') {
        const dir = m.vx >= 0 ? 1 : -1;
        ctx.scale(dir, 1);
        ctx.drawImage(chars, (6 + frame2) * 24, 24, 24, 24, -12, -14, 24, 24);
      } else {
        const dir = m.vx >= 0 ? 1 : -1;
        ctx.scale(dir, 1);
        ctx.drawImage(chars, (6 + frame2) * 24, 48, 24, 24, -12, -12, 24, 24);
      }
      ctx.restore();
    }
  }

  drawVents(game) {
    const ctx = this.ctx;
    const t = game.time;
    const camX = game.camX;
    for (let vi = 0; vi < game.level.vents.length; vi++) {
      const v = game.level.vents[vi];
      const x0 = v.x0 * TS;
      const w = (v.x1 - v.x0 + 1) * TS;
      if (x0 + w < camX - 20 || x0 > camX + VIEW_W + 20) continue;
      ctx.fillStyle = 'rgba(255, 110, 210, 0.22)';
      ctx.fillRect(x0, 0, w, 26);
      for (let i = 0; i < 5; i++) {
        const px = x0 + ((i * 37 + t * 40) % w);
        const py = 6 + Math.sin(t * 3 + i) * 6;
        ctx.fillStyle = 'rgba(255,180,240,0.6)';
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }

  drawGate(game) {
    const ctx = this.ctx;
    const level = game.level;
    const gx = level.goalX;
    if (gx < game.camX - 60 || gx > game.camX + VIEW_W + 60) return;
    const t = game.time;
    const flare = game.clearFlareT > 0 ? game.clearFlareT / 0.55 : 0;
    const pulse = 0.16 + Math.sin(t * 2.4) * 0.05 + flare * 0.45;
    const beamW = 36 + flare * 24;
    ctx.fillStyle = flare > 0
      ? `rgba(255, 224, 130, ${Math.min(0.8, pulse)})`
      : `rgba(145, 224, 255, ${pulse})`;
    ctx.fillRect(gx - beamW * 0.5, 36, beamW, 17 * TS - 36);
    ctx.fillStyle = `rgba(235, 248, 255, ${Math.min(0.85, pulse * 0.72)})`;
    ctx.fillRect(gx - 7, 36, 14, 17 * TS - 36);
    // 门（真实像素素材）
    const dw = 36;
    const dy = 17 * TS - dw;
    if (this.images.tiles) {
      ctx.drawImage(this.images.tiles, T.doorBot[0] * 18, T.doorBot[1] * 18, 18, 18, gx - dw / 2, dy, dw, dw);
      this.tile(gx - 26, 16 * TS, T.flag);
    }
  }

  drawRelics(game) {
    const ctx = this.ctx;
    const img = this.images.relic;
    if (!img) return;
    const camX = game.camX;
    for (let i = 0; i < game.level.relics.length; i++) {
      const r = game.level.relics[i];
      if (r.taken || r.x < camX - 24 || r.x > camX + VIEW_W + 24) continue;
      const bob = Math.sin(game.time * 3 + r.id) * 2;
      const s = 18;
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(r.x, r.y + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.drawImage(img, r.x - s / 2, r.y - s / 2 + bob, s, s);
    }
  }

  // 动态环境微粒实体（双世界同屏环境浮尘，支持高帧率渲染）
  drawAmbientEntities(game, lane) {
    const ents = game.ambientEntities;
    if (!ents || !ents.length) return;
    const ctx = this.ctx;
    const camX = game.camX;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (e.lane !== lane) continue;
      const sx = camX + e.x;
      ctx.globalAlpha = e.alpha;
      ctx.fillStyle = e.color;
      ctx.fillRect(sx, e.y, e.size, e.size);
    }
    ctx.globalAlpha = 1;
  }

  drawParticles(game, lane) {
    const ctx = this.ctx;
    const ps = game.particles;
    const count = game.particleCount;
    for (let i = 0; i < count; i++) {
      const p = ps[i];
      if (p.lane !== lane) continue;
      const k = Math.max(0, p.life / p.max);
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      const sz = p.size * (0.4 + k * 0.6);
      ctx.fillRect(p.x, p.y, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  drawRings(game, lane) {
    const count = game.ringCount;
    if (!count) return;
    const ctx = this.ctx;
    const rings = game.rings;
    for (let i = 0; i < count; i++) {
      const rg = rings[i];
      if (rg.lane !== lane) continue;
      const prog = 1 - Math.max(0, rg.life / rg.max);
      const rad = rg.r + (rg.maxR - rg.r) * (1 - (1 - prog) * (1 - prog));
      ctx.globalAlpha = (1 - prog) * 0.8;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = rg.width * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawChars(game, lane) {
    const ctx = this.ctx;
    const chars = this.images.chars;
    if (!chars) return;
    for (let i = 0; i < game.chars.length; i++) {
      const ch = game.chars[i];
      if (ch.lane !== lane) continue;
      const col = ch.frameCol();
      const sx = col * 24;
      const sy = ch.frames.y0 * 24;
      const flash = ch.flash > 0 && Math.floor(ch.flash * 20) % 2 === 0;

      // 翻转残影
      for (let ti = 0; ti < ch.trails.length; ti++) {
        const tr = ch.trails[ti];
        ctx.save();
        ctx.translate(tr.x, tr.y);
        ctx.scale(tr.face, tr.g < 0 ? -1 : 1);
        ctx.globalAlpha = (tr.life / tr.max) * 0.38;
        ctx.drawImage(chars, sx, sy, 24, 24, -12, -12, 24, 24);
        ctx.restore();
      }

      // 落地/重力光影
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = ch.inRevZone ? '#d39bff' : ch.frames.tint;
      ctx.beginPath();
      ctx.ellipse(ch.cx, ch.grounded ? (ch.g > 0 ? ch.y + ch.h + 1 : ch.y - 1) : ch.cy, 9 * ch.squashX, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(ch.cx, ch.cy);
      ctx.scale(ch.face * ch.squashX, (ch.g < 0 ? -1 : 1) * ch.squashY);
      if (ch.dead) ctx.globalAlpha = 0.35;
      ctx.drawImage(chars, sx, sy, 24, 24, -12, -12, 24, 24);
      ctx.globalAlpha = 1;
      if (flash) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.6;
        ctx.drawImage(chars, sx, sy, 24, 24, -12, -12, 24, 24);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  drawRift(game, theme) {
    const ctx = this.ctx;
    const y = LANE_H;
    const pulse = game.flipPulse > 0 ? game.flipPulse / 0.22 : 0;
    const h = 16 + pulse * 10;
    ctx.fillStyle = theme.riftColor;
    ctx.fillRect(0, y - h * 0.5, VIEW_W, h);
    ctx.strokeStyle = pulse > 0 ? 'rgba(255,236,190,0.85)' : theme.riftLine;
    ctx.lineWidth = 1 + pulse * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(VIEW_W, y + 0.5);
    ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const x = ((i * 53 + game.time * 26) % (VIEW_W + 40)) - 20;
      ctx.fillStyle = 'rgba(225,175,255,0.5)';
      ctx.fillRect(x, y - 2 + Math.sin(game.time * 2 + i) * 3, 2, 2);
    }

    // 裂隙进度轨与重力极性指示（游玩中实时展示推进进度、房间节点与当前重力）
    const level = game.level;
    if (level && game.chars.length >= 2) {
      const trackX = 48;
      const trackW = VIEW_W - 96;
      const goal = Math.max(1, level.goalX);
      const lead = Math.max(game.chars[0].cx, game.chars[1].cx);
      const prog = Math.max(0, Math.min(1, lead / goal));
      const posG = game.g > 0;

      // 左侧重力极性徽标
      ctx.fillStyle = 'rgba(10, 7, 18, 0.78)';
      ctx.fillRect(6, y - 7, 36, 14);
      ctx.strokeStyle = posG ? 'rgba(255, 206, 118, 0.72)' : 'rgba(128, 224, 255, 0.78)';
      ctx.lineWidth = 1;
      ctx.strokeRect(6.5, y - 6.5, 35, 13);
      ctx.font = '700 8.5px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = posG ? '#ffd68a' : '#9ce2ff';
      ctx.fillText(posG ? '正向' : '倒悬', 24, y + 0.5);

      // 中段回廊进度条
      ctx.fillStyle = 'rgba(8, 6, 16, 0.72)';
      ctx.fillRect(trackX, y - 2, trackW, 4);
      ctx.fillStyle = posG ? 'rgba(255, 206, 118, 0.9)' : 'rgba(128, 224, 255, 0.92)';
      ctx.fillRect(trackX, y - 2, Math.max(2, trackW * prog), 4);

      // 房间节点刻度
      for (let i = 1; i < level.rooms.length; i++) {
        const rx = trackX + Math.min(1, (level.rooms[i].x0 * TS) / goal) * trackW;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(rx - 0.5, y - 4, 1, 8);
      }

      // 残碑位置标记（已拾亮金，未拾淡白）
      for (let i = 0; i < level.relics.length; i++) {
        const r = level.relics[i];
        const rx = trackX + Math.min(1, r.x / goal) * trackW;
        ctx.fillStyle = r.taken ? '#ffe48a' : 'rgba(255, 255, 255, 0.34)';
        ctx.fillRect(rx - 1, y - 3.5, 2, 2);
      }

      // 当前角色进度光标
      const cx = trackX + trackW * prog;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 2, y - 3, 4, 6);

      // 右侧房间/进度徽标
      const pct = Math.round(prog * 100);
      ctx.fillStyle = 'rgba(10, 7, 18, 0.78)';
      ctx.fillRect(VIEW_W - 42, y - 7, 36, 14);
      ctx.strokeStyle = 'rgba(190, 150, 255, 0.45)';
      ctx.strokeRect(VIEW_W - 41.5, y - 6.5, 35, 13);
      ctx.fillStyle = '#e8ddff';
      ctx.fillText(`${pct}%`, VIEW_W - 24, y + 0.5);
    }

    // 实机画布右下角常驻正式版本号水印（带深色半透明衬底确保任意地形清晰可读）
    if (game.version) {
      ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Consolas, monospace';
      const vw = ctx.measureText(game.version).width + 8;
      ctx.fillStyle = 'rgba(10, 7, 18, 0.68)';
      ctx.fillRect(VIEW_W - vw - 4, VIEW_H - 15, vw, 12);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(232, 221, 255, 0.86)';
      ctx.fillText(game.version, VIEW_W - 8, VIEW_H - 4.5);
    }
  }

  drawBanner(game) {
    const b = game.banner;
    if (!b || b.t <= 0) return;
    const ctx = this.ctx;
    const a = Math.min(1, b.t / 0.45);
    ctx.globalAlpha = a;
    ctx.font = '600 11px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = `${b.text}`;
    const w = ctx.measureText(label).width + 22;
    const x = VIEW_W / 2;
    const y = LANE_H + 26;
    ctx.fillStyle = 'rgba(12,8,20,0.78)';
    ctx.fillRect(x - w / 2, y - 10, w, 20);
    ctx.strokeStyle = 'rgba(190,150,255,0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - w / 2 + 0.5, y - 9.5, w - 1, 19);
    ctx.fillStyle = 'rgba(245,235,255,0.95)';
    ctx.fillText(label, x, y + 0.5);
    ctx.globalAlpha = 1;
  }

  drawTether(game) {
    const ctx = this.ctx;
    if (game.chars.length < 2) return;
    const [a, b] = game.chars;
    const ax = a.cx - game.camX;
    const ay = LANE_H + a.cy;
    const bx = b.cx - game.camX;
    const by = LANE_H - b.cy;
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = game.g > 0 ? 'rgba(255,214,132,0.22)' : 'rgba(144,220,255,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
  }
}
