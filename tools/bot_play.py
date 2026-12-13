import asyncio, time, sys
from playwright.async_api import async_playwright

URL = "http://127.0.0.1:8412/"
SPIKES = [16, 27, 58, 74]   # 尖刺起始格
CHASM0, CHASM1 = 40 * 18, 50 * 18

STATE_JS = """() => { const g = window.__ur; return {
  state: g.state, t: g.time, deaths: g.deaths, lives: g.lives, g: g.g,
  a: {x: g.chars[0].x, y: g.chars[0].y, grounded: g.chars[0].grounded},
  b: {x: g.chars[1].x, y: g.chars[1].y, grounded: g.chars[1].grounded},
  relics: g.relics, done: g.state === 'result' }; }"""

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
        page = await ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
        await page.evaluate("() => window.__ur.startRun()")
        await page.keyboard.down("ArrowRight")

        jumped_for = set()
        last_ax = 0
        stuck_t = 0
        flipped_bridge = False
        flipped_back = False
        t0 = time.time()
        log = []
        while time.time() - t0 < 60:
            s = await page.evaluate(STATE_JS)
            if s["state"] == "result":
                log.append(("RESULT", round(s["t"], 2), s["deaths"], s["relics"]))
                break
            if s["state"] == "dying":
                await page.wait_for_timeout(120)
                continue
            ax, bx = s["a"]["x"], s["b"]["x"]
            if ax - last_ax < 2:
                stuck_t += 1
            else:
                stuck_t = 0
            last_ax = ax
            # 被台阶/墙挡住：原地起跳
            if stuck_t >= 8 and s["b"]["grounded"]:
                await page.keyboard.press("Space")
                await page.wait_for_timeout(140)
                await page.keyboard.press("Space")
                stuck_t = 0
                log.append(("HOP", round(ax)))
                remote = await page.evaluate(STATE_JS)
            # 断桥：领跑者到桥前就整体翻转
            if s["g"] == 1 and not flipped_bridge and 580 <= ax < 660 and bx < CHASM0 + 6:
                await page.keyboard.press("KeyF")
                flipped_bridge = True
                flipped_back = False
                log.append(("FLIP", round(ax), round(bx)))
                await page.wait_for_timeout(120)
                continue
            if s["g"] == -1 and flipped_bridge and not flipped_back and ax >= CHASM1 + 8:
                await page.keyboard.press("KeyF")
                flipped_back = True
                log.append(("UNFLIP", round(ax), round(bx)))
                await page.wait_for_timeout(120)
                continue
            # 地刺：领跑者逼近尖刺时起跳（二段跳延长滞空）
            if s["g"] == 1:
                for st in SPIKES:
                    s_px = st * 18
                    d = s_px - bx
                    idx = st
                    if idx in jumped_for:
                        continue
                    if 0 <= d <= 46 and s["b"]["grounded"]:
                        await page.keyboard.press("Space")
                        await page.wait_for_timeout(120)
                        await page.keyboard.press("Space")
                        jumped_for.add(idx)
                        log.append(("JUMP", round(ax), round(bx), idx))
                        break
            await page.wait_for_timeout(25)
        print("log", log)
        print("errs", errs)
        print("final", await page.evaluate(STATE_JS))
        print("hud", await page.evaluate("() => document.getElementById('hud-time').textContent + ' / deaths ' + document.getElementById('hud-deaths').textContent"))
        await page.screenshot(path="/tmp/bot_end.png")
        await browser.close()

asyncio.run(main())
