/* ============================================================
   CET-6 精读本 — application logic (vanilla, offline, localStorage)
   ============================================================ */
(() => {
  'use strict';

  const STORE_KEY = 'cet6-reader.v1';
  const MAX_LEVEL = 5;
  const CONTENT = window.CONTENT || {};

  /* ---------- tiny helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const todayStamp = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  };

  function toast(message, type = '') {
    const wrap = $('#toasts');
    const node = document.createElement('div');
    node.className = 'toast' + (type ? ' ' + type : '');
    node.textContent = message;
    wrap.appendChild(node);
    setTimeout(() => {
      node.classList.add('out');
      setTimeout(() => node.remove(), 300);
    }, 2600);
  }

  function keyOf(word) {
    return String(word)
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/\s+/g, ' ')
      .replace(/^[^a-z]+/i, '')
      .replace(/[^a-z']+$/i, '')
      .trim();
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function slugify(text) {
    const base = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return base || 'article';
  }

  function uniqueId(base, taken) {
    let id = base;
    let n = 2;
    while (taken.has(id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    taken.add(id);
    return id;
  }

  /* ---------- 单词原形回退（-s / -ed / -ing / -ies / -ly …） ---------- */
  function lemmaCandidates(word) {
    const w = keyOf(word);
    const out = new Set([w]);
    const add = (x) => {
      if (x && x.length > 1) out.add(x);
    };
    if (w.endsWith('ies') && w.length > 4) add(w.slice(0, -3) + 'y');
    if (w.endsWith('ves') && w.length > 4) {
      add(w.slice(0, -3) + 'f');
      add(w.slice(0, -3) + 'fe');
    }
    if (w.endsWith('es') && w.length > 3) add(w.slice(0, -2));
    if (w.endsWith('s') && !w.endsWith('ss') && w.length > 2) add(w.slice(0, -1));
    if (w.endsWith('ied') && w.length > 4) add(w.slice(0, -3) + 'y');
    if (w.endsWith('ed') && w.length > 3) {
      add(w.slice(0, -2));
      add(w.slice(0, -1));
      if (w.length > 4 && w[w.length - 3] === w[w.length - 4]) add(w.slice(0, -3));
    }
    if (w.endsWith('ing') && w.length > 4) {
      add(w.slice(0, -3));
      add(w.slice(0, -3) + 'e');
      if (w.length > 5 && w[w.length - 4] === w[w.length - 5]) add(w.slice(0, -4));
    }
    if (w.endsWith('er') && w.length > 4) {
      add(w.slice(0, -2));
      add(w.slice(0, -1));
    }
    if (w.endsWith('est') && w.length > 5) {
      add(w.slice(0, -3));
      add(w.slice(0, -2));
    }
    if (w.endsWith('ly') && w.length > 4) add(w.slice(0, -2));
    return out;
  }

  /* ---------- 文章词表索引 ---------- */
  const indexCache = new WeakMap();

  function getIndex(article) {
    let index = indexCache.get(article);
    if (index) return index;
    index = new Map();
    for (const entry of article.words || []) {
      const lemma = keyOf(entry.word);
      if (!lemma) continue;
      if (!index.has(lemma)) index.set(lemma, entry);
      for (const form of entry.forms || []) {
        const k = keyOf(form);
        if (k && !index.has(k)) index.set(k, entry);
      }
    }
    indexCache.set(article, index);
    return index;
  }

  function resolveEntry(surface, article) {
    const index = getIndex(article);
    const k = keyOf(surface);
    const hit = index.get(k);
    if (hit) return { key: keyOf(hit.word), entry: hit };
    // 词组（含空格）不做变形回退，避免 "human beings" 被拆成单个词去猜
    if (k.includes(' ')) return { key: k, entry: null };
    for (const candidate of lemmaCandidates(k)) {
      const found = index.get(candidate);
      if (found) return { key: keyOf(found.word), entry: found };
    }
    return { key: k, entry: null };
  }

  /* ---------- 多词词组（human beings / in spite of） ---------- */
  // 单个单词的切分规则：字母（可含撇号）+ 可选连字符组合
  const WORD_RE = /[A-Za-z]+(?:['\u2019][A-Za-z]+)*(?:-[A-Za-z]+(?:['\u2019][A-Za-z]+)*)*/g;

  // 词表里带空格的条目视为词组，按最长优先编译成一条 sticky 正则，
  // 在分词时优先整体匹配，避免被拆成两个没有关联的单词。
  const phraseCache = new WeakMap();

  function getPhraseRegex(article) {
    if (!article) return null;
    if (phraseCache.has(article)) return phraseCache.get(article);
    const phrases = [];
    for (const entry of article.words || []) {
      for (const raw of [entry.word, ...(entry.forms || [])]) {
        const p = String(raw || '').trim();
        if (/\s/.test(p)) phrases.push(p);
      }
    }
    if (!phrases.length) {
      phraseCache.set(article, null);
      return null;
    }
    const uniq = Array.from(new Set(phrases.map((p) => p.replace(/\s+/g, ' ')).filter(Boolean)));
    uniq.sort((a, b) => b.length - a.length);
    const escaped = uniq.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'));
    const rx = new RegExp(`(?:${escaped.join('|')})`, 'iy');
    phraseCache.set(article, rx);
    return rx;
  }

  function matchPhraseAt(text, pos, rx) {
    if (!rx) return null;
    rx.lastIndex = pos;
    const m = rx.exec(text);
    if (!m || m.index !== pos) return null;
    return m[0];
  }

  function invalidatePhrases(article) {
    phraseCache.delete(article);
  }

  // 统一分词：返回 [{start, end, surface}]，词组会作为整体出现
  function tokenizeEnglish(text, article) {
    const tokens = [];
    const phraseRx = getPhraseRegex(article);
    WORD_RE.lastIndex = 0;
    let m;
    while ((m = WORD_RE.exec(text))) {
      const start = m.index;
      let surface = m[0];
      let end = start + surface.length;
      const phrase = matchPhraseAt(text, start, phraseRx);
      if (phrase) {
        surface = phrase;
        end = start + phrase.length;
      }
      tokens.push({ start, end, surface });
      WORD_RE.lastIndex = end;
    }
    return tokens;
  }

  /* ---------- 数据规范化 ---------- */
  function normalizeWordEntry(raw) {
    if (typeof raw === 'string') {
      const w = raw.trim();
      return w ? { word: w, zh: '', pos: '', phonetic: '', note: '', forms: [], family: [] } : null;
    }
    if (!raw || typeof raw !== 'object') return null;
    const word = String(raw.word ?? raw.en ?? raw.term ?? raw.text ?? raw.headword ?? '').trim();
    if (!word) return null;
    const str = (v) => (v == null ? '' : String(v).trim());
    // family: 同词根派生词 [{word, pos, zh, phonetic?, note?}]
    let family = [];
    const rawFamily = raw.family ?? raw.derivatives ?? raw.related;
    if (Array.isArray(rawFamily)) {
      family = rawFamily
        .map((d) => {
          if (!d) return null;
          if (typeof d === 'string') return { word: d.trim(), pos: '', zh: '', phonetic: '', note: '' };
          const dw = String(d.word ?? d.en ?? d.term ?? '').trim();
          if (!dw) return null;
          return {
            word: dw,
            pos: str(d.pos ?? d.partOfSpeech),
            zh: str(d.zh ?? d.cn ?? d.meaning),
            phonetic: str(d.phonetic ?? d.ipa),
            note: str(d.note ?? d.tip),
          };
        })
        .filter(Boolean);
    }
    return {
      word,
      zh: str(raw.zh ?? raw.cn ?? raw.meaning ?? raw.translation ?? raw.def ?? raw.definition),
      pos: str(raw.pos ?? raw.partOfSpeech ?? raw.type),
      phonetic: str(raw.phonetic ?? raw.ipa ?? raw.pronunciation),
      note: str(raw.note ?? raw.tip ?? raw.usage),
      forms: Array.isArray(raw.forms) ? raw.forms.map((f) => String(f).trim()).filter(Boolean) : [],
      family,
    };
  }

  // 词表既支持数组，也支持 { word: "中文" } / { word: {zh:...} } 的词典写法
  function wordsToEntries(rawWords) {
    if (Array.isArray(rawWords)) return rawWords.map(normalizeWordEntry).filter(Boolean);
    if (rawWords && typeof rawWords === 'object') {
      return Object.entries(rawWords)
        .map(([word, value]) => {
          if (typeof value === 'string') return normalizeWordEntry({ word, zh: value });
          if (value && typeof value === 'object') return normalizeWordEntry({ word, ...value });
          return null;
        })
        .filter(Boolean);
    }
    return [];
  }

  function normalizeArticle(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('文章必须是一个 JSON 对象');
    }

    let rawParagraphs = null;
    if (Array.isArray(raw.paragraphs)) rawParagraphs = raw.paragraphs;
    else if (Array.isArray(raw.paragraph)) rawParagraphs = raw.paragraph;
    else if (typeof raw.content === 'string') rawParagraphs = raw.content.split(/\n\s*\n/);
    else if (typeof raw.text === 'string') rawParagraphs = raw.text.split(/\n\s*\n/);

    if (!rawParagraphs || !rawParagraphs.length) {
      throw new Error('缺少 paragraphs 数组（或 content 纯文本）');
    }

    const paragraphs = [];
    for (const p of rawParagraphs) {
      if (typeof p === 'string') {
        const en = p.trim();
        if (en) paragraphs.push({ en, zh: '', words: [] });
        continue;
      }
      if (!p || typeof p !== 'object') continue;
      const en = String(p.en ?? p.english ?? p.text ?? p.source ?? '').trim();
      if (!en) continue;
      const zh = String(p.zh ?? p.cn ?? p.translation ?? p.chinese ?? p.target ?? '').trim();
      paragraphs.push({ en, zh, words: wordsToEntries(p.words) });
    }

    if (!paragraphs.length) throw new Error('没有任何包含英文的段落');

    // 兼容整篇译文单独给出：数组按段落对齐，或空行分隔的纯文本
    const wholeZh = raw.translations ?? raw.translation ?? raw.zh;
    if (wholeZh) {
      if (Array.isArray(wholeZh)) {
        wholeZh.forEach((t, i) => {
          if (paragraphs[i] && !paragraphs[i].zh && typeof t === 'string') paragraphs[i].zh = t.trim();
        });
      } else if (typeof wholeZh === 'string' && !paragraphs.some((p) => p.zh)) {
        const chunks = wholeZh.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
        if (chunks.length === paragraphs.length) {
          chunks.forEach((t, i) => {
            paragraphs[i].zh = t;
          });
        }
      }
    }

    const merged = new Map();
    for (const p of paragraphs) {
      for (const w of p.words) {
        const k = keyOf(w.word);
        if (k && !merged.has(k)) merged.set(k, w);
      }
    }
    for (const w of wordsToEntries(raw.words)) {
      const k = keyOf(w.word);
      if (k && !merged.has(k)) merged.set(k, w);
    }

    const title = String(raw.title ?? raw.name ?? '').trim() || 'Untitled Article';
    const now = Date.now();

    return {
      id: String(raw.id ?? '').trim() || slugify(title),
      title,
      subtitle: String(raw.subtitle ?? raw.sub ?? '').trim(),
      source: String(raw.source ?? raw.origin ?? '').trim() || 'Reading practice',
      level: String(raw.level ?? '').trim() || 'CET-6',
      tags: Array.isArray(raw.tags) ? raw.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8) : [],
      paragraphs,
      words: Array.from(merged.values()),
      createdAt: Number(raw.createdAt) || now,
      updatedAt: now,
    };
  }

  /* ---------- 状态 ---------- */
  let state = {
    version: 1,
    articles: [],
    lookups: {},
    activeId: null,
    ui: { translation: false, marks: true, librarySort: 'order', libraryDir: 'asc' },
  };
  let storageWarned = false;
  let saveTimer = 0;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.articles)) return null;
      return data;
    } catch (err) {
      console.warn('读取本地数据失败', err);
      return null;
    }
  }

  // 立即写盘，返回是否成功；批量导入后用它判断这次改动有没有真的落下
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      storageWarned = false;
      return true;
    } catch (err) {
      console.warn('写入本地数据失败', err);
      if (!storageWarned) {
        storageWarned = true;
        const mb = (JSON.stringify(state).length / 1024 / 1024).toFixed(1);
        toast(`本地存储写入失败（约 ${mb} MB）：空间可能已满，这次改动没有保存`, 'err');
      }
      return false;
    }
  }

  // 高频操作（查词）合并写盘，避免批量文章后每点一个词就序列化整库
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 150);
  }

  function flushSave() {
    if (saveTimer) saveState();
  }

  // 关页面前把合并写盘的改动落下去，避免“最后一个词没记住”
  window.addEventListener('beforeunload', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });

  function activeArticle() {
    return state.articles.find((a) => a.id === state.activeId) || null;
  }

  /* ---------- 词表覆盖率：找出正文里还没中文释义的实词 ---------- */
  const FUNCTION_WORDS = new Set(
    `a an the and or but if while although though because since unless until when whenever where wherever
     that this these those there here it its they them their theirs he him his she her hers we us our you your i me my mine
     who whom whose which what whether not no nor so as than then too very can could may might must shall should will would
     do does did done doing have has had having be am is are was were been being of in on at by for with without from into onto
     to up upon over under about above below between among through during before after across along around behind beside
     beyond despite except inside outside throughout toward towards within without per via
     about above below between among through during before after over under again further once all any both each few more most
     other some such only own same up down out off just also however therefore thus hence moreover furthermore nevertheless
     one two three four five six seven eight nine ten first second third next last another every either neither
     why how when where who whom whose none nothing something anything everything someone anyone everyone nobody
     ones one's like unlike according regarding concerning during
     ourselves yourself himself herself itself themselves myself i'm it's that's there's`
      .split(/\s+/)
      .filter(Boolean)
  );

  // 常见不规则变形 → 原形（覆盖率高时靠规则就够，这几个高频词必须单独列）
  const IRREGULAR = {
    made: 'make', did: 'do', done: 'do', went: 'go', gone: 'go', taken: 'take', took: 'take',
    gave: 'give', given: 'give', got: 'get', gotten: 'get', came: 'come', saw: 'see', seen: 'see',
    knew: 'know', known: 'know', thought: 'think', said: 'say', found: 'find', told: 'tell',
    felt: 'feel', became: 'become', left: 'leave', meant: 'mean', kept: 'keep', began: 'begin',
    begun: 'begin', shown: 'show', heard: 'hear', ran: 'run', held: 'hold', brought: 'bring',
    wrote: 'write', written: 'write', sat: 'sit', stood: 'stand', lost: 'lose', paid: 'pay',
    met: 'meet', led: 'lead', understood: 'understand', spoke: 'speak', spoken: 'speak',
    spent: 'spend', grew: 'grow', grown: 'grow', won: 'win', bought: 'buy', sent: 'send',
    built: 'build', fell: 'fall', fallen: 'fall', sold: 'sell', taught: 'teach', caught: 'catch',
    drew: 'draw', drawn: 'draw', drove: 'drive', driven: 'drive', ate: 'eat', eaten: 'eat',
    broke: 'break', broken: 'break', chose: 'choose', chosen: 'choose', wore: 'wear', worn: 'wear',
    bore: 'bear', born: 'bear', beat: 'beat', beaten: 'beat', hid: 'hide', hidden: 'hide',
    rose: 'rise', risen: 'rise', threw: 'throw', thrown: 'throw', flew: 'fly', flown: 'fly',
    forgot: 'forget', forgotten: 'forget', knew: 'know', lain: 'lie', lay: 'lie',
  };

  // 粗略去重：把 -s/-es/-ed/-ing/-ies 变化收成同一词根，避免把 behaviors 和 behavior 记成两个缺口
  function stemOf(word) {
    let w = keyOf(word);
    if (IRREGULAR[w]) return IRREGULAR[w];
    if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
    else if (w.length > 4 && w.endsWith('es')) w = w.slice(0, -2);
    else if (w.length > 3 && w.endsWith('ed')) w = w.slice(0, -2);
    else if (w.length > 4 && w.endsWith('ing')) w = w.slice(0, -3);
    else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
    return w;
  }

  // 把一段英文切成“实词”键列表：去功能词、连字符拆成左右两半、丢掉空串
  // 词组整体算一个键（human beings 不再拆成 human + beings）
  function contentKeysOf(text, article) {
    const out = [];
    for (const token of tokenizeEnglish(text, article)) {
      const surface = token.surface;
      if (surface.includes(' ')) {
        const k = keyOf(surface);
        if (k && !FUNCTION_WORDS.has(k)) out.push(k);
        continue;
      }
      for (const part of surface.split('-')) {
        const k = keyOf(part);
        if (!k || FUNCTION_WORDS.has(k)) continue;
        out.push(k);
      }
    }
    return out;
  }

  function analyzeCoverage(article) {
    if (!article) return { total: 0, covered: 0, missing: [], missingByPara: [] };
    const index = getIndex(article);
    const coveredStems = new Set();
    for (const entry of article.words || []) {
      coveredStems.add(stemOf(entry.word));
      for (const f of entry.forms || []) coveredStems.add(stemOf(f));
    }
    const seen = new Set();
    const missing = [];
    const missingByPara = [];
    for (const [i, para] of article.paragraphs.entries()) {
      const inPara = new Set();
      for (const k of contentKeysOf(para.en, article)) {
        const stem = stemOf(k);
        if (resolveEntry(k, article).entry || coveredStems.has(stem)) continue;
        if (!seen.has(stem)) {
          seen.add(stem);
          missing.push({ surface: k, para: i });
        }
        inPara.add(k);
      }
      if (inPara.size) missingByPara.push({ para: i, words: Array.from(inPara) });
    }
    const contentStems = new Set();
    for (const para of article.paragraphs) {
      for (const k of contentKeysOf(para.en, article)) contentStems.add(stemOf(k));
    }
    const total = contentStems.size;
    return {
      total,
      covered: Math.max(0, total - missing.length),
      missing: missing.map((x) => x.surface),
      missingByPara,
      indexSize: index.size,
    };
  }

  /* ---------- 每篇文章的活跃度（错题本计量） ---------- */
  // lookups 里每条记录带 articles 数组：某个词在哪几篇文章里被查过。
  // perArticle 记录该词在每篇文章里各查了几次；没有 perArticle 的旧数据按 articles 均摊不了，退化成「按篇计数」。
  // 一篇文章的「活跃度」= 这篇文章下所有词的查词次数之和。
  function articleActivity(articleId) {
    if (!articleId) return { words: 0, views: 0, wordsList: [] };
    const wordsList = [];
    let views = 0;
    for (const rec of Object.values(state.lookups)) {
      if (!Array.isArray(rec.articles) || !rec.articles.includes(articleId)) continue;
      wordsList.push(rec);
      const per = rec.perArticle && typeof rec.perArticle === 'object' ? Number(rec.perArticle[articleId]) : 0;
      views += per > 0 ? per : 1; // 旧数据没有 perArticle，保底算 1 次
    }
    return { words: wordsList.length, views, wordsList };
  }

  // 所有文章的活跃度汇总，供文章库排序用
  function articleStatsMap() {
    const map = new Map();
    for (const a of state.articles) map.set(a.id, articleActivity(a.id));
    return map;
  }

  function articleOrderIndex(article) {
    // 添加顺序：用 createdAt；缺失或相同则回退到数组位置
    if (Number.isFinite(article.createdAt) && article.createdAt > 0) return article.createdAt;
    return state.articles.indexOf(article);
  }

  function sortedArticles(sort, dir) {
    const stats = articleStatsMap();
    const list = state.articles.slice();
    const sign = dir === 'desc' ? -1 : 1;
    list.sort((a, b) => {
      let diff = 0;
      if (sort === 'alpha') diff = a.title.localeCompare(b.title, 'en', { sensitivity: 'base' });
      else if (sort === 'active') {
        const sa = stats.get(a.id) || { views: 0, words: 0 };
        const sb = stats.get(b.id) || { views: 0, words: 0 };
        diff = sa.views - sb.views || sa.words - sb.words;
      } else {
        diff = articleOrderIndex(a) - articleOrderIndex(b);
      }
      return diff * sign;
    });
    return list;
  }

  function seedFromContent() {
    const samples = Array.isArray(CONTENT.sampleArticles) ? CONTENT.sampleArticles : [];
    if (!samples.length) return 0;
    const taken = new Set(state.articles.map((a) => a.id));
    const before = state.articles.length;
    for (const raw of samples) {
      try {
        const article = normalizeArticle(raw);
        article.id = uniqueId(article.id, taken);
        state.articles.push(article);
      } catch (err) {
        console.warn('示例文章解析失败', err);
      }
    }
    const added = state.articles.length - before;
    if (added && !state.activeId) state.activeId = state.articles[before].id;
    return added;
  }

  function initState() {
    const stored = loadState();
    let seeded = false;
    if (stored) {
      state = {
        version: 1,
        articles: stored.articles,
        lookups: stored.lookups && typeof stored.lookups === 'object' ? stored.lookups : {},
        activeId: stored.activeId || (stored.articles[0] && stored.articles[0].id) || null,
        ui: {
          translation: Boolean(stored.ui && stored.ui.translation),
          marks: stored.ui && stored.ui.marks === false ? false : true,
          librarySort: ['order', 'alpha', 'active'].includes(stored.ui && stored.ui.librarySort)
            ? stored.ui.librarySort
            : 'order',
          libraryDir: stored.ui && stored.ui.libraryDir === 'desc' ? 'desc' : 'asc',
        },
      };
      // 旧版本存下来的对象补全缺省字段，避免渲染时报错
      for (const article of state.articles) {
        article.paragraphs = Array.isArray(article.paragraphs) ? article.paragraphs : [];
        article.words = Array.isArray(article.words) ? article.words : [];
        article.tags = Array.isArray(article.tags) ? article.tags : [];
        article.paragraphs.forEach((p) => {
          p.words = Array.isArray(p.words) ? p.words : [];
          if (typeof p.en !== 'string') p.en = String(p.en || '');
          if (typeof p.zh !== 'string') p.zh = String(p.zh || '');
        });
        // 兼容旧数据：段落级 words 未合并到 article.words 时，补一遍
        const seen = new Set(article.words.map((w) => keyOf(w.word || '')));
        for (const p of article.paragraphs) {
          for (const w of p.words) {
            const k = keyOf(w.word || '');
            if (k && !seen.has(k)) {
              seen.add(k);
              article.words.push(w);
            }
          }
        }
        // 兼容旧数据：family 字段缺失时补空数组
        for (const w of article.words) {
          if (!Array.isArray(w.family)) w.family = [];
        }
      }
      if (!state.articles.some((a) => a.id === state.activeId)) {
        state.activeId = state.articles.length ? state.articles[0].id : null;
      }
    } else {
      seeded = seedFromContent() > 0;
    }
    document.body.classList.toggle('show-translation', state.ui.translation);
    document.body.classList.toggle('mark-on', state.ui.marks !== false);
    if (!state.ui.librarySort) state.ui.librarySort = 'order';
    if (!state.ui.libraryDir) state.ui.libraryDir = 'asc';
    return seeded;
  }

  /* ---------- 渲染：正文 ---------- */
  function buildParagraph(en, article, paraIndex) {
    const p = document.createElement('p');
    p.className = 'en';
    p.dataset.para = String(paraIndex);

    let last = 0;
    for (const token of tokenizeEnglish(en, article)) {
      if (token.start > last) p.appendChild(document.createTextNode(en.slice(last, token.start)));
      const surface = token.surface;
      const resolved = resolveEntry(surface, article);
      const span = document.createElement('span');
      span.className = 'w';
      if (surface.includes(' ')) span.classList.add('w-phrase');
      span.tabIndex = 0;
      span.setAttribute('role', 'button');
      span.dataset.word = surface;
      span.dataset.key = resolved.key;
      span.textContent = surface;
      span.title = resolved.entry ? '点击查看释义' : '点击查看 / 该词本文未收录';
      p.appendChild(span);
      last = token.end;
    }
    if (last < en.length) p.appendChild(document.createTextNode(en.slice(last)));

    return p;
  }

  function renderArticle() {
    const article = activeArticle();
    const articleEl = $('#article');
    const emptyEl = $('#empty');

    if (!state.articles.length) {
      articleEl.hidden = true;
      emptyEl.hidden = false;
      $('#btn-translation').disabled = true;
      $('#btn-delete-article').hidden = true;
      renderTopbarSwitch(null);
      updateBookCount();
      return;
    }

    // 当前文章被删时自动切到第一篇
    if (!article) {
      state.activeId = state.articles[0].id;
      saveState();
      renderArticle();
      return;
    }

    articleEl.hidden = false;
    emptyEl.hidden = true;
    $('#btn-translation').disabled = false;
    $('#btn-delete-article').hidden = false;
    renderTopbarSwitch(article);

    $('#article-title').textContent = article.title;
    const sub = $('#article-subtitle');
    if (article.subtitle) {
      sub.hidden = false;
      sub.textContent = article.subtitle;
    } else {
      sub.hidden = true;
      sub.textContent = '';
    }
    $('#meta-level').textContent = article.level || 'CET-6';
    $('#meta-source').textContent = article.source || 'Reading practice';
    $('#meta-counts').textContent = `${article.paragraphs.length} 段 · ${article.words.length} 个重点词`;

    const tagsEl = $('#article-tags');
    tagsEl.innerHTML = '';
    for (const tag of article.tags || []) {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = tag;
      tagsEl.appendChild(span);
    }

    const wrap = $('#paragraphs');
    wrap.innerHTML = '';
    article.paragraphs.forEach((para, i) => {
      const block = document.createElement('section');
      block.className = 'para';
      block.dataset.index = String(i);
      block.appendChild(buildParagraph(para.en, article, i));
      if (para.zh) {
        const zh = document.createElement('p');
        zh.className = 'zh';
        zh.setAttribute('lang', 'zh-CN');
        zh.textContent = para.zh;
        block.appendChild(zh);
      }
      wrap.appendChild(block);
    });

    applyMarks();
    updateCoverageChip();
    updateMetaLooked();
    updateBookCount();
    if (isLibraryOpen()) renderLibrary();
  }

  /* ---------- 顶栏文章切换按钮 ---------- */
  function renderTopbarSwitch(article) {
    const titleEl = $('#current-article-title');
    const subEl = $('#current-article-sub');
    const countEl = $('#article-count');
    if (!titleEl) return;
    countEl.textContent = String(state.articles.length);
    if (!article) {
      titleEl.textContent = '还没有文章';
      subEl.textContent = '导入 JSON 开始';
      return;
    }
    titleEl.textContent = article.title;
    const act = articleActivity(article.id);
    const bits = [article.level || 'CET-6'];
    if (article.paragraphs.length) bits.push(`${article.paragraphs.length} 段`);
    if (act.views) bits.push(`活跃 ${act.views} 次`);
    subEl.textContent = bits.join(' · ');
  }

  /* ---------- 文章库 ---------- */
  function isLibraryOpen() {
    return !$('#library').hidden;
  }

  function openLibrary() {
    $('#library').hidden = false;
    $('#library-backdrop').hidden = false;
    document.body.classList.add('drawer-open');
    $('#btn-library').setAttribute('aria-expanded', 'true');
    renderLibrary();
    setTimeout(() => $('#library-search').focus(), 40);
  }

  function closeLibrary() {
    $('#library').hidden = true;
    $('#library-backdrop').hidden = true;
    if (!isDrawerOpen()) document.body.classList.remove('drawer-open');
    $('#btn-library').setAttribute('aria-expanded', 'false');
  }

  function libraryQuery() {
    return ($('#library-search').value || '').trim().toLowerCase();
  }

  function matchesQuery(article, q) {
    if (!q) return true;
    const hay = `${article.title} ${article.subtitle || ''} ${article.source || ''} ${(article.tags || []).join(' ')}`.toLowerCase();
    return hay.includes(q);
  }

  function switchArticle(id) {
    if (!id || id === state.activeId) {
      closeLibrary();
      return;
    }
    state.activeId = id;
    closeCard();
    invalidateCoverage();
    saveState();
    renderArticle();
    closeLibrary();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setLibrarySort(sort, dir) {
    state.ui.librarySort = sort;
    state.ui.libraryDir = dir;
    saveState();
    syncLibrarySortUi();
    renderLibrary();
  }

  function syncLibrarySortUi() {
    $$('#library-sort .seg').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.sort === state.ui.librarySort);
    });
    $('#library-dir-icon').textContent = state.ui.libraryDir === 'desc' ? '↓' : '↑';
    $('#library-dir').title = state.ui.libraryDir === 'desc' ? '当前降序，点击切升序' : '当前升序，点击切降序';
  }

  function renderLibrary() {
    const list = $('#library-list');
    if (!list) return;
    syncLibrarySortUi();

    const q = libraryQuery();
    const all = sortedArticles(state.ui.librarySort, state.ui.libraryDir);
    const items = all.filter((a) => matchesQuery(a, q));
    const stats = articleStatsMap();
    list.innerHTML = '';

    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'library-empty';
      empty.innerHTML = state.articles.length
        ? '<strong>没有匹配的文章</strong>换个关键词试试。'
        : '<strong>文章库是空的</strong>点右上角「导入 JSON」加几篇进来。';
      list.appendChild(empty);
    } else {
      const fragment = document.createDocumentFragment();
      for (const article of items) {
        const stat = stats.get(article.id) || { words: 0, views: 0 };
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lib-item' + (article.id === state.activeId ? ' is-current' : '');
        btn.dataset.id = article.id;
        btn.title = article.title;

        const title = document.createElement('span');
        title.className = 'lib-title';
        title.textContent = article.title;

        const active = document.createElement('span');
        const lv = stat.views === 0 ? 0 : Math.min(5, Math.max(1, Math.ceil(Math.log2(stat.views + 1))));
        active.className = 'lib-active' + (lv ? ` lv${lv}` : '');
        active.innerHTML = `<i aria-hidden="true"></i>${stat.views ? `${stat.views} 次 · ${stat.words} 词` : '未查'}`;
        active.title =
          stat.views ? `这篇文章里查过 ${stat.words} 个词，共 ${stat.views} 次` : '这篇文章还没查过词';

        const meta = document.createElement('span');
        meta.className = 'lib-meta';
        const level = document.createElement('span');
        level.textContent = article.level || 'CET-6';
        const paras = document.createElement('span');
        paras.textContent = `${article.paragraphs.length} 段 · ${article.words.length} 词`;
        meta.append(level, paras);
        if ((article.tags || []).length) {
          const tags = document.createElement('span');
          tags.className = 'lib-tags';
          article.tags.slice(0, 3).forEach((t) => {
            const tag = document.createElement('span');
            tag.className = 'lib-tag';
            tag.textContent = t;
            tags.appendChild(tag);
          });
          meta.appendChild(tags);
        }

        btn.append(title, active, meta);
        fragment.appendChild(btn);
      }
      list.appendChild(fragment);
    }

    const totalViews = Object.values(state.lookups).reduce((s, r) => s + (r.count || 0), 0);
    const activeCount = Array.from(stats.values()).filter((s) => s.views > 0).length;
    $('#library-summary').textContent = `${state.articles.length} 篇 · ${activeCount} 篇有查词 · 累计 ${totalViews} 次`;
  }

  /* ---------- 覆盖 chip + 弹窗 ---------- */
  let coverageCache = { articleId: null, data: null };

  function currentCoverage() {
    const article = activeArticle();
    if (!article) return null;
    if (coverageCache.articleId === article.id && coverageCache.data) return coverageCache.data;
    const data = analyzeCoverage(article);
    coverageCache = { articleId: article.id, data };
    return data;
  }

  function invalidateCoverage() {
    coverageCache = { articleId: null, data: null };
  }

  function updateCoverageChip() {
    const chip = $('#btn-coverage');
    const text = $('#coverage-text');
    const data = currentCoverage();
    if (!data || !data.total) {
      chip.hidden = true;
      return;
    }
    chip.hidden = false;
    const percent = Math.round((data.covered / data.total) * 100);
    text.textContent = `${data.covered}/${data.total}（${percent}%）`;
    chip.classList.toggle('is-incomplete', data.missing.length > 0);
    chip.title =
      data.missing.length > 0
        ? `${data.missing.length} 个正文实词还没有中文释义，点开看清单`
        : '正文实词都已配中文释义';
  }

  function missingWordsPrompt(article, data) {
    const lines = [];
    for (const group of data.missingByPara) {
      lines.push(`第 ${group.para + 1} 段：${group.words.join(', ')}`);
    }
    return `下面这篇「CET-6 精读本」文章的词表没有铺满。请只为下面列出的缺失词补中文释义，然后输出完整 JSON（结构不变，可以重新导入覆盖旧文章）。

【文章 id】${article.id}
【标题】${article.title}

【缺失词（按段落）】
${lines.join('\n')}

【要求】
1. 保持 paragraphs 里 en 和 zh 一字不改；保留已有的全部词条。
2. 为上面每个缺失词补一条 { "word": 原形, "phonetic": "/音标/", "pos": "词性", "zh": "中文释义" }；原文里是变形的，把变形写进 forms。
3. 每个名词 / 动词 / 形容词都必须有中文释义（zh 不能为空字符串）。
4. 只输出完整 JSON，不要解释。

【当前 JSON】
<<<在这里粘贴该文章的 JSON>>>`;
  }

  function openCoverageDialog() {
    const article = activeArticle();
    if (!article) return;
    invalidateCoverage();
    const data = currentCoverage();
    if (!data) return;
    const percent = data.total ? Math.round((data.covered / data.total) * 100) : 100;
    const summary = $('#coverage-summary');
    if (!data.missing.length) {
      summary.innerHTML = `正文实词 <b>${data.total}</b> 个，已全部配有中文释义。词表 ${article.words.length} 条。`;
    } else {
      summary.innerHTML = `正文实词 <b>${data.total}</b> 个，其中 <b class="cover-bad">${data.missing.length}</b> 个还没有中文释义（覆盖 ${percent}%）。下面按段落列出，可一键复制给模型补全。`;
    }

    const body = $('#coverage-body');
    body.innerHTML = '';
    if (!data.missing.length) {
      const p = document.createElement('p');
      p.className = 'coverage-empty';
      p.textContent = '这篇的词表是完整的，可以放心开始精读。';
      body.appendChild(p);
    } else {
      for (const group of data.missingByPara) {
        const block = document.createElement('div');
        block.className = 'coverage-group';
        const head = document.createElement('div');
        head.className = 'coverage-group-head';
        head.textContent = `第 ${group.para + 1} 段 · ${group.words.length} 个`;
        const list = document.createElement('div');
        list.className = 'coverage-words';
        for (const w of group.words) {
          const tag = document.createElement('span');
          tag.className = 'coverage-word';
          tag.textContent = w;
          list.appendChild(tag);
        }
        block.append(head, list);
        body.appendChild(block);
      }
    }
    $('#coverage-dialog').showModal();
  }

  function updateMetaLooked() {
    const article = activeArticle();
    if (!article) {
      $('#meta-looked').textContent = '已查 0 词';
      return;
    }    const looked = new Set();
    let total = 0;
    for (const span of $$('.w', $('#paragraphs'))) {
      const key = span.dataset.key;
      const rec = state.lookups[key];
      if (rec && !looked.has(key)) {
        looked.add(key);
        total += rec.count;
      }
    }
    $('#meta-looked').textContent = `已查 ${looked.size} 词 · 累计 ${total} 次`;
  }

  /* ---------- 查词标红：次数 → 颜色深度 ---------- */
  function applyMarks() {
    document.body.classList.toggle('mark-on', state.ui.marks !== false);
    for (const span of $$('.w')) {
      const rec = state.lookups[span.dataset.key];
      if (rec && rec.count > 0) {
        span.dataset.lv = String(Math.min(rec.count, MAX_LEVEL));
      } else {
        delete span.dataset.lv;
      }
    }
    updateMetaLooked();
  }

  /* ---------- 单词卡片 ---------- */
  const card = { open: false, key: null, anchor: null };
  let cardRaf = 0;

  function wordCardEl() {
    return $('#wordcard');
  }

  function renderCardContent(info) {
    const { surface, entry, rec, article, paraIndex, key } = info;
    $('#wc-word').textContent = entry ? entry.word : surface;
    $('#wc-pos').textContent = entry && entry.pos ? entry.pos : '';
    $('#wc-pos').hidden = !(entry && entry.pos);
    $('#wc-phonetic').textContent = entry && entry.phonetic ? entry.phonetic : '';
    $('#wc-phonetic').hidden = !(entry && entry.phonetic);
    $('#wc-zh').textContent = entry && entry.zh ? entry.zh : '';
    $('#wc-note').textContent = entry && entry.note ? entry.note : '';
    $('#wc-note').hidden = !(entry && entry.note);

    // 同词根派生词
    const familyEl = $('#wc-family');
    familyEl.innerHTML = '';
    const fam = entry && Array.isArray(entry.family) ? entry.family.filter((d) => d && d.word) : [];
    if (fam.length) {
      familyEl.hidden = false;
      const label = document.createElement('div');
      label.className = 'wc-family-label';
      label.textContent = '同词根派生';
      familyEl.appendChild(label);
      for (const d of fam) {
        const row = document.createElement('div');
        row.className = 'wc-family-row';
        const w = document.createElement('span');
        w.className = 'wc-family-word';
        w.textContent = d.word;
        const p = document.createElement('span');
        p.className = 'wc-family-pos';
        p.textContent = d.pos || '';
        const z = document.createElement('span');
        z.className = 'wc-family-zh';
        z.textContent = d.zh || '（暂无释义）';
        row.append(w, p, z);
        if (d.phonetic) {
          const ph = document.createElement('span');
          ph.className = 'wc-family-phon';
          ph.textContent = d.phonetic;
          row.appendChild(ph);
        }
        if (d.note) {
          const nt = document.createElement('span');
          nt.className = 'wc-family-note';
          nt.textContent = d.note;
          row.appendChild(nt);
        }
        familyEl.appendChild(row);
      }
    } else {
      familyEl.hidden = true;
    }

    const missing = $('#wc-missing');
    const addWrap = $('#wc-add-wrap');
    if (entry && entry.zh) {
      missing.hidden = true;
      missing.textContent = '';
      addWrap.hidden = true;
    } else if (entry) {
      missing.hidden = false;
      missing.textContent = '这个词已在词表里，但还没有中文释义。可以现在补上。';
      addWrap.hidden = false;
    } else {
      missing.hidden = false;
      missing.textContent = '本文词表未收录这个词。可以先记下中文，之后查的每个地方都会用上。';
      addWrap.hidden = false;
    }

    const count = rec ? rec.count : 0;
    $('#wc-count').textContent = rec
      ? `第 ${count} 次查看 · 最近 ${new Date(rec.lastAt).toLocaleString('zh-CN', { hour12: false })}`
      : '第 1 次查看';
    const meter = $('#wc-meter');
    meter.innerHTML = '';
    for (let i = 0; i < MAX_LEVEL; i += 1) {
      const dot = document.createElement('i');
      if (i < Math.min(count, MAX_LEVEL)) dot.className = 'on';
      meter.appendChild(dot);
    }

    const sourceBits = [`《${article.title}》`];
    if (typeof paraIndex === 'number' && paraIndex >= 0) sourceBits.push(`第 ${paraIndex + 1} 段`);
    $('#wc-source').textContent = sourceBits.join(' · ');

    $('#wc-add-form').hidden = true;
    $('#wc-add-zh').value = '';
    $('#wc-add-pos').value = '';
    const addBtn = $('#wc-add');
    addBtn.hidden = false;
    addBtn.dataset.surface = surface;
    addBtn.dataset.key = key;
  }

  function placeCard(anchorRect) {
    const el = wordCardEl();
    const gap = 14;
    const pad = 12;
    const cw = el.offsetWidth;
    const ch = el.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left;
    let top;

    if (vw < 640) {
      // 窄屏：贴底，横向铺满，不遮住被点的词太狠
      left = Math.max(pad, (vw - cw) / 2);
      top = Math.max(pad, vh - ch - 14);
    } else {
      const rightRoom = vw - pad - (anchorRect.right + gap);
      const leftRoom = anchorRect.left - gap - pad;
      if (rightRoom >= cw) {
        left = anchorRect.right + gap;
        top = anchorRect.top + anchorRect.height / 2 - ch / 2;
      } else if (leftRoom >= cw) {
        left = anchorRect.left - gap - cw;
        top = anchorRect.top + anchorRect.height / 2 - ch / 2;
      } else {
        // 两侧都放不下 → 放词的下面，尽量别盖住它
        left = anchorRect.left + anchorRect.width / 2 - cw / 2;
        top = anchorRect.bottom + 10;
        if (top + ch > vh - pad) top = anchorRect.top - ch - 10;
      }
      left = Math.min(Math.max(pad, left), vw - cw - pad);
      top = Math.min(Math.max(pad, top), vh - ch - pad);
    }

    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }

  function openCard(span, resolved) {
    const article = activeArticle();
    if (!article) return;
    const el = wordCardEl();
    const para = span.closest('.para');
    renderCardContent({
      surface: span.dataset.word,
      entry: resolved.entry,
      rec: state.lookups[resolved.key] || null,
      article,
      paraIndex: para ? Number(para.dataset.index) : -1,
      key: resolved.key,
    });

    if (card.anchor && card.anchor !== span) card.anchor.classList.remove('is-active');
    span.classList.add('is-active');
    el.hidden = false;
    el.style.visibility = 'hidden';
    placeCard(span.getBoundingClientRect());
    el.style.visibility = '';
    card.open = true;
    card.key = resolved.key;
    card.anchor = span;
  }

  function closeCard() {
    if (!card.open) return;
    wordCardEl().hidden = true;
    if (card.anchor) card.anchor.classList.remove('is-active');
    card.open = false;
    card.key = null;
    card.anchor = null;
  }

  function repositionCard() {
    if (!card.open || !card.anchor || cardRaf) return;
    cardRaf = requestAnimationFrame(() => {
      cardRaf = 0;
      if (!card.open || !card.anchor) return;
      const rect = card.anchor.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        closeCard();
        return;
      }
      placeCard(rect);
    });
  }

  /* ---------- 查词记录 ---------- */
  function bumpLookup(resolved, surface, article) {
    const now = Date.now();
    const entry = resolved.entry;
    let rec = state.lookups[resolved.key];
    if (!rec) {
      rec = {
        key: resolved.key,
        headword: entry ? entry.word : surface,
        display: surface,
        zh: '',
        pos: '',
        phonetic: '',
        note: '',
        count: 0,
        firstAt: now,
        lastAt: now,
        articles: [],
        perArticle: {},
      };
      state.lookups[resolved.key] = rec;
    }
    rec.count += 1;
    rec.lastAt = now;
    if (entry) {
      if (entry.zh) rec.zh = entry.zh;
      if (entry.pos) rec.pos = entry.pos;
      if (entry.phonetic) rec.phonetic = entry.phonetic;
      if (entry.note) rec.note = entry.note;
      rec.headword = entry.word;
    }
    if (!Array.isArray(rec.articles)) rec.articles = [];
    if (!rec.articles.includes(article.id)) rec.articles.push(article.id);
    // 按文章分别计数：文章列表里的「活跃度」就是这些数的和
    if (!rec.perArticle || typeof rec.perArticle !== 'object') rec.perArticle = {};
    rec.perArticle[article.id] = (Number(rec.perArticle[article.id]) || 0) + 1;
    scheduleSave();
    applyMarks();
    updateBookCount();
    if (isDrawerOpen()) renderBook();
    if (isLibraryOpen()) renderLibrary();
    renderTopbarSwitch(activeArticle());
    return rec;
  }

  function activateWord(span) {
    const article = activeArticle();
    if (!article) return;
    const resolved = resolveEntry(span.dataset.word, article);
    const same = card.open && card.anchor === span && card.key === resolved.key;
    // 每查一次记一次（未收录词也算），红色深浅和错题本都以这个计数为准
    if (!same) bumpLookup(resolved, span.dataset.word, article);
    openCard(span, resolved);
  }

  /* ---------- 译文 / 标红开关 ---------- */
  function setTranslation(on) {
    state.ui.translation = Boolean(on);
    document.body.classList.toggle('show-translation', state.ui.translation);
    const btn = $('#btn-translation');
    btn.setAttribute('aria-pressed', state.ui.translation ? 'true' : 'false');
    btn.textContent = state.ui.translation ? '隐藏译文' : '显示译文';
    saveState();
  }

  function setMarks(on) {
    state.ui.marks = Boolean(on);
    applyMarks();
    const btn = $('#btn-marks');
    btn.setAttribute('aria-pressed', state.ui.marks ? 'true' : 'false');
    saveState();
  }

  /* ---------- 错题本 ---------- */
  function updateBookCount() {
    $('#book-count').textContent = String(Object.keys(state.lookups).length);
  }

  function isDrawerOpen() {
    return !$('#drawer').hidden;
  }

  function openDrawer() {
    $('#drawer').hidden = false;
    $('#drawer-backdrop').hidden = false;
    document.body.classList.add('drawer-open');
    $('#btn-book').setAttribute('aria-expanded', 'true');
    renderBook();
    setTimeout(() => $('#book-search').focus(), 40);
  }

  function closeDrawer() {
    $('#drawer').hidden = true;
    $('#drawer-backdrop').hidden = true;
    document.body.classList.remove('drawer-open');
    $('#btn-book').setAttribute('aria-expanded', 'false');
  }

  function bookItems() {
    const q = $('#book-search').value.trim().toLowerCase();
    const sort = $('#book-sort').value;
    let items = Object.values(state.lookups);
    if (q) {
      items = items.filter((rec) => `${rec.headword} ${rec.display} ${rec.zh} ${rec.pos} ${rec.note}`.toLowerCase().includes(q));
    }
    if (sort === 'recent') items.sort((a, b) => b.lastAt - a.lastAt);
    else if (sort === 'alpha') items.sort((a, b) => a.headword.localeCompare(b.headword));
    else items.sort((a, b) => b.count - a.count || b.lastAt - a.lastAt);
    return items;
  }

  // 把 lookups 里的 articleId 映射成文章标题，找不到就显示占位
  function articleTitleOf(id) {
    const found = state.articles.find((a) => a.id === id);
    return found ? found.title : '（已删除的文章）';
  }

  function renderBookSources(rec) {
    const wrap = document.createElement('span');
    wrap.className = 'bi-sources';
    wrap.hidden = true;
    const ids = Array.isArray(rec.articles) ? rec.articles : [];
    if (!ids.length) {
      const none = document.createElement('span');
      none.className = 'bi-source-none';
      none.textContent = '（这篇的原文已不在库里）';
      wrap.appendChild(none);
      return wrap;
    }
    const label = document.createElement('span');
    label.className = 'bi-source-label';
    label.textContent = `出现在 ${ids.length} 篇`;
    wrap.appendChild(label);
    for (const id of ids) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'bi-source-chip';
      chip.dataset.articleId = id;
      chip.textContent = articleTitleOf(id);
      chip.title = `跳到《${articleTitleOf(id)}》`;
      wrap.appendChild(chip);
    }
    return wrap;
  }

  function renderBook() {
    const list = $('#book-list');
    const items = bookItems();
    list.innerHTML = '';

    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'book-empty';
      empty.innerHTML = Object.keys(state.lookups).length
        ? '<strong>没有匹配的词</strong>换个关键词试试。'
        : '<strong>还没有查过词</strong>回到文章里点任意单词，查过的词会自动收进这里。';
      list.appendChild(empty);
    } else {
      const fragment = document.createDocumentFragment();
      for (const rec of items) {
        const item = document.createElement('div');
        item.className = 'book-item';
        item.dataset.key = rec.key;

        const main = document.createElement('div');
        main.className = 'bi-main';

        const wordBtn = document.createElement('button');
        wordBtn.type = 'button';
        wordBtn.className = 'bi-word';
        wordBtn.classList.add(`hot-${Math.min(rec.count, MAX_LEVEL)}`);
        wordBtn.textContent = rec.headword;
        wordBtn.setAttribute('aria-expanded', 'false');

        const pos = document.createElement('span');
        pos.className = 'bi-pos';
        pos.textContent = rec.pos || '';

        const zh = document.createElement('span');
        zh.className = 'bi-zh';
        zh.hidden = true;
        zh.textContent = rec.zh || '（暂无中文释义）';

        main.append(wordBtn, pos, zh);

        if (rec.note) {
          const note = document.createElement('span');
          note.className = 'bi-note';
          note.hidden = true;
          note.textContent = `搭配：${rec.note}`;
          main.appendChild(note);
        }

        // 与文章一一对应：展开后列出这个词出现在哪几篇，可点击直达
        const sources = renderBookSources(rec);
        sources.hidden = true;
        main.appendChild(sources);

        const meta = document.createElement('div');
        meta.className = 'bi-meta';
        const count = document.createElement('span');
        count.className = 'bi-count';
        count.innerHTML = `<b>${rec.count}</b> 次`;
        meta.appendChild(count);

        item.append(main, meta);
        fragment.appendChild(item);
      }
      list.appendChild(fragment);
    }

    const totalCount = Object.keys(state.lookups).length;
    const totalViews = Object.values(state.lookups).reduce((sum, r) => sum + r.count, 0);
    $('#book-summary').textContent = `共 ${totalCount} 个词 · 累计 ${totalViews} 次`;
    updateBookCount();
  }

  function toggleBookItem(item) {
    const wordBtn = $('.bi-word', item);
    const zh = $('.bi-zh', item);
    const note = $('.bi-note', item);
    const sources = $('.bi-sources', item);
    const open = zh.hidden;
    zh.hidden = !open;
    if (note) note.hidden = !open;
    if (sources) sources.hidden = !open;
    item.classList.toggle('is-open', open);
    wordBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  /* ---------- 导入 / 导出 ---------- */
  function stripCodeFence(text) {
    const s = String(text).trim();
    const m = s.match(/^```[a-zA-Z]*\s*\n([\s\S]*?)\n?```$/);
    return m ? m[1].trim() : s;
  }

  function parseJsonText(text) {
    try {
      return JSON.parse(text);
    } catch (err) {
      const stripped = stripCodeFence(text);
      if (stripped !== text) return JSON.parse(stripped);
      throw err;
    }
  }

  function parsePayload(raw) {
    let list = [];
    let lookups = null;
    const err =
      '没有找到文章数据：需要一篇文章、文章数组，或 { "articles": [...] } 合集/备份文件';
    if (Array.isArray(raw)) {
      list = raw;
    } else if (raw && typeof raw === 'object') {
      const bag = Array.isArray(raw.articles) ? raw.articles : Array.isArray(raw.collection) ? raw.collection : null;
      if (bag) {
        list = bag;
        if (raw.lookups && typeof raw.lookups === 'object' && !Array.isArray(raw.lookups)) lookups = raw.lookups;
      } else if (raw.paragraphs || raw.paragraph || typeof raw.content === 'string' || typeof raw.text === 'string') {
        list = [raw];
      } else {
        throw new Error(err);
      }
    }
    if (!list.length) throw new Error(err);
    return { list, lookups };
  }

  // 逐篇体检：导入前先把每篇的情况摊开，避免一批里坏了一篇却整批静默失败
  let lastImportCount = 0;
  let inspectedRowsCache = null;

  function inspectPayload(raw) {
    const { list, lookups } = parsePayload(raw);
    const taken = new Set();
    const rows = list.map((item, i) => {
      const baseTitle =
        (item && typeof item === 'object' && String(item.title || item.name || '').trim()) || `第 ${i + 1} 篇`;
      try {
        const article = normalizeArticle(item);
        const coverage = analyzeCoverage(article);
        let dupId = '';
        if (taken.has(article.id)) dupId = '本批 id 重复，将自动加后缀';
        taken.add(article.id);
        return {
          ok: true,
          index: i,
          title: article.title,
          baseTitle,
          id: article.id,
          paragraphs: article.paragraphs.length,
          words: article.words.length,
          total: coverage.total,
          missing: coverage.missing.length,
          percent: coverage.total ? Math.round((coverage.covered / coverage.total) * 100) : 100,
          warn: dupId,
          article,
        };
      } catch (err2) {
        return { ok: false, index: i, title: baseTitle, error: err2.message };
      }
    });
    return { rows, lookups };
  }

  function mergeLookups(incoming) {
    let merged = 0;
    for (const [key, raw] of Object.entries(incoming)) {
      if (!raw || typeof raw !== 'object') continue;
      const count = Number(raw.count);
      if (!Number.isFinite(count) || count <= 0) continue;
      const rec = state.lookups[key];
      if (!rec) {
        state.lookups[key] = {
          key,
          headword: String(raw.headword || raw.display || key),
          display: String(raw.display || raw.headword || key),
          zh: String(raw.zh || ''),
          pos: String(raw.pos || ''),
          phonetic: String(raw.phonetic || ''),
          note: String(raw.note || ''),
          count,
          firstAt: Number(raw.firstAt) || Date.now(),
          lastAt: Number(raw.lastAt) || Date.now(),
          articles: Array.isArray(raw.articles) ? raw.articles.map(String) : [],
        };
      } else {
        rec.count = Math.max(rec.count, count);
        rec.firstAt = Math.min(rec.firstAt || Infinity, Number(raw.firstAt) || rec.firstAt);
        rec.lastAt = Math.max(rec.lastAt || 0, Number(raw.lastAt) || 0);
        rec.zh = rec.zh || String(raw.zh || '');
        rec.note = rec.note || String(raw.note || '');
        rec.pos = rec.pos || String(raw.pos || '');
        rec.phonetic = rec.phonetic || String(raw.phonetic || '');
        for (const id of Array.isArray(raw.articles) ? raw.articles : []) {
          if (!rec.articles.includes(String(id))) rec.articles.push(String(id));
        }
      }
      merged += 1;
    }
    return merged;
  }

  function importArticles(raw) {
    let inspected;
    try {
      inspected = inspectPayload(raw);
    } catch (err) {
      setImportStatus('err', escapeHtml(err.message));
      lastImportCount = 0;
      return false;
    }

    const taken = new Set(state.articles.map((a) => a.id));
    const added = [];
    const replaced = [];
    const errors = [];
    const rows = [];

    for (const row of inspected.rows) {
      if (!row.ok) {
        errors.push(`第 ${row.index + 1} 篇（${escapeHtml(row.title)}）：${escapeHtml(row.error)}`);
        rows.push(row);
        continue;
      }
      const article = row.article;
      const existingIdx = state.articles.findIndex((a) => a.id === article.id);
      if (existingIdx >= 0) {
        article.createdAt = state.articles[existingIdx].createdAt || article.createdAt;
        state.articles[existingIdx] = article;
        replaced.push(article);
        rows.push({ ...row, action: '更新' });
      } else {
        article.id = uniqueId(article.id, taken);
        state.articles.push(article);
        added.push(article);
        rows.push({ ...row, action: '新增' });
      }
    }

    let lookupCount = 0;
    if (inspected.lookups) lookupCount = mergeLookups(inspected.lookups);

    if (added.length || replaced.length) {
      state.activeId = (added[0] || replaced[0]).id;
    }
    const saved = saveState();
    lastImportCount = added.length + replaced.length;
    renderArticle();
    if (isDrawerOpen()) renderBook();

    if (!added.length && !replaced.length) {
      lastImportCount = 0;
      const detail = errors.length ? `<ul>${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>` : '';
      setImportStatus('err', `没有导入任何文章。${detail}`);
      return false;
    }

    const bits = [];
    if (added.length) bits.push(`新增 ${added.length} 篇`);
    if (replaced.length) bits.push(`更新 ${replaced.length} 篇`);
    if (lookupCount) bits.push(`合并 ${lookupCount} 条查词记录`);
    if (errors.length) bits.push(`${errors.length} 篇失败`);
    const titleList = [...added, ...replaced].map((a) => a.title).join('、');
    const badCoverage = rows.filter((r) => r.ok && r.total > 0 && r.missing > 0);
    const warnLine = badCoverage.length
      ? `<br><span class="cover-warn">⚠ ${badCoverage.length} 篇词表没铺满（正文实词缺少中文），点文章标题下方的「词表覆盖」看缺哪些。</span>`
      : '';
    const storageLine = saved ? '' : '<br><span class="cover-warn">⚠ 本地存储写入失败，这次导入可能没真正保存，先导出备份。</span>';
    setImportStatus(
      errors.length || !saved ? 'err' : 'ok',
      `${bits.join('，')}：${escapeHtml(titleList)}${warnLine}${storageLine}${
        errors.length ? `<ul>${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>` : ''
      }`
    );
    toast(errors.length ? `导入完成，${errors.length} 篇失败` : `已导入 ${added.length + replaced.length} 篇`, errors.length ? 'err' : '');
    return true;
  }

  // 「只校验不导入」：把这一批每篇的情况摊开给用户，不动任何数据
  function validateOnly(raw) {
    let inspected;
    try {
      inspected = inspectPayload(raw);
    } catch (err) {
      setImportStatus('err', escapeHtml(err.message));
      return false;
    }
    const okRows = inspected.rows.filter((r) => r.ok);
    const badRows = inspected.rows.filter((r) => !r.ok);
    const table = `<table class="cover-table"><thead><tr><th>#</th><th>标题</th><th>段</th><th>词</th><th>覆盖率</th></tr></thead><tbody>${inspected.rows
      .map((r, i) =>
        r.ok
          ? `<tr><td>${i + 1}</td><td>${escapeHtml(r.title)}</td><td>${r.paragraphs}</td><td>${r.words}</td><td class="${
              r.missing ? 'cover-bad' : 'cover-ok'
            }">${r.percent}%（缺 ${r.missing}）</td></tr>`
          : `<tr><td>${i + 1}</td><td colspan="4" class="cover-bad">✗ ${escapeHtml(r.title)}：${escapeHtml(r.error)}</td></tr>`
      )
      .join('')}</tbody></table>`;
    inspectedRowsCache = inspected.rows.filter((r) => r.ok);
    setImportStatus(
      badRows.length ? 'err' : 'ok',
      `校验完成：${okRows.length} 篇可导入${badRows.length ? `，${badRows.length} 篇有问题` : ''}（没有写入任何数据）。${table}`
    );
    return badRows.length === 0;
  }

  function setImportStatus(type, html) {
    const box = $('#import-status');
    box.hidden = false;
    box.className = `import-status ${type}`;
    box.innerHTML = html;
  }

  function clearImportStatus() {
    const box = $('#import-status');
    box.hidden = true;
    box.textContent = '';
  }

  function clearDataStatus() {
    const box = $('#data-status');
    if (box) {
      box.hidden = true;
      box.textContent = '';
    }
  }

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => /\.json$/i.test(f.name) || f.type === 'application/json');
    if (!files.length) {
      setImportStatus('err', '没有找到 .json 文件。');
      return;
    }
    let okFiles = 0;
    let failFiles = 0;
    let articlesAdded = 0;
    const failedNames = [];
    for (const file of files) {
      try {
        const text = await file.text();
        const data = parseJsonText(text);
        inspectedRowsCache = null;
        if (importArticles(data)) {
          okFiles += 1;
          articlesAdded += lastImportCount;
        } else {
          failFiles += 1;
          failedNames.push(file.name);
        }
      } catch (err) {
        failFiles += 1;
        failedNames.push(file.name);
        setImportStatus('err', `${escapeHtml(file.name)}：${escapeHtml(err.message)}`);
      }
    }
    if (okFiles && !failFiles) toast(`已导入 ${okFiles} 个文件，共 ${articlesAdded} 篇`);
    if (okFiles && failFiles) toast(`${okFiles} 个文件成功，${failFiles} 个失败：${failedNames.join('、')}`, 'err');
  }

  function download(filename, text, mime = 'application/json') {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function exportBackup() {
    const payload = {
      app: 'cet6-reader',
      format: 'cet6-reader/backup@2',
      version: 2,
      exportedAt: new Date().toISOString(),
      articles: state.articles,
      lookups: state.lookups,
      activeId: state.activeId,
      ui: state.ui,
    };
    download(`cet6-reader-backup-${todayStamp()}.json`, JSON.stringify(payload, null, 2));
    toast('备份已导出');
    return payload;
  }

  // 从备份文件恢复全部数据（文章 + 错题本 + 设置 + 上次打开的文章）
  function setDataStatus(type, html) {
    const box = $('#data-status');
    if (!box) return;
    box.hidden = false;
    box.className = `import-status ${type}`;
    box.innerHTML = html;
  }

  function restoreFullData(raw) {
    if (!raw || typeof raw !== 'object') {
      setDataStatus('err', '不是有效的备份文件。');
      return false;
    }
    const hasArticles = Array.isArray(raw.articles);
    const hasLookups = raw.lookups && typeof raw.lookups === 'object' && !Array.isArray(raw.lookups);
    if (!hasArticles && !hasLookups) {
      setDataStatus('err', '备份文件缺少 articles 或 lookups 字段。');
      return false;
    }

    const artCount = hasArticles ? raw.articles.length : 0;
    const lkCount = hasLookups ? Object.keys(raw.lookups).length : 0;
    const hasActive = typeof raw.activeId === 'string' && raw.activeId;

    // 规范化文章（和导入文章走同一套逻辑）
    const articles = [];
    for (const item of (hasArticles ? raw.articles : [])) {
      try {
        articles.push(normalizeArticle(item));
      } catch (err) {
        console.warn('备份中文章解析失败，跳过', err);
      }
    }

    // 合并错题本（备份里的 lookups 是全量替换）
    const lookups = {};
    if (hasLookups) {
      for (const [key, rec] of Object.entries(raw.lookups)) {
        if (!rec || typeof rec !== 'object') continue;
        lookups[key] = {
          key,
          headword: String(rec.headword || rec.display || key),
          display: String(rec.display || rec.headword || key),
          zh: String(rec.zh || ''),
          pos: String(rec.pos || ''),
          phonetic: String(rec.phonetic || ''),
          note: String(rec.note || ''),
          count: Number(rec.count) || 0,
          firstAt: Number(rec.firstAt) || Date.now(),
          lastAt: Number(rec.lastAt) || Date.now(),
          articles: Array.isArray(rec.articles) ? rec.articles.map(String) : [],
          perArticle: rec.perArticle && typeof rec.perArticle === 'object' ? rec.perArticle : {},
        };
      }
    }

    // UI 设置
    const ui = {
      translation: Boolean(raw.ui && raw.ui.translation),
      marks: raw.ui && raw.ui.marks === false ? false : true,
      librarySort: ['order', 'alpha', 'active'].includes(raw.ui && raw.ui.librarySort) ? raw.ui.librarySort : 'order',
      libraryDir: raw.ui && raw.ui.libraryDir === 'desc' ? 'desc' : 'asc',
    };

    // 全量替换
    state = {
      version: 2,
      articles,
      lookups,
      activeId: hasActive && articles.some((a) => a.id === raw.activeId)
        ? raw.activeId
        : (articles.length ? articles[0].id : null),
      ui,
    };

    saveState();
    invalidateCoverage();
    closeCard();
    setTranslation(ui.translation);
    setMarks(ui.marks);
    renderAll();

    const bits = [];
    bits.push(`文章 ${articles.length} 篇`);
    if (lkCount) bits.push(`错题本 ${lkCount} 个词`);
    if (hasActive) bits.push(`上次打开：${(articles.find((a) => a.id === raw.activeId) || {}).title || raw.activeId}`);
    setDataStatus('ok', `已恢复 ${bits.join('，')}。`);
    toast(`已恢复 ${articles.length} 篇文章、${lkCount} 个查词记录`);
    return true;
  }

  function csvEscape(value) {
    const s = String(value ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportBook() {
    const rows = [['word', 'translation', 'pos', 'phonetic', 'note', 'count', 'first_seen', 'last_seen']];
    const items = Object.values(state.lookups).sort((a, b) => b.count - a.count);
    for (const rec of items) {
      rows.push([
        rec.headword,
        rec.zh,
        rec.pos,
        rec.phonetic,
        rec.note,
        rec.count,
        new Date(rec.firstAt).toISOString(),
        new Date(rec.lastAt).toISOString(),
      ]);
    }
    const csv = '\ufeff' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
    download(`mistake-book-${todayStamp()}.csv`, csv, 'text/csv');
    toast(`已导出 ${items.length} 个词`);
  }

  /* ---------- 确认对话框 ---------- */
  let confirmResolver = null;

  function confirmAction(title, body, okText = '确定') {
    return new Promise((resolve) => {
      $('#confirm-title').textContent = title;
      $('#confirm-body').textContent = body;
      $('#confirm-ok').textContent = okText;
      confirmResolver = resolve;
      $('#confirm-dialog').showModal();
    });
  }

  function settleConfirm(value) {
    const dialog = $('#confirm-dialog');
    if (dialog.open) dialog.close();
    if (confirmResolver) {
      const resolve = confirmResolver;
      confirmResolver = null;
      resolve(value);
    }
  }

  /* ---------- 对话框 ---------- */
  function openImportDialog() {
    clearImportStatus();
    $('#import-dialog').showModal();
    setTimeout(() => $('#import-text').focus(), 60);
  }

  function switchTab(name) {
    $$('.tab').forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    $$('.tab-panel').forEach((panel) => {
      panel.hidden = panel.id !== `tab-${name}`;
    });
  }

  function initPromptContent() {
    const prompts = CONTENT.prompts || {};
    for (const cardEl of $$('.prompt-card')) {
      const key = $('[data-copy-prompt]', cardEl)?.dataset.copyPrompt;
      if (!key || !prompts[key]) continue;
      const details = document.createElement('details');
      details.className = 'prompt-detail';
      const summary = document.createElement('summary');
      summary.textContent = '查看提示词全文';
      const pre = document.createElement('pre');
      pre.className = 'code-block';
      pre.textContent = typeof prompts[key] === 'string' ? prompts[key] : prompts[key].prompt || '';
      details.append(summary, pre);
      cardEl.appendChild(details);
    }
    $('#template-preview').textContent = CONTENT.templateText || '';
    const collectionPre = $('#collection-preview');
    if (collectionPre) collectionPre.textContent = CONTENT.collectionText || '';
  }

  async function copyText(text, okMessage = '已复制') {
    try {
      await navigator.clipboard.writeText(text);
      toast(okMessage);
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        toast(okMessage);
      } catch (err2) {
        toast('复制失败，请手动选中复制', 'err');
      }
      ta.remove();
    }
  }

  function renderAll() {
    invalidateCoverage();
    renderArticle();
    applyMarks();
    updateBookCount();
    if (isDrawerOpen()) renderBook();
  }

  /* ---------- 事件绑定 ---------- */
  function bindEvents() {
    // 文章库
    $('#btn-library').addEventListener('click', () => (isLibraryOpen() ? closeLibrary() : openLibrary()));
    $('#library-close').addEventListener('click', closeLibrary);
    $('#library-backdrop').addEventListener('click', closeLibrary);
    $('#btn-library-import').addEventListener('click', () => {
      closeLibrary();
      openImportDialog();
    });
    $('#library-search').addEventListener('input', renderLibrary);
    $('#library-sort').addEventListener('click', (e) => {
      const seg = e.target.closest('.seg');
      if (seg) {
        setLibrarySort(seg.dataset.sort, state.ui.libraryDir);
        return;
      }
      if (e.target.closest('#library-dir')) {
        const next = state.ui.libraryDir === 'desc' ? 'asc' : 'desc';
        setLibrarySort(state.ui.librarySort, next);
      }
    });
    $('#library-list').addEventListener('click', (e) => {
      const item = e.target.closest('.lib-item');
      if (item) switchArticle(item.dataset.id);
    });

    $('#paragraphs').addEventListener('click', (e) => {
      const span = e.target.closest('.w');
      if (span) activateWord(span);
    });
    $('#paragraphs').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const span = e.target.closest('.w');
      if (!span) return;
      e.preventDefault();
      activateWord(span);
    });

    document.addEventListener('click', (e) => {
      if (!card.open) return;
      if (e.target.closest('#wordcard') || e.target.closest('.w')) return;
      closeCard();
    });

    $('#wc-close').addEventListener('click', closeCard);

    $('#wc-add').addEventListener('click', () => {
      $('#wc-add-form').hidden = false;
      $('#wc-add').hidden = true;
      $('#wc-add-zh').focus();
    });
    $('#wc-add-cancel').addEventListener('click', () => {
      $('#wc-add-form').hidden = true;
      $('#wc-add').hidden = false;
    });
    $('#wc-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const article = activeArticle();
      if (!article) return;
      const zh = $('#wc-add-zh').value.trim();
      if (!zh) {
        toast('先写个中文释义吧', 'err');
        return;
      }
      const surface = $('#wc-add').dataset.surface;
      const pos = $('#wc-add-pos').value.trim();
      const key = keyOf(surface);
      const existing = article.words.find((w) => keyOf(w.word) === key);
      if (existing) {
        existing.zh = zh;
        if (pos) existing.pos = pos;
      } else {
        article.words.push({ word: surface, zh, pos, phonetic: '', note: '', forms: [] });
      }
      article.updatedAt = Date.now();
      indexCache.delete(article);
      invalidatePhrases(article);
      invalidateCoverage();
      const rec = state.lookups[key];
      if (rec) {
        rec.zh = zh;
        if (pos) rec.pos = pos;
        rec.headword = surface;
      }
      saveState();
      closeCard();
      renderAll();
      // 保存后重新打开词卡，确认释义生效（不重复计数）
      const target = $$('.w').find((s) => s.dataset.key === key);
      if (target) openCard(target, resolveEntry(target.dataset.word, article));
      toast('已保存释义');
    });

    $('#btn-translation').addEventListener('click', () => setTranslation(!state.ui.translation));
    $('#btn-marks').addEventListener('click', () => setMarks(!state.ui.marks));

    $('#btn-book').addEventListener('click', () => (isDrawerOpen() ? closeDrawer() : openDrawer()));
    $('#drawer-close').addEventListener('click', closeDrawer);
    $('#drawer-backdrop').addEventListener('click', closeDrawer);
    $('#book-search').addEventListener('input', renderBook);
    $('#book-sort').addEventListener('change', renderBook);
    $('#book-list').addEventListener('click', (e) => {
      const chip = e.target.closest('.bi-source-chip');
      if (chip) {
        const id = chip.dataset.articleId;
        closeDrawer();
        switchArticle(id);
        return;
      }
      const wordBtn = e.target.closest('.bi-word');
      if (wordBtn) toggleBookItem(wordBtn.closest('.book-item'));
    });
    $('#btn-export-book').addEventListener('click', exportBook);
    $('#btn-clear-book').addEventListener('click', async () => {
      const total = Object.keys(state.lookups).length;
      if (!total) {
        toast('错题本已经是空的');
        return;
      }
      const ok = await confirmAction('清空错题本？', `会删除全部 ${total} 个查词记录和红色标记，此操作不可撤销。`, '清空');
      if (!ok) return;
      state.lookups = {};
      saveState();
      renderAll();
      toast('错题本已清空');
    });

    $('#btn-import').addEventListener('click', openImportDialog);
    $('#btn-empty-import').addEventListener('click', openImportDialog);
    $('#import-close').addEventListener('click', () => $('#import-dialog').close());
    $$('.tab').forEach((tab) => tab.addEventListener('click', () => switchTab(tab.dataset.tab)));

    $('#btn-import-paste').addEventListener('click', () => {
      const text = $('#import-text').value.trim();
      if (!text) {
        setImportStatus('err', '先粘贴 JSON 内容。');
        return;
      }
      let data;
      try {
        data = parseJsonText(text);
      } catch (err) {
        setImportStatus('err', `JSON 解析失败：${escapeHtml(err.message)}`);
        return;
      }
      try {
        if (importArticles(data)) $('#import-text').value = '';
      } catch (err) {
        setImportStatus('err', `导入失败：${escapeHtml(err.message)}`);
      }
    });
    $('#import-text').addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        $('#btn-import-paste').click();
      }
    });

    // dropzone 是 <label for="import-file">，点击由原生行为打开文件选择框
    $('#import-file').addEventListener('change', (e) => {
      handleFiles(e.target.files);
      e.target.value = '';
    });

    // 覆盖检查
    $('#btn-coverage').addEventListener('click', openCoverageDialog);
    $('#coverage-close').addEventListener('click', () => $('#coverage-dialog').close());
    $('#coverage-ok').addEventListener('click', () => $('#coverage-dialog').close());
    $('#btn-copy-missing').addEventListener('click', () => {
      const article = activeArticle();
      const data = currentCoverage();
      if (!article || !data || !data.missing.length) {
        toast('这篇没有缺失词');
        return;
      }
      const lines = data.missingByPara.map((g) => `第 ${g.para + 1} 段：${g.words.join(', ')}`);
      copyText(`${article.title}（${article.id}）\n${lines.join('\n')}`, '缺失词清单已复制');
    });
    $('#btn-copy-prompt-missing').addEventListener('click', () => {
      const article = activeArticle();
      const data = currentCoverage();
      if (!article || !data || !data.missing.length) {
        toast('这篇没有缺失词');
        return;
      }
      copyText(missingWordsPrompt(article, data), '「补全词表」提示词已复制');
    });

    // 「只校验不导入」
    $('#btn-validate-paste').addEventListener('click', () => {
      const text = $('#import-text').value.trim();
      if (!text) {
        setImportStatus('err', '先粘贴 JSON 内容。');
        return;
      }
      let data;
      try {
        data = parseJsonText(text);
      } catch (err) {
        setImportStatus('err', `JSON 解析失败：${escapeHtml(err.message)}`);
        return;
      }
      validateOnly(data);
    });

    $$('[data-copy-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prompt = (CONTENT.prompts || {})[btn.dataset.copyPrompt];
        if (prompt) copyText(prompt.prompt, '提示词已复制，交给模型吧');
      });
    });
    $('#btn-copy-template').addEventListener('click', () => copyText(CONTENT.templateText || '', '单篇模板已复制'));
    $('#btn-copy-collection').addEventListener('click', () => copyText(CONTENT.collectionText || '', '合集模板已复制'));
    $('#btn-download-template').addEventListener('click', () => {
      download('cet6-article-template.json', JSON.stringify(CONTENT.template || {}, null, 2));
      toast('模板已下载');
    });

    $('#btn-empty-sample').addEventListener('click', () => {
      const added = seedFromContent();
      if (!added) {
        toast('没有内置示例可加载', 'err');
        return;
      }
      saveState();
      renderAll();
      toast('已加载示例文章');
    });

    $('#btn-delete-article').addEventListener('click', async () => {
      const article = activeArticle();
      if (!article) return;
      const ok = await confirmAction('删除这篇文章？', `《${article.title}》会从本机移除；查过的单词仍会留在错题本里。`, '删除');
      if (!ok) return;
      const idx = state.articles.findIndex((a) => a.id === article.id);
      state.articles = state.articles.filter((a) => a.id !== article.id);
      const next = state.articles[Math.min(idx, state.articles.length - 1)];
      state.activeId = next ? next.id : null;
      saveState();
      closeCard();
      renderAll();
      toast('文章已删除');
    });

    // 数据管理对话框
    $('#btn-data').addEventListener('click', () => {
      clearDataStatus();
      $('#data-dialog').showModal();
    });
    $('#data-close').addEventListener('click', () => $('#data-dialog').close());
    $('#data-ok').addEventListener('click', () => $('#data-dialog').close());
    $('#data-dialog').addEventListener('click', (e) => {
      if (e.target === $('#data-dialog')) $('#data-dialog').close();
    });

    $('#btn-export-full').addEventListener('click', () => {
      exportBackup();
    });
    $('#btn-export-csv').addEventListener('click', () => {
      exportBook();
    });

    $('#data-import-file').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const raw = parseJsonText(await file.text());
        restoreFullData(raw);
      } catch (err) {
        setDataStatus('err', `解析失败：${escapeHtml(err.message)}`);
      }
    });

    $('#btn-data-clear-book').addEventListener('click', async () => {
      const total = Object.keys(state.lookups).length;
      if (!total) {
        setDataStatus('ok', '错题本已经是空的。');
        return;
      }
      const ok = await confirmAction('清空错题本？', `会删除全部 ${total} 个查词记录和红色标记，此操作不可撤销。`, '清空');
      if (!ok) return;
      state.lookups = {};
      saveState();
      renderAll();
      setDataStatus('ok', `已清空 ${total} 个查词记录。`);
    });

    $('#btn-data-reset').addEventListener('click', async () => {
      const ok = await confirmAction(
        '清空全部数据？',
        '所有文章、查词记录、红色标记都会被删除。建议先导出备份。此操作不可撤销。',
        '全部清空'
      );
      if (!ok) return;
      try {
        localStorage.removeItem(STORE_KEY);
      } catch (err) {
        /* ignore */
      }
      state = {
        version: 2,
        articles: [],
        lookups: {},
        activeId: null,
        ui: { translation: false, marks: true, librarySort: 'order', libraryDir: 'asc' },
      };
      setTranslation(false);
      setMarks(true);
      closeCard();
      closeDrawer();
      closeLibrary();
      renderAll();
      setDataStatus('ok', '全部数据已清空。');
    });

    // 旧入口：导出备份 / 清空数据 → 改由数据管理对话框承载
    $('#btn-help').addEventListener('click', () => $('#help-dialog').showModal());
    $('#help-close').addEventListener('click', () => $('#help-dialog').close());
    $('#help-ok').addEventListener('click', () => $('#help-dialog').close());

    $('#confirm-cancel').addEventListener('click', () => settleConfirm(false));
    $('#confirm-ok').addEventListener('click', () => settleConfirm(true));
    $('#confirm-dialog').addEventListener('cancel', (e) => {
      e.preventDefault();
      settleConfirm(false);
    });
    $('#confirm-dialog').addEventListener('close', () => {
      if (confirmResolver) settleConfirm(false);
    });

    window.addEventListener('scroll', repositionCard, { passive: true });
    window.addEventListener('resize', () => {
      if (card.open) repositionCard();
    });

    document.addEventListener('keydown', (e) => {
      const target = e.target;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (e.key === 'Escape') {
        if (card.open) {
          closeCard();
          return;
        }
        if (isLibraryOpen()) {
          closeLibrary();
          return;
        }
        if (isDrawerOpen()) {
          closeDrawer();
          return;
        }
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if ($('#import-dialog').open || $('#help-dialog').open || $('#confirm-dialog').open) return;
      const key = e.key.toLowerCase();
      if (key === 'b') {
        e.preventDefault();
        if (isDrawerOpen()) closeDrawer();
        else openDrawer();
      } else if (key === 'l') {
        e.preventDefault();
        if (isLibraryOpen()) closeLibrary();
        else openLibrary();
      } else if (key === 't') {
        e.preventDefault();
        setTranslation(!state.ui.translation);
      } else if (key === 'm') {
        e.preventDefault();
        setMarks(!state.ui.marks);
      }
    });

    // 全页面拖拽导入
    const overlay = $('#drop-overlay');
    let dragDepth = 0;
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    window.addEventListener('dragenter', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth += 1;
      overlay.hidden = false;
    });
    window.addEventListener('dragover', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });
    window.addEventListener('dragleave', (e) => {
      if (!hasFiles(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) overlay.hidden = true;
    });
    window.addEventListener('drop', async (e) => {
      if (!e.dataTransfer || !e.dataTransfer.files.length) return;
      e.preventDefault();
      dragDepth = 0;
      overlay.hidden = true;
      if (!$('#import-dialog').open) openImportDialog();
      switchTab('file');
      await handleFiles(e.dataTransfer.files);
    });

    for (const id of ['import-dialog', 'help-dialog']) {
      const dialog = document.getElementById(id);
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
      });
    }
  }

  /* ---------- 启动 ---------- */
  function boot() {
    const seeded = initState();
    initPromptContent();
    bindEvents();
    setTranslation(state.ui.translation);
    setMarks(state.ui.marks !== false);
    renderAll();
    syncLibrarySortUi();
    if (seeded) {
      setTimeout(() => toast('已载入示例文章，点「导入 JSON」换成你自己的'), 600);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
