"""data/products.yaml -> README 비교표 + 제품별 상세 페이지 생성.

사용법: python scripts/build.py
"""
import json
import re
from html import escape
from collections import Counter
from pathlib import Path

import yaml

import added_products

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "products.yaml"
README = ROOT / "README.md"
DETAIL_DIR = ROOT / "docs" / "products"
START, END = "<!-- TABLE:START -->", "<!-- TABLE:END -->"
NA = "확인 필요"
CATEGORY_ORDER = ["흉부", "유방", "심혈관", "신경", "안과", "근골격", "영상 처리", "검진 데이터"]


def v(x):
    return NA if x in (None, "") else str(x)


def cell(x):
    return v(x).replace("|", "\\|")


def sort_key(p):
    c = p["category"]
    return (CATEGORY_ORDER.index(c) if c in CATEGORY_ORDER else 99, p["product"].lower())


def product_label(p):
    label = f"**{cell(p['product'])}**"
    image = p.get("image") or {}
    if image.get("file"):
        label += (f'<br><a href="docs/products/{p["id"]}.md">'
                  f'<img src="img/{escape(image["file"], quote=True)}" width="160" '
                  f'alt="{escape(p["product"], quote=True)} 제품 이미지"></a>')
    return label


def product_image(p):
    image = p.get("image") or {}
    if not image:
        return ""
    lines = ["## 제품 이미지", ""]
    gallery = image.get("gallery") or [image]
    for item in gallery:
        if item.get("remote_url"):
            lines += [f'![{p["product"]} 제품 이미지](<{item["remote_url"]}>)', ""]
        elif item.get("file"):
            lines += [f'![{p["product"]} 제품 이미지](../../img/{item["file"]})', ""]
        lines += [item.get("caption") or "제품 화면 예시", ""]
        if item.get("source_url"):
            lines += [f'출처: [{item.get("source") or "공식 페이지"}](<{item["source_url"]}>)', ""]
    return "\n".join(lines)


def summary_table(products):
    out = []
    for cat in dict.fromkeys(p["category"] for p in products):
        items = [p for p in products if p["category"] == cat]
        out.append(f"### {cat} ({len(items)})\n")
        out.append(
            "| ID | 제품명 | 제조사 | 식약처 허가 | 신의료기술·급여 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |\n"
            "|---|---|---|---|---|---|---|---|---|---|---|---|---|"
        )
        for p in items:
            g, r, t = p["general"], p["regulatory"], p["technical"]
            out.append("| " + " | ".join([
                p["id"], product_label(p), cell(p["vendor"]),
                cell(r.get("kr_status")), cell(r.get("hta")), cell(g.get("input_data")), cell(g.get("body_part")),
                cell(g.get("disease")), cell(g.get("task")),
                cell(r.get("ce")), cell(r.get("fda")), cell(t.get("processing_time")),
                f"[보기](docs/products/{p['id']}.md)",
            ]) + " |")
        out.append("")
    return "\n".join(out)


def section(title, pairs):
    lines = [f"## {title}", "", "| 항목 | 값 |", "|---|---|"]
    lines += [f"| {k} | {cell(val)} |" for k, val in pairs]
    return "\n".join(lines) + "\n"


def detail_page(p):
    g, r, e, t, m = (p[k] for k in ("general", "regulatory", "evidence", "technical", "market"))
    hair = e.get("hair_url")
    src = [f"- {s}" for s in p.get("sources", [])] or ["- 마이허브 마이링크 연동 AI 목록"]
    return "\n".join([
        f"# {p['product']}",
        "",
        f"- 제조사: {v(p['vendor'])}",
        f"- 분야: {v(p['category'])}",
        f"- 마이링크 ID: {p['id']}",
        "",
        product_image(p),
        section("General", [
            ("입력 데이터", g.get("input_data")), ("대상부위", g.get("body_part")),
            ("질환/상태", g.get("disease")), ("주요 기능", g.get("task")),
        ]),
        section("Regulatory", [
            ("식약처 허가 구분", r.get("kr_status")), ("급여화", (lambda x: " · ".join(str(v) for v in (x.get("type"), x.get("notice"), ("사용기간 " if x.get("type") == "혁신의료기술" else "평가 유예 기간 ") + x["period"] if x.get("period") else None) if v))(r.get("reimb") or {})), ("신의료기술평가 보고서", (lambda h: f"[{h['no']} {h['title']}](../../{h['pdf']}) · {h['notice']} · 사용기간 {h['period']}" if h else None)(r.get("hta_report"))), ("식약처(MFDS) 등급", r.get("mfds")),
            ("CE", r.get("ce")), ("FDA", r.get("fda")),
        ]),
        section("Evidence", [
            ("근거 수준", e.get("level")), ("대표 성능", e.get("headline")),
            ("AUROC", (e.get("metrics") or {}).get("auroc_display") or (e.get("metrics") or {}).get("auroc")),
            ("민감도", f"{e['metrics']['sens']}%" if (e.get("metrics") or {}).get("sens") else None),
            ("특이도", f"{e['metrics']['spec']}%" if (e.get("metrics") or {}).get("spec") else None),
            ("기타 지표", (e.get("metrics") or {}).get("other")),
            ("독립·논문 근거 수", e.get("papers")),
            *[(f"연구: {s['title']}", f"{s.get('venue') or ''} {s.get('year') or ''} — {s.get('result') or ''}")
              for s in e.get("studies") or []],
            ("Health AI Register", f"[링크]({hair})" if hair else None),
        ]),
        section("Technical", [
            ("입력 형식", t.get("input_format")), ("출력", t.get("output")),
            ("출력 형식", t.get("output_format")), ("처리 시간", t.get("processing_time")),
            ("대상 인구", t.get("population")), ("학습 데이터", " ".join(x for x in (t.get("training_n"), f"({t['training_yr']}년 자료)" if t.get("training_yr") else None) if x) or None), ("학습 데이터 수집 기간", t.get("training_asof")), ("학습 데이터 한계점", (t.get("limits") or {}).get("training")),
        ]),
        section("Market", [("출시 시기", m.get("on_market_since"))]),
        "## Sources", "", *src, "",
        "[← 비교표로 돌아가기](../../README.md)", "",
    ])


