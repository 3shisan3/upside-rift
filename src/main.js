// 启动：加载 core + pack1，绑定后台自动暂停与主循环
import { loadPack } from './core/loader.js';
import { Storage } from './core/storage.js';
import { AudioEngine } from './audio/audio.js';
import { Input } from './core/input.js';
import { UI } from './ui/ui.js';
import { Renderer } from './render/renderer.js';
import { Game } from './game.js';

async function boot() {
  const bootEl = document.getElementById('boot');
  const storage = new Storage();
  const audio = new AudioEngine();
  audio.ensureContext();

  const ui = new UI();
  const input = new Input();
  input.bindPad(document.getElementById('pad'));

  const unlock = () => { audio.resume(); };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  let game;
  try {
    // 仅加载 core + 首包 pack1；pack2–pack4 在推进至段 3 / 5 / 7 时按需懒加载
    const core = await loadPack('core', audio);
    const images = { ...core.images };
    const renderer = new Renderer(document.getElementById('cv'), images);
    game = new Game({ images, audio, ui, input, renderer, storage });
    window.__ur = game; // 供自动化验收读取只读状态

    await game.loadSegment(1, false);
    ui.showStart(true, game._titleMeta());
    ui.setMuted(audio.muted);
    ui.setGuideToggle(storage.guideEnabled);

    ui.bind({
      start: () => game.startRun(1),
      selectSeg: (idx) => game.startRun(idx),
      retry: () => {
        if (game.state === 'result' && game.lives > 0) game.startRun(1);
        else game.restartSegment();
      },
      restartSeg: () => game.restartSegment(),
      next: () => game.nextSegment(),
      title: () => game.toTitle(),
      pause: () => game.togglePause(),
      resume: () => game.resume(),
      mute: () => game.toggleMute(),
      toggleGuide: () => game.toggleGuide(),
      disableGuide: () => game.toggleGuide(false),
      dismissGuide: () => game.dismissCurrentGuide(),
    });

    let last = performance.now();

    // 切后台 / 窗口失焦自动暂停，回到前台重置帧时钟避免时间跳变
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (game.state === 'playing') game.pause('background');
      } else {
        last = performance.now();
      }
    });
    window.addEventListener('blur', () => {
      if (game.state === 'playing') {
        game.pause('background');
      }
    });
    window.addEventListener('focus', () => {
      last = performance.now();
    });

    window.addEventListener('resize', () => renderer.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => renderer.resize(), 120));

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      game.update(dt);
      game.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } catch (err) {
    bootEl.textContent = '素材载入失败：' + err.message;
    bootEl.classList.remove('hidden');
    console.warn('[boot]', err);
  }
}

boot();
