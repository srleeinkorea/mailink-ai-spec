"""Europe PMC에서 논문별 라이선스·그림 목록을 조회해 data/figures.json을 만든다.

- 대상: products.json의 DOI가 있는 연구
- 그림은 Europe PMC 라이선스가 정확히 CC BY(또는 CC0)인 PMC 공개 논문만 기록 (NC·ND 제외)
- 이미지는 저장하지 않고 Europe PMC 이미지 주소를 기록, 화면에서 저작자 표시와 함께 표시
"""
import json, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
R = Path(__file__).resolve().parent.parent
CACHE = Path(sys.argv[1]) if len(sys.argv) > 1 else None
UA = {"User-Agent": "evidence-site-figure-index/1.0"}
API = "https://www.ebi.ac.uk/europepmc/webservices/rest/"

def get(url, binary=False):
    key = None
    if CACHE:
        key = CACHE / (re.sub(r"[^A-Za-z0-9]+", "_", url)[-150:])
        if key.exists():
            return key.read_bytes()
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                b = r.read()
            if key: key.write_bytes(b)
            time.sleep(0.25)
            return b
        except Exception as e:
            err = e; time.sleep(2 + i * 3)
    raise err

def text(el):
    return re.sub(r"\s+", " ", "".join(el.itertext())).strip() if el is not None else ""

OK = {"cc by", "cc0", "cc-by", "cc by 4.0", "cc by-nc", "cc by-nc-nd"}
P = json.loads((R / "products.json").read_text(encoding="utf-8"))["products"]
dois = sorted({s["doi"].lower() for p in P for s in p["evidence"].get("studies") or [] if s.get("doi")})
out, stat = {}, {"doi": len(dois), "pmc": 0, "ccby": 0, "figs": 0}
found = {}
for k in range(0, len(dois), 40):  # 검색은 40건씩 묶어 요청 (응답이 느린 API 부담 축소)
    chunk = dois[k:k + 40]
    q = urllib.parse.quote(" OR ".join(f'DOI:"{d}"' for d in chunk))
    try:
        j = json.loads(get(f"{API}search?query={q}&resultType=core&format=json&pageSize=100"))
    except Exception as e:
        print("search fail", k, e); continue
    for r in (j.get("resultList") or {}).get("result") or []:
        d = (r.get("doi") or "").lower()
        if d in chunk and (d not in found or r.get("pmcid")):
            found[d] = r
    print("searched", k + len(chunk), len(found), flush=True)
for d in dois:
    r = found.get(d)
    if not r: continue
    pmcid, lic = r.get("pmcid"), (r.get("license") or "").lower().strip()
    rec = {"pmcid": pmcid, "license": lic or None, "oa": r.get("isOpenAccess") == "Y"}
    if pmcid: stat["pmc"] += 1
    if pmcid and lic in OK and r.get("inEPMC") == "Y":
        stat["ccby"] += 1
        try:
            x = ET.fromstring(get(f"{API}{pmcid}/fullTextXML"))
        except Exception as e:
            print("xml fail", d, pmcid, e); out[d] = rec; continue
        figs = []
        for f in x.iter("fig"):
            g = f.find(".//graphic")
            href = None
            if g is not None:
                href = next((v for k2, v in g.attrib.items() if k2.endswith("href")), None)
            if not href: continue
            cap = f.find("caption")
            title = text(cap.find("title")) if cap is not None and cap.find("title") is not None else ""
            body = text(cap) if cap is not None else ""
            img = href if re.search(r"\.(jpe?g|png|gif)$", href, re.I) else href + ".jpg"
            figs.append({"label": text(f.find("label")), "title": title, "caption": body[:700] + ("…" if len(body) > 700 else ""),
                         "img": f"https://europepmc.org/articles/{pmcid}/bin/{img}"})
        if figs:
            rec["figs"] = figs; stat["figs"] += len(figs)
        au = r.get("authorString") or ""
        jt = ((r.get("journalInfo") or {}).get("journal") or {}).get("title") or r.get("journalTitle") or ""
        rec["cite"] = f"{au.split(',')[0]}{' et al.' if ',' in au else ''}, {jt} {r.get('pubYear') or ''}".strip()
        rec["url"] = f"https://europepmc.org/article/PMC/{pmcid}"
        print("figs", d, pmcid, len(figs), flush=True)
    out[d] = rec
(R / "data" / "figures.json").write_text(json.dumps({"source": "Europe PMC", "asof": time.strftime("%Y-%m-%d"), "works": out}, ensure_ascii=False, indent=1), encoding="utf-8")
print(stat)
