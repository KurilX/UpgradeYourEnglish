# 提示词与格式模板

把下面任意一段提示词连同你的素材一起丢给别的模型（GPT / Claude / DeepSeek / Gemini 都行），把它返回的 JSON 粘进页面「导入 JSON → 粘贴 JSON」即可。

> 约定：只让模型输出 JSON 本体，不要 markdown 代码围栏。万一它还是加了 ```json 围栏也没关系——页面会自动剥掉一层再解析。

**核心规则（所有提示词共用）：正文里每一个名词、动词、形容词、副词都要有词条，且 `zh` 不能为空；空格分开但合起来有独立含义的固定搭配（如 `human beings`、`take place`）要整体收成一条。** 这两条如果只在提示词里写，模型仍会漏；所以页面提供了「词表覆盖」自检，导完能立刻看出缺了哪些词。

---

## ① 已有原文 → 全量词表 JSON

**适用**：手上有原文和参考译文，让模型整理成一篇。

```text
你是一名 CET-6 英语教学编者。我会给你一段英文原文和它的中文翻译。请在不改写英文原文、不改动中文译文的前提下，把它整理成一份可以直接导入「CET-6 精读本」的 JSON。

【词表规则 · 必须全量】
1. 覆盖对象：原文中出现的每一个名词、动词、形容词、副词，都必须出现在 words 里，并且 zh 有中文释义。
   - 动词包括实义动词及其所有变形（-s / -ed / -ing / 不规则变化）。
   - 名词含专有名词与不可数名词；形容词含 -ed / -ing 分词形容词。
   - 副词只在它是原文里独立的一个词时收录（如 rapidly / remarkably）。
2. 允许并**要求**收录下列"低价值词"，不要因为觉得简单就跳过：be / have / do / make / get / go / come / take / see / know / think / say / need / want / use / find / give / tell / work / seem / feel / become / leave / put / mean / keep / let / begin / help / show / hear / play / run / move / like / live / believe / hold / bring / happen / write / provide / sit / stand / lose / pay / meet / include / continue / set / learn / change / lead / understand / watch / follow / stop / create / speak / read / spend / grow / open / walk / win / offer / remember / love / consider / appear / buy / wait / serve / die / send / expect / build / stay / fall / cut / reach / kill / remain / suggest / raise / pass / sell / require / report / decide / pull。
3. 唯一可以排除的词：冠词、介词、连词、代词、助动词/情态动词、数词、以及 a/the/of/to/and 这类纯功能词。其余一律收录。
4. zh 绝对不能为空字符串或省略。多义词给 1-3 个义项，用中文分号隔开；以该词在本文中的意思为主。
5. word 写原形；原文用的是变形（collapsed / achievements / allocates）时，把变形放进 forms 数组。
6. 同一个词根只出现一条词条，不要重复。

【词组规则 · 空格分开的固定搭配】
1. 只要原文里有**连续两个及以上单词**共同表达一个不能靠逐词直译理解的意思，就必须把它们整体作为一个词条：
   "word": "human beings"（不是 human + beings 两条），"zh": "人类"。
   典型类型：
   - 固定名词短语：human beings / climate change / social media / public transport / mental health / carbon footprint / peer pressure / work-life balance
   - 动词短语：take place / carry out / come up with / look forward to / break down / give up / put off / end up / point out / figure out
   - 介词/连接短语：in spite of / as a result of / in terms of / on behalf of / by means of / rather than
   - 习语与固定表达：make a difference / play a role / take for granted / in the long run
2. 判定标准：如果把这个组合拆开逐词翻译，意思会变味或读不通，就应该整体收录。
   反例（不要收）：the morning / his book / very good —— 这类只是"限定词/程度词 + 普通词"，逐词能懂。
3. 词组的 word 用原文里出现的形式（小写即可），**中间用一个半角空格**；不要加前后空格。
4. 词组条目同样必须有 zh，而且译文要是这个词组的意思，不是两个词义拼起来。
   例：{"word": "human beings", "pos": "n.", "zh": "人类"}
5. 词组里的单个词，如果单独出现时也有独立含义、且原文里也这么用过，可以**同时**保留单词条目；但不要用单词条目去替代词组条目。
6. 词组不做词形变化，不需要 forms；如果原文用的是变形（如 carrying out），word 写基础形式（carry out），forms 里写原文形式。
7. 同一个词组只收一条。

【自检 · 输出前必须执行】
逐段统计：该段原文里的每个实词，是否都能在 words 里找到（原形或 forms 中任一形式）？空格分开的固定搭配是否整体成了一条？把缺的补上，直到每段实词覆盖率为 100%。

【输出格式】只输出 JSON 本体，不要 markdown 代码围栏，不要任何解释。

