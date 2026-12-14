// 输入：键盘 + 多点触屏按键，支持暂停/静音/引导快捷键与防卡键保护
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'jump', KeyW: 'jump', KeyK: 'jump', ArrowUp: 'jump',
  ShiftLeft: 'flip', ShiftRight: 'flip', KeyF: 'flip', KeyJ: 'flip', KeyL: 'flip',
  KeyR: 'restart',
  Enter: 'confirm',
  KeyP: 'pause', Escape: 'pause',
  KeyM: 'mute',
  KeyH: 'guide',
};

export class Input {
  constructor() {
    this.held = { left: false, right: false };
    this.touch = { left: false, right: false };
    this._touchPointers = { left: new Set(), right: new Set() };
    this._padBtns = [];
    this.jumpEdge = false;
    this.flipEdge = false;
    this.restartEdge = false;
    this.confirmEdge = false;
    this.pauseEdge = false;
    this.muteEdge = false;
    this.guideEdge = false;
    this.anyEdge = false;
    this._onKey = this._onKey.bind(this);
    window.addEventListener('keydown', this._onKey, { passive: false });
    window.addEventListener('keyup', this._onKey, { passive: false });
    window.addEventListener('blur', () => this.releaseAll());
    window.addEventListener('pagehide', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAll();
    });
  }

  _onKey(e) {
    const act = KEYMAP[e.code];
    if (!act) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.type === 'keydown') {
      if (e.repeat) return;
      this.press(act);
    } else {
      if (act === 'left' || act === 'right') this.held[act] = false;
    }
  }

  press(act) {
    this.anyEdge = true;
    if (act === 'left' || act === 'right') {
      this.held[act] = true;
    } else if (act === 'jump') {
      this.jumpEdge = true;
    } else if (act === 'flip') {
      this.flipEdge = true;
    } else if (act === 'restart') {
      this.restartEdge = true;
    } else if (act === 'confirm') {
      this.confirmEdge = true;
    } else if (act === 'pause') {
      this.pauseEdge = true;
    } else if (act === 'mute') {
      this.muteEdge = true;
    } else if (act === 'guide') {
      this.guideEdge = true;
    }
  }

  release(act) {
    if (act === 'left' || act === 'right') this.held[act] = false;
  }

  releaseAll() {
    this.held.left = this.held.right = false;
    this.touch.left = this.touch.right = false;
    this._touchPointers.left.clear();
    this._touchPointers.right.clear();
    for (const btn of this._padBtns) btn.classList.remove('on');
  }

  clearEdges() {
    this.jumpEdge = this.flipEdge = this.restartEdge = this.confirmEdge = false;
    this.pauseEdge = this.muteEdge = this.guideEdge = this.anyEdge = false;
  }

  get axis() {
    const l = this.held.left || this.touch.left;
    const r = this.held.right || this.touch.right;
    return (r ? 1 : 0) - (l ? 1 : 0);
  }

  // 多点触屏按键：按 pointerId 独立追踪，允许按住移动的同时点按跳跃/翻转
  bindPad(root) {
    if (!root) return;
    const btns = root.querySelectorAll('[data-act]');
    this._padBtns = Array.from(btns);
    for (const btn of btns) {
      const act = btn.dataset.act;
      const down = (e) => {
        e.preventDefault();
        const pid = e.pointerId !== undefined ? e.pointerId : -1;
        btn.classList.add('on');
        if (act === 'left' || act === 'right') {
          this._touchPointers[act].add(pid);
          this.touch[act] = true;
          this.anyEdge = true;
        } else {
          this.press(act);
        }
        if (btn.setPointerCapture && e.pointerId !== undefined) {
          try { btn.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        }
      };
      const up = (e) => {
        e.preventDefault();
        const pid = e.pointerId !== undefined ? e.pointerId : -1;
        if (act === 'left' || act === 'right') {
          this._touchPointers[act].delete(pid);
          if (this._touchPointers[act].size === 0) {
            this.touch[act] = false;
            btn.classList.remove('on');
          }
        } else {
          btn.classList.remove('on');
        }
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  consumeEdges() {
    const e = {
      jump: this.jumpEdge,
      flip: this.flipEdge,
      restart: this.restartEdge,
      confirm: this.confirmEdge,
      pause: this.pauseEdge,
      mute: this.muteEdge,
      guide: this.guideEdge,
      any: this.anyEdge,
    };
    this.clearEdges();
    return e;
  }
}
