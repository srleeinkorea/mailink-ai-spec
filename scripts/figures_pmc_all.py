"""PMC 공개 데이터(pmc-oa-opendata)에 있는 논문의 원문 그림을 data/figures.json에 추가한다.

- 대상: PMC ID가 있으나 그림이 없는 논문 (비상업 CC BY-NC·ND, 라이선스 미표기, CC BY 미수집 포함)
- 버킷의 논문 폴더(최신 버전)에서 JATS XML을 읽어 그림 번호·제목·캡션과 이미지 파일을 연결
- 라이선스는 XML <license>의 문구·주소에서 읽어 기록 (화면에 그대로 표시)
"""
import json, re, time, urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
R = Path(__file__).resolve().parent.parent
B = "https://pmc-oa-opendata.s3.amazonaws.com/"
NS = "{http://s3.amazonaws.com/doc/2006-03-01/}"
XL = "{http://www.w3.org/1999/xlink}href"
F = R / "data" / "figures.json"
d = json.loads(F.read_text(encoding="utf-8"))


def get(u):
    for i in range(3):
        try:
            with urllib.request.urlopen(u, timeout=60) as r:
                return r.read()
        except Exception as e:
            err = e; time.sleep(2 + 3 * i)
    raise err


def text(el):
    return re.sub(r"\s+", " ", "".join(el.itertext())).strip() if el is not None else ""


def lic(x):
    for L in x.iter("license"):
        u = L.get(XL) or next((e.get(XL) for e in L.iter() if e.get(XL)), "") or ""
        m = re.search(r"licenses/(by(?:-nc)?(?:-nd|-sa)?)/", u)
        if m: return "cc " + m.group(1)
        t = text(L).lower()
        m = re.search(r"creative commons attribution(-noncommercial)?(-noderivatives|-no derivatives|-noderivs)?", t)
        if m: return "cc by" + ("-nc" if m.group(1) else "") + ("-nd" if m.group(2) else "")
        return "open access (license text)"
    return None


add = 0
for doi, w in d["works"].items():
    if w.get("figs") or not w.get("pmcid"): continue
    keys = [k.text for k in ET.fromstring(get(f"{B}?list-type=2&prefix={w['pmcid']}.")).iter(NS + "Key")]
    if not keys:
        w["pmc_s3"] = False; continue
    v = sorted({k.split("/")[0] for k in keys}, key=lambda s: int(s.split(".")[-1]))[-1]
    names = {k.split("/", 1)[1] for k in keys if k.startswith(v + "/")}
    xmlname = next((n for n in names if n.endswith(".xml")), None)
    if not xmlname: continue
    x = ET.fromstring(get(f"{B}{v}/{xmlname}"))
    figs = []
    for f in x.iter("fig"):
        g = f.find(".//graphic")
        h = g.get(XL) if g is not None else None
        if not h: continue
        base = h.rsplit("/", 1)[-1]
        n = base if base in names else next((m for m in names if m.rsplit(".", 1)[0] == base.rsplit(".", 1)[0] and re.search(r"\.(jpe?g|png|gif)$", m, re.I)), None)
        if not n: continue
        cap = f.find("caption"); t = text(cap.find("title")) if cap is not None and cap.find("title") is not None else ""
        body = text(cap) if cap is not None else ""
        if t and body.startswith(t): body = body[len(t):].strip()
        figs.append({"label": text(f.find("label")), "title": t, "caption": body[:700] + ("…" if len(body) > 700 else ""), "img": B + v + "/" + n})
    L = lic(x)
    if L: w["license_xml"] = L
    if figs:
        w["figs"] = figs; add += 1
        if not w.get("url"): w["url"] = f"https://europepmc.org/article/PMC/{w['pmcid']}"
        if not w.get("cite"):
            j = x.find(".//journal-title"); a = x.find(".//contrib[@contrib-type='author']/name/surname"); y = x.find(".//pub-date/year")
            w["cite"] = f"{text(a)} et al., {text(j)} {text(y)}".strip()
    print(doi, w["pmcid"], w.get("license"), L, len(figs), flush=True)
    time.sleep(0.2)
F.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
print("added works", add)
