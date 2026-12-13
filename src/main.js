// 启动：加载 core + 首段资源包，起主循环
import { loadPack } from './core/loader.js';
import { AudioEngine } from './audio/audio.js';
import { Input } from './core/input.js';
import { UI } from './ui/ui.js';
import { Renderer } from './render/renderer.js';
import { Game } from './game.js';

async function boot() {
  const bootEl = document.getElementById('boot');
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
    // core 常驻；每段回廊单独一个资源包，后续 8 段按需懒加载
    const core = await loadPack('core', audio);
    const seg1 = await loadPack('segment1', audio);
    const images = { ...core.images, ...seg1.images };

    const { buildSegment1 } = await import('./data/segment1.js');
    const level = buildSegment1();

    const renderer = new Renderer(document.getElementById('cv'), images);
    game = new Game({ images, audio, ui, input, renderer });
    game.setLevel(level);
    game.updateHud();
    bootEl.classList.add('hidden');
    window.__ur = game;   // 便于自动化验收读取状态（不参与玩法）

    ui.bind({
      start: () => game.startRun(),
      retry: () => game.startRun(),
      title: () => game.toTitle(),
      mute: () => {
        audio.setMuted(!audio.muted);
        ui.setMuted(audio.muted);
        if (!audio.muted) audio.play('click');
      },
    });
    ui.setMuted(audio.muted);

    window.addEventListener('resize', () => renderer.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => renderer.resize(), 120));

    let last = performance.now();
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
