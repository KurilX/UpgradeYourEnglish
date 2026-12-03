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


def article_count(page):
    return int(page.locator("#article-count").inner_text().strip())


def switch_to(page, article_id):
    page.click("#btn-library")
    page.wait_for_timeout(250)
    page.click(f'.lib-item[data-id="{article_id}"]')
    page.wait_for_timeout(350)


with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    page = b.new_context(viewport={"width": 1440, "height": 1000}).new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL)
    page.wait_for_load_state("networkidle")

    # 内置示例的覆盖率应该 100%
    for idx, aid in enumerate(["architecture-of-everyday-habits", "the-quiet-cost-of-noise"]):
        switch_to(page, aid)
        page.wait_for_timeout(300)
        txt = page.locator("#coverage-text").inner_text()
        check(f"{aid} 覆盖 100%", "100%" in txt, txt)
        print(f"   {aid}: {txt}")
        if idx == 0:
            page.screenshot(path=str(shots / "final-01-article.png"))

    # 点击覆盖 chip 确认没有缺失组
    page.click("#btn-coverage")
    page.wait_for_timeout(300)
    check("覆盖弹窗无缺失组", page.locator(".coverage-group").count() == 0)
    check("覆盖弹窗显示完整", "全部配有" in page.locator("#coverage-summary").inner_text())
    page.screenshot(path=str(shots / "final-02-coverage.png"))
    page.click("#coverage-close")

    # 词卡：之前缺释义的词现在有中文
    switch_to(page, "architecture-of-everyday-habits")
    page.wait_for_timeout(300)
    w = page.locator('.w[data-word="collapsed"]').first
    w.scroll_into_view_if_needed()
    w.click()
    page.wait_for_timeout(220)
    zh = page.locator("#wc-zh").inner_text()
    check("collapse 有中文", "崩溃" in zh or "瓦解" in zh, zh)
    page.screenshot(path=str(shots / "final-03-card.png"))
    page.keyboard.press("Escape")

    # 普通实词也有释义（原来没有的）
    for surface in ["January", "people", "routines", "delegated"]:
        el = page.locator(f'.w[data-word="{surface}"]').first
        el.scroll_into_view_if_needed()
        el.click()
        page.wait_for_timeout(180)
        ok = page.locator("#wc-zh").inner_text().strip() != ""
        check(f"{surface} 有中文", ok, page.locator("#wc-zh").inner_text())
        page.keyboard.press("Escape")
        page.wait_for_timeout(80)

    # 提示词 tab 内容仍然完整
    page.click("#btn-import")
    page.click('.tab[data-tab="prompt"]')
    page.wait_for_timeout(200)
    texts = page.locator(".prompt-detail .code-block").evaluate_all("els => els.map(e => e.textContent)")
    check("4 段提示词都有内容", all(len(t) > 200 for t in texts), [len(t) for t in texts])
    check("都包含全量规则", all("必须全量" in t for t in texts))
    check("模板两个都有内容",
          len(page.locator("#template-preview").text_content() or "") > 100 and
          len(page.locator("#collection-preview").text_content() or "") > 100)
    page.screenshot(path=str(shots / "final-04-prompts.png"))
    page.click("#import-close")

    check("无 JS 报错", not errs, errs[:3])
    b.close()

print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL -> {fails}")
sys.exit(0 if not fails else 1)
