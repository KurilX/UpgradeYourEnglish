"""独立复算覆盖率（不依赖子会话自检）"""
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


def keyset(article):
    ks = set()
    for p in article["paragraphs"]:
        for w in p.get("words") or []:
            ks.add(stem(str(w.get("word", ""))))
            for f in w.get("forms") or []:
                ks.add(stem(str(f)))
    return ks - {""}


for folder in sys.argv[1:] or ["data"]:
    for p in sorted((root / folder).glob("example-*.json")):
        a = json.loads(p.read_text(encoding="utf-8-sig"))
        have = keyset(a)
        total_missing = []
        per = []
        for i, par in enumerate(a["paragraphs"], 1):
            miss, seen = [], set()
            for m in WORD.finditer(par["en"]):
                k = m.group(0).lower()
                if k in FUNCTION or stem(k) in have or stem(k) in seen:
                    continue
                seen.add(stem(k))
                miss.append(k)
            per.append(len(miss))
            total_missing += miss
        status = "OK" if not total_missing else "MISS"
        print(f"{status:4s} {folder}/{p.name}: per-para missing={per} total={len(total_missing)}"
              + (f"  e.g. {total_missing[:8]}" if total_missing else ""))
