# CET-6 精读本

一个纯离线的英语精读单页：英文正文默认**只显示英文**，点单词才出中文卡片；查过的词自动标红，查得越多颜色越深；错题本默认也只露英文。

**在线版**：<https://kurilx.github.io/UpgradeYourEnglish/>（GitHub Pages，push 到 `main` 自动部署）

也可以双击本地的 `index.html` 直接用，效果一样，数据都存在你自己的浏览器里。

## 怎么用

1. 双击 `index.html`（或者拖进浏览器）即可，不需要服务器、不需要联网。
2. 首次打开自带 2 篇示例文章，词表已铺满，先点几个词试试手感。
3. 点右上角「导入 JSON」，粘贴模型生成的 JSON，或者选择 `.json` 文件（可多选）；也可以直接把文件拖进页面任意位置。
4. 批量时先点「只校验不导入」，能一次看到每篇的段数、词数、词表覆盖率，确认没问题再导入。

## 功能

| 功能 | 说明 |
| --- | --- |
| 纯英文阅读 | 默认不显示任何中文；每段英文可点击单词 |
| 文章库 | 顶栏是一条当前文章卡片，点开是文章库：搜索、按添加顺序 / 字母 / 活跃度排序（可升降序），每篇显示查过多少词、多少次 |
| 记忆上次文章 | 关掉再打开会回到上次读的那篇（存在 localStorage 的 `activeId`） |
| 单词卡片 | 点任意单词，旁边弹出词卡：音标、词性、中文释义、搭配提示、查过几次 |
| 一键译文 | 顶部「显示译文」或 <kbd>T</kbd>，整段中文展开/收起（默认关） |
| 错题本 | 顶部「错题本」或 <kbd>B</kbd>，收集所有查过的词；默认只显示英文，点单词才展开中文，并列出这个词出现在哪几篇文章里（点标题直达）；支持搜索、按次数/最近/字母排序 |
| 查词标红 | 查过的词在正文里变红，1 次最浅、5 次以上最深；「标红」按钮或 <kbd>M</kbd> 可临时关掉 |
| 词表覆盖自检 | 标题下方显示「词表覆盖 169/169（100%）」，点开能看到正文里每段还缺哪些实词，可一键复制缺失词清单或「补全词表」提示词 |
| 未收录词 | 照样标红并进错题本，词卡里可以现场补中文释义 |
| 变形识别 | `collapsed → collapse`、`achievements → achievement` 这类会自动归到原形；也支持显式 `forms` 和常见不规则变化 |
| 批量导入 | 单篇、文章数组、`{ "articles": [...] }` 合集、备份文件都能导入；支持多文件；好的照常入库，坏的单独列出；同 `id` 覆盖旧文章但保留错题本 |
| 导入 / 导出 | 兼容 ```json 围栏、纯文本 `content`、整篇 `translations`、词典式 `words`；支持导出整份备份和错题本 CSV |
| 本地存储 | 全部数据只写浏览器 `localStorage`，不联网、不上传 |

快捷键：<kbd>L</kbd> 文章库 · <kbd>B</kbd> 错题本 · <kbd>T</kbd> 译文 · <kbd>M</kbd> 标红 · <kbd>Esc</kbd> 关弹层 · <kbd>Ctrl/⌘ + Enter</kbd> 导入框内快速提交。

## 词表要求：全量收录 + 词组整体收录

正文里**每一个名词、动词、形容词、副词**都要有词条，且 `zh` 不能为空。只收录「重点词」的做法会让大量词点开是空的，所以现在：

- 提示词里写死了这条规则（`PROMPTS.md` 的「词表规则 · 必须全量」）；
- 页面自己按「实词集合」算覆盖率，缺哪些词一眼可见；
- 缺词时可以一键复制清单，连同「补全词表」提示词一起丢给模型。

唯一排除的是冠词、介词、连词、代词、助动词/情态动词、数词这些功能词。

**空格分开但合起来有独立含义的固定搭配必须整体收成一条**，例如：

```json
{ "word": "human beings", "pos": "n.", "zh": "人类" }
{ "word": "take place",  "pos": "v.", "zh": "发生；举行" }
```

不要写成 `human` + `beings` 两条——那会让正文把它们当两个词处理，读者点开也只得到两个拼接的释义。页面会把这些带空格的条目编译成词组正则，在正文里**整体匹配、整体高亮、整体计数**，并加下划线区别于单个单词。

属于函数词但与实词构成短语的（`in spite of`、`as a result of`）同样按词组收录。

## 文件结构

```
English-CET6/
├─ index.html                    # 页面（双击打开）
├─ assets/
│  ├─ styles.css                 # 样式
│  ├─ app.js                     # 全部逻辑（无依赖、无构建）
│  └─ sample-data.js             # 内置示例文章 + 提示词 + 格式模板
├─ data/
│  ├─ template.json              # 单篇模板
│  ├─ collection-template.json   # 批量合集模板
│  ├─ schema.json                # 单篇字段说明（JSON Schema）
│  ├─ collection-schema.json     # 合集字段说明
│  └─ example-*.json             # 示例文章（词表已铺满）
├─ tests/
│  ├─ smoke.py                   # 主冒烟测试
│  ├─ batch_test.py              # 批量导入 + 校验模式测试
│  ├─ coverage_ui_test.py        # 词表覆盖 UI 测试
│  ├─ library_test.py            # 文章库 / 上次打开 / 活跃度 / 排序 / 错题本对应
│  ├─ phrase_test.py             # 词组识别（human beings / take place）
│  ├─ coverage_check.py          # 纯静态：离线复核 JSON 词表覆盖率
│  ├─ live_check.py              # 线上站点冒烟（跑 GitHub Pages 版本）
│  └─ check_encoding.py          # 扫乱码
├─ .github/workflows/
│  └─ deploy-pages.yml           # push main → 自动部署到 GitHub Pages
├─ PROMPTS.md                    # 四套提示词 + 导入规则
└─ README.md
```

## 跑测试

需要 Python + Playwright（`pip install playwright && playwright install chromium`）：

```bash
python tests/smoke.py
python tests/batch_test.py
python tests/coverage_ui_test.py
python tests/library_test.py
python tests/phrase_test.py
python tests/coverage_check.py data
python tests/check_encoding.py
```

前四个用 `file://` 打开页面跑真实交互，覆盖：默认纯英文 / 点词出卡 / 查词计数与颜色加深 / 变形归原 / 词表覆盖自检 / 未收录词补释义 / 错题本默认藏中文 / 译文开关 / 刷新持久化 / 粘贴与文件导入 / 批量导入与覆盖 / 只校验不导入 / 坏 JSON 报错 / 提示词模板 / 备份导出与恢复 / 文章库开关与排序 / 上次文章记忆 / 每篇活跃度 / 错题本来源跳转 / 移动端卡片。截图落在 `tests/_shots/`。

