"""P1 完整验收脚本（纯真实键盘/点击/触屏输入，禁止改状态/跳关）：
1. 390x844 无横向溢出、0 console error / 0 pageerror / 0 外链
2. 懒加载校验：首屏仅 core + pack1；段 3 加载 pack2，段 5 加载 pack3，段 7 加载 pack4
3. 暂停/继续/静音/切后台自动暂停 + 真实音频解码与静音拦截校验
4. 首次 15s 引导出现与推进校验
5. 真实键盘操作连续打通全部 8 段回廊并完成终章结算，验证每段可达性
6. 刷新页面与重开后最高分持久化校验
"""
import asyncio
import functools
import http.server
import threading
import time
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(r"E:\WorkSpace\games\upside-rift")
PORT = 8418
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
    totalRelics: g.totalRelics,
    guideStep: g.guideStep,
    pauseReason: g.pauseReason,
    muted: g.audio.muted,
    playCount: g.audio.playCount,
    buffers: g.audio.buffers.size,
    loadedPacks: g.loadedPacks,
    goalX: g.level ? g.level.goalX : 0,
    a: g.chars[0] ? { x: g.chars[0].x, y: g.chars[0].y, grounded: g.chars[0].grounded, g: g.chars[0].g, inRev: g.chars[0].inRevZone } : null,
    b: g.chars[1] ? { x: g.chars[1].x, y: g.chars[1].y, grounded: g.chars[1].grounded, g: g.chars[1].g, inRev: g.chars[1].inRevZone } : null,
  };
}"""

# 每段纯输入策略（仅定义在哪里起跳或翻转，全靠真实键盘按键执行）
SEG_PLANS = {
    1: {
        "spikes": [16, 27, 58, 74],
        "flips": [
            # (ax_min, ax_max, target_world_g)
            (34 * 18, 39 * 18, -1),
            (51 * 18, 56 * 18, 1),
        ],
    },
    2: {
        "spikes": [16, 64],
        "flips": [
            (34 * 18, 39 * 18, -1),
            (53 * 18, 57 * 18, 1),
            (70 * 18, 74 * 18, -1),
            (85 * 18, 90 * 18, 1),
        ],
    },
    3: {
        "spikes": [16, 65],
        "flips": [
            (37 * 18, 42 * 18, -1),
            (55 * 18, 59 * 18, 1),
            (71 * 18, 75 * 18, -1),
            (87 * 18, 92 * 18, 1),
        ],
    },
    4: {
        "spikes": [16, 67],
        "flips": [
            (36 * 18, 41 * 18, -1),
            (57 * 18, 61 * 18, 1),
            (73 * 18, 77 * 18, -1),
            (91 * 18, 95 * 18, 1),
        ],
    },
    5: {
        "spikes": [],
        "jumps_at": [12, 18, 60, 77, 83],
        "flips": [
            (37 * 18, 42 * 18, -1),
            (57 * 18, 61 * 18, 1),
            (75 * 18, 79 * 18, -1),
            (89 * 18, 93 * 18, 1),
        ],
    },
    6: {
        "spikes": [35],
        "jumps_at": [12, 18, 78, 84, 90],
        "flips": [
            (40 * 18, 45 * 18, -1),
            (63 * 18, 67 * 18, 1),
            (79 * 18, 83 * 18, -1),
            (95 * 18, 99 * 18, 1),
        ],
    },
    7: {
        "spikes": [],
        "jumps_at": [34, 98],
        "flips": [
            (72 * 18, 78 * 18, -1),
            (95 * 18, 100 * 18, 1),
        ],
    },
    8: {
        "spikes": [32],
        "jumps_at": [12, 18, 69, 73],
        "flips": [
            (27 * 18, 30 * 18, -1),
            (35 * 18, 39 * 18, 1),
            (80 * 18, 85 * 18, -1),
            (103 * 18, 107 * 18, 1),
        ],
    },
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


async def play_segment(page, seg_idx):
    plan = SEG_PLANS[seg_idx]
    jumped = set()
    used_flips = set()
    last_ax = -1
    stuck = 0
    t0 = time.time()
    await page.keyboard.down("ArrowRight")
    try:
        while time.time() - t0 < 40:
            s = await page.evaluate(READ_STATE)
            if s["state"] in ("segclear", "result"):
                return s
            if s["state"] == "dying":
                # 重生后重置局部触发器
                jumped.clear()
                used_flips.clear()
                stuck = 0
                await page.wait_for_timeout(120)
                continue
            if s["state"] != "playing":
                await page.wait_for_timeout(60)
                continue

            ax, bx = s["a"]["x"], s["b"]["x"]
            if abs(ax - last_ax) < 1.5:
                stuck += 1
            else:
                stuck = 0
            last_ax = ax

            # 翻转点
            flipped = False
            for fi, (x0, x1, target_g) in enumerate(plan.get("flips", [])):
                if fi in used_flips:
                    continue
                if x0 <= ax <= x1 and s["g"] != target_g:
                    await page.keyboard.press("KeyF")
                    used_flips.add(fi)
                    flipped = True
                    await page.wait_for_timeout(140)
                    break
            if flipped:
                continue

            # 遇到地刺起跳（正向重力）
            if s["g"] == 1:
                for st in plan.get("spikes", []):
                    if st in jumped:
                        continue
                    if 0 <= st * 18 - bx <= 48 and s["b"]["grounded"]:
                        await page.keyboard.press("Space")
                        await page.wait_for_timeout(115)
                        await page.keyboard.press("Space")
                        jumped.add(st)
                        break
                for jt in plan.get("jumps_at", []):
                    key = ("j", jt)
                    if key in jumped:
                        continue
                    if -8 <= jt * 18 - bx <= 36 and s["b"]["grounded"]:
                        await page.keyboard.press("Space")
                        await page.wait_for_timeout(115)
                        await page.keyboard.press("Space")
                        jumped.add(key)
                        break

            # 台阶防卡
            if stuck >= 7 and (s["a"]["grounded"] or s["b"]["grounded"]):
                await page.keyboard.press("Space")
                await page.wait_for_timeout(120)
                await page.keyboard.press("Space")
                stuck = 0

            await page.wait_for_timeout(24)
    finally:
        await page.keyboard.up("ArrowRight")
    return await page.evaluate(READ_STATE)


async def run():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()

    console_errors = []
    page_errors = []
    external_reqs = []
    pack_reqs = []

    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            ctx = await browser.new_context(
                viewport={"width": 390, "height": 844},
                has_touch=True,
                is_mobile=True,
                device_scale_factor=2,
            )
            page = await ctx.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            def on_req(r):
                u = r.url
                if not u.startswith(BASE_URL) and not u.startswith("data:"):
                    external_reqs.append(u)
                if "/assets/packs/" in u and u.endswith("manifest.json"):
                    pack_reqs.append(u.split("/assets/packs/")[1].split("/")[0])
            page.on("request", on_req)

            await page.goto(BASE_URL, wait_until="networkidle")
            await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
            await page.wait_for_timeout(200)

            # 1. 视口无溢出 + 版本标记 + 懒加载首屏仅 core & pack1
            ov = await page.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, ver: document.body.dataset.version })")
            print("[1] viewport & version:", ov)
            assert ov["sw"] <= ov["iw"] + 1, f"390x844 horizontal overflow: {ov}"
            assert ov["ver"] == "p1-20261214", f"unexpected version: {ov['ver']}"
            s0 = await page.evaluate(READ_STATE)
            print("[1] initial packs:", s0["loadedPacks"], "audio buffers:", s0["buffers"])
            assert set(s0["loadedPacks"]) == {"core", "pack1"}, f"lazy load failed on boot: {s0['loadedPacks']}"

            # 2. 点击开始 → 验证 15s 新手引导出现并随真实移动推进
            await page.click("#btn-start")
            await page.wait_for_function("() => window.__ur.state === 'playing'")
            guide0 = await page.locator("#guide-text").inner_text()
            assert "引导 1/3" in guide0, f"missing guide step 1: {guide0}"
            await page.keyboard.down("ArrowRight")
            await page.wait_for_timeout(350)
            await page.keyboard.up("ArrowRight")
            guide1 = await page.locator("#guide-text").inner_text()
            print("[2] guide progression:", guide0[:18], "->", guide1[:18])
            assert "引导 2/3" in guide1, f"guide did not advance: {guide1}"

            # 3. 暂停/继续、静音有效、切后台自动暂停
            await page.keyboard.press("KeyP")
            await page.wait_for_timeout(120)
            sp = await page.evaluate(READ_STATE)
            assert sp["state"] == "paused", f"pause failed: {sp['state']}"
            t_paused = sp["time"]
            await page.wait_for_timeout(220)
            sp2 = await page.evaluate(READ_STATE)
            assert abs(sp2["time"] - t_paused) < 0.001, "timer moved while paused!"
            await page.keyboard.press("KeyP")
            await page.wait_for_timeout(100)
            sr = await page.evaluate(READ_STATE)
            assert sr["state"] == "playing", "resume failed!"

            # 静音验证
            await page.click("#btn-mute")
            await page.wait_for_timeout(80)
            sm1 = await page.evaluate(READ_STATE)
            assert sm1["muted"] is True, "mute toggle failed"
            cnt_before = sm1["playCount"]
            await page.keyboard.press("Space")
            await page.wait_for_timeout(120)
            sm2 = await page.evaluate(READ_STATE)
            assert sm2["playCount"] == cnt_before, f"audio played while muted: {cnt_before} -> {sm2['playCount']}"
            await page.click("#btn-mute")
            await page.wait_for_timeout(80)
            await page.keyboard.press("Space")
            await page.wait_for_timeout(120)
            sm3 = await page.evaluate(READ_STATE)
            print("[3] pause/mute audio playCount:", cnt_before, "-> unmuted:", sm3["playCount"])
            assert sm3["muted"] is False and sm3["playCount"] > cnt_before, "unmuted audio did not play"

            # 切后台自动暂停
            await page.evaluate("() => window.dispatchEvent(new Event('blur'))")
            await page.wait_for_timeout(100)
            sb = await page.evaluate(READ_STATE)
            assert sb["state"] == "paused" and sb["pauseReason"] == "background", f"auto-pause failed: {sb}"
            await page.click("#btn-resume")
            await page.wait_for_timeout(100)
            print("[3] background auto-pause OK")

            # 重开从段 1 完整连打全部 8 段
            await page.keyboard.press("KeyR")
            await page.wait_for_timeout(120)

            for seg in range(1, 9):
                res = await play_segment(page, seg)
                print(f"[4] seg {seg}/8 -> state={res['state']} score={res['score']} best={res['best']} deaths={res['deaths']} relics={res['relics']} packs={res['loadedPacks']}")
                if seg < 8:
                    assert res["state"] == "segclear", f"Seg {seg} did not clear! state={res['state']} ax={res['a']['x']:.0f} bx={res['b']['x']:.0f} goal={res['goalX']}"
                    # 校验懒加载时机
                    if seg == 1:
                        assert "pack2" not in res["loadedPacks"], "pack2 loaded too early!"
                    if seg == 3:
                        assert "pack2" in res["loadedPacks"] and "pack3" not in res["loadedPacks"], f"unexpected packs at seg 3: {res['loadedPacks']}"
                    if seg == 5:
                        assert "pack3" in res["loadedPacks"] and "pack4" not in res["loadedPacks"], f"unexpected packs at seg 5: {res['loadedPacks']}"
                    if seg == 7:
                        assert "pack4" in res["loadedPacks"], f"pack4 missing at seg 7: {res['loadedPacks']}"
                    # 按真实按钮进入下一段
                    await page.click("#btn-next")
                    await page.wait_for_function(f"() => window.__ur.state === 'playing' && window.__ur.segmentIndex === {seg + 1}")
                    await page.wait_for_timeout(120)
                else:
                    assert res["state"] == "result" and res["lives"] > 0, f"Seg 8 did not win campaign! {res}"
                    assert set(res["loadedPacks"]) == {"core", "pack1", "pack2", "pack3", "pack4"}
                    final_score = res["score"]
                    final_best = res["best"]

            # 5. 刷新页面 & 重开后最高分持久
            await page.reload(wait_until="networkidle")
            await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
            s_reload = await page.evaluate(READ_STATE)
            print(f"[5] after reload: best={s_reload['best']} (expected {final_best})")
            assert s_reload["best"] == final_best and final_best >= final_score > 0, "bestScore did not persist across reload!"
            await page.click("#btn-start")
            await page.wait_for_function("() => window.__ur.state === 'playing'")
            s_restart = await page.evaluate(READ_STATE)
            assert s_restart["best"] == final_best and s_restart["score"] == 0, "restart score/best check failed!"

            assert not console_errors, f"console errors: {console_errors}"
            assert not page_errors, f"page errors: {page_errors}"
            assert not external_reqs, f"external requests: {external_reqs}"
            print(f"ALL P1 CHECKS PASSED! final_score={final_score} best={final_best} pack_order={pack_reqs}")
            await browser.close()
    finally:
        srv.shutdown()


if __name__ == "__main__":
    asyncio.run(run())
