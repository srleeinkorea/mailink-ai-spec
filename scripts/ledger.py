"""식약처 '디지털의료기기 제조품목허가(인증·신고) 대장' 엑셀을 사이트용 JSON으로 변환.
사용: python scripts/ledger.py mfds/ledger/manufacture_261214.xlsx
원본: https://emedi.mfds.go.kr/brd/view/MNU30115?pageNum=1&ntceSn=3472 ('26.12.14 기준 첨부파일)"""
import json, sys
from pathlib import Path
import openpyxl

src = Path(sys.argv[1])
ws = openpyxl.load_workbook(src, read_only=True, data_only=True).worksheets[0]
rows = [["" if c is None else str(c).strip() for c in r] for r in ws.iter_rows(values_only=True)]
while rows and not any(rows[-1]):
    rows.pop()
out = {
    "title": "디지털의료기기 제조품목허가(인증·신고) 대장",
    "asof": "2026-12-14",
    "board": "https://emedi.mfds.go.kr/brd/view/MNU30115?pageNum=1&ntceSn=3472",
    "xlsx": src.as_posix(),
    "sheet": ws.title,
    "header": rows[0],
    "rows": rows[1:],
}
dst = src.with_suffix(".json")
dst.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(dst, len(rows) - 1, "rows", dst.stat().st_size, "bytes")
