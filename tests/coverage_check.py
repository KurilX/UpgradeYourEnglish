"""独立复算覆盖率（不依赖页面实现）

用法：
    python tests/coverage_check.py data
    python tests/coverage_check.py data tests/_fill

规则与页面保持一致：
- 只统计「实词」；冠词/介词/连词/代词/助动词/数词等函数词跳过
- 词表里带空格的条目算固定词组，会先从正文里整体抹掉，避免被拆成单词误报
"""
import json, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
root = Path(r"D:\Program Files\Projects\personal\English-CET6")

FUNCTION = set("""a an the and or but if while although though because since unless until when whenever where wherever
that this these those there here it its they them their theirs he him his she her hers we us our you your i me my mine
who whom whose which what whether not no nor so as than then too very can could may might must shall should will would
do does did done doing have has had having be am is are was were been being of in on at by for with without from into onto
to up upon over under about above below between among through during before after across along around behind beside
beyond despite except inside outside throughout toward towards within per via
again further once all any both each few more most other some such only own same down out off just also however
therefore thus hence moreover furthermore nevertheless one two three four five six seven eight nine ten
first second third next last another every either neither why how when where who whom whose
none nothing something anything everything someone anyone everyone nobody
ones like unlike according regarding concerning
ourselves yourself himself herself itself themselves myself""".split())

WORD = re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)*")


def stem(w):
    w = w.lower()
    if len(w) > 4 and w.endswith("ies"):
        return w[:-3] + "y"
    if len(w) > 4 and w.endswith("es"):
        return w[:-2]
    if len(w) > 3 and w.endswith("ed"):
        return w[:-2]
    if len(w) > 4 and w.endswith("ing"):
        return w[:-3]
    if len(w) > 3 and w.endswith("s") and not w.endswith("ss"):
        return w[:-1]
    return w


def collect(article):
    singles, phrases = set(), []
    for p in article["paragraphs"]:
        for w in p.get("words") or []:
            if isinstance(w, str):
                singles.add(stem(w))
                continue
            word = str(w.get("word", "")).strip()
            if " " in word:
                phrases.append(word)
            else:
                singles.add(stem(word))
            for f in w.get("forms") or []:
                if " " in str(f):
                    phrases.append(str(f))
                else:
                    singles.add(stem(str(f)))
    singles.discard("")
    phrases = sorted(set(phrases), key=len, reverse=True)
    return singles, phrases


def mask_phrases(text, phrases):
    """把已收录的词组从正文里抹掉（替换成等长空格），避免被拆词误报"""
    for ph in phrases:
        pattern = r"\s+".join(re.escape(part) for part in ph.split())
        text = re.sub(pattern, lambda m: " " * len(m.group(0)), text, flags=re.I)
    return text


for folder in sys.argv[1:] or ["data"]:
    for path in sorted((root / folder).glob("example-*.json")):
        article = json.loads(path.read_text(encoding="utf-8-sig"))
        have, phrases = collect(article)
        total_missing, per = [], []
        for par in article["paragraphs"]:
            text = mask_phrases(par["en"], phrases)
            miss, seen = [], set()
            for m in WORD.finditer(text):
                k = m.group(0).lower()
                if k in FUNCTION or stem(k) in have or stem(k) in seen:
                    continue
                seen.add(stem(k))
                miss.append(k)
            per.append(len(miss))
            total_missing += miss
        status = "OK" if not total_missing else "MISS"
        extra = f"  e.g. {total_missing[:8]}" if total_missing else ""
        print(f"{status:4s} {folder}/{path.name}: per-para missing={per} total={len(total_missing)}{extra}")