## 数据在哪、怎么备份

- 浏览器 `localStorage`，键名 `cet6-reader.v1`，里面是 `{ articles, lookups, activeId, ui }`。
- 换浏览器 / 清缓存 / 换电脑之前，点页脚「导出备份」，会下载一个包含文章和查词记录的 JSON；到新环境再用「导入 JSON」选这个文件即可，查词次数也会一起恢复。
- 页脚「清空全部数据」会删掉全部内容（有二次确认）。

## 加新文章

- 单篇：把 `PROMPTS.md` 里 ①/④ 任一提示词丢给模型 → 拿回 JSON → 「导入 JSON」粘贴。
- 批量：用 ② 的合集提示词，一次让模型产 1-3 篇，分批导入（一次要 10 篇必被截断）。
- 补词：文章已导入但覆盖率不满，点「词表覆盖 → 复制「补全词表」提示词」，用 ③ 的流程补。

想要自定义示例（首次打开就有的文章），编辑 `assets/sample-data.js` 里的 `sampleArticles` 数组即可。

## 已知边界

- 纯前端、无后端：无法跨设备同步，也不会自动抓取文章。
- 单词切分按英文词形规则（含连字符、撇号）；连字符词会拆成左右两半分别判定覆盖率，点词时仍按整词匹配。
- 查词记录以「词的原形」为键，所以 `collapse` 和 `collapsed` 共用一条记录。
- 词表覆盖是「启发式」的：用功能词表和词形归一规则估算，专有名词、极不规则变形可能被误报为缺失——按提示词补一次即可。
