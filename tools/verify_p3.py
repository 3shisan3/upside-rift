"""P3 全量验收与宣传截图脚本（支持本地与线上 GitHub Pages 双端真实实玩回归）：
- 禁止修改游戏状态或跳关，全部采用真实键盘/触屏按键与界面点击操作。
- 校验项：
  1. LICENSES.md 100% 覆盖 assets/ 下所有非 manifest 文件
  2. 版本号 v1.0.0 在入口 HTML、运行时状态、标题/暂停/结算界面全一致可见
  3. 桌面端 (1280x800)：真实键盘连打全部 8 段回廊（校验 4 包懒加载、分段评级与得分明细、8 段终章回顾、刷新持久、失败原因诊断与重玩）
  4. 移动端竖屏 (390x844) 与横屏 (844x390)：纯触屏按键真实打通整段并换段，校验标题/对局/结算无横向与纵向溢出
  5. 0 console error / 0 pageerror / 0 外链 CDN 请求
"""
import argparse
import asyncio
import functools
import http.server
import json
import threading
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

ROOT = Path(r"E:\WorkSpace\games\upside-rift")
EXPECTED_VERSION = "v1.0.0"
PORT = 8425

READ_STATE = """() => {
  const g = window.__ur;
  if (!g) return null;
  return {
    version: g.version,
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
    muted: g.audio.muted,
    guideEnabled: g.guideEnabled,
    pauseReason: g.pauseReason,
    loadedPacks: g.loadedPacks,
    goalX: g.level ? g.level.goalX : 0,
    entities: g.dynamicEntityCount,
    a: g.chars[0] ? { x: g.chars[0].x, y: g.chars[0].y, grounded: g.chars[0].grounded } : null,
    b: g.chars[1] ? { x: g.chars[1].x, y: g.chars[1].y, grounded: g.chars[1].grounded } : null,
  };
}"""

