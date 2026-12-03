"""文章库 / 上次打开 / 活跃度 / 排序 / 错题本对应 的专项测试。"""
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
    ctx = b.new_context(viewport={"width": 1440, "height": 1000})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL)
    page.wait_for_load_state("networkidle")

    # ---------- 顶栏不再是 select ----------
    check("顶栏已换成按钮", page.locator("#btn-library").is_visible())
    check("已无 select", page.locator("#article-select").count() == 0)
    check("顶栏显示当前标题", "Architecture" in page.locator("#current-article-title").inner_text())
    check("顶栏显示文章数", article_count(page) == 2, article_count(page))

    # ---------- 文章库抽屉 ----------
    page.click("#btn-library")
    page.wait_for_timeout(400)
    check("文章库打开", page.locator("#library").is_visible())
    check("列出 2 篇", page.locator(".lib-item").count() == 2, page.locator(".lib-item").count())
    check("当前文章高亮", page.locator(".lib-item.is-current").count() == 1)
    check("活跃度徽标存在", page.locator(".lib-item .lib-active").count() == 2)
    check("未查时显示未查", "未查" in page.locator(".lib-item .lib-active").first.inner_text(),
          page.locator(".lib-item .lib-active").first.inner_text())
    page.screenshot(path=str(shots / "lib-01-open.png"))

    # 切换文章
    page.click('.lib-item[data-id="the-quiet-cost-of-noise"]')
    page.wait_for_timeout(400)
    check("切换后抽屉关闭", page.locator("#library").is_hidden())
    check("切换后标题变了", page.locator("#current-article-title").inner_text() == "The Quiet Cost of Noise")
    check("正文换成新文章", page.locator("#article-title").inner_text() == "The Quiet Cost of Noise")

    # ---------- 上次打开的文章持久化 ----------
    page.reload()
    page.wait_for_load_state("networkidle")
    check("刷新后仍是上次那篇", page.locator("#current-article-title").inner_text() == "The Quiet Cost of Noise",
          page.locator("#current-article-title").inner_text())
    stored = page.evaluate("JSON.parse(localStorage.getItem('cet6-reader.v1')).activeId")
    check("localStorage 里存了 activeId", stored == "the-quiet-cost-of-noise", stored)

    # ---------- 活跃度累计 + 按文章区分 ----------
    def click_word(word):
        el = page.locator(f'.w[data-key="{word}"]').first
        el.scroll_into_view_if_needed()
        el.click()
        page.wait_for_timeout(150)
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)

    click_word("noise")
    click_word("noise")
    click_word("hazard")     # noise 篇：3 次，2 个词
    page.click("#btn-library")
    page.wait_for_timeout(300)
    cur = page.locator('.lib-item[data-id="the-quiet-cost-of-noise"] .lib-active').inner_text()
    check("活跃度按篇统计", "3 次" in cur and "2 词" in cur, cur)
    page.screenshot(path=str(shots / "lib-02-active.png"))

    # 打开另一篇查一个词，确认互不串台
    page.click('.lib-item[data-id="architecture-of-everyday-habits"]')
    page.wait_for_timeout(400)
    click_word("verdict")
    click_word("habit")
    page.click("#btn-library")
    page.wait_for_timeout(300)
    a1 = page.locator('.lib-item[data-id="architecture-of-everyday-habits"] .lib-active').inner_text()
    a2 = page.locator('.lib-item[data-id="the-quiet-cost-of-noise"] .lib-active').inner_text()
    check("第一篇活跃 2 次 2 词", "2 次" in a1 and "2 词" in a1, a1)
    check("第二篇仍是 3 次 2 词", "3 次" in a2 and "2 词" in a2, a2)

    # ---------- 排序 ----------
    titles_now = page.locator(".lib-item .lib-title").all_inner_texts()
    print("   default order:", titles_now)
    check("默认添加顺序", titles_now[0].startswith("The Architecture"), titles_now)

    page.click('#library-sort .seg[data-sort="alpha"]')
    page.wait_for_timeout(250)
    alpha = page.locator(".lib-item .lib-title").all_inner_texts()
    check("字母升序", alpha == sorted(alpha, key=str.lower), alpha)

    page.click("#library-dir")
    page.wait_for_timeout(250)
    alpha_desc = page.locator(".lib-item .lib-title").all_inner_texts()
    check("字母降序", alpha_desc == list(reversed(alpha)), alpha_desc)

    page.click('#library-sort .seg[data-sort="active"]')
    page.wait_for_timeout(250)
    active_desc = page.locator(".lib-item .lib-title").all_inner_texts()
    check("活跃度降序（noise 3 次在前）", active_desc[0].startswith("The Quiet Cost"), active_desc)

    page.click("#library-dir")
    page.wait_for_timeout(250)
    active_asc = page.locator(".lib-item .lib-title").all_inner_texts()
    check("活跃度升序", active_asc == list(reversed(active_desc)), active_asc)

    page.click('#library-sort .seg[data-sort="order"]')
    page.wait_for_timeout(250)
    page.click("#library-dir")
    page.wait_for_timeout(250)
    order_desc = page.locator(".lib-item .lib-title").all_inner_texts()
    check("添加顺序降序", order_desc[0].startswith("The Quiet Cost"), order_desc)

    # 排序持久化
    page.reload()
    page.wait_for_load_state("networkidle")
    page.click("#btn-library")
    page.wait_for_timeout(350)
    check("排序方式持久化", page.locator('#library-sort .seg[data-sort="order"]').get_attribute("class").find("is-active") >= 0)
    check("排序方向持久化", page.locator("#library-dir-icon").inner_text() == "↓",
          page.locator("#library-dir-icon").inner_text())

    # 搜索
    page.fill("#library-search", "noise")
    page.wait_for_timeout(250)
    check("文章库搜索", page.locator(".lib-item").count() == 1, page.locator(".lib-item").count())
    page.fill("#library-search", "zzzz")
    page.wait_for_timeout(200)
    check("无匹配提示", page.locator(".library-empty").count() == 1)
    page.fill("#library-search", "")
    page.wait_for_timeout(200)
    page.click("#library-close")

    # ---------- 错题本与文章一一对应 ----------
    page.click("#btn-book")
    page.wait_for_timeout(400)
    book_count = page.locator(".book-item").count()
    check("错题本有 4 个词", book_count == 4, book_count)
    page.locator(".bi-word").first.click()
    page.wait_for_timeout(250)
    check("展开后出现文章来源", page.locator(".bi-sources").first.is_visible())
    chips = page.locator(".bi-sources").first.locator(".bi-source-chip")
    check("来源 chip 数量正确", chips.count() >= 1, chips.count())
    check("来源显示文章标题", len(chips.first.inner_text()) > 3, chips.first.inner_text())
    page.screenshot(path=str(shots / "lib-03-book-sources.png"))

    # 点来源 chip 能跳转
    target_title = chips.first.inner_text()
    chips.first.click()
    page.wait_for_timeout(500)
    check("点来源跳转并关错题本", page.locator("#drawer").is_hidden())
    check("跳到对应文章", page.locator("#current-article-title").inner_text() == target_title,
          f"{page.locator('#current-article-title').inner_text()} vs {target_title}")

    # 快捷键 L
    page.keyboard.press("l")
    page.wait_for_timeout(300)
    check("快捷键 L 打开文章库", page.locator("#library").is_visible())
    page.keyboard.press("Escape")
    page.wait_for_timeout(250)
    check("Esc 关文章库", page.locator("#library").is_hidden())

    # 删除当前文章后的兜底
    page.click("#btn-delete-article")
    page.wait_for_timeout(300)
    page.click("#confirm-ok")
    page.wait_for_timeout(400)
    check("删除后还有 1 篇", article_count(page) == 1, article_count(page))
    check("删除后自动切到另一篇", page.locator("#article-title").inner_text() != "")

    check("无 JS 报错", not errs, errs[:3])
    b.close()

print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL -> {fails}")
sys.exit(0 if not fails else 1)
