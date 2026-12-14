// 本地持久化：最高分、已解锁最远段数、最快通关、新手引导开关
import { SAVE_KEY } from './config.js';

const DEFAULT_SAVE = {
  bestScore: 0,
  bestSeg: 1,
  bestTime: null,
  guideEnabled: true,
  seenGuide: false,
};

export class Storage {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { ...DEFAULT_SAVE };
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number.isFinite(parsed.bestScore) && parsed.bestScore >= 0 ? Math.floor(parsed.bestScore) : 0,
        bestSeg: Number.isFinite(parsed.bestSeg) ? Math.max(1, Math.min(8, Math.floor(parsed.bestSeg))) : 1,
        bestTime: Number.isFinite(parsed.bestTime) && parsed.bestTime > 0 ? parsed.bestTime : null,
        guideEnabled: typeof parsed.guideEnabled === 'boolean' ? parsed.guideEnabled : true,
        seenGuide: Boolean(parsed.seenGuide),
      };
    } catch (_) {
      return { ...DEFAULT_SAVE };
    }
  }

  _save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch (_) {
      /* 隐私或只读存储模式下忽略 */
    }
  }

  get bestScore() { return this.data.bestScore; }
  get bestSeg() { return this.data.bestSeg; }
  get bestTime() { return this.data.bestTime; }
  get guideEnabled() { return this.data.guideEnabled; }
  get seenGuide() { return this.data.seenGuide; }

  recordScore(score) {
    const s = Math.max(0, Math.floor(score));
    if (s > this.data.bestScore) {
      this.data.bestScore = s;
      this._save();
      return true;
    }
    return false;
  }

  recordSeg(segIndex) {
    const idx = Math.max(1, Math.min(8, Math.floor(segIndex)));
    if (idx > this.data.bestSeg) {
      this.data.bestSeg = idx;
      this._save();
    }
  }

  recordClearTime(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return false;
    if (this.data.bestTime === null || sec < this.data.bestTime) {
      this.data.bestTime = Math.round(sec * 10) / 10;
      this._save();
      return true;
    }
    return false;
  }

  setGuideEnabled(enabled) {
    this.data.guideEnabled = Boolean(enabled);
    if (!enabled) this.data.seenGuide = true;
    this._save();
  }

  markGuideSeen() {
    if (!this.data.seenGuide) {
      this.data.seenGuide = true;
      this._save();
    }
  }
}
