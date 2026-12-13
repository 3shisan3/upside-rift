// 输入：键盘 + 触屏按键，两人共用同一组输入
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'jump', KeyW: 'jump', KeyK: 'jump', ArrowUp: 'jump',
  ShiftLeft: 'flip', ShiftRight: 'flip', KeyF: 'flip', KeyJ: 'flip', KeyL: 'flip',
  KeyR: 'restart',
  Enter: 'confirm',
};

export class Input {
  constructor() {
    this.held = { left: false, right: false };
    this.touch = { left: false, right: false };
    this.jumpEdge = false;
    this.flipEdge = false;
    this.restartEdge = false;
    this.confirmEdge = false;
    this.anyEdge = false;
    this._onKey = this._onKey.bind(this);
    window.addEventListener('keydown', this._onKey, { passive: false });
    window.addEventListener('keyup', this._onKey, { passive: false });
    window.addEventListener('blur', () => this.releaseAll());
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
    }
  }

  release(act) {
    if (act === 'left' || act === 'right') this.held[act] = false;
  }

  releaseAll() {
    this.held.left = this.held.right = false;
    this.touch.left = this.touch.right = false;
  }

  get axis() {
    const l = this.held.left || this.touch.left;
    const r = this.held.right || this.touch.right;
    return (r ? 1 : 0) - (l ? 1 : 0);
  }

  // 触屏按键
  bindPad(root) {
    const btns = root.querySelectorAll('[data-act]');
    for (const btn of btns) {
      const act = btn.dataset.act;
      const down = (e) => {
        e.preventDefault();
        btn.classList.add('on');
        if (act === 'left' || act === 'right') {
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
        btn.classList.remove('on');
        if (act === 'left' || act === 'right') this.touch[act] = false;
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
      any: this.anyEdge,
    };
    this.jumpEdge = this.flipEdge = this.restartEdge = this.confirmEdge = this.anyEdge = false;
    return e;
  }
}