{
  "schema": "cet6-reader/article@1",
  "id": "文章的 kebab-case 英文短 id",
  "title": "文章英文标题",
  "subtitle": "可选：英文副标题",
  "source": "来源（如 2023 年 12 月 CET-6 阅读 / 自编）",
  "level": "CET-6",
  "tags": ["2-4 个英文主题标签"],
  "paragraphs": [
    {
      "en": "英文原文段落，逐字保留，不改写、不合并、不拆分",
      "zh": "该段中文翻译，逐句对应，不增删意思",
      "words": [
        {
          "word": "词的原形",
          "phonetic": "/音标/",
          "pos": "n. / v. / adj. / adv.",
          "zh": "中文释义（必填，不能为空）",
          "note": "可选：搭配、例句、辨析",
          "forms": ["原文中实际出现的变形"]
        },
        {
          "word": "human beings",
          "pos": "n.",
          "zh": "人类",
          "note": "空格分隔的固定搭配整体成一条，不要拆成 human + being"
        }
      ]
    }
  ]
}

【其他硬性要求】
1. paragraphs 必须和原文段落一一对应，顺序不变；每段的 en 与 zh 必须能对上。
2. 所有字符串里不要出现未转义的换行；JSON 必须能被 JSON.parse 直接解析。
3. 不要编造原文里没有的段落、标题或单词。
```

---

## ② 批量：多篇一次产出（合集）

**适用**：手上有一批原文（或一批主题），想一次导入多篇。返回的是合集文件，页面直接支持。

**一个关键限制要先说清**：模型一次输出的长度有限。要求它一次产 10 篇 + 全量词表，结果一定是后半截被截断、或者词表偷工减料。所以提示词里强制「一次最多 3 篇」，分批产出、分批导入。

```text
你是一名 CET-6 英语教学编者。我会给你多篇英文原文（或一批主题）。请按下面的「合集」格式一次性输出，每篇单独成为一个 article 对象。

【词表规则 · 必须全量】
（此处粘贴 ① 里的「词表规则 · 必须全量」六条 + 「词组规则 · 空格分开的固定搭配」七条 + 自检段落，一字不改）

【批量规则 · 很重要】
1. 一次最多输出 3 篇。如果素材超过 3 篇，只输出前 3 篇，并在最后告诉我"还有 N 篇未处理"，等我再发一次继续。
2. 每篇的 id 必须唯一（kebab-case）。重复的 id 会互相覆盖。
3. 不要为了省 token 压缩词表；词表漏了就是不合格。允许输出很长的 JSON。
4. 如果某篇原文太长（超过 1200 词）或词表补不全，宁可这一批少放一篇，也不要漏词。

【输出格式】只输出 JSON 本体，不要 markdown 代码围栏，不要任何解释。

{
  "schema": "cet6-reader/collection@1",
  "articles": [
    {
      "schema": "cet6-reader/article@1",
      "id": "article-one-id",
      "title": "First Article Title",
      "subtitle": "可选副标题",
      "source": "来源",
      "level": "CET-6",
      "tags": ["tag-a", "tag-b"],
      "paragraphs": [
        {
          "en": "英文段落",
          "zh": "中文翻译",
          "words": [
            { "word": "原形", "phonetic": "/音标/", "pos": "n.", "zh": "中文释义", "note": "可选搭配", "forms": ["原文变形"] }
          ]
        }
      ]
    }
  ]
}

【自检】逐篇检查：每篇每段的实词是否 100% 出现在 words 里，且 zh 都非空。确认后再输出。
```

**分批导入操作**：把 10 篇原文按 3 / 3 / 3 / 1 拆开，每次发一组 → 粘贴导入 → 下一组。导入时 id 不同就是新增，相同就是覆盖，可以反复试。

---

## ③ 已有 JSON → 补全词表并自检

**适用**：文章已经在页面里，但「词表覆盖」显示没铺满。页面里点「词表覆盖 → 复制「补全词表」提示词」，会自动把缺失词按段落填进提示词，直接发给模型。

```text
下面是一篇已经整理好的「CET-6 精读本」文章 JSON。它的词表没有铺满：正文里还有实词缺少中文释义。

请补齐词表并输出完整 JSON。

【词表规则 · 必须全量】
（此处粘贴 ① 里的「词表规则 · 必须全量」六条 + 「词组规则 · 空格分开的固定搭配」七条，一字不改）

【补充规则】
1. 不改动 title、id、source、paragraphs 里 en 和 zh 的任何字符。
2. 保留已有的全部词条；已有词条缺 phonetic / pos / note 的可以补，但已有的 zh 不要改，除非明显是错的。
3. 优先处理我给出的「缺失词清单」；清单没覆盖到的也要自己再扫一遍。
4. 输出结构必须和输入完全一致，保证能直接重新导入覆盖旧文章；导入时错题本记录保留。
5. 只输出完整 JSON，不要 markdown 代码围栏，不要解释改了什么。

【缺失词清单（页面「词表覆盖」里可以一键复制）】
<<<把缺失词按段落粘贴到这里；没有清单就写「无，请自行扫描」>>>

