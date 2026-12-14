// 界面与 HUD（DOM 层）：开始/选段/对局/暂停/换段/终章结算 + 可关闭新手引导条
const fmtTime = (s) => {
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return `${m}:${sec < 10 ? '0' : ''}${sec.toFixed(1)}`;
};

export class UI {
  constructor() {
    this.el = {
      seg: document.getElementById('hud-seg'),
      score: document.getElementById('hud-score'),
      best: document.getElementById('hud-best'),
      relics: document.getElementById('hud-relics'),
      lives: document.getElementById('hud-lives'),
      pauseBtn: document.getElementById('btn-pause'),
      mute: document.getElementById('btn-mute'),

      guideBar: document.getElementById('guide-bar'),
      guideText: document.getElementById('guide-text'),
      guideOff: document.getElementById('btn-guide-off'),
      guideClose: document.getElementById('btn-guide-close'),

      start: document.getElementById('overlay-start'),
      titleBest: document.getElementById('title-best'),
      segPicker: document.getElementById('seg-picker'),
      btnStart: document.getElementById('btn-start'),
      btnGuideTitle: document.getElementById('btn-guide-title'),

      pauseOverlay: document.getElementById('overlay-pause'),
      pauseNote: document.getElementById('pause-note'),
      pauseStats: document.getElementById('pause-stats'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartSeg: document.getElementById('btn-restart-seg'),
      btnRestartAll: document.getElementById('btn-restart-all'),
      btnPauseMute: document.getElementById('btn-pause-mute'),
      btnPauseGuide: document.getElementById('btn-pause-guide'),
      btnPauseTitle: document.getElementById('btn-pause-title'),

      result: document.getElementById('overlay-result'),
      resultTitle: document.getElementById('result-title'),
      resultSub: document.getElementById('result-sub'),
      resultTime: document.getElementById('result-time'),
      resultDeaths: document.getElementById('result-deaths'),
      resultRelics: document.getElementById('result-relics'),
      resultScore: document.getElementById('result-score'),
      resultBest: document.getElementById('result-best'),
      resultBadge: document.getElementById('result-badge'),
      btnNext: document.getElementById('btn-next'),
      btnRetry: document.getElementById('btn-retry'),
      btnTitle: document.getElementById('btn-title'),

      boot: document.getElementById('boot'),
      flash: document.getElementById('flash'),
    };
    this.lifeKey = '';
    this.scoreKey = '';
    this.bestKey = '';
    this._onSelectSeg = null;
  }

  bind(h) {
    this._onSelectSeg = h.selectSeg;
    this.el.btnStart.addEventListener('click', () => h.start());
    this.el.btnGuideTitle.addEventListener('click', () => h.toggleGuide());
    this.el.pauseBtn.addEventListener('click', () => h.pause());
    this.el.mute.addEventListener('click', () => h.mute());
    this.el.guideOff.addEventListener('click', () => h.disableGuide());
    this.el.guideClose.addEventListener('click', () => h.dismissGuide());

    this.el.btnResume.addEventListener('click', () => h.resume());
    this.el.btnRestartSeg.addEventListener('click', () => h.restartSeg());
    this.el.btnRestartAll.addEventListener('click', () => h.start());
    this.el.btnPauseMute.addEventListener('click', () => h.mute());
    this.el.btnPauseGuide.addEventListener('click', () => h.toggleGuide());
    this.el.btnPauseTitle.addEventListener('click', () => h.title());

    this.el.btnNext.addEventListener('click', () => h.next());
    this.el.btnRetry.addEventListener('click', () => h.retry());
    this.el.btnTitle.addEventListener('click', () => h.title());

    const allBtns = [
      this.el.btnStart, this.el.btnGuideTitle, this.el.pauseBtn, this.el.mute,
      this.el.guideOff, this.el.guideClose, this.el.btnResume, this.el.btnRestartSeg, this.el.btnRestartAll,
      this.el.btnPauseMute, this.el.btnPauseGuide, this.el.btnPauseTitle,
      this.el.btnNext, this.el.btnRetry, this.el.btnTitle,
    ];
    for (const btn of allBtns) {
      if (!btn) continue;
      // 防止鼠标点击按钮抢走焦点导致空格误触发按钮或键盘混用卡顿
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => btn.blur());
    }
  }

  setMuted(m) {
    this.el.mute.classList.toggle('muted', m);
    this.el.mute.setAttribute('aria-label', m ? '开启声音' : '静音');
    if (this.el.btnPauseMute) {
      this.el.btnPauseMute.textContent = m ? '声音：已静音' : '声音：已开启';
    }
  }

  setGuideToggle(enabled) {
    const label = enabled ? '引导：开启' : '引导：关闭';
    if (this.el.btnGuideTitle) this.el.btnGuideTitle.textContent = label;
    if (this.el.btnPauseGuide) this.el.btnPauseGuide.textContent = label;
  }

