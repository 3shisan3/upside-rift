// 渲染：上下两条镜像回廊 + 角色 + 特效
import { TS, LANE_H, VIEW_W, VIEW_H } from '../core/config.js';
import { TILE } from '../core/level.js';

const T = {
  grassTop: [1, 0],
  fill: [4, 0],
  fill2: [5, 0],
  beamL: [8, 2],
  beamM: [9, 2],
  beamR: [10, 2],
  spike: [8, 3],
  door: [10, 7],
};

const hash = (c, r) => ((c * 73856093) ^ (r * 19349663)) >>> 0;

export class Renderer {
  constructor(canvas, images) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.images = images;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = Math.round(VIEW_W * dpr);
    this.canvas.height = Math.round(VIEW_H * dpr);
    this.ctx.imageSmoothingEnabled = false;
    // 画布按可用空间等比缩放，避免 object-fit 留下大块空框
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
    const shakeX = game.shakeX;
    const shakeY = game.shakeY;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#08070f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    this.drawLane(game, 'B', 0, shakeX, shakeY);
    this.drawLane(game, 'A', LANE_H, shakeX, shakeY);

    // 中线：裂隙发光带（屏幕空间）
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawRift(game);

    this.drawTether(game);
    this.drawBanner(game);
  }

  drawLane(game, lane, top, shakeX, shakeY) {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const camX = game.camX;
    const flip = lane === 'B';
    const originY = flip ? top + LANE_H : top;

    ctx.setTransform(dpr, 0, 0, flip ? -dpr : dpr, (-camX + shakeX) * dpr, (originY + shakeY) * dpr);

    // 天空底
    ctx.fillStyle = flip ? '#150f2a' : '#1e1526';
    ctx.fillRect(camX, 0, VIEW_W, LANE_H);

    const sky = this.images.bgSky;
    if (sky) {
      const sw = 160, sh = 144;
      const off = -((camX * 0.25) % sw);
      ctx.globalAlpha = flip ? 0.3 : 0.34;
      for (let y = 0; y < LANE_H; y += sh) {
        for (let x = off - sw; x < camX + VIEW_W + sw; x += sw) {
          ctx.drawImage(sky, x, y, sw, sh);
        }
      }
      ctx.globalAlpha = 1;
    }
    // 远近层次：靠外的地面更暖
    const grad = ctx.createLinearGradient(0, 0, 0, LANE_H);
    if (flip) {
      grad.addColorStop(0, 'rgba(8,6,16,0.72)');
      grad.addColorStop(0.55, 'rgba(26,16,44,0.22)');
      grad.addColorStop(1, 'rgba(60,26,70,0.08)');
    } else {
      grad.addColorStop(0, 'rgba(60,24,40,0.08)');
      grad.addColorStop(0.55, 'rgba(26,14,26,0.22)');
      grad.addColorStop(1, 'rgba(8,6,8,0.7)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(camX, 0, VIEW_W, LANE_H);

    this.drawRuins(game, lane);
    this.drawTiles(game, lane);
    this.drawVents(game, lane);
    this.drawGate(game, lane);
    this.drawRelics(game, lane);
    this.drawParticles(game, lane);
    this.drawChars(game, lane);
  }

  // 远景残楼：用同一套真实瓦片铺出的低透明度剪影，填掉空荡的竖井
  drawRuins(game, lane) {
    const ctx = this.ctx;
    const par = game.camX * 0.45;
    const period = 214;
    const off = -(par % period);
    ctx.globalAlpha = 0.11;
    for (let k = -1; k <= 2; k++) {
      const bx = off + k * period;
      const colH = 6 + ((k + 4) % 3);
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < colH; j++) this.tile(bx + i * TS, 17 * TS - (j + 1) * TS, T.fill);
      }
      for (let i = 2; i < 9; i++) this.tile(bx + i * TS, 17 * TS - (colH + 1) * TS, T.beamM);
      for (let j = 0; j < 3; j++) this.tile(bx + 9 * TS, 17 * TS - (j + 4) * TS, T.fill2);
    }
    ctx.globalAlpha = 1;
  }

  drawTiles(game, lane) {
    const ctx = this.ctx;
    const level = game.level;
    const img = this.images.tiles;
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
        const style = level.styleAt(c, r);
        if (style === 1) {
          const l = level.solid(c - 1, r);
          const rr = level.solid(c + 1, r);
          this.tile(x, y, !l ? T.beamL : !rr ? T.beamR : T.beamM);
        } else if (style === 2) {
          this.tile(x, y, hash(c, r) % 3 === 0 ? T.fill2 : T.fill);
          ctx.fillStyle = 'rgba(96,44,140,0.42)';
          ctx.fillRect(x, y, TS, TS);
        } else {
          const above = level.solid(c, r - 1);
          if (!above) this.tile(x, y, T.grassTop);
          else this.tile(x, y, hash(c, r) % 3 === 0 ? T.fill2 : T.fill);
        }
      }
    }
  }

  tile(x, y, src) {
    const img = this.images.tiles;
    this.ctx.drawImage(img, src[0] * 18, src[1] * 18, 18, 18, x, y, TS, TS);
  }

  drawVents(game, lane) {
    const ctx = this.ctx;
    const t = game.time;
    for (const v of game.level.vents) {
      const x0 = v.x0 * TS;
      const w = (v.x1 - v.x0 + 1) * TS;
      const g = ctx.createLinearGradient(0, -8, 0, 30);
      g.addColorStop(0, 'rgba(255,120,220,0.0)');
      g.addColorStop(0.5, 'rgba(255,110,210,0.30)');
      g.addColorStop(1, 'rgba(120,60,255,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(x0, -8, w, 40);
      for (let i = 0; i < 5; i++) {
        const px = x0 + ((i * 37 + t * 40) % w);
        const py = 6 + Math.sin(t * 3 + i) * 6;
        ctx.fillStyle = 'rgba(255,180,240,0.55)';
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }

  drawGate(game, lane) {
    const ctx = this.ctx;
    const level = game.level;
    const gx = level.goalX;
    const t = game.time;
    // 光柱
    const g = ctx.createLinearGradient(gx - 26, 0, gx + 26, 0);
    g.addColorStop(0, 'rgba(120,210,255,0)');
    g.addColorStop(0.5, `rgba(150,225,255,${0.16 + Math.sin(t * 2.2) * 0.05})`);
    g.addColorStop(1, 'rgba(120,210,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 26, 40, 52, 17 * TS - 40);
    // 门（真实素材，放大 2 倍）
    const dw = 36;
    const dy = 17 * TS - dw;
    this.ctx.drawImage(this.images.tiles, T.door[0] * 18, T.door[1] * 18, 18, 18, gx - dw / 2, dy, dw, dw);
  }

  drawRelics(game, lane) {
    const ctx = this.ctx;
    const img = this.images.relic;
    if (!img) return;
    for (const r of game.level.relics) {
      if (r.taken) continue;
      const bob = Math.sin(game.time * 3 + r.id) * 2;
      const s = 18;
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(r.x, r.y + bob, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.drawImage(img, r.x - s / 2, r.y - s / 2 + bob, s, s);
    }
  }

  drawParticles(game, lane) {
    const ctx = this.ctx;
    for (const p of game.particles) {
      if (p.lane !== lane) continue;
      const k = Math.max(0, p.life / p.max);
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size * (0.4 + k * 0.6), p.size * (0.4 + k * 0.6));
    }
    ctx.globalAlpha = 1;
  }

  drawChars(game, lane) {
    const ctx = this.ctx;
    const chars = this.images.chars;
    if (!chars) return;
    for (const ch of game.chars) {
      if (ch.lane !== lane) continue;
      const col = ch.frameCol();
      const sx = col * 24;
      const sy = ch.frames.y0 * 24;
      const flash = ch.flash > 0 && Math.floor(ch.flash * 20) % 2 === 0;

      // 落地光影
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = ch.frames.tint;
      ctx.beginPath();
      ctx.ellipse(ch.cx, ch.grounded ? (ch.g > 0 ? ch.y + ch.h + 1 : ch.y - 1) : ch.cy, 9, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(ch.cx, ch.cy);
      ctx.scale(ch.face, ch.g < 0 ? -1 : 1);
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

  drawRift(game) {
    const ctx = this.ctx;
    const y = LANE_H;
    const g = ctx.createLinearGradient(0, y - 16, 0, y + 16);
    g.addColorStop(0, 'rgba(120,60,200,0)');
    g.addColorStop(0.5, 'rgba(190,110,255,0.28)');
    g.addColorStop(1, 'rgba(120,60,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 16, VIEW_W, 32);
    ctx.strokeStyle = 'rgba(230,190,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(VIEW_W, y + 0.5);
    ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const x = ((i * 53 + game.time * 26) % (VIEW_W + 40)) - 20;
      ctx.fillStyle = 'rgba(225,175,255,0.5)';
      ctx.fillRect(x, y - 2 + Math.sin(game.time * 2 + i) * 3, 2, 2);
    }
  }

  // 换室提示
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
    const y = LANE_H + 30;
    ctx.fillStyle = 'rgba(12,8,20,0.72)';
    ctx.fillRect(x - w / 2, y - 9, w, 18);
    ctx.strokeStyle = 'rgba(190,150,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - w / 2 + 0.5, y - 8.5, w - 1, 17);
    ctx.fillStyle = 'rgba(240,228,255,0.92)';
    ctx.fillText(label, x, y + 0.5);
    ctx.globalAlpha = 1;
  }

  drawTether(game) {
    const ctx = this.ctx;
    const [a, b] = game.chars;
    const ax = a.cx - game.camX;
    const ay = LANE_H + a.cy;
    const bx = b.cx - game.camX;
    const by = LANE_H - b.cy;
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
  }
}
