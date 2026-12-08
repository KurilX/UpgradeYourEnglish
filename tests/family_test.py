"""同词根派生词（family）专项测试。"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
root = Path(r"D:\Program Files\Projects\personal\English-CET6")
shots = root / "tests" / "_shots"
shots.mkdir(parents=True, exist_ok=True)
URL = (root / "index.html").as_uri()
fails = []


def check(name, cond, extra=""):
    print(("PASS  " if cond else "FAIL  ") + name + (("  -> " + str(extra)) if extra not in ("", None) and not cond else ""))
    if not cond:
        fails.append(name)


ARTICLE = {
    "id": "family-test",
    "title": "Family Test Article",
    "paragraphs": [
        {
            "en": "The decision was decisive and accurately made.",
            "zh": "这个决定是决定性的且准确做出的。",
            "words": [
                {
                    "word": "decide",
                    "pos": "v.",
                    "zh": "决定",
                    "forms": ["decision", "decisive", "decisively", "undecided"],
                    "family": [
                        {"word": "decision", "pos": "n.", "zh": "决定；决心"},
                        {"word": "decisive", "pos": "adj.", "zh": "决定性的；果断的"},
                        {"word": "decisively", "pos": "adv.", "zh": "果断地"},
                        {"word": "undecided", "pos": "adj.", "zh": "未决定的", "phonetic": "/ˌʌndɪˈsaɪdɪd/"},
                    ],
                },
                {"word": "accurate", "pos": "adj.", "zh": "准确的", "forms": ["accurately", "inaccurate"],
                 "family": [
                     {"word": "accurately", "pos": "adv.", "zh": "准确地"},
                     {"word": "inaccurate", "pos": "adj.", "zh": "不准确的"},
                 ]},
                {"word": "make", "pos": "v.", "zh": "做；制造", "forms": ["made"],
                 "family": [{"word": "maker", "pos": "n.", "zh": "制造者"}]},
            ],
        }
    ],
}

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    page = b.new_context(viewport={"width": 1440, "height": 900}).new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL)
    page.wait_for_load_state("networkidle")

    page.click("#btn-import")
    page.wait_for_timeout(200)
    page.fill("#import-text", json.dumps(ARTICLE, ensure_ascii=False))
    page.click("#btn-import-paste")
    page.wait_for_timeout(400)
    page.click("#import-close")
    page.wait_for_timeout(200)

    check("导入成功", page.locator("#article-title").inner_text() == "Family Test Article")

    # ---------- 点 decide 出卡，看派生词 ----------
    el = page.locator('.w[data-key="decide"]').first
    el.scroll_into_view_if_needed()
    el.click()
    page.wait_for_timeout(300)

    fam = page.locator("#wc-family")
    check("派生词区块可见", fam.is_visible())
    check("派生词标签", "同词根派生" in fam.locator(".wc-family-label").inner_text())

    rows = fam.locator(".wc-family-row")
    check("派生词 4 条", rows.count() == 4, rows.count())
    words = fam.locator(".wc-family-word").all_inner_texts()
    check("派生词含 decision", "decision" in words, words)
    check("派生词含 decisive", "decisive" in words, words)
    check("派生词含 undecided", "undecided" in words, words)

    # 词性显示
    pos_texts = fam.locator(".wc-family-pos").all_inner_texts()
    check("词性正确", "n." in pos_texts[0] and "adj." in pos_texts[1], pos_texts)

    # 中文显示
    zh_texts = fam.locator(".wc-family-zh").all_inner_texts()
    check("中文正确", "决定" in zh_texts[0], zh_texts[0])

    # 音标显示
    ph = fam.locator(".wc-family-phon")
    check("音标可选显示", ph.count() >= 1, ph.count())
    check("undecided 有音标", "/ˌʌndɪˈsaɪdɪd/" in ph.first.inner_text(), ph.first.inner_text())

    page.screenshot(path=str(shots / "family-01-card.png"))
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)

    # ---------- 没有 family 的词不显示派生词区块 ----------
    el2 = page.locator('.w[data-key="make"]').first
    el2.scroll_into_view_if_needed()
    el2.click()
    page.wait_for_timeout(300)
    fam2 = page.locator("#wc-family")
    check("make 有 family（1 条）", fam2.is_visible() and fam2.locator(".wc-family-row").count() == 1)
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)

    # ---------- 导入不带 family 的词，区块应隐藏 ----------
    no_fam = {
        "id": "family-none",
        "title": "No Family",
        "paragraphs": [{"en": "Simple word here.", "zh": "简单词在这里。",
                         "words": [{"word": "simple", "pos": "adj.", "zh": "简单的"}]}],
    }
    page.click("#btn-import")
    page.fill("#import-text", json.dumps(no_fam, ensure_ascii=False))
    page.click("#btn-import-paste")
    page.wait_for_timeout(400)
    page.click("#import-close")
    page.wait_for_timeout(200)

    el3 = page.locator('.w[data-key="simple"]').first
    el3.scroll_into_view_if_needed()
    el3.click()
    page.wait_for_timeout(300)
    check("无 family 时区块隐藏", page.locator("#wc-family").is_hidden())
    page.keyboard.press("Escape")

    # ---------- family 缺 zh 也能显示（占位） ----------
    partial = {
        "id": "family-partial",
        "title": "Partial Family",
        "paragraphs": [{"en": "Test word.", "zh": "测试词。",
                         "words": [{"word": "test", "pos": "n.", "zh": "测试",
                                    "family": [{"word": "tester"}, {"word": "testing", "pos": "n.", "zh": "测试（活动）"}]}]}],
    }
    page.click("#btn-import")
    page.fill("#import-text", json.dumps(partial, ensure_ascii=False))
    page.click("#btn-import-paste")
    page.wait_for_timeout(400)
    page.click("#import-close")
    page.wait_for_timeout(200)

    el4 = page.locator('.w[data-key="test"]').first
    el4.scroll_into_view_if_needed()
    el4.click()
    page.wait_for_timeout(300)
    fam4 = page.locator("#wc-family")
    check("部分 family 仍显示", fam4.is_visible() and fam4.locator(".wc-family-row").count() == 2)
    zh4 = fam4.locator(".wc-family-zh").first.inner_text()
    check("缺 zh 显示占位", "暂无释义" in zh4, zh4)
    page.screenshot(path=str(shots / "family-02-partial.png"))
    page.keyboard.press("Escape")

    check("无 JS 报错", not errs, errs[:3])
    b.close()

print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL -> {fails}")
sys.exit(0 if not fails else 1)
