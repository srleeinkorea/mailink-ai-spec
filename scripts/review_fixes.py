"""원문 대조 수정본(data/review_fixes.yaml)을 빌드 마지막에 적용한다."""
import re
from pathlib import Path

import yaml

import hta_studies

ROOT = Path(__file__).resolve().parent.parent
NO_NAME = re.compile(r"초록에 제품명이? 없[^.]*\.?\s*")


def apply(products):
    fixes = yaml.safe_load((ROOT / "data" / "review_fixes.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        fx = fixes.get(str(p["id"]))
        ev = p.setdefault("evidence", {})
        studies = ev.get("studies") or []
        if fx:
            have = {s.get("title") for s in studies}
            drop = {r["title"] for r in fx.get("remove") or []}
            upd = fx.get("update") or {}
            for t in (drop | set(upd)) - have:
                print(f"[review_fixes] {p['id']} 제목 불일치: {t}")
            kept = []
            for s in studies:
                t = s.get("title")
                if t in drop:
                    continue
                if t in upd:
                    u = dict(upd[t])
                    name = u.pop("confirmed", None)
                    if "result" in u and "plain" not in u and "result" in s and s["result"] != u["result"]:
                        u["plain"] = None  # 옛 수치가 남은 요약은 비우고 result를 표시
                    s.update(u)
                    if "result" in u and (s.get("vendor_list") or s.get("lunit_list")):
                        s["lunit_list"] = "초록 확인"
                    if name:
                        for k in ("expert", "result"):
                            if s.get(k):
                                s[k] = NO_NAME.sub("", s[k]).strip() or None
                        s["product_used"] = name
                        s["expert"] = " ".join(x for x in (s.get("expert"), f"본문에서 제품 확인: {name}.") if x)
                kept.append(s)
            studies = kept + [dict(a, biblio_checked="2026-12-15") for a in fx.get("add") or []]
            ev["studies"] = studies
            if fx.get("drop_trials"):
                ev["trials"] = [t for t in ev.get("trials") or []
                                if not any(x in t.get("title", "") for x in fx["drop_trials"])]
            if fx.get("add_trials"):
                ev["trials"] = (ev.get("trials") or []) + fx["add_trials"]
            for sec, kv in (fx.get("set") or {}).items():
                tgt = ev.setdefault("metrics", {}) if sec == "metrics" else p.setdefault(sec, {})
                tgt.update(kv)
            if fx.get("append_overseas"):
                r = p.setdefault("regulatory", {})
                r["overseas"] = " · ".join(x for x in (r.get("overseas"), fx["append_overseas"]) if x)
        studies = hta_studies.merge(p["id"], ev, studies)
        if studies:
            ev["studies"] = studies
        for s in studies:
            if "초록 미확인" in (s.get("result") or ""):
                s["result"] = "공개된 초록이 없어 결과 미기재"
        if ev.get("studies") is not None:
            ev["papers"] = sum(1 for s in studies if not s.get("vendor") and not s.get("bg"))
        for v in p.get("variants") or []:
            if v["name"].endswith("CXR3"):
                todo = sum(1 for s in studies if "결과 미기재" in (s.get("result") or ""))
                v["studies"], v["studies_extra"] = len(studies) - todo, todo
