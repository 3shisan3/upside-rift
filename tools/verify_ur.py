"""倒悬回廊 验收：390x844 / 844x390 可操作、无横向溢出、0 console error、0 外链。"""
import asyncio, sys, time
from playwright.async_api import async_playwright

URL = "http://127.0.0.1:8412/"
SPIKES = [16, 27, 58, 74]
CHASM0, CHASM1 = 40 * 18, 50 * 18

S = """() => { const g = window.__ur; return {
  state: g.state, t: g.time, deaths: g.deaths, lives: g.lives, g: g.g, relics: g.relics,
  a: {x: g.chars[0].x, y: g.chars[0].y, grounded: g.chars[0].grounded},
  b: {x: g.chars[1].x, y: g.chars[1].y, grounded: g.chars[1].grounded} }; }"""


async def play_once(page, shots=None):
    await page.evaluate("() => window.__ur.startRun()")
    await page.keyboard.down("ArrowRight")
    jumped, flip1, flip2 = set(), False, False
    last_ax, stuck = 0, 0
    t0 = time.time()
    while time.time() - t0 < 45:
        s = await page.evaluate(S)
        if s["state"] == "result":
            break
        if s["state"] == "dying":
            await page.wait_for_timeout(120)
            continue
        ax, bx = s["a"]["x"], s["b"]["x"]
        if ax - last_ax < 2:
            stuck += 1
        else:
            stuck = 0
        last_ax = ax
        if s["g"] == 1 and not flip1 and 580 <= ax < 660 and bx < CHASM0 + 6:
            await page.keyboard.press("KeyF"); flip1 = True
            await page.wait_for_timeout(120); continue
        if s["g"] == -1 and flip1 and not flip2 and ax >= CHASM1 + 8:
            await page.keyboard.press("KeyF"); flip2 = True
            await page.wait_for_timeout(120); continue
        if s["g"] == 1:
            for st in SPIKES:
                if st in jumped or not (0 <= st * 18 - bx <= 46 and s["b"]["grounded"]):
                    continue
                await page.keyboard.press("Space"); await page.wait_for_timeout(120)
                await page.keyboard.press("Space"); jumped.add(st)
                break
        if stuck >= 8 and s["b"]["grounded"]:
            await page.keyboard.press("Space"); await page.wait_for_timeout(140)
            await page.keyboard.press("Space"); stuck = 0
        await page.wait_for_timeout(25)
    await page.keyboard.up("ArrowRight")
    return await page.evaluate(S)


async def run(viewport, label, do_play=True):
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport=viewport, has_touch=True, is_mobile=True, device_scale_factor=2)
        page = await ctx.new_page()
        logs, errors, reqs = [], [], []
        page.on("console", lambda m: logs.append((m.type, m.text)))
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: reqs.append(r.url))
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
        await page.wait_for_timeout(300)
        await page.screenshot(path=f"/tmp/v_{label}_title.png")

        m = await page.evaluate("""() => ({
          sw: document.documentElement.scrollWidth, iw: window.innerWidth,
          sh: document.documentElement.scrollHeight, ih: window.innerHeight })""")
        print(f"[{label}] overflow {m}")

        # 触屏按键可用性
        box = await page.locator('[data-act="jump"]').bounding_box()
        print(f"[{label}] jump button box {box}")
        await page.click("#btn-start")
        await page.wait_for_timeout(400)
        await page.screenshot(path=f"/tmp/v_{label}_play.png")

        # 触屏点按：右 + 跳
        await page.locator('[data-act="right"]').dispatch_event("pointerdown")
        await page.wait_for_timeout(400)
        await page.locator('[data-act="jump"]').dispatch_event("pointerdown")
        await page.wait_for_timeout(300)
        await page.screenshot(path=f"/tmp/v_{label}_touch.png")
        await page.locator('[data-act="right"]').dispatch_event("pointerup")
        st = await page.evaluate(S)
        print(f"[{label}] after touch {st['a']}")

        if do_play:
            res = await play_once(page)
            print(f"[{label}] play result {res['state']} t={res['t']:.2f} deaths={res['deaths']} relics={res['relics']}")
            await page.wait_for_timeout(400)
            await page.screenshot(path=f"/tmp/v_{label}_result.png")

        ext = sorted({u for u in reqs if not u.startswith(URL) and not u.startswith("data:")})
        print(f"[{label}] external {ext}")
        print(f"[{label}] console {[l for l in logs if l[0] in ('error', 'warning')]}")
        print(f"[{label}] pageerrors {errors}")
        await browser.close()


async def main():
    await run({"width": 390, "height": 844}, "portrait", True)
    await run({"width": 844, "height": 390}, "landscape", False)

asyncio.run(main())
