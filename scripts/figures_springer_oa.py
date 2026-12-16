"""Europe PMC에 없는 SpringerOpen CC BY 논문의 원문 그림을 data/figures.json에 추가한다.

사용: python scripts/figures_springer_oa.py <DOI>=<저장한 기사 HTML> ...
- 기사 HTML의 CC BY 라이선스 표기를 확인한 경우에만 추가
- 이미지는 출판사 이미지 서버(media.springernature.com) 주소, 캡션은 기사 본문 그대로
"""
import html as H, json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
F = R / "data" / "figures.json"
d = json.loads(F.read_text(encoding="utf-8"))
clean = lambda s: re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", " ", s))).strip()
for arg in sys.argv[1:]:
    doi, path = arg.split("=", 1)
    t = Path(path).read_text(encoding="utf-8", errors="replace")
    m = re.search(r"creativecommons\.org/licenses/(by(?:-nc)?(?:-nd)?)/([0-9.]+)", t)
    if not m or m.group(1) != "by":
        print("skip (license)", doi); continue
    figs = []
    for fm in re.finditer(r'<figure>(.*?)</figure>', t, re.S):
        b = fm.group(1)
        lab = re.search(r'data-test="figure-caption-text">(.*?)</b>', b, re.S)
        img = re.search(r'src="(//media\.springernature\.com/[^"]+?/MediaObjects/[^"]+)"', b)
        cap = re.search(r'data-test="bottom-caption"[^>]*>(.*?)</div>', b, re.S)
        if not (lab and img): continue
        u = "https:" + re.sub(r"/(lw\d+|m\d+)/", "/lw900/", img.group(1), count=1)
        c = clean(cap.group(1)) if cap else ""
        figs.append({"label": clean(lab.group(1)), "title": "", "caption": c[:700] + ("…" if len(c) > 700 else ""), "img": u})
    seen = set(); figs = [f for f in figs if not (f["img"] in seen or seen.add(f["img"]))]
    jt = re.search(r'name="citation_journal_title" content="([^"]+)"', t); au = re.search(r'name="citation_author" content="([^"]+)"', t); y = re.search(r'name="citation_publication_date" content="(\d{4})', t)
    d["works"][doi.lower()] = {"pmcid": None, "license": "cc " + m.group(1) + " " + m.group(2), "oa": True, "figs": figs,
                               "cite": f"{au.group(1).split(',')[0] if au else ''} et al., {H.unescape(jt.group(1)) if jt else ''} {y.group(1) if y else ''}".strip(),
                               "url": f"https://doi.org/{doi}", "source": "SpringerOpen"}
    print(doi, len(figs))
F.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
