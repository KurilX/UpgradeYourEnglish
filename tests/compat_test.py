"""向后兼容专项测试：旧格式数据（无 family、无 perArticle、无 activeId）必须正常加载。"""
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


# ---- 模拟旧版 localStorage 数据（v1，无 family / 无 perArticle / 无 activeId） ----
OLD_STATE = {
    "version": 1,
    "articles": [
        {
            "id": "old-article",
            "title": "Old Article",
            "source": "Old Format",
            "level": "CET-6",
            "tags": ["old"],
            "paragraphs": [
                {"en": "The collapse was accurate.", "zh": "崩溃是准确的。",
                 "words": [
                     {"word": "collapse", "zh": "崩溃", "pos": "v.", "forms": ["collapsed"]},
                     {"word": "accurate", "zh": "准确的", "pos": "adj."},
                 ]}
            ],
            "words": [],
            "createdAt": 1700000000000,
            "updatedAt": 1700000000000,
        }
    ],
    "lookups": {
        "collapse": {
            "key": "collapse", "headword": "collapse", "display": "collapsed",
            "zh": "崩溃", "pos": "v.", "phonetic": "", "note": "",
            "count": 3, "firstAt": 1700000000000, "lastAt": 1700001000000,
            "articles": ["old-article"],
        },
        "accurate": {
            "key": "accurate", "headword": "accurate", "display": "accurate",
            "zh": "准确的", "pos": "adj.", "phonetic": "", "note": "",
            "count": 1, "firstAt": 1700000000000, "lastAt": 1700000500000,
            "articles": ["old-article"],
        },
    },
    "activeId": None,
    "ui": {"translation": False, "marks": True},
}

# ---- 模拟旧版备份文件（无 family、无 activeId、无 perArticle） ----
OLD_BACKUP = {
    "app": "cet6-reader",
    "version": 1,
    "exportedAt": "2026-12-01T00:00:00Z",
    "articles": [
        {
            "id": "backup-article",
            "title": "Backup Article",
            "paragraphs": [
                {"en": "The decision was crucial.", "zh": "决定至关重要。",
                 "words": [
                     {"word": "decision", "zh": "决定", "pos": "n."},
                     {"word": "crucial", "zh": "至关重要的", "pos": "adj."},
                 ]}
            ],
        }
    ],
    "lookups": {
        "decision": {
            "key": "decision", "headword": "decision", "display": "decision",
            "zh": "决定", "pos": "n.", "phonetic": "", "note": "",
            "count": 5, "firstAt": 1700000000000, "lastAt": 1700001000000,
            "articles": ["backup-article"],
        },
    },
    "ui": {"translation": True, "marks": False},
}


