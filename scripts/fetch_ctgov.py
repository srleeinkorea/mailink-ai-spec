"""ClinicalTrials.gov API v2에서 제품별 등록 임상시험을 받아 data/ctgov.json으로 저장.
매핑(제품 id → NCT 번호)은 data/ctgov_map.yaml. 검색어로 찾은 뒤 개입(intervention)·본문에 제품명이 있는 것만 등록."""
import json, urllib.request, yaml, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
M = yaml.safe_load((ROOT / "data" / "ctgov_map.yaml").read_text(encoding="utf-8"))
ST = {"COMPLETED": "완료", "RECRUITING": "모집 중", "NOT_YET_RECRUITING": "모집 전", "ACTIVE_NOT_RECRUITING": "진행 중 (모집 종료)",
      "UNKNOWN": "상태 불명", "WITHDRAWN": "철회", "TERMINATED": "조기 종료", "ENROLLING_BY_INVITATION": "초청 등록 중", "SUSPENDED": "중단"}
TY = {"INTERVENTIONAL": "중재연구", "OBSERVATIONAL": "관찰연구"}
AL = {"RANDOMIZED": "무작위 배정", "NON_RANDOMIZED": "비무작위", "NA": None}
def g(d, *ks):
    for k in ks:
        d = (d or {}).get(k)
    return d
out = {}
for pid, ncts in M.items():
    for n in ncts:
        p = json.load(urllib.request.urlopen(f"https://clinicaltrials.gov/api/v2/studies/{n}", timeout=60))
        has_res = p.get("hasResults", False); p = p["protocolSection"]
        dz = p.get("designModule", {}); di = dz.get("designInfo", {})
        locs = g(p, "contactsLocationsModule", "locations") or []
        out.setdefault(str(pid), []).append({
            "nct": n, "url": f"https://clinicaltrials.gov/study/{n}",
            "title": g(p, "identificationModule", "briefTitle"),
            "official": g(p, "identificationModule", "officialTitle"),
            "status": ST.get(g(p, "statusModule", "overallStatus"), g(p, "statusModule", "overallStatus")),
            "type": TY.get(dz.get("studyType"), dz.get("studyType")),
            "allocation": AL.get(di.get("allocation")),
            "model": di.get("interventionModel") or ", ".join(di.get("observationalModel", []) if isinstance(di.get("observationalModel"), list) else [di.get("observationalModel") or ""]).strip(", ") or None,
            "time": di.get("timePerspective"),
            "masking": g(di, "maskingInfo", "masking"),
            "purpose": di.get("primaryPurpose"),
            "enroll": g(dz, "enrollmentInfo", "count"), "enroll_type": g(dz, "enrollmentInfo", "type"),
            "conditions": g(p, "conditionsModule", "conditions") or [],
            "interventions": [i.get("name") for i in g(p, "armsInterventionsModule", "interventions") or []],
            "primary": [o.get("measure") for o in g(p, "outcomesModule", "primaryOutcomes") or []][:3],
            "sponsor": g(p, "sponsorCollaboratorsModule", "leadSponsor", "name"),
            "start": g(p, "statusModule", "startDateStruct", "date"),
            "end": g(p, "statusModule", "completionDateStruct", "date"),
            "sites": len(locs), "countries": sorted({l.get("country") for l in locs if l.get("country")}),
            "results": has_res,
        })
(ROOT / "data" / "ctgov.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(sum(map(len, out.values())), "trials")
