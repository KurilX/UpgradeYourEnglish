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

    # 覆盖 chip 显示
    chip = page.locator("#btn-coverage")
    check("覆盖 chip 可见", chip.is_visible())
    txt = page.locator("#coverage-text").inner_text()
    check("覆盖 chip 有百分比", "%" in txt, txt)
    print("   coverage:", txt)

    # 打开覆盖弹窗
    chip.click()
    page.wait_for_timeout(300)
    check("覆盖弹窗打开", page.locator("#coverage-dialog").is_visible())
    summary = page.locator("#coverage-summary").inner_text()
    check("弹窗说明缺失数", "没有中文释义" in summary or "全部配有" in summary, summary)
    groups = page.locator(".coverage-group").count()
    print("   groups:", groups, "| summary:", summary[:80])
    page.screenshot(path=str(shots / "cov-01.png"))
    page.click("#coverage-close")

    # 批量导入
    single = {
        "schema": "cet6-reader/article@1",
        "id": "batch-a",
        "title": "Batch Article A",
        "paragraphs": [{"en": "Students must practice deliberately.", "zh": "学生必须刻意练习。",
                        "words": [{"word": "deliberately", "zh": "刻意地", "pos": "adv."}]}],
    }
    single2 = {
        "id": "batch-b",
        "title": "Batch Article B",
        "paragraphs": [{"en": "Careful observation precedes insight.", "zh": "细致的观察先于洞见。",
                        "words": [{"word": "observation", "zh": "观察", "pos": "n."}]}],
    }
    collection = {"schema": "cet6-reader/collection@1", "articles": [single, single2]}

    page.click("#btn-import")
    page.wait_for_timeout(200)
    page.fill("#import-text", json.dumps(collection, ensure_ascii=False))
    page.click("#btn-validate-paste")
    page.wait_for_timeout(300)
    status = page.locator("#import-status").inner_text()
    check("校验模式有表格", page.locator(".cover-table").count() == 1)
    check("校验模式不写入", article_count(page) == 2, article_count(page))
    print("   validate:", status[:110].replace("\n", " "))

    page.click("#btn-import-paste")
    page.wait_for_timeout(400)
    check("合集导入 2 篇", article_count(page) == 4, article_count(page))
    status = page.locator("#import-status").inner_text()
    check("导入状态提示新增 2 篇", "新增 2 篇" in status, status[:80])
    check("覆盖率不足有警告", "词表没铺满" in status, status[:120])
    page.screenshot(path=str(shots / "cov-02-import.png"))

    # 重复 id 应覆盖而不是新增
    changed = dict(single)
    changed["title"] = "Batch Article A (v2)"
    page.fill("#import-text", json.dumps({"articles": [changed]}, ensure_ascii=False))
    page.click("#btn-import-paste")
    page.wait_for_timeout(350)
    check("同 id 覆盖不新增", article_count(page) == 4, article_count(page))
    check("覆盖后标题更新", "v2" in page.locator("#current-article-title").inner_text())

    # 坏篇不影响好篇
    broken_batch = {"articles": [{"title": "Bad One", "paragraphs": []}, {
        "id": "batch-c", "title": "Batch Article C",
        "paragraphs": [{"en": "Resilience grows through difficulty.", "zh": "韧性在困难中生长。",
                        "words": [{"word": "resilience", "zh": "韧性"}]}]}]}
    page.fill("#import-text", json.dumps(broken_batch, ensure_ascii=False))
    page.click("#btn-import-paste")
    page.wait_for_timeout(400)
    status = page.locator("#import-status").inner_text()
    check("部分失败仍导入其余", "新增 1 篇" in status and "1 篇失败" in status, status[:120])
    check("文章数变 5", article_count(page) == 5, article_count(page))
    page.click("#import-close")

    # 缺中文释义在词卡里应提示可补
    switch_to(page, "batch-a")
    page.wait_for_timeout(300)
    w = page.locator('.w[data-key="students"]').first
    w.click()
    page.wait_for_timeout(200)
    check("缺释义词提示补全", page.locator("#wc-missing").is_visible())
    page.keyboard.press("Escape")

    # 补词后覆盖率提升
    cov_before = page.locator("#coverage-text").inner_text()
    page.locator("#btn-coverage").click()
    page.wait_for_timeout(250)
    if page.locator("#btn-copy-missing").is_visible():
        page.click("#btn-copy-missing")
        page.wait_for_timeout(200)
    page.click("#coverage-close")
    print("   coverage before:", cov_before)

    # 提示词 tab 四张卡
    page.click("#btn-import")
    page.click('.tab[data-tab="prompt"]')
    page.wait_for_timeout(200)
    check("四张提示词卡", page.locator(".prompt-card").count() == 4, page.locator(".prompt-card").count())
    collection_len = len(page.locator("#collection-preview").text_content() or "")
    check("合集模板有内容", collection_len > 100, collection_len)
    detail_texts = page.locator(".prompt-detail .code-block").evaluate_all("els => els.map(e => e.textContent)")
    check("提示词含全量规则", all("全量" in t for t in detail_texts), [len(t) for t in detail_texts])
    check("批量提示词含 3 篇限制", any("一次最多输出" in t for t in detail_texts))
    page.screenshot(path=str(shots / "cov-03-prompts.png"))
    page.click("#import-close")

    check("无 JS 报错", not errs, errs[:3])
    b.close()

print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL -> {fails}")
sys.exit(0 if not fails else 1)