【待补全的 JSON】
<<<在这里粘贴现有文章的 JSON>>>
```

---

## ④ 只给主题 → 原创文章

**适用**：手头没有素材，让模型按 CET-6 难度先写一篇。词表规则与 ① 相同。

```text
你是一名 CET-6 命题人。请围绕我给出的主题，原创一篇适合 CET-6 精读的英文短文，并整理成可以直接导入「CET-6 精读本」的 JSON。

【文章要求】
- 5-7 段，总长 600-850 词，议论文或说明文，观点清楚、有论证。
- 语言难度对标 CET-6 阅读：句式有变化（定语从句、分词结构、插入语），但不要生僻到读不下去。
- 不要出现真实人名、机构名；不要写成 AI 味很重的"首先其次最后"。
- 每段配准确、通顺的中文翻译。

【词表规则 · 必须全量】
（此处粘贴 ① 里的「词表规则 · 必须全量」六条 + 「词组规则 · 空格分开的固定搭配」七条 + 自检段落，一字不改）

【输出格式】只输出 JSON 本体，不要 markdown 代码围栏，不要任何解释。

{
  "schema": "cet6-reader/article@1",
  "id": "kebab-case 英文短 id",
  "title": "文章英文标题",
  "subtitle": "可选英文副标题",
  "source": "Original practice passage",
  "level": "CET-6",
  "tags": ["2-4 个英文主题标签"],
  "paragraphs": [
    {
      "en": "英文段落",
      "zh": "中文翻译",
      "words": [
        { "word": "原形", "phonetic": "/音标/", "pos": "v.", "zh": "中文释义", "note": "可选搭配", "forms": ["原文变形"] }
      ]
    }
  ]
}
```

---

## 格式模板（单篇 · 最小可用）

```json
{
  "schema": "cet6-reader/article@1",
  "id": "the-title-in-kebab-case",
  "title": "Article Title in English",
  "source": "Original practice passage",
  "level": "CET-6",
  "tags": ["topic-one", "topic-two"],
  "paragraphs": [
    {
      "en": "For example, human beings learn by imitation.",
      "zh": "例如，人类通过模仿来学习。",
      "words": [
        {
          "word": "example",
          "phonetic": "/ɪɡˈzɑːmpl/",
          "pos": "n.",
          "zh": "例子；范例",
          "note": "for example 例如",
          "forms": ["examples"]
        },
        {
          "word": "human beings",
          "pos": "n.",
          "zh": "人类",
          "note": "空格分隔的固定搭配整体成一条"
        },
        {
          "word": "imitation",
          "phonetic": "/ˌɪmɪˈteɪʃn/",
          "pos": "n.",
          "zh": "模仿；仿效"
        }
      ]
    }
  ]
}
```

## 格式模板（批量合集）

```json
{
  "schema": "cet6-reader/collection@1",
  "articles": [
    { "id": "article-one", "title": "First Article", "paragraphs": [ ... ] },
    { "id": "article-two", "title": "Second Article", "paragraphs": [ ... ] }
  ]
}
```

对应文件：`data/template.json`、`data/collection-template.json`、`data/schema.json`。

## 导入规则（写死的，别猜）

| 规则 | 说明 |
| --- | --- |
| 支持的顶层形状 | 单篇文章 / 文章数组 / `{ "articles": [...] }` 合集 / 备份文件（`collection` 键也认） |
| 必填 | `paragraphs`（或 `content` 纯文本，用空行分段），每段至少 `en` |
| `zh` 可选 | 没有译文也能读，只是「显示译文」时该段没有内容 |
| `words` 两种写法 | 数组 `[{word, zh, ...}]`，或词典 `{ "collapse": "崩溃；瓦解" }` |
| 同 `id` | 覆盖旧文章（错题本记录保留）；没给 `id` 就用标题生成 |
| 批内 id 重复 | 后一篇自动加后缀，不会互相覆盖 |
| 批量部分失败 | 好的照常导入，坏的单独列出来，不会整批丢 |
| 「只校验不导入」 | 先把每篇的段数/词数/覆盖率列成表，不动任何数据 |
| 变形 | 查词时先精确匹配，再按规则回退到原形（-s / -ed / -ing / -ies / -ly 等）；更稳的做法还是写 `forms` |
| 词组 | 词表里带空格的条目视为固定搭配，正文里会**整体**识别成一个可点单元（`human beings` 不会拆成 human + beings）；匹配不区分大小写、容忍多个空格。词组不做词形回退，变形请写进 `forms` |
| 未收录词 | 照样标红、照样进错题本，卡片里可以现场补中文 |
| 词表覆盖 | 页面按「实词集合」算覆盖率，列出每段还缺哪些词，可一键复制清单或补全提示词 |
| 数据位置 | 全部在浏览器 `localStorage`（键名 `cet6-reader.v1`），不联网、不上传 |
