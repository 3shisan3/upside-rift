// 音效引擎：WebAudio 解码原始 WAV/OGG 字节，按事件随机取变体
const VOLUME = {
  flip: 0.62,
  jump: 0.42,
  land: 0.34,
  step: 0.14,
  footstep: 0.14,
  hurt: 0.6,
  death: 0.55,
  pickup: 0.5,
  clear: 0.7,
  fail: 0.6,
  click: 0.45,
  ambient: 0.1,
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();   // event -> [AudioBuffer]
    this.lastIndex = new Map();
    this.muted = false;
    this.ready = false;
    try {
      this.muted = localStorage.getItem('upside-rift:mute') === '1';
    } catch (_) { /* 隐私模式下忽略 */ }
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    this.ctx = new Ctx();
    return this.ctx;
  }

  async resume() {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (_) { /* 需用户手势 */ }
    }
  }

  setMuted(m) {
    this.muted = m;
    try { localStorage.setItem('upside-rift:mute', m ? '1' : '0'); } catch (_) { /* ignore */ }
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

  play(event, gainScale = 1) {
    const list = this.buffers.get(event);
    if (!list || !list.length || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this.lastIndex.get(event)) i = (i + 1) % list.length;
    this.lastIndex.set(event, i);
    const src = ctx.createBufferSource();
    src.buffer = list[i];
    const gain = ctx.createGain();
    gain.gain.value = (VOLUME[event] ?? 0.4) * gainScale;
    src.connect(gain).connect(ctx.destination);
    src.start();
  }
}
