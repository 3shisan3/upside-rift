// 三态界面 + HUD（DOM 层，随视口缩放不会糊）
const fmtTime = (s) => {
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return `${m}:${sec < 10 ? '0' : ''}${sec.toFixed(1)}`;
};

export class UI {
  constructor() {
    this.el = {
      seg: document.getElementById('hud-seg'),
      deaths: document.getElementById('hud-deaths'),
      time: document.getElementById('hud-time'),
      relics: document.getElementById('hud-relics'),
      lives: document.getElementById('hud-lives'),
      mute: document.getElementById('btn-mute'),
      start: document.getElementById('overlay-start'),
      result: document.getElementById('overlay-result'),
      resultTitle: document.getElementById('result-title'),
      resultSub: document.getElementById('result-sub'),
      resultTime: document.getElementById('result-time'),
      resultDeaths: document.getElementById('result-deaths'),
      resultRelics: document.getElementById('result-relics'),
      resultScore: document.getElementById('result-score'),
      btnStart: document.getElementById('btn-start'),
      btnSkip: document.getElementById('btn-skip'),
      btnRetry: document.getElementById('btn-retry'),
      btnTitle: document.getElementById('btn-title'),
      rules: document.getElementById('rules'),
      stage: document.getElementById('stage'),
      flash: document.getElementById('flash'),
    };
    this.heartCache = [];
    this.lifeKey = '';
    this.timeKey = '';
  }

  bind(h) {
    this.el.btnStart.addEventListener('click', () => h.start());
    this.el.btnSkip.addEventListener('click', () => h.start());
    this.el.btnRetry.addEventListener('click', () => h.retry());
    this.el.btnTitle.addEventListener('click', () => h.title());
    this.el.mute.addEventListener('click', () => h.mute());
    // 触屏 / 鼠标点击后清掉焦点，避免空格再次触发按钮
    for (const btn of [this.el.btnStart, this.el.btnSkip, this.el.btnRetry, this.el.btnTitle, this.el.mute]) {
      btn.addEventListener('click', () => btn.blur());
    }
  }

  setMuted(m) {
    this.el.mute.classList.toggle('muted', m);
    this.el.mute.setAttribute('aria-label', m ? '开启声音' : '静音');
  }

  showStart(show) {
    this.el.start.classList.toggle('hidden', !show);
  }

  showResult(data) {
    const e = this.el;
    e.result.classList.remove('hidden');
    e.result.classList.toggle('win', data.win);
    e.resultTitle.textContent = data.win ? '回廊贯通' : '体力耗尽';
    e.resultSub.textContent = data.win
      ? `第 ${data.segment}/8 段 · 「${data.room}」 · 用时越短得分越高`
      : `倒在「${data.room}」，按重来从段首再走一次`;
    e.resultTime.textContent = fmtTime(data.time);
    e.resultDeaths.textContent = String(data.deaths);
    e.resultRelics.textContent = `${data.relics}/${data.totalRelics}`;
    e.resultScore.textContent = String(data.score);
    e.btnRetry.textContent = data.win ? '再走一遍' : '重来 (R)';
  }

  hideResult() {
    this.el.result.classList.add('hidden');
  }

  setHud(d) {
    const e = this.el;
    e.seg.textContent = `${d.segment}/${d.total}`;
    e.deaths.textContent = String(d.deaths);
    const t = fmtTime(d.time);
    if (t !== this.timeKey) {
      e.time.textContent = t;
      this.timeKey = t;
    }
    e.relics.textContent = `${d.relics}/${d.totalRelics}`;
    const key = d.lives;
    if (key !== this.lifeKey) {
      this.lifeKey = key;
      e.lives.textContent = '';
      for (let i = 0; i < d.maxLives; i++) {
        const img = document.createElement('img');
        img.src = i < d.lives ? 'assets/packs/core/ui/heart-full.png' : 'assets/packs/core/ui/heart-empty.png';
        img.alt = i < d.lives ? '体力' : '体力已消耗';
        e.lives.appendChild(img);
      }
    }
  }

  flash(kind) {
    const f = this.el.flash;
    f.className = '';
    // 强制重排以便重启动画
    void f.offsetWidth;
    f.className = kind;
  }
}

export { fmtTime };
