"""Capture the README screenshots from a real run of the app.

Usage (from the project root, after `npm run build` in frontend/):
    python e2e/screenshots.py

A script plays the app: it takes three tests, answering 55%, 65% and 75% of questions
correctly, then a daily challenge and a drill. Answer times are simulated with
Playwright's fake clock. The images are saved to docs/screenshots/.
"""

from __future__ import annotations

import random
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from helpers import ROOT, AnswerKey, Server, launch, session_state  # noqa: E402

OUT = ROOT / "docs" / "screenshots"
TYPICAL = {"Pattern": 40, "Spatial": 40, "Sequences": 30, "Verbal": 18, "Logic": 40, "Math": 50, "Memory": 10}
rng = random.Random(7)


def think(page, area: str) -> None:
    page.clock.fast_forward(int(TYPICAL[area] * rng.uniform(0.45, 1.5) * 1000))


def run_test(page, key, p_correct: float, shots: dict | None = None) -> None:
    page.click("#go")
    for _ in range(28):
        page.wait_for_selector("#mready, #qo .opt")
        st = session_state(page)
        info = key(st["metas"][st["idx"]])
        if page.locator("#mready").count():
            if shots is not None and "memory" not in shots:
                shots["memory"] = page.screenshot(path=OUT / "memory-question.png")
            page.click("#mready")
            page.wait_for_selector("#qo .opt")
        if shots is not None:
            if info["area"] == "Spatial" and page.locator("#qf .ref.wide").count() and "spatial" not in shots:
                shots["spatial"] = page.screenshot(path=OUT / "spatial-question.png")
            if info["area"] == "Pattern" and page.locator("#qf .mx").count() and "pattern" not in shots:
                shots["pattern"] = page.screenshot(path=OUT / "pattern-question.png")
        think(page, info["area"])
        j = info["a"] if rng.random() < p_correct else (info["a"] + 1) % info["n"]
        page.click(f'#qo .opt[data-j="{j}"]')
        page.click("#next")
    page.wait_for_selector("#done:not([hidden])")
    page.wait_for_timeout(300)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    key = AnswerKey()
    with tempfile.TemporaryDirectory() as tmp:
        server = Server(Path(tmp) / "shots.db")
        try:
            with sync_playwright() as p:
                browser = launch(p)
                ctx = browser.new_context(viewport={"width": 1280, "height": 820}, device_scale_factor=2)
                page = ctx.new_page()
                page.clock.install()
                page.goto(server.url)
                page.wait_for_selector("#go")
                page.wait_for_timeout(300)
                page.screenshot(path=OUT / "intro.png")

                shots: dict = {}
                for pc in (0.55, 0.65):
                    run_test(page, key, pc)
                    page.click("[data-go='intro']")
                # keep going until a pattern grid and a spatial figure have both been captured
                for _ in range(3):
                    run_test(page, key, 0.75, shots)
                    if {"pattern", "spatial", "memory"} <= shots.keys():
                        break
                    page.click("[data-go='intro']")
                page.evaluate("() => window.scrollTo(0, 0)")
                page.screenshot(path=OUT / "results.png")
                page.locator(".imp").scroll_into_view_if_needed()
                page.locator(".imp").screenshot(path=OUT / "coaching.png")
                page.locator("#paceb").screenshot(path=OUT / "pace.png")

                # daily challenge, then the practice hub
                page.click(".tab[data-go='practice']")
                page.click("#dygo")
                for _ in range(7):
                    page.wait_for_selector("#mready, #qo .opt")
                    if page.locator("#mready").count():
                        page.click("#mready")
                        page.wait_for_selector("#qo .opt")
                    st = session_state(page)
                    info = key(st["metas"][st["idx"]])
                    think(page, info["area"])
                    j = info["a"] if rng.random() < 0.8 else (info["a"] + 1) % info["n"]
                    page.click(f'#qo .opt[data-j="{j}"]')
                    page.click("#next")
                page.wait_for_selector("#pbox .dstart")
                page.click("#pbox [data-leave]")
                page.evaluate("() => window.scrollTo(0, 0)")
                page.screenshot(path=OUT / "practice.png")

                # a drill question answered with a hint
                page.click(".ct[data-cat='Spatial']")
                page.click("[data-drill]")
                page.wait_for_selector("#popts .opt, #pready")
                page.click("#phint")
                st = session_state(page)
                info = key(st["ses"]["metas"][st["ses"]["i"]])
                page.click(f'#popts .opt[data-j="{info["a"]}"]')
                page.wait_for_selector("#pbox .fb")
                page.evaluate("() => window.scrollTo(0, 0)")
                page.screenshot(path=OUT / "drill-hint.png")
                page.click("#pbox [data-leave]")

                # progress
                page.click(".tab[data-go='progress']")
                page.wait_for_selector("#htb tr")
                page.wait_for_timeout(300)
                page.screenshot(path=OUT / "progress.png")
                page.locator("#trend").scroll_into_view_if_needed()
                page.locator("#trend").locator("xpath=..").screenshot(path=OUT / "progress-trends.png")

                # dark theme
                page.click("#theme")
                page.click("#theme")
                page.locator("#htb [data-view]").first.click()
                page.wait_for_selector("#done:not([hidden])")
                page.evaluate("() => window.scrollTo(0, 0)")
                page.wait_for_timeout(300)
                page.screenshot(path=OUT / "results-dark.png")
                page.click("#theme")
                ctx.close()

                # phone
                ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
                page = ctx.new_page()
                page.clock.install()
                page.goto(server.url)
                page.click("#go")
                page.wait_for_selector("#mready, #qo .opt")
                page.wait_for_timeout(300)
                page.screenshot(path=OUT / "phone-question.png")
                ctx.close()
                browser.close()
        finally:
            server.stop()
            key.close()
    for f in sorted(OUT.glob("*.png")):
        print(f"{f.relative_to(ROOT)}  {f.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
