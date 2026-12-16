"""논문 서지 정보 수집 (OpenAlex, 인증 불필요) → data/biblio_oa.json

키 = DOI(소문자). 저자·소속 기관·권호·쪽·오픈액세스 여부·라이선스·문헌 유형만 저장한다.
초록 원문은 저작권 때문에 저장하지 않는다.
사용: python scripts/biblio_oa.py
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "biblio_oa.json"
SEL = "doi,ids,type,authorships,biblio,open_access,primary_location,publication_date"


def get(url):
    err = None
    for _ in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "mailink-ai-spec-biblio"})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:  # 일시 오류 재시도
            err = e
            time.sleep(2)
    raise err


def slim(w):
    au, inst = [], []
    for a in w.get("authorships") or []:
        au.append((a.get("author") or {}).get("display_name"))
        for i in a.get("institutions") or []:
            n = i.get("display_name")
            if n and n not in inst:
                inst.append(n)
    b = w.get("biblio") or {}
    pl = w.get("primary_location") or {}
    oa = w.get("open_access") or {}
    pg = "–".join(x for x in (b.get("first_page"), b.get("last_page")) if x)
    return {
        "au": [x for x in au if x],
        "inst": inst,
        "vol": b.get("volume"), "iss": b.get("issue"), "pg": pg or None,
        "date": w.get("publication_date"),
        "type": w.get("type"),
        "oa": oa.get("oa_status"),
        "lic": pl.get("license"),
        "pmid": ((w.get("ids") or {}).get("pmid") or "").rsplit("/", 1)[-1] or None,
    }


def main():
    P = json.loads((ROOT / "products.json").read_text(encoding="utf-8"))["products"]
    dois = sorted({s["doi"].lower() for p in P for s in p["evidence"].get("studies") or [] if s.get("doi")})
    out = {}
    for i in range(0, len(dois), 40):
        ch = dois[i:i + 40]
        url = "https://api.openalex.org/works?per-page=50&select=" + SEL + "&filter=doi:" + urllib.parse.quote("|".join(ch), safe="|:/")
        for w in get(url)["results"]:
            out[w["doi"].replace("https://doi.org/", "").lower()] = slim(w)
        time.sleep(0.3)
    data = {"source": "OpenAlex (api.openalex.org)", "asof": date.today().isoformat(), "works": out}
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(out)}/{len(dois)} works → {OUT.relative_to(ROOT)}")
    miss = [d for d in dois if d not in out]
    if miss:
        print("OpenAlex 미수록:", ", ".join(miss), file=sys.stderr)


if __name__ == "__main__":
    main()
