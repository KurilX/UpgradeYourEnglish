/* ============================================================
   CET-6 精读本 — bundled sample data, prompts & JSON template
   （本文件不联网；所有内容都随页面本地加载）
   ============================================================ */

window.CONTENT = (() => {
  'use strict';

  const template = {
    schema: 'cet6-reader/article@1',
    id: 'the-title-in-kebab-case',
    title: 'Article Title in English',
    subtitle: 'Optional one-line English subtitle',
    source: 'Where the passage comes from',
    level: 'CET-6',
    tags: ['topic-one', 'topic-two'],
    paragraphs: [
      {
        en: 'For example, human beings learn by imitation and make decisions.',
        zh: '例如，人类通过模仿来学习并做出决定。',
        words: [
          {
            word: 'example',
            phonetic: '/ɪɡˈzɑːmpl/',
            pos: 'n.',
            zh: '例子；范例',
            note: 'for example 例如；set an example 树立榜样',
            forms: ['examples'],
            family: [
              { word: 'exemplary', pos: 'adj.', zh: '模范的；典范的' },
              { word: 'exemplify', pos: 'v.', zh: '举例说明；是……的典范' },
            ],
          },
          {
            word: 'human beings',
            pos: 'n.',
            zh: '人类',
            note: '空格分隔的固定搭配要整体作为一个词条，不要拆成 human + being 两条',
          },
          {
            word: 'decide',
            phonetic: '/dɪˈsaɪd/',
            pos: 'v.',
            zh: '决定；下定决心',
            forms: ['decided', 'deciding'],
            family: [
              { word: 'decision', pos: 'n.', zh: '决定；决心' },
              { word: 'decisive', pos: 'adj.', zh: '决定性的；果断的' },
              { word: 'decisively', pos: 'adv.', zh: '果断地；决定性地' },
              { word: 'undecided', pos: 'adj.', zh: '未决定的；犹豫不决的' },
            ],
          },
          {
            word: 'imitation',
            phonetic: '/ˌɪmɪˈteɪʃn/',
            pos: 'n.',
            zh: '模仿；仿效',
            note: 'learn by imitation 通过模仿学习',
            family: [
              { word: 'imitate', pos: 'v.', zh: '模仿；仿效' },
              { word: 'imitative', pos: 'adj.', zh: '模仿的；仿效的' },
            ],
          },
        ],
      },
    ],
  };

  const collection = {
    schema: 'cet6-reader/collection@1',
    articles: [template],
  };

  /* ------------------------------------------------------------
     词组规则：空格分开但合起来有独立含义的组合，必须整体收成一个词条
     ------------------------------------------------------------ */
  const PHRASE_RULES = `【词组规则 · 空格分开的固定搭配】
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
7. 同一个词组只收一条。`;

  /* ------------------------------------------------------------
     全量词表规则：名词 / 动词 / 形容词 / 副词 全部要收，且 zh 不能为空
     ------------------------------------------------------------ */
  const FULL_COVERAGE_RULES = `【词表规则 · 必须全量】
1. 覆盖对象：原文中出现的**每一个名词、动词、形容词、副词**，都必须出现在 words 里，并且 zh 有中文释义。
   - 动词包括限定形式（is / has / does）之外的实义动词及其所有变形（-s / -ed / -ing / 不规则变化）。
   - 名词含专有名词与不可数名词；形容词含 -ed / -ing 分词形容词。
   - 副词只在它是原文里独立的一个词时收录（如 rapidly / remarkably）；-ly 结尾但文中是形容词的不算。
2. 允许并**要求**收录下列"低价值词"，不要因为觉得简单就跳过：be / have / do / make / get / go / come / take / see / know / think / say / need / want / use / find / give / tell / work / seem / feel / become / leave / put / mean / keep / let / begin / help / show / hear / play / run / move / like / live / believe / hold / bring / happen / write / provide / sit / stand / lose / pay / meet / include / continue / set / learn / change / lead / understand / watch / follow / stop / create / speak / read / spend / grow / open / walk / win / offer / remember / love / consider / appear / buy / wait / serve / die / send / expect / build / stay / fall / cut / reach / kill / remain / suggest / raise / pass / sell / require / report / decide / pull。
3. 唯一可以排除的词：冠词、介词、连词、代词、助动词/情态动词、数词、以及 a/the/of/to/and 这类纯功能词。其余一律收录。
4. zh 绝对不能为空字符串或省略。若是多义词，给 1-3 个义项，用中文分号隔开；以该词在本文中的意思为主。
5. word 写原形；原文用的是变形（collapsed / achievements / allocates）时，把变形放进 forms 数组。没有常见原形的词直接写原文拼写。
6. 同一个词根只出现一条词条，不要重复。
7. **同词根派生词**：对每个实词（名词/动词/形容词/副词），如果它有常见的派生词（如 decide → decision / decisive / decidedly），必须在该词条里加一个 family 数组，列出派生词及其含义。格式：
   "family": [
     { "word": "decision", "pos": "n.", "zh": "决定；决心" },
     { "word": "decisive", "pos": "adj.", "zh": "决定性的；果断的" }
   ]
   规则：
   - family 里的每个派生词必须有 word + zh，pos 尽量给（n./v./adj./adv.）；phonetic、note 可选。
   - 派生词范围：常见名词化（decide→decision）、形容词化（decide→decisive）、副词化（decide→decisively）、反义加前缀（accurate→inaccurate）、使动加前缀（able→enable）等。
   - 只列 CET-6 级别常见的派生词，不要列生僻变体；每个词条 2-4 个派生词即可。
   - 如果某词没有常见派生词（如 January、routine 这类），可以省略 family 字段。
   - 词组（如 human beings）不需要 family。

${PHRASE_RULES}

【自检 · 输出前必须执行】
逐段统计：该段原文里的每个实词，是否都能在 words 里找到（原形或 forms 中任一形式）？词组是否整体作为一个词条收录？
把缺的补上，直到每段实词覆盖率为 100%。
在 JSON 之外**不要**额外输出自检结果；自检只影响你输出的内容。`;

  const prompts = {
    article: {
      title: '① 已有原文 → 全量词表 JSON',
      prompt: `你是一名 CET-6 英语教学编者。我会给你一段英文原文和它的中文翻译。请在不改写英文原文、不改动中文译文的前提下，把它整理成一份可以直接导入「CET-6 精读本」的 JSON。

${FULL_COVERAGE_RULES}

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
          "forms": ["原文中实际出现的变形"],
          "family": [
            { "word": "派生词1", "pos": "n.", "zh": "中文含义" },
            { "word": "派生词2", "pos": "adj.", "zh": "中文含义" }
          ]
        }
      ]
    }
  ]
}

【其他硬性要求】
1. paragraphs 必须和原文段落一一对应，顺序不变；每段的 en 与 zh 必须能对上。
2. 所有字符串里不要出现未转义的换行；JSON 必须能被 JSON.parse 直接解析。
3. 不要编造原文里没有的段落、标题或单词。`,
    },

    batch: {
      title: '② 批量：多篇一次产出（合集）',
      prompt: `你是一名 CET-6 英语教学编者。我会给你**多篇**英文原文（或一批主题）。请按下面的「合集」格式一次性输出，每篇单独成为一个 article 对象。

${FULL_COVERAGE_RULES}

【批量规则 · 很重要】
1. 一次最多输出 **3 篇**。如果素材超过 3 篇，只输出前 3 篇，并在最后告诉我"还有 N 篇未处理"，等我再发一次继续。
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

【自检】逐篇检查：每篇每段的实词是否 100% 出现在 words 里，且 zh 都非空。确认后再输出。`,
    },

    expand: {
      title: '③ 已有 JSON → 补全词表并自检',
      prompt: `下面是一篇已经整理好的「CET-6 精读本」文章 JSON。它的词表没有铺满：正文里还有实词缺少中文释义。

请补齐词表并输出完整 JSON。

${FULL_COVERAGE_RULES}

【补充规则】
1. **不改动** title、id、source、paragraphs 里 en 和 zh 的任何字符。
2. 保留已有的全部词条；已有词条缺 phonetic / pos / note 的可以补，但**已有的 zh 不要改**，除非明显是错的。
3. 优先处理我给出的「缺失词清单」；清单没覆盖到的也要自己再扫一遍。
4. 输出结构必须和输入完全一致，保证能直接重新导入覆盖旧文章；导入时错题本记录保留。
5. 只输出完整 JSON，不要 markdown 代码围栏，不要解释改了什么。

【缺失词清单（页面「词表覆盖」里可以一键复制）】
<<<把缺失词按段落粘贴到这里；没有清单就写「无，请自行扫描」>>>

【待补全的 JSON】
<<<在这里粘贴现有文章的 JSON>>>`,
    },

    create: {
      title: '④ 只给主题 → 原创文章',
      prompt: `你是一名 CET-6 命题人。请围绕我给出的主题，原创一篇适合 CET-6 精读的英文短文，并整理成可以直接导入「CET-6 精读本」的 JSON。

【文章要求】
- 5-7 段，总长 600-850 词，议论文或说明文，观点清楚、有论证。
- 语言难度对标 CET-6 阅读：句式有变化（定语从句、分词结构、插入语），但不要生僻到读不下去。
- 不要出现真实人名、机构名；不要写成 AI 味很重的"首先其次最后"。
- 每段配准确、通顺的中文翻译。

${FULL_COVERAGE_RULES}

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
}`,
    },
  };

  /* 内置示例文章：与 data/example-*.json 内容一致 */
  const sampleArticles = [
    {
      "schema": "cet6-reader/article@1",
      "id": "architecture-of-everyday-habits",
      "title": "The Architecture of Everyday Habits",
      "subtitle": "Why willpower is the least reliable tool in your kit",
      "source": "Original practice passage",
      "level": "CET-6",
      "tags": [
        "psychology",
        "habits",
        "reading"
      ],
      "paragraphs": [
        {
          "en": "Every January, millions of people resolve to read more, exercise regularly, or finally learn a language. By March, most of those resolutions have quietly collapsed. The usual explanation is a lack of discipline, but that verdict is both unkind and inaccurate. What fails is rarely the person; it is the plan. Habits are not moral achievements but architectural ones, built from cues, routines, and rewards that fit the shape of an ordinary day.",
          "zh": "每年一月，数以百万计的人下定决心要多读书、规律锻炼，或者终于学会一门语言。到了三月，这些决心大多已经悄无声息地瓦解了。人们通常把这解释为缺乏自律，但这个判断既苛刻又不准确。失败的很少是人本身，而是计划。习惯不是道德上的成就，而是结构上的成就——由线索、惯常行为和奖赏搭建而成，并且贴合普通一天的形状。",
          "words": [
            {
              "word": "resolve",
              "phonetic": "/rɪˈzɒlv/",
              "pos": "v.",
              "zh": "决心；决定",
              "note": "resolve to do sth 下定决心做某事"
            },
            {
              "word": "collapse",
              "phonetic": "/kəˈlæps/",
              "pos": "v.",
              "zh": "崩溃；瓦解；倒塌",
              "note": "talks collapse 谈判破裂",
              "forms": [
                "collapsed"
              ]
            },
            {
              "word": "discipline",
              "phonetic": "/ˈdɪsɪplɪn/",
              "pos": "n.",
              "zh": "自律；纪律；学科",
              "note": "lack of discipline 缺乏自律"
            },
            {
              "word": "verdict",
              "phonetic": "/ˈvɜːdɪkt/",
              "pos": "n.",
              "zh": "判断；结论；（陪审团的）裁决",
              "note": "reach a verdict 作出裁决"
            },
            {
              "word": "inaccurate",
              "phonetic": "/ɪnˈækjərət/",
              "pos": "adj.",
              "zh": "不准确的；有偏差的",
              "note": "an inaccurate description 不准确的描述"
            },
            {
              "word": "achievement",
              "phonetic": "/əˈtʃiːvmənt/",
              "pos": "n.",
              "zh": "成就；成绩；达成",
              "note": "a sense of achievement 成就感",
              "forms": [
                "achievements"
              ]
            },
            {
              "word": "architectural",
              "phonetic": "/ˌɑːkɪˈtektʃərəl/",
              "pos": "adj.",
              "zh": "结构上的；建筑学的",
              "note": "此处引申为“结构层面的”"
            },
            {
              "word": "january",
              "phonetic": "/ˈdʒænjuəri/",
              "pos": "n.",
              "zh": "一月",
              "note": "首字母大写，指一月"
            },
            {
              "word": "million",
              "phonetic": "/ˈmɪljən/",
              "pos": "n.",
              "zh": "百万；数以百万计",
              "note": "millions of people 数以百万计的人",
              "forms": [
                "millions"
              ]
            },
            {
              "word": "people",
              "phonetic": "/ˈpiːpl/",
              "pos": "n.",
              "zh": "人们；人民"
            },
            {
              "word": "read",
              "phonetic": "/riːd/",
              "pos": "v.",
              "zh": "阅读；读"
            },
            {
              "word": "exercise",
              "phonetic": "/ˈeksəsaɪz/",
              "pos": "v.",
              "zh": "锻炼；运动",
              "note": "exercise regularly 规律锻炼"
            },
            {
              "word": "regularly",
              "phonetic": "/ˈreɡjələli/",
              "pos": "adv.",
              "zh": "规律地；定期地"
            },
            {
              "word": "finally",
              "phonetic": "/ˈfaɪnəli/",
              "pos": "adv.",
              "zh": "最终；终于"
            },
            {
              "word": "learn",
              "phonetic": "/lɜːn/",
              "pos": "v.",
              "zh": "学习；学会"
            },
            {
              "word": "language",
              "phonetic": "/ˈlæŋɡwɪdʒ/",
              "pos": "n.",
              "zh": "语言"
            },
            {
              "word": "march",
              "phonetic": "/mɑːtʃ/",
              "pos": "n.",
              "zh": "三月",
              "note": "首字母大写，指三月"
            },
            {
              "word": "resolution",
              "phonetic": "/ˌrezəˈluːʃn/",
              "pos": "n.",
              "zh": "决心；决议",
              "note": "New Year's resolution 新年决心",
              "forms": [
                "resolutions"
              ]
            },
            {
              "word": "quietly",
              "phonetic": "/ˈkwaɪətli/",
              "pos": "adv.",
              "zh": "安静地；悄无声息地"
            },
            {
              "word": "usual",
              "phonetic": "/ˈjuːʒuəl/",
              "pos": "adj.",
              "zh": "通常的；惯常的"
            },
            {
              "word": "explanation",
              "phonetic": "/ˌekspləˈneɪʃn/",
              "pos": "n.",
              "zh": "解释；说明"
            },
            {
              "word": "lack",
              "phonetic": "/læk/",
              "pos": "n.",
              "zh": "缺乏；不足",
              "note": "a lack of discipline 缺乏自律"
            },
            {
              "word": "unkind",
              "phonetic": "/ʌnˈkaɪnd/",
              "pos": "adj.",
              "zh": "不友善的；苛刻的"
            },
            {
              "word": "fail",
              "phonetic": "/feɪl/",
              "pos": "v.",
              "zh": "失败；未能做到",
              "forms": [
                "fails"
              ]
            },
            {
              "word": "rarely",
              "phonetic": "/ˈreəli/",
              "pos": "adv.",
              "zh": "很少；难得"
            },
            {
              "word": "person",
              "phonetic": "/ˈpɜːsn/",
              "pos": "n.",
              "zh": "人；个人"
            },
            {
              "word": "plan",
              "phonetic": "/plæn/",
              "pos": "n.",
              "zh": "计划；方案"
            },
            {
              "word": "habit",
              "phonetic": "/ˈhæbɪt/",
              "pos": "n.",
              "zh": "习惯",
              "forms": [
                "habits"
              ]
            },
            {
              "word": "moral",
              "phonetic": "/ˈmɒrəl/",
              "pos": "adj.",
              "zh": "道德的；道义上的",
              "note": "moral achievement 道德上的成就"
            },
            {
              "word": "build",
              "phonetic": "/bɪld/",
              "pos": "v.",
              "zh": "建立；搭建；建造",
              "forms": [
                "built"
              ]
            },
            {
              "word": "cue",
              "phonetic": "/kjuː/",
              "pos": "n.",
              "zh": "提示；线索",
              "forms": [
                "cues"
              ]
            },
            {
              "word": "routine",
              "phonetic": "/ruːˈtiːn/",
              "pos": "n.",
              "zh": "惯常行为；惯例",
              "forms": [
                "routines"
              ]
            },
            {
              "word": "reward",
              "phonetic": "/rɪˈwɔːd/",
              "pos": "n.",
              "zh": "奖赏；回报",
              "forms": [
                "rewards"
              ]
            },
            {
              "word": "fit",
              "phonetic": "/fɪt/",
              "pos": "v.",
              "zh": "适合；贴合"
            },
            {
              "word": "shape",
              "phonetic": "/ʃeɪp/",
              "pos": "n.",
              "zh": "形状；形态"
            },
            {
              "word": "ordinary",
              "phonetic": "/ˈɔːdnri/",
              "pos": "adj.",
              "zh": "普通的；平常的"
            },
            {
              "word": "day",
              "phonetic": "/deɪ/",
              "pos": "n.",
              "zh": "一天；日子"
            },
            {
              "word": "every",
              "phonetic": "/ˈevri/",
              "pos": "adj.",
              "zh": "每一个；每隔",
              "note": "every January 每年一月"
            },
            {
              "word": "more",
              "phonetic": "/mɔː(r)/",
              "pos": "adv.",
              "zh": "更；更多",
              "note": "read more 多读一些"
            },
            {
              "word": "most",
              "phonetic": "/məʊst/",
              "pos": "adj.",
              "zh": "大多数的；大部分的",
              "note": "most of those 其中大多数"
            },
            {
              "word": "both",
              "phonetic": "/bəʊθ/",
              "pos": "adj.",
              "zh": "两者都；两个都",
              "note": "both unkind and inaccurate 既苛刻又不准确"
            }
          ]
        },
        {
          "en": "Behavioral scientists describe a habit as a loop. A cue—a time, a place, a feeling, or a preceding action—triggers a routine, and the routine delivers some reward that the brain learns to anticipate. Once the loop is established, the behavior requires remarkably little conscious effort. This is why habits feel automatic: the decision has been delegated to the environment. It also explains why simply deciding to change is so ineffective. A decision is a momentary event; a habit is a structure that survives long after the decision has been forgotten.",
          "zh": "行为科学家把习惯描述成一个回路。一个线索——一个时间、一个地点、一种感受，或者一个先前的动作——触发一个惯常行为，而这个行为带来某种奖赏，大脑学会去期待它。回路一旦建立，这个行为只需要极少的意识努力。这就是为什么习惯感觉是自动的：决定已经被移交给了环境。这也解释了为什么仅仅下决心改变如此无效。决定是一个瞬间事件；习惯是一种结构，在决定被遗忘很久之后仍然存续。",
          "words": [
            {
              "word": "behavioral",
              "phonetic": "/bɪˈheɪvjərəl/",
              "pos": "adj.",
              "zh": "行为的；行为学的"
            },
            {
              "word": "loop",
              "phonetic": "/luːp/",
              "pos": "n.",
              "zh": "回路；循环",
              "note": "a feedback loop 反馈回路"
            },
            {
              "word": "cue",
              "phonetic": "/kjuː/",
              "pos": "n.",
              "zh": "提示；线索；暗示",
              "note": "a visual cue 视觉提示",
              "forms": [
                "cues"
              ]
            },
            {
              "word": "trigger",
              "phonetic": "/ˈtrɪɡə(r)/",
              "pos": "v.",
              "zh": "触发；引发",
              "note": "trigger a reaction 引发反应",
              "forms": [
                "triggers"
              ]
            },
            {
              "word": "routine",
              "phonetic": "/ruːˈtiːn/",
              "pos": "n.",
              "zh": "惯常行为；惯例；日常生活",
              "note": "a morning routine 早晨的固定流程",
              "forms": [
                "routines"
              ]
            },
            {
              "word": "reward",
              "phonetic": "/rɪˈwɔːd/",
              "pos": "n.",
              "zh": "奖赏；回报；报酬",
              "forms": [
                "rewards"
              ]
            },
            {
              "word": "anticipate",
              "phonetic": "/ænˈtɪsɪpeɪt/",
              "pos": "v.",
              "zh": "预期；预料；期待",
              "note": "anticipate problems 预见问题"
            },
            {
              "word": "conscious",
              "phonetic": "/ˈkɒnʃəs/",
              "pos": "adj.",
              "zh": "有意识的；察觉到的",
              "note": "conscious effort 有意识的努力"
            },
            {
              "word": "delegate",
              "phonetic": "/ˈdelɪɡeɪt/",
              "pos": "v.",
              "zh": "委托；移交（权力、任务）",
              "note": "delegate authority 授权",
              "forms": [
                "delegated"
              ]
            },
            {
              "word": "momentary",
              "phonetic": "/ˈməʊməntri/",
              "pos": "adj.",
              "zh": "瞬间的；短暂的"
            },
            {
              "word": "survive",
              "phonetic": "/səˈvaɪv/",
              "pos": "v.",
              "zh": "存活；存续；比……活得久",
              "forms": [
                "survives"
              ]
            },
            {
              "word": "scientist",
              "phonetic": "/ˈsaɪəntɪst/",
              "pos": "n.",
              "zh": "科学家",
              "forms": [
                "scientists"
              ]
            },
            {
              "word": "describe",
              "phonetic": "/dɪˈskraɪb/",
              "pos": "v.",
              "zh": "描述；形容"
            },
            {
              "word": "habit",
              "phonetic": "/ˈhæbɪt/",
              "pos": "n.",
              "zh": "习惯",
              "forms": [
                "habits"
              ]
            },
            {
              "word": "time",
              "phonetic": "/taɪm/",
              "pos": "n.",
              "zh": "时间；时刻"
            },
            {
              "word": "place",
              "phonetic": "/pleɪs/",
              "pos": "n.",
              "zh": "地点；地方"
            },
            {
              "word": "feeling",
              "phonetic": "/ˈfiːlɪŋ/",
              "pos": "n.",
              "zh": "感受；感觉"
            },
            {
              "word": "preceding",
              "phonetic": "/prɪˈsiːdɪŋ/",
              "pos": "adj.",
              "zh": "先前的；在前的"
            },
            {
              "word": "action",
              "phonetic": "/ˈækʃn/",
              "pos": "n.",
              "zh": "行动；动作"
            },
            {
              "word": "deliver",
              "phonetic": "/dɪˈlɪvə(r)/",
              "pos": "v.",
              "zh": "传递；给予；递送",
              "forms": [
                "delivers"
              ]
            },
            {
              "word": "brain",
              "phonetic": "/breɪn/",
              "pos": "n.",
              "zh": "大脑"
            },
            {
              "word": "learn",
              "phonetic": "/lɜːn/",
              "pos": "v.",
              "zh": "学习；学会；习得",
              "forms": [
                "learns"
              ]
            },
            {
              "word": "establish",
              "phonetic": "/ɪˈstæblɪʃ/",
              "pos": "v.",
              "zh": "建立；确立",
              "forms": [
                "established"
              ]
            },
            {
              "word": "behavior",
              "phonetic": "/bɪˈheɪvjə(r)/",
              "pos": "n.",
              "zh": "行为；举止"
            },
            {
              "word": "require",
              "phonetic": "/rɪˈkwaɪə(r)/",
              "pos": "v.",
              "zh": "需要；要求",
              "forms": [
                "requires"
              ]
            },
            {
              "word": "remarkably",
              "phonetic": "/rɪˈmɑːkəbli/",
              "pos": "adv.",
              "zh": "显著地；非常；引人注目地"
            },
            {
              "word": "little",
              "phonetic": "/ˈlɪtl/",
              "pos": "adj.",
              "zh": "很少的；少量的"
            },
            {
              "word": "effort",
              "phonetic": "/ˈefət/",
              "pos": "n.",
              "zh": "努力；气力"
            },
            {
              "word": "feel",
              "phonetic": "/fiːl/",
              "pos": "v.",
              "zh": "感觉；觉得"
            },
            {
              "word": "automatic",
              "phonetic": "/ˌɔːtəˈmætɪk/",
              "pos": "adj.",
              "zh": "自动的；无意识的"
            },
            {
              "word": "decision",
              "phonetic": "/dɪˈsɪʒn/",
              "pos": "n.",
              "zh": "决定；决策"
            },
            {
              "word": "environment",
              "phonetic": "/ɪnˈvaɪrənmənt/",
              "pos": "n.",
              "zh": "环境；周围状况"
            },
            {
              "word": "explain",
              "phonetic": "/ɪkˈspleɪn/",
              "pos": "v.",
              "zh": "解释；说明",
              "forms": [
                "explains"
              ]
            },
            {
              "word": "simply",
              "phonetic": "/ˈsɪmpli/",
              "pos": "adv.",
              "zh": "仅仅；只不过；简单地"
            },
            {
              "word": "decide",
              "phonetic": "/dɪˈsaɪd/",
              "pos": "v.",
              "zh": "决定；下决心",
              "forms": [
                "deciding"
              ]
            },
            {
              "word": "change",
              "phonetic": "/tʃeɪndʒ/",
              "pos": "v.",
              "zh": "改变；变化"
            },
            {
              "word": "ineffective",
              "phonetic": "/ˌɪnɪˈfektɪv/",
              "pos": "adj.",
              "zh": "无效的；不起作用的"
            },
            {
              "word": "event",
              "phonetic": "/ɪˈvent/",
              "pos": "n.",
              "zh": "事件；事情"
            },
            {
              "word": "structure",
              "phonetic": "/ˈstrʌktʃə(r)/",
              "pos": "n.",
              "zh": "结构；构造"
            },
            {
              "word": "long",
              "phonetic": "/lɒŋ/",
              "pos": "adv.",
              "zh": "长久地；很久地",
              "note": "long after 在……很久之后"
            },
            {
              "word": "forget",
              "phonetic": "/fəˈɡet/",
              "pos": "v.",
              "zh": "忘记；遗忘",
              "forms": [
                "forgotten"
              ]
            },
            {
              "word": "why",
              "phonetic": "/waɪ/",
              "pos": "adv.",
              "zh": "为什么；……的原因"
            },
            {
              "word": "also",
              "phonetic": "/ˈɔːlsəʊ/",
              "pos": "adv.",
              "zh": "也；还；此外",
              "note": "It also explains why... 这也解释了为什么……"
            },
            {
              "word": "some",
              "phonetic": "/sʌm/",
              "pos": "adj.",
              "zh": "某种；一些",
              "note": "some reward 某种奖赏"
            }
          ]
        },
        {
          "en": "The practical implication is that we should stop negotiating with ourselves and start editing our surroundings. If you want to read more, leave the book on the pillow and the phone in another room. If you want to snack less, stop buying snacks. Researchers call this adding friction: every additional step between you and an unwanted behavior makes it less likely. The same principle works in reverse for behaviors you want to encourage. Make the desirable action the path of least resistance, and it will begin to happen without drama.",
          "zh": "实际的启示是：我们应该停止和自己讨价还价，转而改造周围的环境。如果你想多读书，就把书放在枕头上，把手机放到另一个房间。如果你想少吃零食，就别再买零食。研究者把这叫作增加阻力：你和不想做的行为之间每多一道步骤，它发生的可能性就低一分。同样的原理反过来也适用于你想鼓励的行为。让可取的行动成为阻力最小的路径，它就会不声不响地开始发生。",
          "words": [
            {
              "word": "implication",
              "phonetic": "/ˌɪmplɪˈkeɪʃn/",
              "pos": "n.",
              "zh": "含义；启示；牵连",
              "note": "the practical implications 实际影响"
            },
            {
              "word": "negotiate",
              "phonetic": "/nɪˈɡəʊʃieɪt/",
              "pos": "v.",
              "zh": "谈判；协商；越过（障碍）",
              "note": "negotiate with oneself 和自己讨价还价",
              "forms": [
                "negotiating"
              ]
            },
            {
              "word": "surroundings",
              "phonetic": "/səˈraʊndɪŋz/",
              "pos": "n.",
              "zh": "周围环境；环境"
            },
            {
              "word": "friction",
              "phonetic": "/ˈfrɪkʃn/",
              "pos": "n.",
              "zh": "摩擦；阻力",
              "note": "add friction 增加阻力"
            },
            {
              "word": "additional",
              "phonetic": "/əˈdɪʃənl/",
              "pos": "adj.",
              "zh": "额外的；附加的"
            },
            {
              "word": "resistance",
              "phonetic": "/rɪˈzɪstəns/",
              "pos": "n.",
              "zh": "阻力；抵抗",
              "note": "the path of least resistance 阻力最小的路径"
            },
            {
              "word": "desirable",
              "phonetic": "/dɪˈzaɪərəbl/",
              "pos": "adj.",
              "zh": "可取的；值得向往的"
            },
            {
              "word": "drama",
              "phonetic": "/ˈdrɑːmə/",
              "pos": "n.",
              "zh": "戏剧性；戏剧",
              "note": "without drama 不声不响地"
            },
            {
              "word": "practical",
              "phonetic": "/ˈpræktɪkl/",
              "pos": "adj.",
              "zh": "实际的；实用的"
            },
            {
              "word": "stop",
              "phonetic": "/stɒp/",
              "pos": "v.",
              "zh": "停止；不再做"
            },
            {
              "word": "start",
              "phonetic": "/stɑːt/",
              "pos": "v.",
              "zh": "开始；着手"
            },
            {
              "word": "edit",
              "phonetic": "/ˈedɪt/",
              "pos": "v.",
              "zh": "编辑；修改；改造",
              "note": "此处引申为“改造（环境）”",
              "forms": [
                "editing"
              ]
            },
            {
              "word": "want",
              "phonetic": "/wɒnt/",
              "pos": "v.",
              "zh": "想要；希望"
            },
            {
              "word": "read",
              "phonetic": "/riːd/",
              "pos": "v.",
              "zh": "阅读；读"
            },
            {
              "word": "leave",
              "phonetic": "/liːv/",
              "pos": "v.",
              "zh": "留下；放置；离开"
            },
            {
              "word": "book",
              "phonetic": "/bʊk/",
              "pos": "n.",
              "zh": "书；书籍"
            },
            {
              "word": "pillow",
              "phonetic": "/ˈpɪləʊ/",
              "pos": "n.",
              "zh": "枕头"
            },
            {
              "word": "phone",
              "phonetic": "/fəʊn/",
              "pos": "n.",
              "zh": "手机；电话"
            },
            {
              "word": "room",
              "phonetic": "/ruːm/",
              "pos": "n.",
              "zh": "房间；屋子"
            },
            {
              "word": "snack",
              "phonetic": "/snæk/",
              "pos": "n.",
              "zh": "零食；点心",
              "note": "snack 也可作动词，指吃零食",
              "forms": [
                "snacks"
              ]
            },
            {
              "word": "less",
              "phonetic": "/les/",
              "pos": "adv.",
              "zh": "更少地；较少地",
              "note": "snack less 少吃零食"
            },
            {
              "word": "buy",
              "phonetic": "/baɪ/",
              "pos": "v.",
              "zh": "买；购买",
              "forms": [
                "buying"
              ]
            },
            {
              "word": "researcher",
              "phonetic": "/rɪˈsɜːtʃə(r)/",
              "pos": "n.",
              "zh": "研究者；研究人员",
              "forms": [
                "researchers"
              ]
            },
            {
              "word": "call",
              "phonetic": "/kɔːl/",
              "pos": "v.",
              "zh": "称呼；把……叫作；打电话"
            },
            {
              "word": "add",
              "phonetic": "/æd/",
              "pos": "v.",
              "zh": "增加；添加",
              "forms": [
                "adding"
              ]
            },
            {
              "word": "step",
              "phonetic": "/step/",
              "pos": "n.",
              "zh": "步骤；一步"
            },
            {
              "word": "unwanted",
              "phonetic": "/ˌʌnˈwɒntɪd/",
              "pos": "adj.",
              "zh": "不想要的；多余的"
            },
            {
              "word": "behavior",
              "phonetic": "/bɪˈheɪvjə(r)/",
              "pos": "n.",
              "zh": "行为；习惯性举动",
              "forms": [
                "behaviors"
              ]
            },
            {
              "word": "make",
              "phonetic": "/meɪk/",
              "pos": "v.",
              "zh": "使；让；制作",
              "forms": [
                "makes"
              ]
            },
            {
              "word": "likely",
              "phonetic": "/ˈlaɪkli/",
              "pos": "adj.",
              "zh": "可能的；有倾向的"
            },
            {
              "word": "principle",
              "phonetic": "/ˈprɪnsəpl/",
              "pos": "n.",
              "zh": "原理；原则"
            },
            {
              "word": "work",
              "phonetic": "/wɜːk/",
              "pos": "v.",
              "zh": "起作用；有效；工作",
              "forms": [
                "works"
              ]
            },
            {
              "word": "reverse",
              "phonetic": "/rɪˈvɜːs/",
              "pos": "n.",
              "zh": "相反的方向；相反情况",
              "note": "in reverse 反过来"
            },
            {
              "word": "encourage",
              "phonetic": "/ɪnˈkʌrɪdʒ/",
              "pos": "v.",
              "zh": "鼓励；促进"
            },
            {
              "word": "action",
              "phonetic": "/ˈækʃn/",
              "pos": "n.",
              "zh": "行动；行为"
            },
            {
              "word": "path",
              "phonetic": "/pɑːθ/",
              "pos": "n.",
              "zh": "路径；道路"
            },
            {
              "word": "least",
              "phonetic": "/liːst/",
              "pos": "adj.",
              "zh": "最小的；最少的",
              "note": "the path of least resistance 阻力最小的路径"
            },
            {
              "word": "begin",
              "phonetic": "/bɪˈɡɪn/",
              "pos": "v.",
              "zh": "开始；着手"
            },
            {
              "word": "happen",
              "phonetic": "/ˈhæpən/",
              "pos": "v.",
              "zh": "发生；出现"
            },
            {
              "word": "another",
              "phonetic": "/əˈnʌðə(r)/",
              "pos": "adj.",
              "zh": "另一个；另外的",
              "note": "another room 另一个房间"
            },
            {
              "word": "every",
              "phonetic": "/ˈevri/",
              "pos": "adj.",
              "zh": "每一个；每隔",
              "note": "every additional step 每多一道步骤"
            },
            {
              "word": "more",
              "phonetic": "/mɔː(r)/",
              "pos": "adv.",
              "zh": "更；更多",
              "note": "read more 多读一些"
            },
            {
              "word": "same",
              "phonetic": "/seɪm/",
              "pos": "adj.",
              "zh": "相同的；同一的",
              "note": "the same principle 同样的原理"
            }
          ]
        },
        {
          "en": "Yet friction alone is not enough. A habit needs an anchor—an existing routine it can attach to. Brushing your teeth is a reliable cue because it already happens at the same time every day; a new habit of flossing or stretching can be grafted onto it. The anchor matters more than motivation, because motivation fluctuates while the morning ritual does not. People who succeed at lasting change tend to build small, almost embarrassingly modest routines and attach them to stable moments, rather than relying on a burst of enthusiasm that will be gone by Thursday.",
          "zh": "不过，仅有阻力还不够。一个习惯需要锚点——一个可以依附的既有日常。刷牙之所以是可靠的线索，是因为它每天都在同一时间发生；而新的习惯，比如用牙线或拉伸，可以嫁接在它上面。锚点比动机更重要，因为动机起伏不定，而早晨的固定流程不会。那些能实现持久改变的人，往往建立很小、甚至小得有点不好意思的日常，把它们附着在稳定的时刻上，而不是依赖一股到周四就消失的热情。",
          "words": [
            {
              "word": "anchor",
              "phonetic": "/ˈæŋkə(r)/",
              "pos": "n.",
              "zh": "锚；锚点；可依靠的人或物",
              "note": "an anchor habit 锚定习惯"
            },
            {
              "word": "reliable",
              "phonetic": "/rɪˈlaɪəbl/",
              "pos": "adj.",
              "zh": "可靠的；可信赖的"
            },
            {
              "word": "floss",
              "phonetic": "/flɒs/",
              "pos": "v.",
              "zh": "用牙线清洁（牙缝）"
            },
            {
              "word": "graft",
              "phonetic": "/ɡrɑːft/",
              "pos": "v.",
              "zh": "嫁接；移植；把……附着到",
              "note": "graft A onto B 把 A 嫁接到 B 上",
              "forms": [
                "grafted"
              ]
            },
            {
              "word": "motivation",
              "phonetic": "/ˌməʊtɪˈveɪʃn/",
              "pos": "n.",
              "zh": "动机；积极性"
            },
            {
              "word": "fluctuate",
              "phonetic": "/ˈflʌktʃueɪt/",
              "pos": "v.",
              "zh": "波动；起伏",
              "note": "prices fluctuate 价格波动",
              "forms": [
                "fluctuates"
              ]
            },
            {
              "word": "modest",
              "phonetic": "/ˈmɒdɪst/",
              "pos": "adj.",
              "zh": "不大的；适度的；谦虚的",
              "note": "modest changes 不大的改动"
            },
            {
              "word": "enthusiasm",
              "phonetic": "/ɪnˈθjuːziæzəm/",
              "pos": "n.",
              "zh": "热情；热忱"
            },
            {
              "word": "yet",
              "phonetic": "/jet/",
              "pos": "adv.",
              "zh": "然而；不过",
              "note": "句首 yet 表转折"
            },
            {
              "word": "friction",
              "phonetic": "/ˈfrɪkʃn/",
              "pos": "n.",
              "zh": "摩擦；阻力"
            },
            {
              "word": "alone",
              "phonetic": "/əˈləʊn/",
              "pos": "adv.",
              "zh": "仅仅；单独地",
              "note": "friction alone 仅靠阻力"
            },
            {
              "word": "enough",
              "phonetic": "/ɪˈnʌf/",
              "pos": "adj.",
              "zh": "足够的；充足的"
            },
            {
              "word": "habit",
              "phonetic": "/ˈhæbɪt/",
              "pos": "n.",
              "zh": "习惯"
            },
            {
              "word": "need",
              "phonetic": "/niːd/",
              "pos": "v.",
              "zh": "需要；必须有",
              "forms": [
                "needs"
              ]
            },
            {
              "word": "existing",
              "phonetic": "/ɪɡˈzɪstɪŋ/",
              "pos": "adj.",
              "zh": "现有的；既存的"
            },
            {
              "word": "routine",
              "phonetic": "/ruːˈtiːn/",
              "pos": "n.",
              "zh": "惯例；日常流程",
              "forms": [
                "routines"
              ]
            },
            {
              "word": "attach",
              "phonetic": "/əˈtætʃ/",
              "pos": "v.",
              "zh": "附着；连接；把……固定到"
            },
            {
              "word": "brush",
              "phonetic": "/brʌʃ/",
              "pos": "v.",
              "zh": "刷；梳",
              "note": "brush one's teeth 刷牙",
              "forms": [
                "brushing"
              ]
            },
            {
              "word": "tooth",
              "phonetic": "/tuːθ/",
              "pos": "n.",
              "zh": "牙齿",
              "forms": [
                "teeth"
              ]
            },
            {
              "word": "cue",
              "phonetic": "/kjuː/",
              "pos": "n.",
              "zh": "线索；提示",
              "forms": [
                "cues"
              ]
            },
            {
              "word": "already",
              "phonetic": "/ɔːlˈredi/",
              "pos": "adv.",
              "zh": "已经"
            },
            {
              "word": "happen",
              "phonetic": "/ˈhæpən/",
              "pos": "v.",
              "zh": "发生；出现",
              "forms": [
                "happens"
              ]
            },
            {
              "word": "time",
              "phonetic": "/taɪm/",
              "pos": "n.",
              "zh": "时间；时刻"
            },
            {
              "word": "day",
              "phonetic": "/deɪ/",
              "pos": "n.",
              "zh": "一天；日子"
            },
            {
              "word": "new",
              "phonetic": "/njuː/",
              "pos": "adj.",
              "zh": "新的"
            },
            {
              "word": "stretch",
              "phonetic": "/stretʃ/",
              "pos": "v.",
              "zh": "拉伸；伸展",
              "forms": [
                "stretching"
              ]
            },
            {
              "word": "matter",
              "phonetic": "/ˈmætə(r)/",
              "pos": "v.",
              "zh": "要紧；重要",
              "forms": [
                "matters"
              ]
            },
            {
              "word": "morning",
              "phonetic": "/ˈmɔːnɪŋ/",
              "pos": "n.",
              "zh": "早晨；上午"
            },
            {
              "word": "ritual",
              "phonetic": "/ˈrɪtʃuəl/",
              "pos": "n.",
              "zh": "固定流程；仪式；惯例"
            },
            {
              "word": "people",
              "phonetic": "/ˈpiːpl/",
              "pos": "n.",
              "zh": "人们"
            },
            {
              "word": "succeed",
              "phonetic": "/səkˈsiːd/",
              "pos": "v.",
              "zh": "成功；做到"
            },
            {
              "word": "lasting",
              "phonetic": "/ˈlɑːstɪŋ/",
              "pos": "adj.",
              "zh": "持久的；长久的"
            },
            {
              "word": "change",
              "phonetic": "/tʃeɪndʒ/",
              "pos": "n.",
              "zh": "改变；变化"
            },
            {
              "word": "tend",
              "phonetic": "/tend/",
              "pos": "v.",
              "zh": "倾向于；往往会"
            },
            {
              "word": "build",
              "phonetic": "/bɪld/",
              "pos": "v.",
              "zh": "建立；构建"
            },
            {
              "word": "small",
              "phonetic": "/smɔːl/",
              "pos": "adj.",
              "zh": "小的；微小的"
            },
            {
              "word": "almost",
              "phonetic": "/ˈɔːlməʊst/",
              "pos": "adv.",
              "zh": "几乎；差不多"
            },
            {
              "word": "embarrassingly",
              "phonetic": "/ɪmˈbærəsɪŋli/",
              "pos": "adv.",
              "zh": "令人尴尬地；不好意思地"
            },
            {
              "word": "stable",
              "phonetic": "/ˈsteɪbl/",
              "pos": "adj.",
              "zh": "稳定的；稳固的"
            },
            {
              "word": "moment",
              "phonetic": "/ˈməʊmənt/",
              "pos": "n.",
              "zh": "时刻；瞬间",
              "forms": [
                "moments"
              ]
            },
            {
              "word": "rather",
              "phonetic": "/ˈrɑːðə(r)/",
              "pos": "adv.",
              "zh": "而不是；相当；宁可",
              "note": "rather than 而不是"
            },
            {
              "word": "rely",
              "phonetic": "/rɪˈlaɪ/",
              "pos": "v.",
              "zh": "依赖；依靠",
              "note": "rely on sth 依赖某物",
              "forms": [
                "relying"
              ]
            },
            {
              "word": "burst",
              "phonetic": "/bɜːst/",
              "pos": "n.",
              "zh": "一阵；突发",
              "note": "a burst of enthusiasm 一股热情"
            },
            {
              "word": "go",
              "phonetic": "/ɡəʊ/",
              "pos": "v.",
              "zh": "去；变得；（be gone）消失",
              "forms": [
                "gone"
              ]
            },
            {
              "word": "thursday",
              "phonetic": "/ˈθɜːzdeɪ/",
              "pos": "n.",
              "zh": "星期四",
              "note": "首字母大写，指星期四"
            },
            {
              "word": "every",
              "phonetic": "/ˈevri/",
              "pos": "adj.",
              "zh": "每一个；每隔",
              "note": "every day 每一天"
            },
            {
              "word": "more",
              "phonetic": "/mɔː(r)/",
              "pos": "adv.",
              "zh": "更；更多；超过",
              "note": "more than motivation 比动机更重要"
            },
            {
              "word": "same",
              "phonetic": "/seɪm/",
              "pos": "adj.",
              "zh": "相同的；同一的",
              "note": "at the same time 在同一时间"
            }
          ]
        },
        {
          "en": "None of this guarantees perfection, and it is important to expect relapse. Missing a day is not evidence that the system has failed; it is information about where the system is weak. The useful question is not “Why am I so undisciplined?” but “What made this hard, and what could I change in the environment?” Over months, modest adjustments compound into something that looks, from the outside, like extraordinary discipline. It is not. It is simply a life designed so that the right action requires less courage than the wrong one.",
          "zh": "这一切并不能保证完美，而且预料到反复很重要。漏掉一天并不能证明系统失败，它是关于系统薄弱环节的信息。有用的问题不是“我为什么这么不自律”，而是“是什么让这件事变难了，我能在环境里改什么”。几个月下来，微小的调整会累积成某种从外面看像是非凡自律的东西。其实并不是。它只是一个被设计成“正确的事比错误的事需要更少勇气”的生活。",
          "words": [
            {
              "word": "guarantee",
              "phonetic": "/ˌɡærənˈtiː/",
              "pos": "v.",
              "zh": "保证；担保；确保",
              "forms": [
                "guarantees"
              ]
            },
            {
              "word": "relapse",
              "phonetic": "/rɪˈlæps/",
              "pos": "n.",
              "zh": "复发；反复；（旧习惯的）故态复萌",
              "note": "a relapse into old habits 旧习惯复发"
            },
            {
              "word": "evidence",
              "phonetic": "/ˈevɪdəns/",
              "pos": "n.",
              "zh": "证据；迹象",
              "note": "evidence of progress 进步的迹象"
            },
            {
              "word": "undisciplined",
              "phonetic": "/ˌʌnˈdɪsɪplɪnd/",
              "pos": "adj.",
              "zh": "缺乏自律的；不守纪律的"
            },
            {
              "word": "adjustment",
              "phonetic": "/əˈdʒʌstmənt/",
              "pos": "n.",
              "zh": "调整；调节",
              "forms": [
                "adjustments"
              ]
            },
            {
              "word": "compound",
              "phonetic": "/kəmˈpaʊnd/",
              "pos": "v.",
              "zh": "累积；使加重；使复合",
              "note": "compound over time 随时间累积"
            },
            {
              "word": "extraordinary",
              "phonetic": "/ɪkˈstrɔːdnri/",
              "pos": "adj.",
              "zh": "非凡的；特别的；异常的"
            },
            {
              "word": "courage",
              "phonetic": "/ˈkʌrɪdʒ/",
              "pos": "n.",
              "zh": "勇气；胆量"
            },
            {
              "word": "perfection",
              "phonetic": "/pəˈfekʃn/",
              "pos": "n.",
              "zh": "完美；尽善尽美"
            },
            {
              "word": "important",
              "phonetic": "/ɪmˈpɔːtnt/",
              "pos": "adj.",
              "zh": "重要的；要紧的"
            },
            {
              "word": "expect",
              "phonetic": "/ɪkˈspekt/",
              "pos": "v.",
              "zh": "预料；期待"
            },
            {
              "word": "miss",
              "phonetic": "/mɪs/",
              "pos": "v.",
              "zh": "错过；漏掉",
              "forms": [
                "missing"
              ]
            },
            {
              "word": "day",
              "phonetic": "/deɪ/",
              "pos": "n.",
              "zh": "一天；日子"
            },
            {
              "word": "system",
              "phonetic": "/ˈsɪstəm/",
              "pos": "n.",
              "zh": "系统；体系"
            },
            {
              "word": "fail",
              "phonetic": "/feɪl/",
              "pos": "v.",
              "zh": "失败；失灵",
              "forms": [
                "failed"
              ]
            },
            {
              "word": "information",
              "phonetic": "/ˌɪnfəˈmeɪʃn/",
              "pos": "n.",
              "zh": "信息；情报"
            },
            {
              "word": "weak",
              "phonetic": "/wiːk/",
              "pos": "adj.",
              "zh": "薄弱的；虚弱的"
            },
            {
              "word": "useful",
              "phonetic": "/ˈjuːsfl/",
              "pos": "adj.",
              "zh": "有用的；有益的"
            },
            {
              "word": "question",
              "phonetic": "/ˈkwestʃən/",
              "pos": "n.",
              "zh": "问题；疑问"
            },
            {
              "word": "make",
              "phonetic": "/meɪk/",
              "pos": "v.",
              "zh": "使；让；做",
              "forms": [
                "made"
              ]
            },
            {
              "word": "hard",
              "phonetic": "/hɑːd/",
              "pos": "adj.",
              "zh": "困难的；艰难的"
            },
            {
              "word": "change",
              "phonetic": "/tʃeɪndʒ/",
              "pos": "v.",
              "zh": "改变；更改"
            },
            {
              "word": "environment",
              "phonetic": "/ɪnˈvaɪrənmənt/",
              "pos": "n.",
              "zh": "环境"
            },
            {
              "word": "month",
              "phonetic": "/mʌnθ/",
              "pos": "n.",
              "zh": "月；月份",
              "forms": [
                "months"
              ]
            },
            {
              "word": "look",
              "phonetic": "/lʊk/",
              "pos": "v.",
              "zh": "看起来；显得；看",
              "forms": [
                "looks"
              ]
            },
            {
              "word": "discipline",
              "phonetic": "/ˈdɪsɪplɪn/",
              "pos": "n.",
              "zh": "自律；纪律"
            },
            {
              "word": "simply",
              "phonetic": "/ˈsɪmpli/",
              "pos": "adv.",
              "zh": "仅仅；只不过；简单地"
            },
            {
              "word": "modest",
              "phonetic": "/ˈmɒdɪst/",
              "pos": "adj.",
              "zh": "不大的；适度的；谦虚的",
              "note": "modest adjustments 微小的调整"
            },
            {
              "word": "where",
              "phonetic": "/weə(r)/",
              "pos": "adv.",
              "zh": "在哪里；……的地方"
            },
            {
              "word": "why",
              "phonetic": "/waɪ/",
              "pos": "adv.",
              "zh": "为什么；……的原因"
            },
            {
              "word": "life",
              "phonetic": "/laɪf/",
              "pos": "n.",
              "zh": "生活；人生"
            },
            {
              "word": "design",
              "phonetic": "/dɪˈzaɪn/",
              "pos": "v.",
              "zh": "设计；规划",
              "forms": [
                "designed"
              ]
            },
            {
              "word": "right",
              "phonetic": "/raɪt/",
              "pos": "adj.",
              "zh": "正确的；合适的"
            },
            {
              "word": "action",
              "phonetic": "/ˈækʃn/",
              "pos": "n.",
              "zh": "行动；行为"
            },
            {
              "word": "require",
              "phonetic": "/rɪˈkwaɪə(r)/",
              "pos": "v.",
              "zh": "需要；要求",
              "forms": [
                "requires"
              ]
            },
            {
              "word": "less",
              "phonetic": "/les/",
              "pos": "adj.",
              "zh": "更少的；较少的"
            },
            {
              "word": "wrong",
              "phonetic": "/rɒŋ/",
              "pos": "adj.",
              "zh": "错误的；不对的"
            }
          ]
        }
      ]
    },
    {
      "schema": "cet6-reader/article@1",
      "id": "the-quiet-cost-of-noise",
      "title": "The Quiet Cost of Noise",
      "subtitle": "What constant sound does to attention",
      "source": "Original practice passage",
      "level": "CET-6",
      "tags": [
        "science",
        "attention",
        "environment"
      ],
      "paragraphs": [
        {
          "en": "We tend to think of noise as an annoyance rather than a hazard. A rattling air conditioner, a distant motorway, the low hum of an office fridge—none of these feels dangerous. Yet a growing body of research suggests that chronic exposure to moderate noise imposes a measurable cost on concentration, sleep, and even cardiovascular health. The damage is subtle precisely because it is continuous.",
          "zh": "我们往往把噪音看作烦扰，而不是危害。空调的咔哒声、远处的公路、办公室冰箱的低鸣——这些都不让人觉得危险。然而越来越多的研究表明，长期暴露在中等强度的噪音中，会对注意力、睡眠甚至心血管健康造成可测量的代价。这种伤害之所以不易察觉，恰恰是因为它持续不断。",
          "words": [
            {
              "word": "annoyance",
              "phonetic": "/əˈnɔɪəns/",
              "pos": "n.",
              "zh": "烦扰；令人恼火的事"
            },
            {
              "word": "hazard",
              "phonetic": "/ˈhæzəd/",
              "pos": "n.",
              "zh": "危险；危害",
              "note": "a health hazard 健康危害"
            },
            {
              "word": "chronic",
              "phonetic": "/ˈkrɒnɪk/",
              "pos": "adj.",
              "zh": "长期的；慢性的",
              "note": "chronic stress 长期压力"
            },
            {
              "word": "exposure",
              "phonetic": "/ɪkˈspəʊʒə(r)/",
              "pos": "n.",
              "zh": "暴露；接触",
              "note": "exposure to noise 噪音暴露"
            },
            {
              "word": "impose",
              "phonetic": "/ɪmˈpəʊz/",
              "pos": "v.",
              "zh": "施加；强加",
              "note": "impose a cost on 给……带来代价",
              "forms": [
                "imposes"
              ]
            },
            {
              "word": "measurable",
              "phonetic": "/ˈmeʒərəbl/",
              "pos": "adj.",
              "zh": "可测量的；显著的"
            },
            {
              "word": "cardiovascular",
              "phonetic": "/ˌkɑːdiəʊˈvæskjələ(r)/",
              "pos": "adj.",
              "zh": "心血管的"
            },
            {
              "word": "subtle",
              "phonetic": "/ˈsʌtl/",
              "pos": "adj.",
              "zh": "微妙的；不易察觉的"
            },
            {
              "word": "tend",
              "phonetic": "/tend/",
              "pos": "v.",
              "zh": "倾向于；往往会",
              "note": "tend to do 往往做；易于做"
            },
            {
              "word": "think",
              "phonetic": "/θɪŋk/",
              "pos": "v.",
              "zh": "认为；思考",
              "note": "think of A as B 把 A 看作 B"
            },
            {
              "word": "noise",
              "phonetic": "/nɔɪz/",
              "pos": "n.",
              "zh": "噪音；声响"
            },
            {
              "word": "rather",
              "phonetic": "/ˈrɑːðə(r)/",
              "pos": "adv.",
              "zh": "相当；宁可；（rather than）而不是"
            },
            {
              "word": "yet",
              "phonetic": "/jet/",
              "pos": "adv.",
              "zh": "然而；还，仍然"
            },
            {
              "word": "rattle",
              "phonetic": "/ˈrætl/",
              "pos": "v.",
              "zh": "发出咔哒声；使格格作响",
              "note": "rattling air conditioner 咔哒作响的空调",
              "forms": [
                "rattling"
              ]
            },
            {
              "word": "air",
              "phonetic": "/eə(r)/",
              "pos": "n.",
              "zh": "空气；（air conditioner）空调"
            },
            {
              "word": "conditioner",
              "phonetic": "/kənˈdɪʃənə(r)/",
              "pos": "n.",
              "zh": "空调机；调节器",
              "note": "air conditioner 空调"
            },
            {
              "word": "distant",
              "phonetic": "/ˈdɪstənt/",
              "pos": "adj.",
              "zh": "远处的；遥远的"
            },
            {
              "word": "motorway",
              "phonetic": "/ˈməʊtəweɪ/",
              "pos": "n.",
              "zh": "高速公路"
            },
            {
              "word": "low",
              "phonetic": "/ləʊ/",
              "pos": "adj.",
              "zh": "低的；低声的",
              "note": "low hum 低沉的嗡嗡声"
            },
            {
              "word": "hum",
              "phonetic": "/hʌm/",
              "pos": "n.",
              "zh": "低沉的嗡嗡声；低鸣"
            },
            {
              "word": "office",
              "phonetic": "/ˈɒfɪs/",
              "pos": "n.",
              "zh": "办公室"
            },
            {
              "word": "fridge",
              "phonetic": "/frɪdʒ/",
              "pos": "n.",
              "zh": "冰箱"
            },
            {
              "word": "feel",
              "phonetic": "/fiːl/",
              "pos": "v.",
              "zh": "感觉；给人……的感觉",
              "note": "feel dangerous 让人觉得危险",
              "forms": [
                "feels"
              ]
            },
            {
              "word": "dangerous",
              "phonetic": "/ˈdeɪndʒərəs/",
              "pos": "adj.",
              "zh": "危险的；有危害的"
            },
            {
              "word": "grow",
              "phonetic": "/ɡrəʊ/",
              "pos": "v.",
              "zh": "增长；增加；变得",
              "note": "a growing body of 越来越多的",
              "forms": [
                "growing"
              ]
            },
            {
              "word": "body",
              "phonetic": "/ˈbɒdi/",
              "pos": "n.",
              "zh": "身体；主体，大批",
              "note": "a body of research 一批研究"
            },
            {
              "word": "research",
              "phonetic": "/rɪˈsɜːtʃ/",
              "pos": "n.",
              "zh": "研究；调查"
            },
            {
              "word": "suggest",
              "phonetic": "/səˈdʒest/",
              "pos": "v.",
              "zh": "表明；暗示；建议",
              "note": "research suggests that 研究表明",
              "forms": [
                "suggests"
              ]
            },
            {
              "word": "moderate",
              "phonetic": "/ˈmɒdərət/",
              "pos": "adj.",
              "zh": "中等的；适度的",
              "note": "moderate noise 中等强度的噪音"
            },
            {
              "word": "cost",
              "phonetic": "/kɒst/",
              "pos": "n.",
              "zh": "代价；成本",
              "note": "impose a cost on 给……带来代价"
            },
            {
              "word": "concentration",
              "phonetic": "/ˌkɒnsnˈtreɪʃn/",
              "pos": "n.",
              "zh": "专注；注意力"
            },
            {
              "word": "sleep",
              "phonetic": "/sliːp/",
              "pos": "n.",
              "zh": "睡眠"
            },
            {
              "word": "health",
              "phonetic": "/helθ/",
              "pos": "n.",
              "zh": "健康"
            },
            {
              "word": "damage",
              "phonetic": "/ˈdæmɪdʒ/",
              "pos": "n.",
              "zh": "损害；伤害"
            },
            {
              "word": "even",
              "phonetic": "/ˈiːvn/",
              "pos": "adv.",
              "zh": "甚至；连……都"
            },
            {
              "word": "precisely",
              "phonetic": "/prɪˈsaɪsli/",
              "pos": "adv.",
              "zh": "恰恰；精确地",
              "note": "precisely because 恰恰因为"
            },
            {
              "word": "continuous",
              "phonetic": "/kənˈtɪnjuəs/",
              "pos": "adj.",
              "zh": "持续不断的；连续的"
            }
          ]
        },
        {
          "en": "The mechanism is evolutionary. The brain treats unexpected sound as a possible threat and allocates attention to it, even when the sound is harmless. Each interruption is brief, but the recovery is not: after a distraction, people take several minutes to return to deep focus. In an open-plan office, this cycle can repeat dozens of times an hour, and the resulting fatigue is often attributed to workload rather than to the environment that produced it.",
          "zh": "其机制是进化意义上的。大脑会把意外声响当作可能的威胁，并给它分配注意力，即使这声音并无害处。每一次打断都很短暂，但恢复并不短暂：被打断之后，人们需要好几分钟才能回到深度专注。在开放式办公室里，这个循环一小时能重复几十次，由此产生的疲惫常被归咎于工作量，而不是造成它的环境。",
          "words": [
            {
              "word": "evolutionary",
              "phonetic": "/ˌiːvəˈluːʃənri/",
              "pos": "adj.",
              "zh": "进化的；演化的"
            },
            {
              "word": "threat",
              "phonetic": "/θret/",
              "pos": "n.",
              "zh": "威胁；恐吓",
              "note": "pose a threat 构成威胁"
            },
            {
              "word": "allocate",
              "phonetic": "/ˈæləkeɪt/",
              "pos": "v.",
              "zh": "分配；拨给",
              "note": "allocate attention 分配注意力",
              "forms": [
                "allocates"
              ]
            },
            {
              "word": "interruption",
              "phonetic": "/ˌɪntəˈrʌpʃn/",
              "pos": "n.",
              "zh": "打断；中断"
            },
            {
              "word": "distraction",
              "phonetic": "/dɪˈstrækʃn/",
              "pos": "n.",
              "zh": "分心；使人分心的事物"
            },
            {
              "word": "fatigue",
              "phonetic": "/fəˈtiːɡ/",
              "pos": "n.",
              "zh": "疲劳；疲惫"
            },
            {
              "word": "attribute",
              "phonetic": "/əˈtrɪbjuːt/",
              "pos": "v.",
              "zh": "把……归因于",
              "note": "attribute A to B 把 A 归因于 B",
              "forms": [
                "attributed"
              ]
            },
            {
              "word": "mechanism",
              "phonetic": "/ˈmekənɪzəm/",
              "pos": "n.",
              "zh": "机制；机理"
            },
            {
              "word": "brain",
              "phonetic": "/breɪn/",
              "pos": "n.",
              "zh": "大脑"
            },
            {
              "word": "treat",
              "phonetic": "/triːt/",
              "pos": "v.",
              "zh": "对待；把……视为",
              "note": "treat A as B 把 A 当作 B",
              "forms": [
                "treats",
                "treating"
              ]
            },
            {
              "word": "unexpected",
              "phonetic": "/ˌʌnɪkˈspektɪd/",
              "pos": "adj.",
              "zh": "意外的；出乎意料的"
            },
            {
              "word": "sound",
              "phonetic": "/saʊnd/",
              "pos": "n.",
              "zh": "声音；声响"
            },
            {
              "word": "possible",
              "phonetic": "/ˈpɒsəbl/",
              "pos": "adj.",
              "zh": "可能的；潜在的"
            },
            {
              "word": "attention",
              "phonetic": "/əˈtenʃn/",
              "pos": "n.",
              "zh": "注意力；关注",
              "note": "allocate attention to 把注意力分配给"
            },
            {
              "word": "even",
              "phonetic": "/ˈiːvn/",
              "pos": "adv.",
              "zh": "甚至；即使"
            },
            {
              "word": "harmless",
              "phonetic": "/ˈhɑːmləs/",
              "pos": "adj.",
              "zh": "无害的"
            },
            {
              "word": "brief",
              "phonetic": "/briːf/",
              "pos": "adj.",
              "zh": "短暂的；简短的"
            },
            {
              "word": "recovery",
              "phonetic": "/rɪˈkʌvəri/",
              "pos": "n.",
              "zh": "恢复；复原"
            },
            {
              "word": "people",
              "phonetic": "/ˈpiːpl/",
              "pos": "n.",
              "zh": "人们；人"
            },
            {
              "word": "take",
              "phonetic": "/teɪk/",
              "pos": "v.",
              "zh": "花费（时间）；拿",
              "note": "take minutes to do 花好几分钟做"
            },
            {
              "word": "several",
              "phonetic": "/ˈsevrəl/",
              "pos": "adj.",
              "zh": "几个的；数个的"
            },
            {
              "word": "minute",
              "phonetic": "/ˈmɪnɪt/",
              "pos": "n.",
              "zh": "分钟",
              "forms": [
                "minutes"
              ]
            },
            {
              "word": "return",
              "phonetic": "/rɪˈtɜːn/",
              "pos": "v.",
              "zh": "回到；返回；恢复"
            },
            {
              "word": "deep",
              "phonetic": "/diːp/",
              "pos": "adj.",
              "zh": "深的；深度的",
              "note": "deep focus 深度专注"
            },
            {
              "word": "focus",
              "phonetic": "/ˈfəʊkəs/",
              "pos": "n.",
              "zh": "专注；焦点"
            },
            {
              "word": "open",
              "phonetic": "/ˈəʊpən/",
              "pos": "adj.",
              "zh": "开放的；敞开的",
              "note": "open-plan office 开放式办公室"
            },
            {
              "word": "plan",
              "phonetic": "/plæn/",
              "pos": "n.",
              "zh": "平面布置；（open-plan）开放式的",
              "note": "open-plan 无隔断的开放式布局"
            },
            {
              "word": "office",
              "phonetic": "/ˈɒfɪs/",
              "pos": "n.",
              "zh": "办公室"
            },
            {
              "word": "cycle",
              "phonetic": "/ˈsaɪkl/",
              "pos": "n.",
              "zh": "循环；周期"
            },
            {
              "word": "repeat",
              "phonetic": "/rɪˈpiːt/",
              "pos": "v.",
              "zh": "重复；反复发生"
            },
            {
              "word": "dozen",
              "phonetic": "/ˈdʌzn/",
              "pos": "n.",
              "zh": "十几；几十",
              "note": "dozens of 许多，几十",
              "forms": [
                "dozens"
              ]
            },
            {
              "word": "time",
              "phonetic": "/taɪm/",
              "pos": "n.",
              "zh": "次；倍；时间",
              "forms": [
                "times"
              ]
            },
            {
              "word": "hour",
              "phonetic": "/ˈaʊə(r)/",
              "pos": "n.",
              "zh": "小时"
            },
            {
              "word": "result",
              "phonetic": "/rɪˈzʌlt/",
              "pos": "v.",
              "zh": "导致；产生（结果）",
              "note": "resulting fatigue 由此产生的疲惫",
              "forms": [
                "resulting"
              ]
            },
            {
              "word": "often",
              "phonetic": "/ˈɒfn/",
              "pos": "adv.",
              "zh": "经常；常常"
            },
            {
              "word": "workload",
              "phonetic": "/ˈwɜːkləʊd/",
              "pos": "n.",
              "zh": "工作量；工作负担"
            },
            {
              "word": "rather",
              "phonetic": "/ˈrɑːðə(r)/",
              "pos": "adv.",
              "zh": "相当；宁可；（rather than）而不是"
            },
            {
              "word": "environment",
              "phonetic": "/ɪnˈvaɪrənmənt/",
              "pos": "n.",
              "zh": "环境；周围状况"
            },
            {
              "word": "produce",
              "phonetic": "/prəˈdjuːs/",
              "pos": "v.",
              "zh": "产生；造成；生产",
              "forms": [
                "produced"
              ]
            }
          ]
        },
        {
          "en": "The solutions are unglamorous but effective. Soft furnishings absorb sound; carpets and curtains reduce echo. Headphones playing steady, low-level ambient noise mask sudden spikes more effectively than silence does, because silence makes every disturbance conspicuous. Most importantly, institutions can stop treating quiet as a luxury and start treating it as infrastructure—something designed, funded, and maintained like lighting or heating.",
          "zh": "解决办法并不光鲜，却很有效。软装能吸收声音；地毯和窗帘能减少回声。播放稳定、低音量环境音的耳机，比安静更能掩盖突然的尖峰，因为安静会让每一次干扰都格外显眼。最重要的是，机构可以不再把安静当成奢侈品，而是开始把它当作基础设施——像照明或供暖一样被设计、拨款和维护。",
          "words": [
            {
              "word": "unglamorous",
              "phonetic": "/ʌnˈɡlæmərəs/",
              "pos": "adj.",
              "zh": "不光鲜的；不起眼的"
            },
            {
              "word": "furnishing",
              "phonetic": "/ˈfɜːnɪʃɪŋ/",
              "pos": "n.",
              "zh": "家具；陈设",
              "note": "常用复数 furnishings",
              "forms": [
                "furnishings"
              ]
            },
            {
              "word": "absorb",
              "phonetic": "/əbˈzɔːb/",
              "pos": "v.",
              "zh": "吸收；消解"
            },
            {
              "word": "echo",
              "phonetic": "/ˈekəʊ/",
              "pos": "n.",
              "zh": "回声；回响"
            },
            {
              "word": "ambient",
              "phonetic": "/ˈæmbiənt/",
              "pos": "adj.",
              "zh": "环境的；周围的",
              "note": "ambient noise 环境噪声"
            },
            {
              "word": "conspicuous",
              "phonetic": "/kənˈspɪkjuəs/",
              "pos": "adj.",
              "zh": "显眼的；引人注目的"
            },
            {
              "word": "infrastructure",
              "phonetic": "/ˈɪnfrəstrʌktʃə(r)/",
              "pos": "n.",
              "zh": "基础设施"
            },
            {
              "word": "solution",
              "phonetic": "/səˈluːʃn/",
              "pos": "n.",
              "zh": "解决办法；溶液",
              "forms": [
                "solutions"
              ]
            },
            {
              "word": "effective",
              "phonetic": "/ɪˈfektɪv/",
              "pos": "adj.",
              "zh": "有效的；奏效的"
            },
            {
              "word": "soft",
              "phonetic": "/sɒft/",
              "pos": "adj.",
              "zh": "柔软的；柔和的"
            },
            {
              "word": "sound",
              "phonetic": "/saʊnd/",
              "pos": "n.",
              "zh": "声音；声响"
            },
            {
              "word": "carpet",
              "phonetic": "/ˈkɑːpɪt/",
              "pos": "n.",
              "zh": "地毯",
              "forms": [
                "carpets"
              ]
            },
            {
              "word": "curtain",
              "phonetic": "/ˈkɜːtn/",
              "pos": "n.",
              "zh": "窗帘；帘子",
              "forms": [
                "curtains"
              ]
            },
            {
              "word": "reduce",
              "phonetic": "/rɪˈdjuːs/",
              "pos": "v.",
              "zh": "减少；降低"
            },
            {
              "word": "headphone",
              "phonetic": "/ˈhedfəʊn/",
              "pos": "n.",
              "zh": "耳机",
              "note": "常用复数 headphones",
              "forms": [
                "headphones"
              ]
            },
            {
              "word": "play",
              "phonetic": "/pleɪ/",
              "pos": "v.",
              "zh": "播放；演奏",
              "note": "play ambient noise 播放环境音",
              "forms": [
                "playing"
              ]
            },
            {
              "word": "steady",
              "phonetic": "/ˈstedi/",
              "pos": "adj.",
              "zh": "稳定的；持续的"
            },
            {
              "word": "low",
              "phonetic": "/ləʊ/",
              "pos": "adj.",
              "zh": "低的；低音量的",
              "note": "low-level 低强度的"
            },
            {
              "word": "level",
              "phonetic": "/ˈlevl/",
              "pos": "n.",
              "zh": "水平；级别；音量"
            },
            {
              "word": "noise",
              "phonetic": "/nɔɪz/",
              "pos": "n.",
              "zh": "噪音；声响"
            },
            {
              "word": "mask",
              "phonetic": "/mɑːsk/",
              "pos": "v.",
              "zh": "掩盖；遮蔽"
            },
            {
              "word": "sudden",
              "phonetic": "/ˈsʌdn/",
              "pos": "adj.",
              "zh": "突然的；忽然的"
            },
            {
              "word": "spike",
              "phonetic": "/spaɪk/",
              "pos": "n.",
              "zh": "尖峰；骤增",
              "note": "spikes of noise 噪音的尖峰",
              "forms": [
                "spikes"
              ]
            },
            {
              "word": "more",
              "phonetic": "/mɔː(r)/",
              "pos": "adv.",
              "zh": "更；更加"
            },
            {
              "word": "effectively",
              "phonetic": "/ɪˈfektɪvli/",
              "pos": "adv.",
              "zh": "有效地；实际上",
              "note": "more effectively 更有效地"
            },
            {
              "word": "silence",
              "phonetic": "/ˈsaɪləns/",
              "pos": "n.",
              "zh": "安静；无声"
            },
            {
              "word": "make",
              "phonetic": "/meɪk/",
              "pos": "v.",
              "zh": "使……变得；制作",
              "note": "make sth conspicuous 使某物显眼",
              "forms": [
                "makes"
              ]
            },
            {
              "word": "disturbance",
              "phonetic": "/dɪˈstɜːbəns/",
              "pos": "n.",
              "zh": "干扰；打扰"
            },
            {
              "word": "most",
              "phonetic": "/məʊst/",
              "pos": "adv.",
              "zh": "最；非常",
              "note": "most importantly 最重要的是"
            },
            {
              "word": "importantly",
              "phonetic": "/ɪmˈpɔːtntli/",
              "pos": "adv.",
              "zh": "重要地",
              "note": "most importantly 最重要的是"
            },
            {
              "word": "institution",
              "phonetic": "/ˌɪnstɪˈtjuːʃn/",
              "pos": "n.",
              "zh": "机构；制度",
              "forms": [
                "institutions"
              ]
            },
            {
              "word": "stop",
              "phonetic": "/stɒp/",
              "pos": "v.",
              "zh": "停止；不再",
              "note": "stop doing sth 停止做某事"
            },
            {
              "word": "treat",
              "phonetic": "/triːt/",
              "pos": "v.",
              "zh": "对待；把……视为",
              "note": "treat A as B 把 A 当作 B",
              "forms": [
                "treats",
                "treating"
              ]
            },
            {
              "word": "quiet",
              "phonetic": "/ˈkwaɪət/",
              "pos": "n.",
              "zh": "安静；宁静"
            },
            {
              "word": "luxury",
              "phonetic": "/ˈlʌkʃəri/",
              "pos": "n.",
              "zh": "奢侈品；奢侈"
            },
            {
              "word": "start",
              "phonetic": "/stɑːt/",
              "pos": "v.",
              "zh": "开始；着手"
            },
            {
              "word": "design",
              "phonetic": "/dɪˈzaɪn/",
              "pos": "v.",
              "zh": "设计；规划",
              "forms": [
                "designed"
              ]
            },
            {
              "word": "fund",
              "phonetic": "/fʌnd/",
              "pos": "v.",
              "zh": "拨款；资助",
              "forms": [
                "funded"
              ]
            },
            {
              "word": "maintain",
              "phonetic": "/meɪnˈteɪn/",
              "pos": "v.",
              "zh": "维护；保养；维持",
              "forms": [
                "maintained"
              ]
            },
            {
              "word": "lighting",
              "phonetic": "/ˈlaɪtɪŋ/",
              "pos": "n.",
              "zh": "照明；灯光"
            },
            {
              "word": "heating",
              "phonetic": "/ˈhiːtɪŋ/",
              "pos": "n.",
              "zh": "供暖；暖气"
            }
          ]
        }
      ]
    },
  ];

  return {
    sampleArticles,
    prompts,
    template,
    collection,
    templateText: JSON.stringify(template, null, 2),
    collectionText: JSON.stringify(collection, null, 2),
  };
})();
