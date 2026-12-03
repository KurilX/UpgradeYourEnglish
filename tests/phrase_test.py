"""词组（多词固定搭配）专项测试。"""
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
    "id": "phrase-test",
    "title": "Phrase Test Article",
    "paragraphs": [
        {
            "en": "Human beings depend on social media. It is hard to give up. In spite of this, people take place in discussion.",
            "zh": "人类依赖社交媒体。很难戒掉。尽管如此，人们参与讨论。",
            "words": [
                {"word": "human beings", "pos": "n.", "zh": "人类"},
                {"word": "social media", "pos": "n.", "zh": "社交媒体"},
                {"word": "give up", "pos": "v.", "zh": "放弃"},
                {"word": "in spite of", "pos": "phrase", "zh": "尽管"},
                {"word": "take place", "pos": "v.", "zh": "发生；举行"},
                {"word": "depend", "pos": "v.", "zh": "依赖", "forms": ["depends"]},
                {"word": "hard", "pos": "adj.", "zh": "困难的"},
                {"word": "people", "pos": "n.", "zh": "人们"},
                {"word": "discussion", "pos": "n.", "zh": "讨论"},
                {"word": "this", "pos": "pron.", "zh": "这个"},
            ],
        }
    ],
}

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    page = b.new_context(viewport={"width": 1440, "height": 1000}).new_page()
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

    check("导入成功", page.locator("#article-title").inner_text() == "Phrase Test Article",
          page.locator("#article-title").inner_text())

    # 词组是整体一个可点单元
    phrases = page.locator(".w-phrase")
    phrase_texts = phrases.all_inner_texts()
    print("   phrases:", phrase_texts)
    check("识别出 5 个词组", phrases.count() == 5, phrases.count())
    check("human beings 整体", "Human beings" in phrase_texts, phrase_texts)
    check("social media 整体", "social media" in phrase_texts, phrase_texts)
    check("give up 整体", "give up" in phrase_texts, phrase_texts)
    check("in spite of 整体", "In spite of" in phrase_texts, phrase_texts)
    check("take place 整体", "take place" in phrase_texts, phrase_texts)

    # 不应该出现拆开的 human / beings 单独可点
    check("human 不再单独成词", page.locator('.w[data-word="Human"]').count() == 0,
          page.locator('.w[data-word="Human"]').count())
    check("beings 不再单独成词", page.locator('.w[data-word="beings"]').count() == 0)

    # 点词组出卡
    hb = page.locator('.w[data-word="Human beings"]').first
    hb.click()
    page.wait_for_timeout(250)
    check("词组卡片弹出", page.locator("#wordcard").is_visible())
    check("卡片标题是词组", page.locator("#wc-word").inner_text() == "human beings",
          page.locator("#wc-word").inner_text())
    check("词组中文正确", "人类" in page.locator("#wc-zh").inner_text(), page.locator("#wc-zh").inner_text())
    check("词组标红生效", hb.get_attribute("data-lv") == "1")
    page.screenshot(path=str(shots / "phrase-01-card.png"))
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)

    # 上下文里带大小写不同也要能匹配（Human vs human）
    check("大小写不敏感匹配", page.locator('.w[data-key="human beings"]').count() == 1,
          page.locator('.w[data-key="human beings"]').count())

    # 词组进错题本
    page.click("#btn-book")
    page.wait_for_timeout(400)
    words_in_book = page.locator(".bi-word").all_inner_texts()
    check("词组进错题本", "human beings" in words_in_book, words_in_book)

    # 覆盖率：词组已收，不应再报 human/beings 缺失
    page.keyboard.press("Escape")
    page.wait_for_timeout(200)
    page.click("#btn-coverage")
    page.wait_for_timeout(300)
    missing = page.locator(".coverage-word").all_inner_texts()
    print("   coverage missing:", missing)
    check("human/beings 不算缺失", "human" not in missing and "beings" not in missing, missing)
    check("词组本身不算缺失", "human beings" not in missing, missing)
    page.screenshot(path=str(shots / "phrase-02-coverage.png"))
    page.click("#coverage-close")

    # 连字符词仍然按两半算（回归）
    page.click("#btn-import")
    page.wait_for_timeout(150)
    hyphen = {
        "id": "hyphen-test",
        "title": "Hyphen Test",
        "paragraphs": [{"en": "An open-plan office is low-level noise.",
                        "zh": "开放式办公室是低强度噪音。",
                        "words": [{"word": "open", "zh": "开放的"},
                                  {"word": "plan", "zh": "计划"},
                                  {"word": "office", "zh": "办公室"},
                                  {"word": "low", "zh": "低的"},
                                  {"word": "level", "zh": "水平"},
                                  {"word": "noise", "zh": "噪音"}]}],
    }
    page.fill("#import-text", json.dumps(hyphen, ensure_ascii=False))
    page.click("#btn-import-paste")
    page.wait_for_timeout(400)
    page.click("#import-close")
    page.wait_for_timeout(200)
    page.click("#btn-coverage")
    page.wait_for_timeout(300)
    missing2 = page.locator(".coverage-word").all_inner_texts()
    check("连字符词按两半判定（不误报）", len(missing2) == 0, missing2)
    page.click("#coverage-close")

    # 词组在正文中视觉上要能区分（下划线）
    page.click("#btn-library")
    page.wait_for_timeout(300)
    page.click('.lib-item[data-id="phrase-test"]')
    page.wait_for_timeout(400)
    deco = page.evaluate(
        "getComputedStyle(document.querySelector('.w-phrase')).textDecorationLine"
    )
    print("   phrase decoration:", deco)
    check("词组有下划线区分", "underline" in deco, deco)

    check("无 JS 报错", not errs, errs[:3])
    b.close()

print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL -> {fails}")
sys.exit(0 if not fails else 1)
