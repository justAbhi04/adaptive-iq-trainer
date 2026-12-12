"""End-to-end tests: the built frontend, served by the real backend, driven in Chromium."""

import time

from helpers import answer_drill_question, answer_test_question, session_state


def client_id(page) -> str:
    return page.evaluate("() => localStorage.getItem('iq-client-id')")


def wait_saved(server, cid, kind, n, timeout=10):
    end = time.time() + timeout
    while time.time() < end:
        got = [r for r in server.records(cid) if r["kind"] == kind]
        if len(got) >= n:
            return got
        time.sleep(0.2)
    raise AssertionError(f"expected {n} saved {kind} records")


def test_intro_loads_with_assets(page, server):
    page.goto(server.url)
    page.wait_for_selector("#go")
    assert page.title() == "Adaptive IQ Trainer"
    assert page.locator("#exm svg").count() == 9
    # self-hosted font loaded
    assert page.evaluate("() => document.fonts.check('800 16px Archivo')")
    page.click(".tab[data-go='progress']")
    page.wait_for_function("() => document.querySelector('#store').textContent.includes('server')")


def test_perfect_test_scores_high_and_is_saved(page, server, key):
    page.goto(server.url)
    page.click("#go")
    levels = []
    for _ in range(28):
        answer_test_question(page, key, True, before_answer=lambda st, info: levels.append(st["metas"][st["idx"]]["l"]))
    page.wait_for_selector("#done:not([hidden])")
    assert "28 of 28 correct" in page.text_content("#rsum")
    assert int(page.text_content("#riq")) >= 125
    assert page.locator("#rev .rv.ok").count() == 28
    assert levels.count(3) >= 14  # every right answer pushes the next question in that area up a level
    labels = page.locator("#rd text").all_text_contents()
    for axis in ["Pattern", "Spatial", "Sequences", "Verbal", "Logic", "Math", "Memory", "Speed"]:
        assert axis in labels
    saved = wait_saved(server, client_id(page), "test", 1)
    assert saved[0]["n"] == 28


def test_all_wrong_fills_the_mistake_deck(page, server, key):
    page.goto(server.url)
    page.click("#go")
    for _ in range(28):
        answer_test_question(page, key, False)
    page.wait_for_selector("#done:not([hidden])")
    assert int(page.text_content("#riq")) <= 80
    assert "28 missed questions went into your mistake deck" in page.text_content("#rdeck")
    assert len(wait_saved(server, client_id(page), "card", 28)) == 28
    assert page.locator("#paceb:not([hidden])").count() == 1


def test_daily_challenge_drill_and_hint(page, server, key):
    page.goto(server.url + "/#practice")
    page.click("#dygo")
    assert "Daily challenge" in page.text_content("#qmode")
    for _ in range(7):
        answer_test_question(page, key, True)
    page.wait_for_selector("#pbox:not([hidden]) .dstart")
    assert "7 of 7 right" in page.text_content("#pbox h2")
    page.click("#pbox [data-leave]")
    assert page.text_content("#dyn").startswith("1")
    assert page.text_content("#dygo") == "See today’s answers"

    page.click(".ct[data-cat='Memory']")
    page.click("[data-drill]")
    answer_drill_question(page, key, False, hint=True)
    assert page.locator("#pbox .hintbox").count() == 1
    assert "Not quite" in page.text_content("#pbox .fb")
    page.click("#pnext")
    for _ in range(5):
        answer_drill_question(page, key, True)
        page.click("#pnext")
    page.wait_for_selector("#pbox h2:has-text('5 of 6 correct')")
    assert "1 missed question went into your mistake deck" in page.text_content("#pbox")
    wait_saved(server, client_id(page), "drill", 1)
    wait_saved(server, client_id(page), "daily", 1)


def test_reload_keeps_an_unfinished_test(page, server, key):
    page.goto(server.url)
    page.click("#go")
    for _ in range(3):
        answer_test_question(page, key, True)
    page.wait_for_selector("#qo .opt, #mready")
    page.reload()
    page.wait_for_selector("#test:not([hidden])")
    assert page.text_content("#qn") == "4"
    assert session_state(page)["mode"] == "test"


def test_keyboard_answers(page, server):
    page.goto(server.url)
    page.click("#go")
    page.wait_for_selector("#qo .opt, #mready")
    if page.locator("#mready").count():
        page.click("#mready")
    page.keyboard.press("1")
    assert page.locator("#qo .opt.on").count() == 1
    page.keyboard.press("Enter")
    page.wait_for_function("() => document.querySelector('#qn').textContent === '2'")


def test_progress_delete_and_undo(page, server):
    page.goto(server.url)
    page.wait_for_selector("#go")
    cid = client_id(page)
    for i in range(3):
        server.put(cid, {"id": f"t{i}", "kind": "test", "at": 1_700_000_000_000 + i * 86_400_000, "ans": [0] * 28,
                         "n": 10 + i, "of": 28, "iq": 95 + i * 5, "used": 900, "cats": {}})
    page.goto(server.url + "/#progress")
    page.reload()
    page.wait_for_selector("#htb tr")
    assert page.locator("#htb tr").count() == 3
    boxes = page.locator("#htb input[data-sel]")
    boxes.nth(0).check()
    boxes.nth(1).check()
    assert page.text_content("#selc") == "2 selected"
    page.click("#seldel")
    assert page.locator("#htb tr").count() == 1
    assert "Deleted 2 tests" in page.text_content("#tmsg")
    page.click("#undo")
    assert page.locator("#htb tr").count() == 3
    page.locator("#htb [data-del]").first.click()
    end = time.time() + 10
    while time.time() < end and len(server.records(cid)) != 2:
        time.sleep(0.2)
    assert len(server.records(cid)) == 2
    assert page.locator("#ss circle").count() == 2  # score chart redrawn


def test_theme_toggle(page, server):
    page.goto(server.url)
    page.click("#theme")
    assert page.evaluate("() => document.documentElement.dataset.theme") == "light"
    page.click("#theme")
    assert page.evaluate("() => document.documentElement.dataset.theme") == "dark"
    bg = page.evaluate("() => getComputedStyle(document.body).backgroundColor")
    assert bg == "rgb(17, 19, 24)"
    page.reload()
    assert page.evaluate("() => document.documentElement.dataset.theme") == "dark"


def test_phone_layout_has_no_sideways_scroll(browser, server, key):
    ctx = browser.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto(server.url)
    page.click("#go")
    for _ in range(28):
        assert page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1")
        answer_test_question(page, key, True)
    page.wait_for_selector("#done:not([hidden])")
    assert page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1")
    for tab in ["practice", "progress"]:
        page.click(f".tab[data-go='{tab}']")
        assert page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()


def test_static_hosting_falls_back_to_browser_storage(page, static_server, key):
    page.goto(static_server.url + "/index.html#practice")
    page.click(".ct[data-cat='Logic']")
    page.click("[data-drill]")
    for _ in range(6):
        answer_drill_question(page, key, True)
        page.click("#pnext")
    page.wait_for_selector("#pbox h2:has-text('6 of 6 correct')")
    page.click(".tab[data-go='progress']")
    assert "this browser only" in page.text_content("#store")
    page.reload()
    page.wait_for_selector("#dtb tr", state="attached")
    assert "Drill · Logic" in page.text_content("#dtb")
    # Without a backend, the one-time check for /api/health gets a 404, which Chrome logs.
    # That is expected here (the GitHub Pages build skips the check with VITE_STORAGE=local).
    page.errors[:] = [e for e in page.errors if "404" not in e]
