"""CET-6 精读本 · 冒烟测试（Playwright，file:// 直接打开，不依赖服务器）

运行：
    python tests/smoke.py

覆盖：示例渲染 / 默认不显示中文 / 点词出卡 / 查词计数与颜色加深 / 变形回退 /
      词表覆盖自检 / 未收录词补释义 / 错题本默认隐藏中文与点开显示 / 译文开关 /
      刷新持久化 / 粘贴导入 / 批量导入 / 文件导入 / 坏 JSON 报错 / 提示词模板 /
      备份导出与恢复 / 移动端卡片
"""

import json
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
FILE_URL = (ROOT / "index.html").as_uri()
SHOT_DIR = ROOT / "tests" / "_shots"
SHOT_DIR.mkdir(parents=True, exist_ok=True)

failures = []


def check(name, cond, extra=""):
    print(("PASS  " if cond else "FAIL  ") + name + (("  -> " + str(extra)) if extra not in ("", None) and not cond else ""))
    if not cond:
        failures.append(name)


def luminance(color):
    nums = [int(x) for x in color.replace("rgb(", "").replace(")", "").split(",")]
    return 0.2126 * nums[0] + 0.7152 * nums[1] + 0.0722 * nums[2]


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={"width": 1440, "height": 960}, accept_downloads=True)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append("console." + m.type + ": " + m.text) if m.type == "error" else None)

        page.goto(FILE_URL)
        page.wait_for_load_state("networkidle")

        # ---------- 基础渲染 ----------
        check("file:// 打开能渲染示例", page.locator("#article-title").inner_text().startswith("The Architecture"))
        check("内置 2 篇示例", page.locator("#article-select option").count() == 2)
        check("默认不显示中文", page.locator(".zh").first.is_hidden())
        check("默认开启标红", "mark-on" in page.locator("body").get_attribute("class"))
        check("英文切分成可点单词", page.locator(".w").count() > 300)
        check("示例词表 100% 覆盖", "100%" in page.locator("#coverage-text").inner_text(),
              page.locator("#coverage-text").inner_text())
        page.screenshot(path=str(SHOT_DIR / "01-default.png"))

        # ---------- 点词卡片 + 颜色加深 ----------
        verdict = page.locator('.w[data-key="verdict"]').first
        verdict.scroll_into_view_if_needed()
        verdict.click()
        page.wait_for_timeout(150)
        check("卡片弹出", page.locator("#wordcard").is_visible())
        check("卡片单词", page.locator("#wc-word").inner_text().lower() == "verdict")
        check("卡片中文释义", "判断" in page.locator("#wc-zh").inner_text())
        check("卡片音标", "/ˈvɜːdɪkt/" in page.locator("#wc-phonetic").inner_text())
        check("卡片搭配提示", "裁决" in page.locator("#wc-note").inner_text())
        check("首次查看计数", "第 1 次" in page.locator("#wc-count").inner_text())
        check("首次标红 lv1", verdict.get_attribute("data-lv") == "1")
        c1 = page.evaluate("getComputedStyle(document.querySelector('.w[data-key=\"verdict\"]')).color")
        page.screenshot(path=str(SHOT_DIR / "02-card.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(120)
        check("Esc 关卡片", page.locator("#wordcard").is_hidden())

        for _ in range(3):
            verdict.click()
            page.wait_for_timeout(70)
            page.keyboard.press("Escape")
            page.wait_for_timeout(70)
        verdict.click()
        page.wait_for_timeout(150)
        check("计数累加到 5", "第 5 次" in page.locator("#wc-count").inner_text(), page.locator("#wc-count").inner_text())
        check("颜色等级封顶 5", verdict.get_attribute("data-lv") == "5")
        c5 = page.evaluate("getComputedStyle(document.querySelector('.w[data-key=\"verdict\"]')).color")
        check("次数越多颜色越深", luminance(c5) < luminance(c1) - 30, f"{c1} -> {c5}")
        page.keyboard.press("Escape")

        # ---------- 变形回退 ----------
        form = page.locator('.w[data-word="collapsed"]').first
        form.scroll_into_view_if_needed()
        form.click()
        page.wait_for_timeout(150)
        check("变形归到原形", page.locator("#wc-word").inner_text().lower() == "collapse")
        check("原形与变体共享计数", "第 1 次" in page.locator("#wc-count").inner_text())
        page.keyboard.press("Escape")

        # ---------- 错题本 ----------
        page.click("#btn-book")
        page.wait_for_timeout(350)
        check("错题本打开", page.locator("#drawer").is_visible())
        check("收进 2 个词", page.locator(".book-item").count() == 2, page.locator(".book-item").count())
        check("错题本默认不显示中文", page.locator(".bi-zh").first.is_hidden())
        page.locator(".bi-word").first.click()
        page.wait_for_timeout(150)
        check("点单词后中文出现在旁边", page.locator(".bi-zh").first.is_visible())
        page.screenshot(path=str(SHOT_DIR / "03-book.png"))
        page.fill("#book-search", "collapse")
        page.wait_for_timeout(150)
        check("错题本搜索", page.locator(".book-item").count() == 1)
        page.fill("#book-search", "")
        page.select_option("#book-sort", "alpha")
        page.wait_for_timeout(120)
        check("按字母排序", page.locator(".bi-word").first.inner_text().lower() == "collapse")
        page.click("#drawer-close")
        page.wait_for_timeout(150)
        check("错题本关闭", page.locator("#drawer").is_hidden())

        # ---------- 译文开关 ----------
        page.click("#btn-translation")
        page.wait_for_timeout(200)
        check("显示译文", page.locator(".zh").first.is_visible())
        check("按钮文案切换", page.locator("#btn-translation").inner_text() == "隐藏译文")
        page.screenshot(path=str(SHOT_DIR / "04-translation.png"))
        page.click("#btn-translation")

        # ---------- 刷新持久化 ----------
        page.reload()
        page.wait_for_load_state("networkidle")
        check("刷新后标红保留", page.locator('.w[data-key="verdict"]').first.get_attribute("data-lv") == "5")
        check("刷新后错题本保留", page.locator("#book-count").inner_text() == "2")

        # ---------- 粘贴导入 + 未收录词补释义 ----------
        article = {
            "id": "test-import",
            "title": "A Test Passage",
            "source": "Smoke Test",
            "paragraphs": [
                {
                    "en": "The extraordinarily resilient students demonstrated remarkable perseverance.",
                    "zh": "这些格外坚韧的学生展现了非凡的毅力。",
                    "words": [{"word": "resilient", "zh": "有韧性的；能恢复的", "pos": "adj."}],
                }
            ],
        }
        page.click("#btn-import")
        page.wait_for_timeout(200)
        page.fill("#import-text", json.dumps(article, ensure_ascii=False))
        page.click("#btn-import-paste")
        page.wait_for_timeout(350)
        check("导入后切到新文章", page.locator("#article-title").inner_text() == "A Test Passage")
        check("导入状态提示", "新增 1 篇" in page.locator("#import-status").inner_text())
        check("导入后提示覆盖不足", "词表没铺满" in page.locator("#import-status").inner_text())
        page.click("#import-close")
        page.wait_for_timeout(150)
        page.locator('.w[data-key="resilient"]').first.click()
        page.wait_for_timeout(150)
        check("导入文章的卡片可用", "有韧性" in page.locator("#wc-zh").inner_text())
        page.keyboard.press("Escape")

        # 未收录词：照样标红 + 现场补释义
        unknown = page.locator('.w[data-word="extraordinarily"]').first
        unknown.scroll_into_view_if_needed()
        unknown.click()
        page.wait_for_timeout(150)
        check("未收录词有提示", page.locator("#wc-missing").is_visible())
        check("未收录词同样标红", unknown.get_attribute("data-lv") == "1")
        page.locator("#wc-add").click()
        page.fill("#wc-add-zh", "格外地；非凡地")
        page.fill("#wc-add-pos", "adv.")
        page.locator("#wc-add-form button[type=submit]").click()
        page.wait_for_timeout(350)
        check("补的释义立即生效", "格外" in page.locator("#wc-zh").inner_text(), page.locator("#wc-zh").inner_text())
        page.keyboard.press("Escape")

        # ---------- 批量导入（合集） ----------
        batch = {
            "schema": "cet6-reader/collection@1",
            "articles": [
                {"id": "b1", "title": "Batch One",
                 "paragraphs": [{"en": "Careful observation precedes insight.", "zh": "细致的观察先于洞见。",
                                 "words": [{"word": "observation", "zh": "观察"}, {"word": "insight", "zh": "洞见"},
                                           {"word": "precede", "zh": "先于", "forms": ["precedes"]},
                                           {"word": "careful", "zh": "细致的"}]}]},
                {"id": "b2", "title": "Batch Two",
                 "paragraphs": [{"en": "Perseverance matters.", "zh": "坚持很重要。",
                                 "words": [{"word": "perseverance", "zh": "毅力"}, {"word": "matter", "zh": "重要", "forms": ["matters"]}]}]},
            ],
        }
        page.click("#btn-import")
        page.fill("#import-text", json.dumps(batch, ensure_ascii=False))
        page.click("#btn-validate-paste")
        page.wait_for_timeout(300)
        check("校验模式出表格", page.locator(".cover-table").count() == 1)
        check("校验模式不写入", page.locator("#article-select option").count() == 3, page.locator("#article-select option").count())
        page.click("#btn-import-paste")
        page.wait_for_timeout(400)
        check("合集合入 2 篇", page.locator("#article-select option").count() == 5,
              page.locator("#article-select option").count())
        check("合集提示新增 2 篇", "新增 2 篇" in page.locator("#import-status").inner_text())
        page.click("#import-close")
        page.wait_for_timeout(120)

        # 同 id 覆盖不新增
        page.click("#btn-import")
        page.fill("#import-text", json.dumps({"articles": [dict(batch["articles"][0], title="Batch One v2")]}, ensure_ascii=False))
        page.click("#btn-import-paste")
        page.wait_for_timeout(350)
        check("同 id 覆盖不新增", page.locator("#article-select option").count() == 5,
              page.locator("#article-select option").count())
        check("覆盖提示更新 1 篇", "更新 1 篇" in page.locator("#import-status").inner_text())

        # 坏 JSON 与缺字段都要报错，不能静默成功
        page.fill("#import-text", "{broken json")
        page.click("#btn-import-paste")
        page.wait_for_timeout(200)
        check("坏 JSON 报错", "JSON 解析失败" in page.locator("#import-status").inner_text())
        page.fill("#import-text", json.dumps({"title": "no paragraphs"}))
        page.click("#btn-import-paste")
        page.wait_for_timeout(200)
        check("缺字段报错", "没有找到文章数据" in page.locator("#import-status").inner_text())
        page.click("#import-close")

        # ---------- 提示词与模板 ----------
        page.click("#btn-import")
        page.click('.tab[data-tab="prompt"]')
        page.wait_for_timeout(150)
        prompt_texts = page.locator(".prompt-detail .code-block").evaluate_all("els => els.map(e => e.textContent)")
        check("四张提示词卡", page.locator(".prompt-card").count() == 4)
        check("提示词全文已注入", all(len(t) > 200 for t in prompt_texts), [len(t) for t in prompt_texts])
        check("提示词都含全量词表规则", all("必须全量" in t for t in prompt_texts))
        check("批量提示词限制 3 篇", any("一次最多输出" in t and "3 篇" in t for t in prompt_texts))
        check("单篇模板有内容", len(page.locator("#template-preview").text_content() or "") > 100)
        check("合集模板有内容", len(page.locator("#collection-preview").text_content() or "") > 100)
        page.screenshot(path=str(SHOT_DIR / "05-prompts.png"))
        page.click("#import-close")

        # ---------- 文件导入 ----------
        payload = {"articles": [
            {"id": "from-file", "title": "From File Import",
             "paragraphs": [{"en": "Tenacity is quiet virtue.", "zh": "坚韧是一种安静的品格。",
                             "words": [{"word": "tenacity", "zh": "坚韧"}, {"word": "virtue", "zh": "美德；品格"},
                                       {"word": "quiet", "zh": "安静的"}]}]}
        ]}
        tmp = Path(tempfile.gettempdir()) / "cet6-smoke-import.json"
        tmp.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        page.click("#btn-import")
        page.click('.tab[data-tab="file"]')
        page.set_input_files("#import-file", str(tmp))
        page.wait_for_timeout(450)
        check("文件导入成功", page.locator("#article-title").inner_text() == "From File Import")
        page.click("#import-close")
        page.wait_for_timeout(120)
        check("文章数变 6", page.locator("#article-select option").count() == 6,
              page.locator("#article-select option").count())

        # ---------- 导出备份 → 干净环境恢复 ----------
        with page.expect_download(timeout=8000) as dl:
            page.click("#btn-export-all")
        d = dl.value
        backup_path = SHOT_DIR / d.suggested_filename
        d.save_as(str(backup_path))
        backup = json.loads(backup_path.read_text(encoding="utf-8"))
        check("备份含全部文章", len(backup["articles"]) == 6, len(backup["articles"]))
        check("备份含查词记录", len(backup["lookups"]) >= 3, len(backup["lookups"]))

        ctx2 = browser.new_context(viewport={"width": 1440, "height": 960})
        p2 = ctx2.new_page()
        p2.goto(FILE_URL)
        p2.wait_for_load_state("networkidle")
        p2.click("#btn-reset-all")
        p2.wait_for_timeout(200)
        p2.click("#confirm-ok")
        p2.wait_for_timeout(300)
        check("清空后是空状态", p2.locator("#empty").is_visible())
        p2.click("#btn-empty-import")
        p2.wait_for_selector("#import-text", state="visible")
        # 备份可能上百 KB，用 JS 直接写入模拟粘贴（Playwright 的 fill 对大文本会超时）
        p2.evaluate(
            """(text) => {
              const ta = document.querySelector('#import-text');
              ta.value = text;
              ta.dispatchEvent(new Event('input', { bubbles: true }));
            }""",
            backup_path.read_text(encoding="utf-8"),
        )
        p2.click("#btn-import-paste")
        p2.wait_for_timeout(500)
        check("备份恢复文章", p2.locator("#article-select option").count() == 6,
              p2.locator("#article-select option").count())
        check("备份恢复查词计数", p2.locator("#book-count").inner_text() == str(len(backup["lookups"])),
              p2.locator("#book-count").inner_text())
        p2.click("#import-close")
        p2.reload()
        p2.wait_for_load_state("networkidle")
        check("恢复后可持久", p2.locator("#article-select option").count() == 6)

        # ---------- 移动端 ----------
        mob = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = mob.new_page()
        mp.goto(FILE_URL)
        mp.wait_for_load_state("networkidle")
        mw = mp.locator(".w").first
        mw.scroll_into_view_if_needed()
        mw.click()
        mp.wait_for_timeout(350)
        box = mp.locator("#wordcard").bounding_box()
        check("移动端卡片不出屏", box is not None and box["x"] >= 0 and box["x"] + box["width"] <= 391, box)
        mp.screenshot(path=str(SHOT_DIR / "06-mobile.png"))

        check("无 JS 报错", len(errors) == 0, "; ".join(errors[:4]))
        browser.close()

    print("\nRESULT:", "ALL PASS" if not failures else f"{len(failures)} FAIL -> {failures}")
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(run())
