import asyncio, json, sys
from playwright.async_api import async_playwright

URL = "http://127.0.0.1:8412/"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        ctx = await browser.new_context(viewport={"width":390,"height":844}, device_scale_factor=2,
                                        is_mobile=True, has_touch=True)
        page = await ctx.new_page()
        logs, errors, reqs = [], [], []
        page.on("console", lambda m: logs.append((m.type, m.text)))
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: reqs.append(r.url))
        await page.goto(URL, wait_until="networkidle")
        try:
            await page.wait_for_selector("#boot.hidden", timeout=8000)
        except Exception as e:
            print("boot timeout", e)
        await page.wait_for_timeout(700)
        await page.screenshot(path="/tmp/shot_title.png")

        m = await page.evaluate("""() => ({
            sw: document.documentElement.scrollWidth, iw: window.innerWidth,
            sh: document.documentElement.scrollHeight, ih: window.innerHeight
        })""")
        print("overflow", m)

        await page.click("#btn-start")
        await page.wait_for_timeout(400)
        await page.screenshot(path="/tmp/shot_play0.png")

        # 向右跑，跳一次，翻一次
        await page.keyboard.down("ArrowRight")
        await page.wait_for_timeout(700)
        await page.keyboard.press("Space")
        await page.wait_for_timeout(500)
        await page.screenshot(path="/tmp/shot_play1.png")
        await page.keyboard.press("KeyF")
        await page.wait_for_timeout(600)
        await page.screenshot(path="/tmp/shot_play2.png")
        await page.wait_for_timeout(400)
        await page.keyboard.press("KeyF")
        await page.wait_for_timeout(1200)
        await page.keyboard.up("ArrowRight")
        await page.screenshot(path="/tmp/shot_play3.png")

        hud = await page.evaluate("""() => ({
            seg: document.getElementById('hud-seg').textContent,
            room: document.getElementById('hud-room').textContent,
            deaths: document.getElementById('hud-deaths').textContent,
            time: document.getElementById('hud-time').textContent,
            relics: document.getElementById('hud-relics').textContent,
            lives: document.getElementById('hud-lives').children.length,
        })""")
        print("hud", hud)

        ext = [u for u in reqs if not u.startswith(URL) and not u.startswith("data:")]
        print("external_requests", ext)
        print("console", [l for l in logs if l[0] in ("error","warning")])
        print("pageerrors", errors)
        await browser.close()

asyncio.run(main())
