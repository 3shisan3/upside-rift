// 音效引擎：WebAudio 解码真实 CC0 WAV/OGG 字节，带主增益静音节点与事件变体轮换
import { MUTE_KEY } from '../core/config.js';

const VOLUME = {
  flip: 0.62,
  flip2: 0.58,
  flip3: 0.6,
  jump: 0.42,
  land: 0.34,
  step: 0.14,
  footstep: 0.14,
  hurt: 0.6,
  death: 0.55,
  pickup: 0.5,
  clear: 0.7,
  grandClear: 0.76,
  segClear: 0.65,
  fail: 0.6,
  click: 0.45,
  toggle: 0.4,
  pauseIn: 0.48,
  pauseOut: 0.48,
  mirror: 0.34,
  valve: 0.42,
  hazard: 0.28,
  zone: 0.48,
  ambient: 0.1,
  ambient2: 0.12,
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.buffers = new Map();   // event -> [AudioBuffer]
    this.lastIndex = new Map();
    this.muted = false;
    this.playCount = 0;
    this.lastEvent = null;
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch (_) { /* 隐私模式下忽略 */ }
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    this.ctx = new Ctx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 1;
    this.masterGain.connect(this.ctx.destination);
    return this.ctx;
  }

  async resume() {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (_) { /* 需用户手势 */ }
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
    }
    try { localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0'); } catch (_) { /* ignore */ }
  }

  async register(event, urls) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const list = [];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const buf = await res.arrayBuffer();
        list.push(await ctx.decodeAudioData(buf));
      } catch (err) {
        console.warn('[audio] 解码失败', url, err.message);
      }
    }
    if (list.length) this.buffers.set(event, list);
  }

  has(event) {
    const list = this.buffers.get(event);
    return Boolean(list && list.length > 0);
  }

  play(event, gainScale = 1) {
    const list = this.buffers.get(event);
    if (!list || !list.length || this.muted) return false;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
      return false;
    }
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this.lastIndex.get(event)) i = (i + 1) % list.length;
    this.lastIndex.set(event, i);
    const src = ctx.createBufferSource();
    src.buffer = list[i];
    const gain = ctx.createGain();
    gain.gain.value = (VOLUME[event] ?? 0.4) * gainScale;
    src.connect(gain).connect(this.masterGain);
    src.start();
    this.playCount++;
    this.lastEvent = event;
    return true;
  }
}