  setGuide(text) {
    if (!text) {
      this.el.guideBar.classList.add('hidden');
      return;
    }
    this.el.guideText.textContent = text;
    this.el.guideBar.classList.remove('hidden');
  }

  showLoading(show, text = '载入素材…') {
    if (text) this.el.boot.textContent = text;
    this.el.boot.classList.toggle('hidden', !show);
  }

  showStart(show, meta = null) {
    this.el.start.classList.toggle('hidden', !show);
    if (!show || !meta) return;
    const bestLine = meta.bestScore > 0
      ? `最高分 ${meta.bestScore} · 最远第 ${meta.bestSeg}/8 段${meta.bestTime ? ` · 全通 ${fmtTime(meta.bestTime)}` : ''}`
      : '首次进入：15 秒内学会移动、二段跳与重力翻转';
    this.el.titleBest.textContent = bestLine;
    this.setGuideToggle(meta.guideEnabled);

    // 渲染选段按钮（已解锁至 bestSeg）
    const box = this.el.segPicker;
    box.textContent = '';
    for (const s of meta.segments) {
      const btn = document.createElement('button');
      const unlocked = s.index <= meta.bestSeg;
      btn.type = 'button';
      btn.className = 'seg-pill' + (unlocked ? '' : ' locked');
      btn.textContent = `${s.index}`;
      btn.title = unlocked ? `第 ${s.index} 段 · ${s.name}` : `通过第 ${s.index - 1} 段解锁`;
      btn.disabled = !unlocked;
      if (unlocked) {
        btn.addEventListener('click', () => {
          btn.blur();
          if (this._onSelectSeg) this._onSelectSeg(s.index);
        });
      }
      box.appendChild(btn);
    }
  }

  showPause(data) {
    this.el.pauseOverlay.classList.remove('hidden');
    this.el.pauseNote.textContent = data.reason === 'background'
      ? '已切后台 · 自动暂停'
      : `第 ${data.segment}/${data.total} 段 · ${data.segName}`;
    this.el.pauseStats.textContent = `当前得分 ${data.score} · 最高分 ${data.bestScore}`;
    this.setMuted(data.muted);
    this.setGuideToggle(data.guideEnabled);
    this.el.pauseBtn.classList.add('paused');
  }

  hidePause() {
    this.el.pauseOverlay.classList.add('hidden');
    this.el.pauseBtn.classList.remove('paused');
  }

  showResult(data) {
    const e = this.el;
    e.result.classList.remove('hidden');
    e.result.classList.toggle('win', data.win);

    if (data.mode === 'segclear') {
      e.resultTitle.textContent = `第 ${data.segment} 段贯通`;
      e.resultSub.textContent = `本段奖励 +${data.segBonus} · 下一段「${data.nextSegName}」`;
      e.btnNext.classList.remove('hidden');
      e.btnNext.textContent = `进入第 ${data.segment + 1} 段 (Enter)`;
      e.btnRetry.textContent = '重玩本段';
    } else if (data.mode === 'campaign') {
      e.resultTitle.textContent = '八段全通 · 倒悬归位';
      e.resultSub.textContent = '全部 8 段回廊贯通！已记入最高纪录';
      e.btnNext.classList.add('hidden');
      e.btnRetry.textContent = '再战全程 (Enter)';
    } else {
      e.resultTitle.textContent = '体力耗尽';
      e.resultSub.textContent = `第 ${data.segment}/${data.totalSegments} 段「${data.room}」· 重来本段继续冲关`;
      e.btnNext.classList.add('hidden');
      e.btnRetry.textContent = '重来本段 (R)';
    }

    e.resultTime.textContent = fmtTime(data.time);
    e.resultDeaths.textContent = String(data.deaths);
    e.resultRelics.textContent = `${data.relics}/${data.totalRelics}`;
    e.resultScore.textContent = String(data.score);
    e.resultBest.textContent = String(data.bestScore);
    e.resultBadge.classList.toggle('hidden', !data.newBest);
  }

  hideResult() {
    this.el.result.classList.add('hidden');
  }

  setHud(d) {
    const e = this.el;
    e.seg.textContent = `${d.segment}/${d.total}`;
    const sk = String(d.score);
    if (sk !== this.scoreKey) {
      e.score.textContent = sk;
      this.scoreKey = sk;
    }
    const bk = String(d.bestScore);
    if (bk !== this.bestKey) {
      e.best.textContent = bk;
      this.bestKey = bk;
    }
    e.relics.textContent = `${d.relics}/${d.totalRelics}`;
    e.pauseBtn.classList.toggle('paused', Boolean(d.paused));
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
    void f.offsetWidth;
    f.className = kind;
  }
}

export { fmtTime };
