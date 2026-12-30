"""data/paper_pdfs.json(논문 원문 PDF 목록) → paper_pdfs.js

- papers/에는 CC 라이선스가 확인된 논문만 원본 그대로 둔다(CC BY-NC 계열은 2026-12-29 사용자 결정으로 포함). 아니면 오류로 멈춘다.
- 목록과 papers/ 폴더의 파일이 서로 맞는지, 실제 PDF인지 확인한다.
사용: python scripts/build_paper_pdfs.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = json.loads((ROOT / "data" / "paper_pdfs.json").read_text(encoding="utf-8"))["works"]
err = []
for doi, w in W.items():
    f = ROOT / "papers" / w["file"]
    if w["license"] not in ("CC BY", "CC0", "CC BY-NC", "CC BY-NC-ND", "저작권자 허가"):
        err.append(f"{doi}: 허용 목록에 없는 라이선스 ({w['license']})")
    if not f.exists() or f.read_bytes()[:5] != b"%PDF-":
        err.append(f"{doi}: PDF 없음 또는 손상 ({w['file']})")
extra = {f.name for f in (ROOT / "papers").glob("*.pdf")} - {w["file"] for w in W.values()}
err += [f"목록에 없는 파일: {x}" for x in sorted(extra)]
if err:
    raise SystemExit("\n".join(err))
items = {d: {"f": "papers/" + w["file"], "l": w["license"], "v": w["version"]} for d, w in W.items()}
(ROOT / "paper_pdfs.js").write_text(
    "/* scripts/build_paper_pdfs.py 생성 */\nwindow.KT_PDFS=" + json.dumps(items, ensure_ascii=False, separators=(",", ":")) + ";\n",
    encoding="utf-8", newline="\n")
print(f"paper pdfs: {len(items)}")