with sync_playwright() as p:
    b = p.chromium.launch(headless=True)

    # ========== 1. 旧 localStorage 数据加载 ==========
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))

    # 先加载页面，再写入旧数据，再刷新
    page.goto(URL)
    page.wait_for_load_state("networkidle")
    page.evaluate(f"localStorage.setItem('cet6-reader.v1', JSON.stringify({json.dumps(OLD_STATE)}))")
    page.reload()
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(500)

    check("旧 localStorage：文章标题", page.locator("#article-title").inner_text() == "Old Article",
          page.locator("#article-title").inner_text())
    check("旧 localStorage：文章数 1", page.locator("#article-count").inner_text().strip() == "1",
          page.locator("#article-count").inner_text())
    check("旧 localStorage：错题本 2 词", page.locator("#book-count").inner_text().strip() == "2",
          page.locator("#book-count").inner_text())
    check("旧 localStorage：标红正常", page.locator('.w[data-lv="3"]').count() > 0,
          page.locator('[data-lv]').count())

    # 点词出卡：词条无 family 字段
    el = page.locator('.w[data-key="collapse"]').first
    el.scroll_into_view_if_needed()
    el.click()
    page.wait_for_timeout(300)
    check("旧 localStorage：卡片弹出", page.locator("#wordcard").is_visible())
    check("旧 localStorage：释义正常", "崩溃" in page.locator("#wc-zh").inner_text())
    check("旧 localStorage：无 family 区块", page.locator("#wc-family").is_hidden())
    page.screenshot(path=str(shots / "compat-01-old-localstorage.png"))
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)

    # 错题本正常
    page.click("#btn-book")
    page.wait_for_timeout(300)
    check("旧 localStorage：错题本可打开", page.locator("#drawer").is_visible())
    check("旧 localStorage：错题本 2 条", page.locator(".book-item").count() == 2,
          page.locator(".book-item").count())
    page.locator(".bi-word").first.click()
    page.wait_for_timeout(200)
    check("旧 localStorage：来源 chip 显示", page.locator(".bi-source-chip").count() >= 1)
    page.click("#drawer-close")
    page.wait_for_timeout(200)

    # 活跃度正常（perArticle 缺失时回退为 1 次/词）
    page.click("#btn-library")
    page.wait_for_timeout(300)
    active_text = page.locator(".lib-active").first.inner_text()
    check("旧 localStorage：活跃度显示", "次" in active_text or "未查" in active_text, active_text)
    page.click("#library-close")
    page.wait_for_timeout(200)

    check("旧 localStorage：无 JS 报错", not errs, errs[:3])

    # ========== 2. 旧备份文件导入 ==========
    ctx2 = b.new_context(viewport={"width": 1440, "height": 900})
    p2 = ctx2.new_page()
    errs2 = []
    p2.on("pageerror", lambda e: errs2.append(str(e)))
    p2.goto(URL)
    p2.wait_for_load_state("networkidle")

    # 先清空
    p2.click("#btn-data")
    p2.wait_for_timeout(300)
    p2.click("#btn-data-reset")
    p2.wait_for_timeout(200)
    p2.click("#confirm-ok")
    p2.wait_for_timeout(300)
    p2.click("#data-close")
    p2.wait_for_timeout(200)

    # 写入旧备份文件并导入
    backup_path = shots / "old-backup.json"
    backup_path.write_text(json.dumps(OLD_BACKUP, ensure_ascii=False), encoding="utf-8")
    p2.click("#btn-data")
    p2.wait_for_timeout(300)
    p2.set_input_files("#data-import-file", str(backup_path))
    p2.wait_for_timeout(600)

    check("旧备份：文章恢复", p2.locator("#article-count").inner_text().strip() == "1",
          p2.locator("#article-count").inner_text())
    check("旧备份：错题本恢复", p2.locator("#book-count").inner_text().strip() == "1",
          p2.locator("#book-count").inner_text())
    p2.click("#data-close")
    p2.wait_for_timeout(200)

    # 点词出卡
    el2 = p2.locator('.w[data-key="decision"]').first
    el2.scroll_into_view_if_needed()
    el2.click()
    p2.wait_for_timeout(300)
    check("旧备份：卡片弹出", p2.locator("#wordcard").is_visible())
    check("旧备份：释义正常", "决定" in p2.locator("#wc-zh").inner_text())
    check("旧备份：无 family 区块", p2.locator("#wc-family").is_hidden())
    p2.keyboard.press("Escape")
    p2.wait_for_timeout(150)

    # 设置也恢复了（旧备份 ui.marks=false）
    body_cls = p2.evaluate("document.body.className")
    check("旧备份：标红设置恢复", "mark-on" not in body_cls, body_cls)

    check("旧备份：无 JS 报错", not errs2, errs2[:3])

    # ========== 3. 旧文章 JSON 直接导入（无 family 字段） ==========
    old_article = {
        "id": "direct-old",
        "title": "Direct Old Import",
        "paragraphs": [{"en": "Old format word here.", "zh": "旧格式词在这里。",
                         "words": [{"word": "format", "zh": "格式", "pos": "n."}]}],
    }
    p2.click("#btn-import")
    p2.wait_for_timeout(200)
    p2.fill("#import-text", json.dumps(old_article, ensure_ascii=False))
    p2.click("#btn-import-paste")
    p2.wait_for_timeout(400)
    p2.click("#import-close")
    p2.wait_for_timeout(200)

    el3 = p2.locator('.w[data-key="format"]').first
    el3.scroll_into_view_if_needed()
    el3.click()
    p2.wait_for_timeout(300)
    check("旧文章导入：卡片正常", p2.locator("#wordcard").is_visible())
    check("旧文章导入：释义正常", "格式" in p2.locator("#wc-zh").inner_text())
    check("旧文章导入：无 family 区块", p2.locator("#wc-family").is_hidden())
    p2.keyboard.press("Escape")

    # ========== 4. 新旧数据混合：新 family 字段不干扰旧词条 ==========
    mixed = {
        "id": "mixed",
        "title": "Mixed Format",
        "paragraphs": [{"en": "Mixed word test.", "zh": "混合词测试。",
                         "words": [
                             {"word": "mixed", "zh": "混合的", "pos": "adj."},
                             {"word": "test", "zh": "测试", "pos": "n.",
                              "family": [{"word": "tester", "pos": "n.", "zh": "测试者"}]},
                         ]}],
    }
    p2.click("#btn-import")
    p2.fill("#import-text", json.dumps(mixed, ensure_ascii=False))
    p2.click("#btn-import-paste")
    p2.wait_for_timeout(400)
    p2.click("#import-close")
    p2.wait_for_timeout(200)

    el4 = p2.locator('.w[data-key="mixed"]').first
    el4.scroll_into_view_if_needed()
    el4.click()
    p2.wait_for_timeout(300)
    check("混合：无 family 词不显示区块", p2.locator("#wc-family").is_hidden())
    p2.keyboard.press("Escape")
    p2.wait_for_timeout(300)

    el5 = p2.locator('.w[data-key="test"]').first
    el5.scroll_into_view_if_needed()
    el5.click()
    p2.wait_for_timeout(300)
    check("混合：有 family 词显示区块", p2.locator("#wc-family").is_visible())
    check("混合：派生词正确", "tester" in p2.locator(".wc-family-word").first.inner_text())
    p2.keyboard.press("Escape")

    check("混合：无 JS 报错", not errs2, errs2[:3])
    b.close()

print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL -> {fails}")
sys.exit(0 if not fails else 1)
