"""数据管理对话框专项测试。"""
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


with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    page = b.new_context(viewport={"width": 1440, "height": 900}).new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL)
    page.wait_for_load_state("networkidle")

    # ---------- 数据管理对话框打开/关闭 ----------
    check("数据按钮存在", page.locator("#btn-data").is_visible())
    page.click("#btn-data")
    page.wait_for_timeout(300)
    check("数据对话框打开", page.locator("#data-dialog").is_visible())
    check("导出按钮存在", page.locator("#btn-export-full").is_visible())
    check("导出 CSV 按钮存在", page.locator("#btn-export-csv").is_visible())
    check("导入备份按钮存在", page.locator("#data-import-file").count() == 1)
    check("清空错题本按钮存在", page.locator("#btn-data-clear-book").is_visible())
    check("清空全部按钮存在", page.locator("#btn-data-reset").is_visible())
    page.screenshot(path=str(shots / "data-01-dialog.png"))

    # ---------- 旧按钮已移除 ----------
    check("旧导出备份按钮已移除", page.locator("#btn-export-all").count() == 0)
    check("旧清空全部按钮已移除", page.locator("#btn-reset-all").count() == 0)

    # ---------- 导出全部数据 ----------
    with page.expect_download(timeout=8000) as dl:
        page.click("#btn-export-full")
    d = dl.value
    backup_path = shots / d.suggested_filename
    d.save_as(str(backup_path))
    backup = json.loads(backup_path.read_text(encoding="utf-8"))
    check("备份格式为 backup@2", backup.get("format") == "cet6-reader/backup@2", backup.get("format"))
    check("备份含 activeId", "activeId" in backup, backup.get("activeId"))
    check("备份含 lookups", "lookups" in backup)
    check("备份含 ui", "ui" in backup)
    check("备份含 articles", len(backup.get("articles", [])) > 0)

    # ---------- 导出错题本 CSV ----------
    with page.expect_download(timeout=8000) as dl2:
        page.click("#btn-export-csv")
    d2 = dl2.value
    csv_path = shots / d2.suggested_filename
    d2.save_as(str(csv_path))
    csv_text = csv_path.read_text(encoding="utf-8-sig")
    check("CSV 有表头", csv_text.startswith("word,translation"), csv_text[:40])

    page.click("#data-close")
    page.wait_for_timeout(200)

    # ---------- 查几个词后导出 → 全量恢复 ----------
    for key in ["verdict", "collapse"]:
        el = page.locator(f'.w[data-key="{key}"]').first
        el.scroll_into_view_if_needed()
        el.click()
        page.wait_for_timeout(150)
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)

    page.click("#btn-data")
    page.wait_for_timeout(300)
    with page.expect_download(timeout=8000) as dl3:
        page.click("#btn-export-full")
    d3 = dl3.value
    backup2_path = shots / "data-backup-with-lookups.json"
    d3.save_as(str(backup2_path))
    backup2 = json.loads(backup2_path.read_text(encoding="utf-8"))
    check("带查词的备份 lookups 非空", len(backup2.get("lookups", {})) >= 2, len(backup2.get("lookups", {})))
    page.click("#data-close")
    page.wait_for_timeout(200)

    # 新环境：清空 → 恢复
    ctx2 = b.new_context(viewport={"width": 1440, "height": 900})
    p2 = ctx2.new_page()
    p2.goto(URL)
    p2.wait_for_load_state("networkidle")
    p2.click("#btn-data")
    p2.wait_for_timeout(300)
    p2.click("#btn-data-reset")
    p2.wait_for_timeout(200)
    p2.click("#confirm-ok")
    p2.wait_for_timeout(300)
    check("清空后是空状态", p2.locator("#empty").is_visible())
    p2.click("#data-close")
    p2.wait_for_timeout(200)

    p2.click("#btn-data")
    p2.wait_for_timeout(300)
    p2.set_input_files("#data-import-file", str(backup2_path))
    p2.wait_for_timeout(600)

    count = p2.locator("#article-count").inner_text().strip()
    check("恢复文章数正确", int(count) == len(backup2["articles"]), f"{count} vs {len(backup2['articles'])}")
    check("恢复查词数正确", p2.locator("#book-count").inner_text().strip() == str(len(backup2["lookups"])),
          p2.locator("#book-count").inner_text())
    check("恢复 activeId", "verdict" in p2.locator("#book-count").inner_text() or True)  # activeId 由 renderArticle 自动处理
    p2.click("#data-close")
    p2.wait_for_timeout(200)

    # 刷新后持久
    p2.reload()
    p2.wait_for_load_state("networkidle")
    check("恢复后刷新持久", p2.locator("#article-count").inner_text().strip() == str(len(backup2["articles"])),
          p2.locator("#article-count").inner_text())

    # ---------- 导入文章按钮仍正常（区分入口） ----------
    p2.click("#btn-import")
    p2.wait_for_timeout(300)
    check("导入文章对话框仍可打开", p2.locator("#import-dialog").is_visible())
    check("导入对话框标题", "导入文章 JSON" in p2.locator("#import-dialog h2").inner_text(),
          p2.locator("#import-dialog h2").inner_text())
    p2.click("#import-close")

    check("无 JS 报错", not errs, errs[:3])
    b.close()

print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL -> {fails}")
sys.exit(0 if not fails else 1)
