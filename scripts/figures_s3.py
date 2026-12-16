"""data/figures.json의 그림 주소를 PMC Article Datasets(AWS 공개 데이터, pmc-oa-opendata)로 바꾼다.

- Europe PMC·PMC 이미지 주소는 외부 사이트에서 표시가 차단되어(리디렉션 후 HTML 응답) 사용 불가
- 버킷 목록에서 논문별 최신 버전 폴더를 찾아 같은 파일명이 있는 그림만 유지
- 캡션 앞에 붙은 제목 중복 제거
"""
import json, re, sys, time, urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
R = Path(__file__).resolve().parent.parent
B = "https://pmc-oa-opendata.s3.amazonaws.com/"
NS = "{http://s3.amazonaws.com/doc/2006-03-01/}"
F = R / "data" / "figures.json"
d = json.loads(F.read_text(encoding="utf-8"))
kept = drop = 0
for doi, w in d["works"].items():
    if not w.get("figs"): continue
    with urllib.request.urlopen(f"{B}?list-type=2&prefix={w['pmcid']}.", timeout=60) as r:
        x = ET.fromstring(r.read())
    keys = [k.text for k in x.iter(NS + "Key")]
    vers = sorted({k.split("/")[0] for k in keys}, key=lambda v: int(v.split(".")[-1]))
    if not vers:
        print("none", doi); drop += len(w["figs"]); w.pop("figs"); continue
    v = vers[-1]; names = {k.split("/", 1)[1] for k in keys if k.startswith(v + "/")}
    figs = []
    for f in w["figs"]:
        n = f["img"].rsplit("/", 1)[1]
        if n not in names:
            alt = next((m for m in names if m.rsplit(".", 1)[0] == n.rsplit(".", 1)[0] and re.search(r"\.(jpe?g|png|gif)$", m, re.I)), None)
            n = alt
        if not n: drop += 1; continue
        f["img"] = B + v + "/" + n
        t = f.get("title") or ""
        if t and f.get("caption", "").startswith(t): f["caption"] = f["caption"][len(t):].strip()
        figs.append(f)
    kept += len(figs)
    if figs: w["figs"] = figs
    else: w.pop("figs")
    time.sleep(0.2)
d["image_source"] = "PMC Article Datasets (AWS Open Data, pmc-oa-opendata)"
F.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
print("kept", kept, "dropped", drop)
