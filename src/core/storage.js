// 本地持久化：最高分、已解锁最远段数、最快通关、各段最佳评级与纪录、新手引导开关
import { SAVE_KEY } from './config.js';

const RANK_ORDER = { C: 1, B: 2, A: 3, S: 4 };

const DEFAULT_SAVE = {
  bestScore: 0,
  bestSeg: 1,
  bestTime: null,
  guideEnabled: true,
  seenGuide: false,
  segRecords: {},
};

function sanitizeSegRecords(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (let i = 1; i <= 8; i++) {
    const rec = raw[String(i)];
    if (!rec || typeof rec !== 'object') continue;
    const rank = RANK_ORDER[rec.bestRank] ? rec.bestRank : 'C';
    const bestTime = Number.isFinite(rec.bestTime) && rec.bestTime > 0 ? Math.round(rec.bestTime * 10) / 10 : null;
    const bestRelics = Number.isFinite(rec.bestRelics) ? Math.max(0, Math.min(5, Math.floor(rec.bestRelics))) : 0;
    const bestDeaths = Number.isFinite(rec.bestDeaths) && rec.bestDeaths >= 0 ? Math.floor(rec.bestDeaths) : 0;
    const clears = Number.isFinite(rec.clears) && rec.clears > 0 ? Math.floor(rec.clears) : 1;
    out[String(i)] = { bestRank: rank, bestTime, bestRelics, bestDeaths, clears };
  }
  return out;
}

export class Storage {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, segRecords: {} };
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number.isFinite(parsed.bestScore) && parsed.bestScore >= 0 ? Math.floor(parsed.bestScore) : 0,
        bestSeg: Number.isFinite(parsed.bestSeg) ? Math.max(1, Math.min(8, Math.floor(parsed.bestSeg))) : 1,
        bestTime: Number.isFinite(parsed.bestTime) && parsed.bestTime > 0 ? parsed.bestTime : null,
        guideEnabled: typeof parsed.guideEnabled === 'boolean' ? parsed.guideEnabled : true,
        seenGuide: Boolean(parsed.seenGuide),
        segRecords: sanitizeSegRecords(parsed.segRecords),
      };
    } catch (_) {
      return { ...DEFAULT_SAVE, segRecords: {} };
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
  get segRecords() { return this.data.segRecords; }

  getSegRecord(segIndex) {
    return this.data.segRecords[String(segIndex)] || null;
  }

  get totalBestRelics() {
    let sum = 0;
    for (let i = 1; i <= 8; i++) {
      const r = this.data.segRecords[String(i)];
      if (r) sum += r.bestRelics;
    }
    return sum;
  }

  recordSegmentResult(segIndex, { rank, time, relics, deaths }) {
    const key = String(Math.max(1, Math.min(8, Math.floor(segIndex))));
    const prev = this.data.segRecords[key];
    const cleanTime = Math.round(Math.max(0.1, time) * 10) / 10;
    const cleanRelics = Math.max(0, Math.min(5, Math.floor(relics)));
    const cleanDeaths = Math.max(0, Math.floor(deaths));
    const cleanRank = RANK_ORDER[rank] ? rank : 'C';

    const improved = {
      firstClear: !prev,
      rankUp: prev ? RANK_ORDER[cleanRank] > RANK_ORDER[prev.bestRank] : false,
      fasterTime: prev && prev.bestTime !== null ? cleanTime < prev.bestTime : false,
      moreRelics: prev ? cleanRelics > prev.bestRelics : cleanRelics > 0,
    };

    if (!prev) {
      this.data.segRecords[key] = {
        bestRank: cleanRank,
        bestTime: cleanTime,
        bestRelics: cleanRelics,
        bestDeaths: cleanDeaths,
        clears: 1,
      };
    } else {
      if (RANK_ORDER[cleanRank] > RANK_ORDER[prev.bestRank]) prev.bestRank = cleanRank;
      if (prev.bestTime === null || cleanTime < prev.bestTime) prev.bestTime = cleanTime;
      if (cleanRelics > prev.bestRelics) prev.bestRelics = cleanRelics;
      if (cleanDeaths < prev.bestDeaths) prev.bestDeaths = cleanDeaths;
      prev.clears = (prev.clears || 0) + 1;
    }
    this._save();
    return { record: this.data.segRecords[key], improved };
  }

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