def main():
    products = yaml.safe_load(DATA.read_text(encoding="utf-8"))["products"]
    # 사이트 '제품 추가' 화면에서 저장한 제품. 이후 단계에서 ID로 조사 자료가 병합됨
    products += added_products.load([p["id"] for p in products], CATEGORY_ORDER)
    products.sort(key=sort_key)
    hidden = added_products.hidden_ids(p["id"] for p in products)
    ev = yaml.safe_load((ROOT / "data" / "evidence.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        extra = ev.get(p["id"], {})
        for sec in ("technical", "regulatory", "evidence"):
            for k, val in (extra.get(sec) or {}).items():
                if val not in (None, "", []):
                    p.setdefault(sec, {})[k] = val
        studies = p["evidence"].get("studies") or []
        if studies and p["evidence"].get("papers") is None:
            p["evidence"]["papers"] = sum(1 for s in studies if not s.get("vendor"))
    ex = yaml.safe_load((ROOT / "data" / "extra.yaml").read_text(encoding="utf-8")) or {}
    mf = yaml.safe_load((ROOT / "data" / "mfds.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        for sec, kv in [*(ex.get(p["id"]) or {}).items(), *(mf.get(p["id"]) or {}).items()]:
            for k, val in (kv or {}).items():
                if val not in (None, "", []):
                    p.setdefault(sec, {})[k] = val
        p.setdefault("technical", {}).setdefault("integration", None)
        if not p["technical"].get("integration"):
            p["technical"]["integration"] = "maiLink 연동"
    lk = yaml.safe_load((ROOT / "data" / "links.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        g = p.setdefault("general", {})
        g["company_url"] = (lk.get("company") or {}).get(p["vendor"])
        g["product_url"] = (lk.get("product") or {}).get(p["id"])
    sa = yaml.safe_load((ROOT / "data" / "studies_add.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        add = sa.get(p["id"]) or {}
        ev_ = p.setdefault("evidence", {})
        for key in ("studies", "trials"):
            if add.get(key):
                ev_[key] = list(ev_.get(key) or []) + add[key]
        if add.get("level"):
            ev_["level"] = add["level"]
        if add.get("studies"):
            ev_["papers"] = sum(1 for s in ev_["studies"] if not s.get("vendor"))
    vs = yaml.safe_load((ROOT / "data" / "versions.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        v = vs.get(p["id"])
        if not v:
            continue
        p["evidence"]["current_version"] = v.get("current")
        p["evidence"]["version_note"] = v.get("note")
        for st in p["evidence"].get("studies") or []:
            for sub, grp, det in v.get("map") or []:
                if sub.lower() in (st.get("title") or "").lower():
                    st["version"], st["version_detail"] = grp, det
                    break
    im = yaml.safe_load((ROOT / "data" / "images.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        if p["id"] in im:
            p["image"] = im[p["id"]]
    sl = yaml.safe_load((ROOT / "data" / "summary_lines.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        if sl.get(p["id"]):
            p.setdefault("general", {})["summary_line"] = sl[p["id"]]
    oi = yaml.safe_load((ROOT / "data" / "output_items.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        if p["id"] in oi:
            p["technical"]["output_items"] = oi[p["id"]]
    ml = yaml.safe_load((ROOT / "data" / "mfds_lookup.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        if p["id"] in ml["products"]:
            p["regulatory"]["mfds_lookup"] = [ml["records"][k] for k in ml["products"][p["id"]]]
    # 식약처 대장 엑셀('26.12.14)에서 각 허가번호의 행 번호 (엑셀 기준, 머리글 = 1행)
    led = json.loads((ROOT / "mfds" / "ledger" / "manufacture_261214.json").read_text(encoding="utf-8"))
    ci = led["header"].index("허가/인증/신고번호")
    lrow = {"".join(r[ci].split()): i + 2 for i, r in enumerate(led["rows"])}
    for rec in ml["records"].values():
        for k in (rec.get("now"), rec.get("no"), "D " + rec.get("no", "")):
            if k and "".join(k.split()) in lrow:
                rec["lrow"] = lrow["".join(k.split())]; rec["lno"] = k
                break
    nr = yaml.safe_load((ROOT / "data" / "neca_reports.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        if p["id"] in nr:
            x = dict(nr[p["id"]])
            x["pdf"] = f"hta/NECA_{x['no']}.pdf"
            x["url"] = f"https://hta.neca.re.kr/publicationservice/pblcnmdltchevl/pblcNmdltchEvlRptpDetail.do?pblctnSeq={x.pop('seq')}"
            p["regulatory"]["hta_report"] = x
    mt = yaml.safe_load((ROOT / "data" / "metrics.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        if p["id"] in mt:
            p["evidence"]["metrics"] = mt[p["id"]]
    ct = json.loads((ROOT / "data" / "ctgov.json").read_text(encoding="utf-8"))
    for p in products:
        if p["id"] in ct:
            e = p["evidence"]; got = {t["nct"] for t in ct[p["id"]]}
            old = [t for t in (e.get("trials") or []) if not any(n in (t.get("title", "") + t.get("url", "")) for n in got)]
            e["trials"] = old; e["ctgov"] = ct[p["id"]]
    # Lunit INSIGHT CXR: 목록에는 한 제품, 상세 페이지에서 CXR3·CXR4 버전별로 구분
    for p in products:
        if p["id"] != "768":
            continue
        e = p["evidence"]
        p["product"] = "Lunit INSIGHT CXR"
        e["current_version"] = "CXR3 v3.1.8 · CXR4 v4.0.1 (둘 다 maiLink 배포)"
        e["version_note"] = "아래 연구는 CXR3 또는 버전 미기재 기준. 루닛 게시 논문 목록에서 추가한 논문은 초록 미검토 상태이며 설계는 제목 기준 자동 분류. CXR4 전용 독립 검증 논문은 미확인"
        m = e.get("metrics") or {}
        p["variants"] = [
            {"name": "Lunit INSIGHT CXR3", "version": "v3.1.8", "level": e.get("level"),
             "studies": sum(1 for x in (e.get("studies") or []) if not (x.get("lunit_list") and x.get("lunit_list")!="초록 확인")), "studies_extra": sum(1 for x in (e.get("studies") or []) if x.get("lunit_list") and x.get("lunit_list")!="초록 확인"),
             "metrics": f"AUROC {m.get('auroc')} · SEN {m.get('sens')} · SPE {m.get('spec')}" if m.get("auroc") else None,
             "basis": m.get("basis"), "findings": "10개 소견 (Clinical Radiology 2022, v3.1.2.0 기준 · 제조사 확인 필요)",
             "note": "공개 임상 근거 대부분이 이 버전(또는 그 이전) 기준"},
            {"name": "Lunit INSIGHT CXR4", "version": "v4.0.1", "level": "C", "studies": 0,
             "metrics": None, "basis": None, "findings": "10개 소견 (식약처 허가 문서 기준)",
             "note": "CXR4 자체의 공개 검증 연구 미확인 → CXR3 근거를 그대로 적용할 수 없음"},
        ]
        p["technical"]["integration"] = "maiLink 연동 완료 (CXR3 v3.1.8 · CXR4 v4.0.1)"
    DETAIL_DIR.mkdir(parents=True, exist_ok=True)
    for old in DETAIL_DIR.glob("*.md"):
        old.unlink()
    for p in products:
        (DETAIL_DIR / f"{p['id']}.md").write_text(detail_page(p), encoding="utf-8")

    text = README.read_text(encoding="utf-8")
    pre, rest = text.split(START, 1)
    _, post = rest.split(END, 1)
    README.write_text(f"{pre}{START}\n{summary_table([p for p in products if p["id"] not in hidden])}{END}{post}", encoding="utf-8")

    import re as _re
    for p in products:
        for s in (p.get("evidence") or {}).get("studies") or []:
            if "초록 미검토" in (s.get("result") or "") and not s.get("plain"):
                s["result"] = s["result"].replace("초록 미검토", "초록 미확인 (Europe PMC 검색으로 초록을 찾지 못함, 원문 링크 참고)")
    for p in products:
        t = p.setdefault("technical", {})
        v = t.get("input_format") or ""
        if v and (not _re.search(r"DICOM|DCM|PNG|JPE?G|HL7|XML|CSV|SCP|EDF|BMP|TIFF|MP4|AVI|raw", v, _re.I) or "미공개" in v):
            t["input_format_note"] = v
            t["input_format"] = None
    _ss = yaml.safe_load((ROOT / "data" / "spec_src.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        v = _ss.get(str(p.get("id")))
        if v:
            p.setdefault("technical", {}).update(v)
    _notes = yaml.safe_load((ROOT / "data" / "study_notes.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        for s in (p.get("evidence") or {}).get("studies") or []:
            for k, v in _notes.items():
                pid, t = k.split("|", 1)
                if pid == str(p.get("id")) and (s.get("title") or "").startswith(t):
                    s.update(v)
                    if s.get("lunit_list") or s.get("vendor_list"):
                        s["lunit_list"] = "초록 확인"
                    break
    REG_FIX = {  # 2026-12-14 식약처 대장·사내 인증 현황 대조 결과
        "893": {"mfds": "1등급 신고 D 제신 26-71호 (2026-07-02, MaiT-View · 모델 MaiT-View 1.0)", "kr_status": "신고", "intended_use": "의사가 의료기관에서 소아 환자 고관절 영상에 대한 정보제공 및 관리를 위해 사용하는 것으로, 범용 초음파 영상(DCM,PNG,JPEG)을 통해 인공지능 알고리즘에 따라 고관절 시각화, 각도 정보를 제공하는 독립형 디지털의료기기 소프트웨어이다.", "intended_use_src": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)", "reg_note": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)에서 업체명(주식회사 엠에이아이티)·제품명·허가번호 일치 확인 (2026-12-15)"},
        "9002": {"mfds": "1등급 신고 D 제신 26-46호 (2026-04-14, The A TELE & EOS · 모델 TELE-0001)", "kr_status": "신고", "intended_use": "의사가 의료기관에서 하지 정렬 이상이 의심되는 환자의 데이터를 관리하기 위해 사용하는 것으로, 하지 전장(Full-length Lower Extremity) X-ray 영상(DICOM)을 통해 인공지능 알고리즘(Detectron2 기반 Mask R-CNN의 인스턴스 분할(Instance Segmentation)과 HRNet(High-Resolution Network) 기반의 키포인트 검출(Landmark Detection) 딥러닝 기술)을 활용함으로써, 하지 정렬 시각화, 각도 정보를 제공하는 독립형 디지털의료기기 소프트웨어이다.", "intended_use_src": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)", "reg_note": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)에서 업체명(주식회사 엠에이아이티)·제품명·허가번호 일치 확인 (2026-12-15)"},
        "9003": {"mfds": None, "kr_status": "확인 중", "reg_note": "제조사 홈페이지에 신고번호 표기 없음. 기존 표기 제신 26-125호는 의료기기안심책방에서 다른 업체 치과 기구로 조회 (2026-12-15)"},
        "656": {"mfds": None, "kr_status": "비의료기기", "reg_note": "의료기기 아님 (사내 인증 현황: 의료기기 X)"},
        "655": {"mfds": None, "kr_status": "비의료기기", "reg_note": "의료기기 아님 (사내 인증 현황: 의료기기 X)"},
        "653": {"mfds": None, "kr_status": "비의료기기", "reg_note": "의료기기 아님 (사내 인증 현황: 의료기기 X)"},
        "820": {"mfds": "3등급 허가 D 제허 25-368호 (2025-06-02, Heuron PD · 모델 PD-PNX01). Heuron IPD(제허 21-257호)와 Heuron NM(D 제인 24-913호)의 기능을 합친 제품", "intended_use": "뇌 MR 영상에서 나이그로좀을 자동으로 분석하여 의료인의 신경퇴행성 파킨슨증 진단결정을 보조하는데 사용하고, 뉴로멜라닌 영역에 대한 정량적인 분석 정보를 제공하는 소프트웨어", "intended_use_src": "식약처 디지털의료기기 제조품목허가 대장 (D 제허 25-368호, 2026-11-09 기준)", "fda": None,
                "reg_note": "FDA 510(k)는 Veuron-Brain-mN1 명칭으로 알려져 있으나 동일 제품 여부 미확인이라 표시하지 않음"},
        "936": {"mfds": "2등급 인증 제인 21-4995호 (2021-11-29, Heuron AD · 모델 AD-ADC01)", "ce": None, "kr_status": "인증", "overseas": "대만 FDA 등록 · 싱가포르 HSA 등록 (제조사 홈페이지)",
                "reg_note": "제조사 홈페이지에 MFDS 인증 표기. 의료기기안심책방 휴런 인증 품목 중 MRI 뇌 분석(모델명 AD-) 품목인 제인 23-5191호와 대조해 연결 (2026-12-15). 2등급 뇌 영상 분석 소프트웨어라 진단 성능(AUC·민감도·특이도) 허가 기준이 없고 성능 문서 비공개"},
        "137": {"mfds": "3등급 허가 D 제허 25-5호 (2025-07-29, Medical Insight + BA · 모델 SKH-BCA-001)", "kr_status": "인허가", "intended_use": "뇌동맥류가 의심되는 환자를 대상으로 뇌CTA 영상을 통해 뇌동맥류의 위치를 표시하고, 해당 부위가 뇌동맥류로 판정될 가능성을 확률 값으로 제시하여 의료인의 뇌동맥류 발생 여부 및 발생위치 진단보조를 위해 사용하는 소프트웨어", "intended_use_src": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)", "reg_note": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)에서 업체명(퍼플에이아이 주식회사)·제품명·허가번호 일치 확인 (2026-12-15)"},
        "531": {"mfds": "3등급 허가 D 제허 26-1호 (2026-01-13, 닥터아이 X-EYE · 모델 DOCTOR EYE X-EYE)", "kr_status": "인허가", "intended_use": "안저카메라 영상을 분석하여 안과 질환(당뇨망막병증, 황반변성, 녹내장, 망막앞막)의 유무를 표시하여 의료인의 진단보조를 위해 사용하는 소프트웨어", "intended_use_src": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)", "reg_note": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)에서 업체명((주)파이헬스케어)·제품명·허가번호 일치 확인 (2026-12-15)"},
        "1": {"mfds": "3등급 허가 D 제허 26-3000호 (2026-03-12, SmartECG-EF · 모델 SmartECG-EF)", "kr_status": "인허가", "intended_use": "좌심실 수축기능 저하 심부전이 의심되는 환자의 진단을 보조하기 위해 12유도 심전도 데이터에서 인공지능(Transformer 구조의 딥러닝 모델) 기반으로 좌심실 수축 기능 저하 심부전의 위험도 점수를 표시하여 진단을 보조하는 소프트웨어이다.", "intended_use_src": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)", "reg_note": "식약처 의료기기안심책방 '디지털의료기기 제조품목허가(인증·신고) 대장' (2026-12-14 기준 엑셀, 2026-11-09 기준과 같음)에서 업체명(딥카디오 주식회사)·제품명·허가번호 일치 확인 (2026-12-15)"},
        "493": {"fda": None, "reg_note": "FDA K240353은 신청자 SK, Inc.의 Hyper Insight-ICH (판독 우선순위 지정·알림)로 연동 제품과 다른 품목"},
        "508": {"ce": None, "reg_note": "CE(MDD IIa)는 VUNO Med-BoneAge 시기 인증으로 사내 인증 현황 X. 현재 명의 유효성 미확인이라 표시하지 않음"},
        "293": {"reg_note": "제허 24-470호: 의료기기안심책방에서 확인 (주식회사 빔웍스, CadAI-B for Breast, 2024-07-10)"},
        "686": {"reg_note": "제허 24-436호는 사내 인증 현황 기준 (보유 식약처 대장 파일에는 없음, 재확인 권장)"},
        "236": {"fda": "510(k) K233211 · K243696 (적용 CT 범위는 각 summary 확인 필요)"},
        "9001": {"ce": "CE 인증 (사내 인증 현황 O)"},
        "9004": {"fda": "510(k) K241439 — 허가 제품명 VUNO Med-Chest X-ray Triage · VUNO Med-CXR Link Triage (판독 우선순위 지정 기능, 국내 제품의 전체 검출 기능과 다름)", "ce": "CE MDR (사내 인증 현황, UDI-DI 08800045800113)"},
    }
    _bib = yaml.safe_load((ROOT / "data" / "biblio.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        ev = p.get("evidence") or {}
        keep = []
        for st_ in ev.get("studies") or []:
            fx = None
            for k, v in _bib.items():
                pid, t = k.split("|", 1)
                if pid == str(p.get("id")) and (st_.get("title") or "").startswith(t):
                    fx = v; break
            if fx and fx.get("duplicate_of"):
                continue
            if fx:
                for kk in ("doi", "pmid", "venue", "year"):
                    if fx.get(kk): st_[kk] = fx[kk]
                st_["biblio_checked"] = "2026-12-15"
            keep.append(st_)
        if ev.get("studies") is not None: ev["studies"] = keep
    LEVEL_FIX = {  # 2026-12-15 사이트 자체 기준(A~E) 재적용
        "493": "B",   # 확증 RCT 1건 (A는 2건 이상 요구)
        "9004": "B", "9001": "B",  # 동료심사 논문 있음 (등급 누락 보정)
        "536": "D",   # 제조사 자료만 있음
        "531": "C",   # 제조사 저자 학회 논문(AAAI 2026) — 상용 제품명 명시 여부 미확인
    }
    for p in products:
        lv = LEVEL_FIX.get(str(p.get("id")))
        if lv: p.setdefault("evidence", {})["level"] = lv
    for p in products:
        p["_orig_kr"] = (p.get("regulatory") or {}).get("kr_status") or ""
    for p in products:
        fx = REG_FIX.get(str(p.get("id")))
        if fx:
            p.setdefault("regulatory", {}).update(fx)
    import re as _re
    for p in products:  # 식약처 허가 단계와 신의료기술·급여 단계 분리 (2026-12-15)
        r = p.setdefault("regulatory", {})
        o = p.pop("_orig_kr", "")
        r["hta"] = o if _re.search("신의료기술|혁신의료기술", o) else None
        m = _re.search(r"(허가|인증|신고)\s*(D\s*)?제[허인신]|D\s*제([허인신])|제([허인신])\s*\d", r.get("mfds") or "")
        if m:
            k = m.group(0)
            r["kr_status"] = "허가" if "허" in k else "인증" if "인" in k else "신고"
        elif (r.get("kr_status") or "") == "비의료기기" or o == "비의료기기":
            r["kr_status"] = "의료기기 비해당"
        else:
            r["kr_status"] = "확인 중"
    for p in products:
        t = p.setdefault("technical", {})
        v = t.get("integration") or ""
        if "연동" in v:
            t["mailink_status"] = _re.sub(r"\s*\(유통계약 체결\)", "", v).replace("maiLink 연동", "연동 완료").replace("연동 완료 완료", "연동 완료").strip()
            t["integration"] = None
        t.setdefault("mailink_status", "연동 완료")
        if (p.get("added") or {}).get("status") == added_products.PENDING:
            t["mailink_status"] = NA
    import review_fixes
    review_fixes.apply(products)
    # 제품명·버전이 적혀 있지 않다는 문장은 '한계·주의'가 아니라 '연구 정보 > 제품 확인'에 표시
    unnamed = re.compile(r'(제품명|소프트웨어 이름|버전).*(없|않음|미기재|미보고|미확인)|제품명이? 익명')
    for p in products:
        for st in p['evidence'].get('studies') or []:
            parts = re.split(r'(?<=\.)\s+', st.get('expert') or '')
            moved = [x for x in parts if unnamed.search(x) and '포함되지' not in x]
            if moved:
                st['expert'] = ' '.join(x for x in parts if x not in moved) or None
                st['name_note'] = ' '.join(moved)
    # 급여화 단계 (2026-12-16): 혁신의료기술·평가유예 신의료기술 고시와 평가결과 공표 원문
    from urllib.parse import quote
    rb = yaml.safe_load((ROOT / "data" / "reimbursement.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        r = p.setdefault("regulatory", {})
        x = dict(rb.get(str(p["id"])) or {})
        h = r.get("hta_report")
        if h:
            x.setdefault("type", "혁신의료기술")
            x.setdefault("notice", h.get("notice"))
            x.setdefault("period", h.get("period"))
            x.update(no=h["no"], pdf=h["pdf"], url=h["url"])
            x["src"] = f"한국보건의료연구원 신의료기술평가보고서 {h['no']} '5. 평가결과 공표'"
        elif x.get("type") == "평가유예 신의료기술":
            x["url"] = "https://hta.neca.re.kr/evlprstservice/common/nmdltchevlpstpPrstList.do?searchType=title&searchKeyword=" + quote(x.pop("q", ""))
            x["src"] = "한국보건의료연구원 '평가 유예 신의료기술 현황' 상세 (2026-12-16 조회)"
        elif not x:
            if r.get("kr_status") == "의료기기 비해당":
                x = {"type": "해당 없음", "note": "의료기기에 해당하지 않는 제품이라 신의료기술평가·급여 대상이 아님"}
            elif (p.get("added") or {}).get("status") == added_products.PENDING:
                x = {"type": "공개 자료 미확인", "note": "조사 전"}
            else:
                x = {"type": "공개 자료 미확인", "note": "한국보건의료연구원 신의료기술평가보고서·평가 유예 신의료기술 현황에서 이 제품을 찾지 못함 (2026-12-16 조회)"}
        r["reimb"] = x
    # 학습 데이터 출처별 기준 연도: 식약처 허가사항은 허가·인증일, 논문은 게재 연도, 보고서는 발간 연도, 보도는 보도 연도
    # 제조사 제공 자료·홈페이지 기반 최신 사양 (data/vendor_docs.yaml, review_fixes 이후 최종 반영)
    vd = yaml.safe_load((ROOT / "data" / "vendor_docs.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        x = vd.get(str(p["id"])) or {}
        for sec, kv in (x.get("set") or {}).items():
            p.setdefault(sec, {}).update(kv)
        if x.get("training_src_add"):
            t = p.setdefault("technical", {})
            t["training_src"] = (t.get("training_src") or []) + [dict(a) for a in x["training_src_add"]]
    mdate = {}
    for p in products:
        for rec in p["regulatory"].get("mfds_lookup") or []:
            for k in (rec.get("no"), rec.get("now")):
                m_ = re.search(r"(제허|제인|제신)\s*(\d{2}-\d+)", k or "")
                if m_ and rec.get("date"):
                    mdate[m_.group(1) + m_.group(2)] = rec["date"]
    FDA_DATE = {"K242652": "2024-10-04"}  # openFDA 510(k) decision_date (2026-12-16 조회)
    def src_year(x):
        sv, u = str(x.get("src") or ""), str(x.get("url") or "")
        m_ = re.search(r"(제허|제인|제신)\s*(\d{2}-\d+)", sv)
        if m_ and m_.group(1) + m_.group(2) in mdate:
            d = mdate[m_.group(1) + m_.group(2)]
            return d[:4], f"식약처 {dict(제허='허가', 제인='인증', 제신='신고')[m_.group(1)]}일 {d} 기준"
        m_ = re.search(r"K\d{6}", sv)
        if m_ and m_.group(0) in FDA_DATE:
            return FDA_DATE[m_.group(0)][:4], f"FDA 510(k) 결정일 {FDA_DATE[m_.group(0)]} 기준"
        m_ = re.search(r"PV-(\d{4})-", sv)
        if m_:
            return m_.group(1), "신의료기술평가보고서 발간 연도"
        m_ = re.search(r"\b(19|20)\d{2}\b", sv)
        if m_:
            kind = "학회 발표" if sv.startswith("학회") else "보도" if sv.startswith("보도") else "논문 게재" if sv.startswith("논문") else "자료"
            return m_.group(0), f"{kind} 연도"
        m_ = re.search(r"/(20\d{2})/\d{2}/\d{2}/", u)
        if m_:
            return m_.group(1), "보도 연도 (기사 주소의 날짜)"
        if sv.startswith("제조사 홈페이지"):
            return None, "제조사 홈페이지는 작성 연도가 표시되지 않음"
        return None, "허가·발행 연도 미확인"
    for p in products:
        t = p["technical"]
        for i, x in enumerate(t.get("training_src") or []):
            x["yr"], x["yb"] = src_year(x)
            if i == 0:
                t["training_yr"], t["training_yb"] = x["yr"], x["yb"]
        # 학습 데이터 구성 설명: 출처 항목과 같은 수치만 담고 있으면 화면에서 생략 (중복)
        td = t.get("training_data")
        if td:
            blob = " ".join(str(x.get(k) or "") for x in t.get("training_src") or [] for k in ("v", "src", "url"))
            nums = re.findall(r"\d[\d,]{2,}\d", td)
            t["training_note"] = None if nums and all(n_ in blob for n_ in nums) else td
    # 임상적 유용성(신의료기술평가보고서) 항목에 논문 출처 이름 붙이기: 등록된 연구의 학술지·연도
    cite = {}
    for p in products:
        for s_ in p["evidence"].get("studies") or []:
            if s_.get("doi") and s_.get("venue"):
                y = str(s_.get("year") or "")
                cite.setdefault(s_["doi"].lower(), s_["venue"] if y and y in str(s_["venue"]) else " ".join(x for x in (s_["venue"], y) if x))
    for p in products:
        for g in (p["evidence"].get("benefit") or {}).get("groups") or []:
            for x in g.get("items") or []:
                if x.get("doi") and x["doi"].lower() in cite:
                    x["cite"] = cite[x["doi"].lower()]
    # 제품별 입력 항목 (data/input_items.yaml → Spec '입력 항목')
    ii = yaml.safe_load((ROOT / "data" / "input_items.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        if ii.get(str(p["id"])):
            p["technical"]["input_items"] = ii[str(p["id"])]
    # 제품별 대표 성능 (data/performance.yaml → Spec 'Performance', 목록 카드·근거 상자 지표)
    pdet = yaml.safe_load((ROOT / "data" / "performance_detail.yaml").read_text(encoding="utf-8")) or {}
    perf = yaml.safe_load((ROOT / "data" / "performance.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        x = perf.get(str(p["id"]))
        if not x:
            continue
        p["technical"]["perf"] = x
        x.update(pdet.get(str(p["id"])) or {})
        T = {t["k"]: t for t in x.get("tiles") or []}
        main = [T[k] for k in ("AUROC", "민감도", "특이도") if k in T]
        if main and len({t["r"] for t in main}) == 1:
            ref = x["refs"][main[0]["r"] - 1]
            num = lambda v: float(str(v).rstrip("%"))
            m = p["evidence"].setdefault("metrics", {})
            for k, key in (("AUROC", "auroc"), ("민감도", "sens"), ("특이도", "spec")):
                if k in T:
                    try:
                        m[key] = num(T[k]["v"])
                    except ValueError:
                        pass
            m["basis"] = f"{ref['t']} ({ref['src']})" + (f" · {x['note']}" if x.get("note") else "")
            if ref.get("url"):
                m["url"] = ref["url"]
    # '한눈에' 영역의 대표 논문. 등록된 연구와 DOI로 연결
    hl = yaml.safe_load((ROOT / "data" / "highlights.yaml").read_text(encoding="utf-8")) or {}
    for p in products:
        by = {(s.get("doi") or "").lower(): s for s in p["evidence"].get("studies") or []}
        out = []
        for x in hl.get(str(p["id"])) or []:
            s = by.get(x["doi"].lower())
            if not s:
                print(f"[highlights] {p['id']} 등록되지 않은 논문: {x['doi']}")
                continue
            out.append({**x, "src": " ".join(str(v) for v in (s.get("venue"), None if str(s.get("year")) in str(s.get("venue")) else s.get("year")) if v), "title": s["title"]})
        if out:
            p["evidence"]["highlights"] = out
    # 논문 상세 리뷰 (data/paper_reviews.yaml → data/paper_reviews.json, 클릭 시 불러옴)
    pr = {k.lower(): v for k, v in (yaml.safe_load((ROOT / "data" / "paper_reviews.yaml").read_text(encoding="utf-8")) or {}).items()}
    (ROOT / "data" / "paper_reviews.json").write_text(json.dumps(pr, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for p in products:
        for s_ in p["evidence"].get("studies") or []:
            if (s_.get("doi") or "").lower() in pr:
                s_["review"] = True
    # 보고서와 공식 인증 DB 근거를 재빌드에도 보존한다.
    report_path = ROOT / "data" / "report_captures.json"
    if report_path.exists():
        report_data = json.loads(report_path.read_text(encoding="utf-8"))
        report_map = {str(x["product_id"]): x for x in report_data.get("products", [])}
        for p in products:
            if str(p["id"]) in report_map:
                p["analysis_reports"] = {k:v for k,v in report_map[str(p["id"])].items() if k not in ("product_id","product")}
    registry_path = ROOT / "data" / "regulatory_official.json"
    if registry_path.exists():
        registry = json.loads(registry_path.read_text(encoding="utf-8"))
        for p in products:
            official = registry.get(str(p["id"]))
            if official:
                r = p.setdefault("regulatory", {})
                r["official_registry"] = official
                r["ce"] = official["ce"]["summary"]
                r["fda"] = official["fda"]["summary"]
                if r.get("overseas"):
                    r["overseas"] = " · ".join(x for x in r["overseas"].split(" · ") if not re.match(r"^CE(?:\s|$)",x)) or None
    # 심평원 공개 가격을 재빌드 시에도 유지한다.
    price_path = ROOT / "data" / "hira_prices.json"
    if price_path.exists():
        price_map = json.loads(price_path.read_text(encoding="utf-8"))
        for p in products:
            if str(p["id"]) in price_map:
                p.setdefault("regulatory", {}).setdefault("reimb", {})["price"] = price_map[str(p["id"])]
    docs_path = ROOT / "data" / "mfds_documents.json"
    if docs_path.exists():
        docs_map = json.loads(docs_path.read_text(encoding="utf-8"))
        for p in products:
            if str(p["id"]) in docs_map:
                p.setdefault("regulatory", {})["mfds_documents"] = docs_map[str(p["id"])]
    feature_path = ROOT / "data" / "manufacturer_features.json"
    if feature_path.exists():
        feature_map = json.loads(feature_path.read_text(encoding="utf-8"))
        for p in products:
            feature = feature_map.get(str(p["id"]))
            if feature:
                p.setdefault("technical", {})["key_features"] = feature["features"]
                p["technical"]["key_features_source"] = {k:v for k,v in feature.items() if k != "features"}
    # 제조사 홈페이지 기재 중 공개 자료 미확인·불일치 항목 (상세 화면 '제조사 기재 확인')
    claims_path = ROOT / "data" / "vendor_claims.json"
    if claims_path.exists():
        claims_map = json.loads(claims_path.read_text(encoding="utf-8"))
        for p in products:
            if str(p["id"]) in claims_map:
                p["vendor_claims"] = claims_map[str(p["id"])]
    # 출처별 임상문서, 지표 단위 및 자료 분류를 모든 기존 병합 이후 일관되게 적용한다.
    import kt_review
    kt_review.apply(products)
    import knowledge
    knowledge.build(products)
    for p in products:  # README·상세 문서를 최종 값으로 다시 생성
        (DETAIL_DIR / f"{p['id']}.md").write_text(detail_page(p), encoding="utf-8")
    README.write_text(f"{pre}{START}\n{summary_table([p for p in products if p["id"] not in hidden])}{END}{post}", encoding="utf-8")
    (ROOT / "products.json").write_text(
        json.dumps({"products": products}, ensure_ascii=False, indent=1), encoding="utf-8")

    print(f"{len(products)} products | " + ", ".join(f"{k} {n}" for k, n in
          Counter(p["regulatory"]["kr_status"] for p in products).most_common()))


if __name__ == "__main__":
    main()




