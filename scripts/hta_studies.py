"""신의료기술평가보고서의 '관련 문헌' 표(data/hta_studies.yaml)를 연구 목록에 합친다."""
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA = yaml.safe_load((ROOT / "data" / "hta_studies.yaml").read_text(encoding="utf-8")) or {}
CITED = yaml.safe_load((ROOT / "data" / "hta_cited.yaml").read_text(encoding="utf-8")) or {}
BENEFIT = yaml.safe_load((ROOT / "data" / "hta_benefit.yaml").read_text(encoding="utf-8")) or {}
NO_NAME = re.compile(r"초록에 제품명이 없어[^.]*\.\s*")
REPORTS = yaml.safe_load((ROOT / "data" / "neca_reports.yaml").read_text(encoding="utf-8")) or {}


def merge(pid, ev, studies):
    d = DATA.get(str(pid))
    if not d:
        return studies
    no = REPORTS[str(pid)]["no"]

    def ref(x):
        x = dict(x)
        page, cite = x.pop("page", None), x.pop("cite", None)
        if page:
            x["hta"] = {"no": no, "pdf": f"hta/NECA_{no}.pdf", "page": page, **({"cite": cite} if cite else {})}
        return x

    drop, upd, used = set(d.get("remove") or []), d.get("update") or {}, set()
    for t in drop - {s["title"] for s in studies}:
        raise SystemExit(f"[hta_studies] {pid} 삭제 대상 없음: {t}")
    out = []
    for s in studies:
        if s["title"] in drop:
            continue
        k = next((k for k in (s.get("doi"), s["title"]) if k in upd), None)
        if k:
            used.add(k)
            s.update(ref(upd[k]))
        out.append(s)
    if set(upd) - used:
        raise SystemExit(f"[hta_studies] {pid} 갱신 대상 없음: {set(upd) - used}")
    for a in d.get("add") or []:
        a = ref(a)
        if a.pop("csr", True):
            a.setdefault("venue", "임상시험 결과보고서")
            a.setdefault("coi", "보고서에 이해관계 기재 없음. 제조사가 평가 신청 때 제출한 자료")
            a["csr"] = True
            a["url"] = f"hta/NECA_{no}.pdf#page={a['hta']['page']}"
        a.setdefault("dt", "RET")
        a.setdefault("rt", "CLN")
        a["biblio_checked"] = "2026-12-15"
        out.append(a)
    cited = {c["title"]: c for c in CITED.get(str(pid)) or []}
    for s in out:
        c = cited.pop(s["title"], None)
        if not c:
            continue
        s.setdefault("hta", {"no": no, "pdf": f"hta/NECA_{no}.pdf", "page": c["page"]})["cite"] = c["ref"]
        if s.get("expert") and NO_NAME.search(s["expert"]):
            s["expert"] = (NO_NAME.sub("", s["expert"]).strip() + " 초록에는 제품명이 없으나, 제조사가 이 제품의 근거로 신의료기술평가에 제출한 논문입니다.").strip()
    if cited:
        raise SystemExit(f"[hta_studies] {pid} 인용 문헌 불일치: {list(cited)}")
    if str(pid) in BENEFIT:
        ev["benefit"] = dict(BENEFIT[str(pid)], no=no, pdf=f"hta/NECA_{no}.pdf")
    for k, v in (d.get("set") or {}).items():
        ev[k] = v
    return out