# 每段纯键盘输入时机策略（全靠真实键盘按键执行，不修改状态）
SEG_PLANS = {
    1: {
        "spikes": [16, 27, 58, 74],
        "flips": [(34 * 18, 39 * 18, -1), (51 * 18, 56 * 18, 1)],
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
        "flips": [(72 * 18, 78 * 18, -1), (95 * 18, 100 * 18, 1)],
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
    assert not missing, f"Assets missing in LICENSES.md: {missing}"
    return {"checked_files": total, "missing": len(missing)}


def is_allowed_request(req_url, base_origin):
    if req_url.startswith("data:") or req_url.startswith("blob:"):
        return True
    p = urlparse(req_url)
    return f"{p.scheme}://{p.netloc}" == base_origin


async def check_overflow(page, label):
    ov = await page.evaluate("""() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      sh: document.documentElement.scrollHeight,
      ih: window.innerHeight,
    })""")
    assert ov["sw"] <= ov["iw"] + 1, f"{label} horizontal overflow: {ov}"
    assert ov["sh"] <= ov["ih"] + 1, f"{label} vertical overflow: {ov}"
    return ov


async def play_segment_keyboard(page, seg_idx, shot_cb=None):
    plan = SEG_PLANS[seg_idx]
    jumped = set()
    used_flips = set()
    shot_done = False
    last_ax = -1
    stuck = 0
    t0 = time.time()
    await page.keyboard.down("ArrowRight")
    try:
        while time.time() - t0 < 45:
            s = await page.evaluate(READ_STATE)
            if s["state"] in ("segclear", "result"):
                return s
            if s["state"] == "dying":
                jumped.clear()
                used_flips.clear()
                stuck = 0
                await page.wait_for_timeout(120)
                continue
            if s["state"] != "playing":
                await page.wait_for_timeout(60)
                continue

            ax, bx = s["a"]["x"], s["b"]["x"]
            stuck = stuck + 1 if abs(ax - last_ax) < 1.5 else 0
            last_ax = ax

            if shot_cb and not shot_done:
                if await shot_cb(s):
                    shot_done = True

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

            if s["g"] == 1:
                for st in plan.get("spikes", []):
                    if st not in jumped and 0 <= st * 18 - bx <= 48 and s["b"]["grounded"]:
                        await page.keyboard.press("Space")
                        await page.wait_for_timeout(115)
                        await page.keyboard.press("Space")
                        jumped.add(st)
                        break
                for jt in plan.get("jumps_at", []):
                    key = ("j", jt)
                    if key not in jumped and -8 <= jt * 18 - bx <= 36 and s["b"]["grounded"]:
                        await page.keyboard.press("Space")
                        await page.wait_for_timeout(115)
                        await page.keyboard.press("Space")
                        jumped.add(key)
                        break

            if stuck >= 7 and (s["a"]["grounded"] or s["b"]["grounded"]):
                await page.keyboard.press("Space")
                await page.wait_for_timeout(120)
                await page.keyboard.press("Space")
                stuck = 0

            await page.wait_for_timeout(24)
    finally:
        await page.keyboard.up("ArrowRight")
    return await page.evaluate(READ_STATE)


async def play_seg1_touch(page, shot_cb=None):
    right_btn = page.locator('[data-act="right"]')
    jump_btn = page.locator('[data-act="jump"]')
    flip_btn = page.locator('[data-act="flip"]')

    await right_btn.dispatch_event("pointerdown", {"pointerId": 1})
    jumped = set()
    flip1, flip2 = False, False
    shot_done = False
    last_ax, stuck = -1, 0
    t0 = time.time()
    try:
        while time.time() - t0 < 40:
            s = await page.evaluate(READ_STATE)
            if s["state"] == "segclear":
                return s
            if s["state"] == "dying":
                jumped.clear()
                flip1 = flip2 = False
                stuck = 0
                await page.wait_for_timeout(120)
                continue
            if s["state"] != "playing":
                await page.wait_for_timeout(60)
                continue

            ax, bx = s["a"]["x"], s["b"]["x"]
            stuck = stuck + 1 if abs(ax - last_ax) < 1.5 else 0
            last_ax = ax

            if shot_cb and not shot_done:
                if await shot_cb(s):
                    shot_done = True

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


async def verify_desktop(browser, url, base_origin, capture_shots):
    ctx = await browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
    page = await ctx.new_page()
    console_errors, page_errors, ext_reqs = [], [], []
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("request", lambda r: ext_reqs.append(r.url) if not is_allowed_request(r.url, base_origin) else None)

    await page.goto(url, wait_until="networkidle")
    await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
    await page.wait_for_timeout(200)

    # 校验版本在 HTML meta、data-version、标题可见徽标与运行时状态一致
    ver_check = await page.evaluate("""() => ({
      meta: document.querySelector('meta[name="upside-rift-version"]')?.content || '',
      body: document.body.dataset.version || '',
      badge: document.getElementById('ver-badge')?.textContent?.trim() || '',
      runtime: window.__ur?.version || '',
    })""")
    print("[desktop] version check:", ver_check)
    for k, v in ver_check.items():
        assert v == EXPECTED_VERSION, f"version mismatch on {k}: {v} != {EXPECTED_VERSION}"
    await check_overflow(page, "desktop_title")

    # 开始并连续真实键盘打通全部 8 段
    await page.click("#btn-start")
    await page.wait_for_function("() => window.__ur.state === 'playing'")

    # 检验暂停界面版本显示 + 恢复
    await page.keyboard.press("KeyP")
    await page.wait_for_timeout(120)
    pause_ver = (await page.locator("#pause-ver").inner_text()).strip()
    assert pause_ver == EXPECTED_VERSION, f"pause version mismatch: {pause_ver}"
    await page.click("#btn-resume")
    await page.wait_for_timeout(100)

    docs_dir = ROOT / "docs"
    if capture_shots:
        docs_dir.mkdir(exist_ok=True)

    seg_summaries = []
    for seg in range(1, 9):
        shot_cb = None
        if capture_shots and seg == 7:
            async def cap_seg7(s):
                if s["a"]["x"] >= 46 * 18:
                    # 裁切到核心画布 + 顶部 HUD，用于无黑边的高清宣传图
                    cv_box = await page.locator("#cv").bounding_box()
                    if cv_box:
                        clip = {
                            "x": max(0, cv_box["x"] - 12),
                            "y": 0,
                            "width": min(1280 - max(0, cv_box["x"] - 12), cv_box["width"] + 24),
                            "height": min(800, cv_box["y"] + cv_box["height"] + 12),
                        }
                        await page.screenshot(path=str(docs_dir / "shot-sanctum-mechanics.png"), clip=clip)
                    else:
                        await page.screenshot(path=str(docs_dir / "shot-sanctum-mechanics.png"))
                    print("[shot] captured docs/shot-sanctum-mechanics.png")
                    return True
                return False
            shot_cb = cap_seg7

        res = await play_segment_keyboard(page, seg, shot_cb=shot_cb)
        seg_summaries.append({
            "seg": seg,
            "state": res["state"],
            "score": res["score"],
            "deaths": res["deaths"],
            "relics": res["relics"],
            "packs": res["loadedPacks"],
        })
        print(f"[desktop] seg {seg}/8 -> state={res['state']} score={res['score']} deaths={res['deaths']} relics={res['relics']} packs={res['loadedPacks']}")

        if seg < 8:
            assert res["state"] == "segclear", f"desktop seg {seg} did not clear: {res}"
            # 验证分段结算可见评级、得分明细和版本号
            rank_txt = (await page.locator("#result-rank-val").inner_text()).strip()
            res_ver = (await page.locator("#result-ver").inner_text()).strip()
            bk_cnt = await page.locator("#result-breakdown .bk-chip").count()
            assert rank_txt in ("S", "A", "B", "C"), f"bad seg rank: {rank_txt}"
            assert res_ver == EXPECTED_VERSION, f"result version mismatch: {res_ver}"
            assert bk_cnt >= 2, f"missing score breakdown chips: {bk_cnt}"
            await page.click("#btn-next")
            await page.wait_for_function(f"() => window.__ur.state === 'playing' && window.__ur.segmentIndex === {seg + 1}")
            await page.wait_for_timeout(100)
        else:
            assert res["state"] == "result" and res["lives"] > 0, f"desktop seg 8 did not finish campaign: {res}"
            assert set(res["loadedPacks"]) == {"core", "pack1", "pack2", "pack3", "pack4"}
            recap_cells = await page.locator("#result-recap .recap-cell").count()
            assert recap_cells == 8, f"expected 8 campaign recap cells, got {recap_cells}"
            final_score = res["score"]
            final_best = res["best"]
            if capture_shots:
                await page.wait_for_timeout(150)
                card_box = await page.locator("#overlay-result .card").bounding_box()
                if card_box:
                    clip = {
                        "x": max(0, card_box["x"] - 36),
                        "y": max(0, card_box["y"] - 36),
                        "width": min(1280 - max(0, card_box["x"] - 36), card_box["width"] + 72),
                        "height": min(800 - max(0, card_box["y"] - 36), card_box["height"] + 72),
                    }
                    await page.screenshot(path=str(docs_dir / "shot-campaign-recap.png"), clip=clip)
                else:
                    await page.screenshot(path=str(docs_dir / "shot-campaign-recap.png"))
                print("[shot] captured docs/shot-campaign-recap.png")

    # 刷新并确认标题选段持久化显示最佳评级角标
    await page.reload(wait_until="networkidle")
    await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
    rank_badges = await page.locator("#seg-picker .seg-rank").count()
    assert rank_badges == 8, f"expected 8 persisted segment rank badges on title, got {rank_badges}"
    s_reload = await page.evaluate(READ_STATE)
    assert s_reload["best"] == final_best >= final_score > 0

    # 真实触发一次体力耗尽失败，验证失败原因诊断与一键重来本段
    await page.click("#btn-start")
    await page.wait_for_function("() => window.__ur.state === 'playing'")
    await page.keyboard.down("ArrowRight")
    t_fail = time.time()
    try:
        while time.time() - t_fail < 25:
            sf = await page.evaluate(READ_STATE)
            if sf["state"] == "result" and sf["lives"] == 0:
                break
            await page.wait_for_timeout(80)
    finally:
        await page.keyboard.up("ArrowRight")
    sf = await page.evaluate(READ_STATE)
    assert sf["state"] == "result" and sf["lives"] == 0, f"fail flow did not reach 0 lives: {sf}"
    assert await page.locator("#result-coach").is_visible(), "failure coaching box not visible!"
    coach_cause = (await page.locator("#coach-cause").inner_text()).strip()
    print("[desktop] fail diagnosis verified:", coach_cause)
    await page.click("#btn-retry")
    await page.wait_for_function("() => window.__ur.state === 'playing' && window.__ur.lives === 3")

    assert not console_errors, f"desktop console errors: {console_errors}"
    assert not page_errors, f"desktop page errors: {page_errors}"
    assert not ext_reqs, f"desktop external requests: {ext_reqs}"
    await ctx.close()
    return {
        "viewport": "1280x800",
        "version": ver_check,
        "segments_cleared": 8,
        "final_score": final_score,
        "final_best": final_best,
        "rank_badges_persisted": rank_badges,
        "fail_diagnosis": coach_cause,
        "console_errors": len(console_errors),
        "page_errors": len(page_errors),
        "external_requests": len(ext_reqs),
    }


async def verify_mobile(browser, url, base_origin, viewport, label, capture_shot_path=None):
    ctx = await browser.new_context(
        viewport=viewport,
        has_touch=True,
        is_mobile=True,
        device_scale_factor=2,
    )
    page = await ctx.new_page()
    console_errors, page_errors, ext_reqs = [], [], []
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("request", lambda r: ext_reqs.append(r.url) if not is_allowed_request(r.url, base_origin) else None)

    await page.goto(url, wait_until="networkidle")
    await page.wait_for_function("() => window.__ur && window.__ur.state === 'title'")
    await page.wait_for_timeout(180)

    ov_title = await check_overflow(page, f"{label}_title")
    ver = await page.evaluate("() => ({ body: document.body.dataset.version, badge: document.getElementById('ver-badge')?.textContent?.trim(), runtime: window.__ur.version })")
    assert ver["body"] == EXPECTED_VERSION and ver["badge"] == EXPECTED_VERSION and ver["runtime"] == EXPECTED_VERSION, f"{label} version mismatch: {ver}"

    await page.click("#btn-start")
    await page.wait_for_function("() => window.__ur.state === 'playing'")
    ov_play = await check_overflow(page, f"{label}_play")

    shot_cb = None
    if capture_shot_path:
        async def cap_mobile(s):
            if s["g"] == -1 and s["a"]["x"] >= 41 * 18:
                await page.screenshot(path=str(capture_shot_path))
                print(f"[shot] captured {capture_shot_path}")
                return True
            return False
        shot_cb = cap_mobile

    res = await play_seg1_touch(page, shot_cb=shot_cb)
    print(f"[{label}] pure-touch seg1 clear: state={res['state']} score={res['score']} deaths={res['deaths']} relics={res['relics']}")
    assert res["state"] == "segclear", f"{label} touch run did not clear seg1: {res}"
    ov_result = await check_overflow(page, f"{label}_result")

    rank_txt = (await page.locator("#result-rank-val").inner_text()).strip()
    assert rank_txt in ("S", "A", "B", "C")
    await page.click("#btn-next")
    await page.wait_for_function("() => window.__ur.state === 'playing' && window.__ur.segmentIndex === 2")

    assert not console_errors, f"{label} console errors: {console_errors}"
    assert not page_errors, f"{label} page errors: {page_errors}"
    assert not ext_reqs, f"{label} external requests: {ext_reqs}"
    await ctx.close()
    return {
        "label": label,
        "viewport": f"{viewport['width']}x{viewport['height']}",
        "version": ver["runtime"],
        "seg1_cleared_touch": True,
        "advanced_to_seg2": True,
        "score": res["score"],
        "deaths": res["deaths"],
        "rank": rank_txt,
        "overflow": {"title": ov_title, "play": ov_play, "result": ov_result},
        "console_errors": len(console_errors),
        "page_errors": len(page_errors),
        "external_requests": len(ext_reqs),
    }


async def run_all(args):
    lic_res = check_licenses()
    print("[licenses]", lic_res)

    srv = None
    if args.url:
        target_url = args.url
    else:
        handler = functools.partial(QuietHandler, directory=str(ROOT))
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        target_url = f"http://127.0.0.1:{PORT}/"

    p = urlparse(target_url)
    base_origin = f"{p.scheme}://{p.netloc}"

    try:
        async with async_playwright() as pw:
            browser = await pw.chromium.launch(headless=True)
            desktop = await verify_desktop(browser, target_url, base_origin, args.capture_shots)
            mob_shot = (ROOT / "docs" / "shot-gameplay-flip.png") if args.capture_shots else None
            portrait = await verify_mobile(browser, target_url, base_origin, {"width": 390, "height": 844}, "mobile_portrait", mob_shot)
            landscape = await verify_mobile(browser, target_url, base_origin, {"width": 844, "height": 390}, "mobile_landscape")
            await browser.close()

        tz = timezone(timedelta(hours=8))
        report = {
            "checked_at": datetime.now(tz).isoformat(timespec="seconds"),
            "mode": "online" if args.url else "local",
            "url": target_url,
            "expected_version": EXPECTED_VERSION,
            "licenses": lic_res,
            "desktop": desktop,
            "mobile_portrait": portrait,
            "mobile_landscape": landscape,
        }
        if args.out:
            Path(args.out).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"[report] saved to {args.out}")
        print("ALL P3 CHECKS PASSED!")
    finally:
        if srv:
            srv.shutdown()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="", help="Target URL (default: local HTTP server)")
    parser.add_argument("--capture-shots", action="store_true", help="Capture promotional screenshots into docs/")
    parser.add_argument("--out", default="", help="Write JSON verification evidence report to path")
    args = parser.parse_args()
    asyncio.run(run_all(args))


if __name__ == "__main__":
    main()
