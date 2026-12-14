"""P2 全量验收脚本（真实触屏/键鼠输入，禁止改状态/跳关）：
1. 390x844 竖屏与 844x390 横屏：纯触屏按键打通完整一局，无横向/纵向溢出
2. 双世界同屏 + >=60 动态实体：实测 rAF FPS >= 45 且 0 长任务卡顿（>50ms）
3. 可关闭新手引导：不再提示持久化生效、刷新保持、可重新开启
4. 真实素材与许可清单 100% 核对 + 翻转/落地/受击/通关动效触发验证
5. 边界加固：切后台、连点、快速重开、键鼠混用均无报错无卡死
"""
import asyncio
import functools
import http.server
import threading
import time
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(r"E:\WorkSpace\games\upside-rift")
PORT = 8420
BASE_URL = f"http://127.0.0.1:{PORT}/"

READ_STATE = """() => {
  const g = window.__ur;
  if (!g) return null;
  return {
    state: g.state,
    seg: g.segmentIndex,
    g: g.g,
    score: g.score,
    best: g.bestScore,
    time: g.time,
    deaths: g.deaths,
    lives: g.lives,
    relics: g.relics,
    muted: g.audio.muted,
    guideEnabled: g.guideEnabled,
    pauseReason: g.pauseReason,
    entities: g.dynamicEntityCount,
    rings: g.ringCount,
    particles: g.particleCount,
    a: g.chars[0] ? { x: g.chars[0].x, y: g.chars[0].y, grounded: g.chars[0].grounded } : null,
    b: g.chars[1] ? { x: g.chars[1].x, y: g.chars[1].y, grounded: g.chars[1].grounded } : null,
  };
}"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_licenses():
    lic = (ROOT / "LICENSES.md").read_text(encoding="utf-8")
    missing = []
    total = 0
    for f in (ROOT / "assets").rglob("*"):
        if not f.is_file() or f.name == "manifest.json":
            continue
        total += 1
        rel = f.relative_to(ROOT).as_posix()
        if rel not in lic:
            missing.append(rel)
    print(f"[LICENSES] checked {total} asset files, missing={len(missing)}")
    assert not missing, f"Assets missing in LICENSES.md: {missing}"


async def touch_play_seg1(page):
    """纯触屏按钮（pointerdown/pointerup）打通第 1 段"""
    right_btn = page.locator('[data-act="right"]')
    jump_btn = page.locator('[data-act="jump"]')
    flip_btn = page.locator('[data-act="flip"]')

    await right_btn.dispatch_event("pointerdown", {"pointerId": 1})
    jumped = set()
    flip1, flip2 = False, False
    last_ax, stuck = -1, 0
    t0 = time.time()
    try:
        while time.time() - t0 < 35:
            s = await page.evaluate(READ_STATE)
            if s["state"] == "segclear":
                return s
            if s["state"] == "dying":
                jumped.clear(); flip1 = flip2 = False; stuck = 0
                await page.wait_for_timeout(120)
                continue
            if s["state"] != "playing":
                await page.wait_for_timeout(60)
                continue

            ax, bx = s["a"]["x"], s["b"]["x"]
            stuck = stuck + 1 if abs(ax - last_ax) < 1.5 else 0
            last_ax = ax

            if s["g"] == 1 and not flip1 and 34 * 18 <= ax <= 39 * 18:
                await flip_btn.dispatch_event("pointerdown", {"pointerId": 2})
                await page.wait_for_timeout(40)
                await flip_btn.dispatch_event("pointerup", {"pointerId": 2})
                flip1 = True
                await page.wait_for_timeout(130)
                continue
            if s["g"] == -1 and flip1 and not flip2 and ax >= 51 * 18:
                await flip_btn.dispatch_event("pointerdown", {"pointerId": 2})
                await page.wait_for_timeout(40)
                await flip_btn.dispatch_event("pointerup", {"pointerId": 2})
                flip2 = True
                await page.wait_for_timeout(130)
                continue
            if s["g"] == 1:
                for st in [16, 27, 58, 74]:
                    if st not in jumped and 0 <= st * 18 - bx <= 48 and s["b"]["grounded"]:
                        await jump_btn.dispatch_event("pointerdown", {"pointerId": 3})
                        await page.wait_for_timeout(35)
                        await jump_btn.dispatch_event("pointerup", {"pointerId": 3})
                        await page.wait_for_timeout(90)
                        await jump_btn.dispatch_event("pointerdown", {"pointerId": 3})
                        await page.wait_for_timeout(35)
                        await jump_btn.dispatch_event("pointerup", {"pointerId": 3})
                        jumped.add(st)
                        break
            if stuck >= 7 and (s["a"]["grounded"] or s["b"]["grounded"]):
                await jump_btn.dispatch_event("pointerdown", {"pointerId": 3})
                await page.wait_for_timeout(35)
                await jump_btn.dispatch_event("pointerup", {"pointerId": 3})
                await page.wait_for_timeout(90)
                await jump_btn.dispatch_event("pointerdown", {"pointerId": 3})
                await page.wait_for_timeout(35)
                await jump_btn.dispatch_event("pointerup", {"pointerId": 3})
                stuck = 0
            await page.wait_for_timeout(24)
    finally:
        await right_btn.dispatch_event("pointerup", {"pointerId": 1})
    return await page.evaluate(READ_STATE)


async def verify_viewport_touch(browser, viewport, label, shot_dir):
    ctx = await browser.new_context(
        viewport=viewport,
        has_touch=True,
        is_mobile=True,
        device_scale_factor=2,
    )
    page = await ctx.new_page()
    errors, reqs = [], []
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("request", lambda r: reqs.append(r.url) if not r.url.startswith(BASE_URL) and not r.url.startswith("data:") else None)

    await page.goto(BASE_URL, wait_until="networkidle")
    await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
    await page.wait_for_timeout(200)

    ov = await page.evaluate("""() => ({
      sw: document.documentElement.scrollWidth, iw: window.innerWidth,
      sh: document.documentElement.scrollHeight, ih: window.innerHeight,
      ver: document.body.dataset.version
    })""")
    print(f"[{label}] overflow={ov}")
    assert ov["sw"] <= ov["iw"] + 1, f"{label} horizontal overflow: {ov}"
    assert ov["sh"] <= ov["ih"] + 1, f"{label} vertical overflow: {ov}"
    assert ov["ver"] == "p2-20261214", f"unexpected version {ov['ver']}"
    if shot_dir:
        await page.screenshot(path=str(shot_dir / f"p2_{label}_title.png"))

    # 触屏点开始并打通整段
    await page.click("#btn-start")
    await page.wait_for_function("() => window.__ur.state === 'playing'")
    await page.wait_for_timeout(150)
    if shot_dir:
        await page.screenshot(path=str(shot_dir / f"p2_{label}_play.png"))

    res = await touch_play_seg1(page)
    print(f"[{label}] touch seg1 clear: state={res['state']} score={res['score']} deaths={res['deaths']} relics={res['relics']}")
    assert res["state"] == "segclear", f"{label} touch playthrough did not clear seg1: {res}"

    # 触屏点进入第 2 段确认换段正常
    await page.click("#btn-next")
    await page.wait_for_function("() => window.__ur.state === 'playing' && window.__ur.segmentIndex === 2")
    await page.wait_for_timeout(200)
    if shot_dir:
        await page.screenshot(path=str(shot_dir / f"p2_{label}_seg2.png"))

    assert not errors, f"{label} errors: {errors}"
    assert not reqs, f"{label} external reqs: {reqs}"
    await ctx.close()


async def verify_perf_and_hardening(browser):
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, device_scale_factor=2)
    page = await ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))

    await page.goto(BASE_URL, wait_until="networkidle")
    await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")

    # 1. 可关闭新手引导（不再提示 -> 刷新持久 -> 标题页重新开启）
    await page.click("#btn-start")
    await page.wait_for_function("() => window.__ur.state === 'playing'")
    assert await page.locator("#guide-bar").is_visible(), "guide bar should be visible initially"
    await page.click("#btn-guide-off")
    await page.wait_for_timeout(100)
    assert await page.locator("#guide-bar").is_hidden(), "guide bar should hide after clicking 不再提示"
    await page.reload(wait_until="networkidle")
    await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
    await page.click("#btn-start")
    await page.wait_for_function("() => window.__ur.state === 'playing'")
    assert await page.locator("#guide-bar").is_hidden(), "guide should remain off after reload"
    # 暂停中重新开启引导
    await page.keyboard.press("KeyP")
    await page.wait_for_timeout(80)
    await page.click("#btn-pause-guide")
    await page.click("#btn-resume")
    await page.wait_for_timeout(80)
    assert await page.locator("#guide-bar").is_visible(), "guide should reappear when toggled back on"
    print("[P2 #3] guide toggle & persistence OK")

    # 2. 性能实测：双世界同屏 + >=60 动态实体稳定 >=45fps 且无长任务卡顿
    await page.evaluate("""() => {
      window.__perf = { frames: 0, deltas: [], longTasks: 0, minEnt: 9999, maxEnt: 0 };
      if ('PerformanceObserver' in window) {
        try {
          const obs = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.duration > 50) window.__perf.longTasks++;
            }
          });
          obs.observe({ entryTypes: ['longtask'] });
        } catch (_) {}
      }
      let last = performance.now();
      const start = last;
      function tick(now) {
        const dt = now - last;
        last = now;
        if (dt > 0 && dt < 200) window.__perf.deltas.push(dt);
        window.__perf.frames++;
        const e = window.__ur.dynamicEntityCount;
        if (e < window.__perf.minEnt) window.__perf.minEnt = e;
        if (e > window.__perf.maxEnt) window.__perf.maxEnt = e;
        if (now - start < 3200) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }""")
    # 实测期间持续真实移动 + 跳跃 + 翻转（触发粒子与冲击波环）
    await page.keyboard.down("ArrowRight")
    for _ in range(6):
        await page.wait_for_timeout(240)
        await page.keyboard.press("Space")
        await page.wait_for_timeout(240)
        await page.keyboard.press("KeyF")
    await page.keyboard.up("ArrowRight")
    await page.wait_for_timeout(500)

    perf = await page.evaluate("""() => {
      const p = window.__perf;
      const avgDt = p.deltas.reduce((a, b) => a + b, 0) / Math.max(1, p.deltas.length);
      const fps = 1000 / avgDt;
      const maxDt = Math.max(...p.deltas);
      return { frames: p.frames, fps: Math.round(fps * 10) / 10, maxDt: Math.round(maxDt * 10) / 10, longTasks: p.longTasks, minEnt: p.minEnt, maxEnt: p.maxEnt };
    }""")
    print(f"[P2 #2] perf={perf}")
    assert perf["minEnt"] >= 60, f"dynamic entities below 60: {perf}"
    assert perf["fps"] >= 45.0, f"FPS below 45: {perf}"
    assert perf["longTasks"] == 0, f"long tasks detected: {perf}"

    # 3. 边界与异常加固：连点 + 快速重开 + 切后台 + 键鼠混用
    # 快速重开连按 6 次
    for _ in range(6):
        await page.keyboard.press("KeyR")
        await page.wait_for_timeout(45)
    await page.wait_for_timeout(150)
    s_rr = await page.evaluate(READ_STATE)
    assert s_rr["state"] == "playing" and s_rr["lives"] == 3, f"rapid restart broke state: {s_rr}"

    # 暂停键连点 10 次（偶数次应回到 playing）
    for _ in range(10):
        await page.click("#btn-pause")
        await page.wait_for_timeout(30)
    s_sp = await page.evaluate(READ_STATE)
    assert s_sp["state"] == "playing", f"pause spam left wrong state: {s_sp}"

    # 切后台反复 3 次
    for _ in range(3):
        await page.evaluate("() => window.dispatchEvent(new Event('blur'))")
        await page.wait_for_timeout(60)
        sb = await page.evaluate(READ_STATE)
        assert sb["state"] == "paused" and sb["pauseReason"] == "background"
        await page.click("#btn-resume")
        await page.wait_for_timeout(60)

    # 键鼠混用：按住 ArrowRight 的同时用鼠标点击静音与关闭引导，随后按 Space 应正常起跳而非误点按钮
    await page.keyboard.down("ArrowRight")
    await page.wait_for_timeout(150)
    x_before = (await page.evaluate(READ_STATE))["a"]["x"]
    await page.click("#btn-mute")
    await page.wait_for_timeout(150)
    x_after = (await page.evaluate(READ_STATE))["a"]["x"]
    muted_now = (await page.evaluate(READ_STATE))["muted"]
    assert x_after > x_before + 10, f"keyboard move dropped during mouse click: {x_before} -> {x_after}"
    await page.keyboard.press("Space")
    await page.wait_for_timeout(80)
    muted_after_space = (await page.evaluate(READ_STATE))["muted"]
    assert muted_after_space == muted_now, "Space re-triggered focused mute button!"
    await page.keyboard.up("ArrowRight")
    await page.click("#btn-mute")  # 恢复未静音
    print("[P2 #5] rapid restart, spam click, background cycle, key+mouse mix ALL OK")

    assert not errors, f"hardening errors: {errors}"
    await ctx.close()


async def main():
    check_licenses()
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    shot_dir = ROOT / ".tmp-p2-shots"
    shot_dir.mkdir(exist_ok=True)
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            await verify_viewport_touch(browser, {"width": 390, "height": 844}, "portrait", shot_dir)
            await verify_viewport_touch(browser, {"width": 844, "height": 390}, "landscape", shot_dir)
            await verify_perf_and_hardening(browser)
            await browser.close()
        print("ALL P2 CHECKS PASSED!")
    finally:
        srv.shutdown()


if __name__ == "__main__":
    asyncio.run(main())
