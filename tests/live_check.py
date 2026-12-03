import sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
URL = "https://kurilx.github.io/UpgradeYourEnglish/"
fails = []


def check(name, cond, extra=""):
    print(("PASS  " if cond else "FAIL  ") + name + (("  -> " + str(extra)) if extra not in ("", None) and not cond else ""))
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_context(viewport={"width": 1440, "height": 960}).new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("requestfailed", lambda r: errs.append(f"FAILED {r.url}"))
    pg.goto(URL, wait_until="networkidle")

    check("页面标题", "CET-6" in pg.title(), pg.title())
    check("示例文章渲染", pg.locator("#article-title").inner_text().startswith("The Architecture"))
    check("样式已加载", pg.evaluate("getComputedStyle(document.body).backgroundColor") != "rgba(0, 0, 0, 0)")
    check("覆盖率显示", "100%" in pg.locator("#coverage-text").inner_text(), pg.locator("#coverage-text").inner_text())

    w = pg.locator('.w[data-key="verdict"]').first
    w.scroll_into_view_if_needed()
    w.click()
    pg.wait_for_timeout(250)
    check("线上点词出卡", "判断" in pg.locator("#wc-zh").inner_text())
    check("标红生效", w.get_attribute("data-lv") == "1")
    pg.keyboard.press("Escape")

    # 数据文件可访问
    for path in ("assets/app.js", "assets/styles.css", "assets/sample-data.js", "data/example-habits.json"):
        resp = pg.request.get(URL + path)
        check(f"{path} 200", resp.status == 200, resp.status)

    check("无报错", not errs, errs[:3])
    pg.screenshot(path=r"D:\Program Files\Projects\personal\English-CET6\tests\_live.png")
    b.close()

print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL -> {fails}")
sys.exit(0 if not fails else 1)
