from pathlib import Path
import sys

sys.stdout.reconfigure(encoding="utf-8")
root = Path(r"D:\Program Files\Projects\personal\English-CET6")
sus = set("\u9510\u9225\u908a\u20ac\ufffd\ue000\ue001\ue1f0\ue1f1\ue045\ue101\ue15f\ue62c\ue184\ue187\ue0a3\ue57d\ue104\ue11d\ue76d\ue1ee\ue1bc\ue1bd")
files = [p for p in root.rglob("*") if p.is_file() and p.suffix in {".html", ".js", ".css", ".json", ".md", ".py"}]
bad = False
for p in files:
    t = p.read_text(encoding="utf-8")
    hits = sorted({ch for ch in t if ch in sus})
    if hits:
        bad = True
        print("BAD", p.relative_to(root), [hex(ord(h)) for h in hits])
    else:
        print("OK ", p.relative_to(root))
print("CORRUPTION FOUND" if bad else "ALL CLEAN")
sys.exit(1 if bad else 0)
