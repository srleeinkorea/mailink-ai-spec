"""Lunit INSIGHT CXR Evidence Brief (brief/768.html) 생성.

- 디자인: brief/508.html(mai:BoneAge Evidence Brief)의 CSS·스크립트를 그대로 사용
- 수치: data/decks.json '768'(PubMed 초록·공개 원문·신의료기술평가보고서 대조 완료)과 동일
- 이미지
  * 표지: Jin KN, et al. Eur Radiol 2022 Fig. 3b (CC BY 4.0), 상단 패널 표기 제외 자르기
  * 작동 방식: maiLink 연동 화면 img/viewer/lunit-cxr-combined.jpg, 빈 영역 제외 재배치
사용: python scripts/build_brief_768.py <Fig3 원본 PNG 경로>
"""
import base64, io, re, sys
from pathlib import Path
from PIL import Image

R = Path(__file__).resolve().parent.parent
T = (R / "brief" / "508.html").read_text(encoding="utf-8")
CSS = re.search(r"<style>(.*?)</style>", T, re.S).group(1)
JS = re.search(r"<script>(.*?)</script>", T, re.S).group(1)


def b64(im, q=84):
    buf = io.BytesIO(); im.convert("RGB").save(buf, "JPEG", quality=q, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


fig = Image.open(sys.argv[1])  # 2030x793, 패널 a|b|c
COVER = b64(fig.crop((711, 70, 1395, fig.size[1])), 86)
v = Image.open(R / "img" / "viewer" / "lunit-cxr-combined.jpg")
cxr, side = v.crop((0, 0, 1290, 1360)), v.crop((1925, 0, 2200, 890))
sc = Image.new("RGB", (1290 + 275, 1360), (0, 0, 0)); sc.paste(cxr, (0, 0)); sc.paste(side, (1290, 0))
sc.thumbnail((1100, 1100))
SCREEN = b64(sc, 82)

REF = [  # (인용, doi)
    ("Nam JG, et al. AI Improves Nodule Detection on Chest Radiographs in a Health Screening Population: A Randomized Controlled Trial. <i>Radiology</i>. 2023;307(2):e221894.", "10.1148/radiol.221894"),
    ("Jin KN, et al. Diagnostic effect of artificial intelligence solution for referable thoracic abnormalities on chest radiography: a multicenter respiratory outpatient diagnostic cohort study. <i>European Radiology</i>. 2022;32(5):3469-3479.", "10.1007/s00330-021-08397-5"),
    ("Shin HJ, et al. The impact of artificial intelligence on the reading times of radiologists for chest radiographs. <i>npj Digital Medicine</i>. 2023;6(1):82.", "10.1038/s41746-023-00829-4"),
    ("Tavaziva G, et al. Chest X-ray Analysis With Deep Learning-Based Software as a Triage Test for Pulmonary Tuberculosis: An Individual Patient Data Meta-Analysis of Diagnostic Accuracy. <i>Clinical Infectious Diseases</i>. 2022;74(8):1390-1400.", "10.1093/cid/ciab639"),
    ("Hwang EJ, et al. Conventional Versus Artificial Intelligence-Assisted Interpretation of Chest Radiographs in Patients With Acute Respiratory Symptoms in Emergency Department: A Pragmatic Randomized Clinical Trial. <i>Korean Journal of Radiology</i>. 2023;24(3):259-270.", "10.3348/kjr.2022.0651"),
]


def doi(n): return f"https://doi.org/{REF[n - 1][1]}"
def sup(*ns): return "".join(f'<sup><a href="{doi(n)}" target="_blank" rel="noopener" aria-label="참고문헌 {n}">[{n}]</a></sup>' for n in ns)
def dlink(n): return f'<a href="{doi(n)}" target="_blank" rel="noopener">doi.org/{REF[n - 1][1]}</a>'


def bars(groups, mx, cap="공개 수치로 새로 그림"):
    """groups: [(소제목, [(라벨, 값, 표시, cls)])]"""
    h = '<p class="leg"><span><i class="ai"></i>With AI</span><span><i class="rd"></i>Without AI</span></p><div class="bars">'
    for t, rows in groups:
        h += f"<h5>{t}</h5>" if t else ""
        h += "".join(f'<div class="br"><span>{l}</span><i><em class="{c}" style="width:{v / mx * 100:.1f}%"></em></i><b>{s}</b></div>' for l, v, s, c in rows)
    return h + f'</div><p class="cap">{cap}</p>'


def forest(rows, lo, hi, ticks, ref=None, unit=""):
    """rows: (라벨, 추정, 하한, 상한, cls, 표시) · 하한/상한 None이면 점만"""
    p = lambda x: (x - lo) / (hi - lo) * 100
    us = "".join(f'<u class="{"rf" if ref is not None and t == ref else ""}" style="left:{p(t):.1f}%"></u>' for t in ticks)
    out = '<div class="fo" role="group" aria-label="점은 추정값, 선은 95% 신뢰구간">'
    for l, e, a, b, c, s in rows:
        seg = f'<s class="{c}" style="left:{p(a):.1f}%;width:{p(b) - p(a):.1f}%"></s>' if a is not None else ""
        ci = f"<small>({a:g}~{b:g})</small>".replace("-", "−") if a is not None else ""
        out += f'<div class="fw"><span>{l}</span><i>{us}{seg}<em class="{c}" style="left:{p(e):.1f}%"></em></i><b>{s}{ci}</b></div>'
    out += '<div class="fw ax"><span></span><i>' + "".join(f'<small style="left:{p(t):.1f}%">{t:g}{unit}</small>' for t in ticks) + "</i><b></b></div></div>"
    return out


def table(head, rows, hi=(0,)):
    th = "".join(f"<th>{x}</th>" for x in head)
    tr = "".join(f'<tr{" class=\"hi\"" if i in hi else ""}>' + "".join(f"<td>{x}</td>" for x in r) + "</tr>" for i, r in enumerate(rows))
    return f'<table class="mt "><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table>'


def paper(i, n, tag, num, unit, lab, jr, title, au, inst, vol, h2, chart, tbl, mean, caution, foot, ref):
    return (f'<article class="sl paper" data-t="Paper {n}" data-n="{n}" aria-label="{i} / 10 Paper {n}" hidden>'
            f'<aside class="dk"><p class="k">Paper {n}<span>{tag}</span></p><p class="num">{num}<small>{unit}</small></p><p class="lab">{lab}</p>'
            f'<div class="pl"><div class="bib"><i>{jr}</i><b>{title}</b><span>{au}</span><span>{inst}</span><span>{vol}</span></div></div></aside>'
            f'<div class="bd"><h2>{h2}</h2><div class="pp"><div class="pm">{chart}</div><div class="pr">{tbl}'
            f'<section class="m"><h4>임상적 의의</h4><p>{mean}</p></section><section class="l"><h4>해석 시 유의점</h4><p>{caution}</p></section></div></div>'
            f'<footer>{foot}<br>{dlink(ref)}</footer></div><span class="pg">{i} / 10</span></article>')


S = []
# 1. 표지
S.append(f'''<article class="sl open" data-t="Brief" data-n="Brief" aria-label="1 / 10 Brief"><div class="ol"><p class="k">Lunit INSIGHT CXR<span>Evidence Brief</span></p><h1>AI와 함께 판독하자<br>폐결절 검출이 늘었습니다</h1><p class="but">건강검진 RCT 결과이며, 응급실 당직 판독에서는 차이가 없었습니다.</p><div class="mts"><div><b>2.4<small></small></b><span>Detection OR</span><em>검진 RCT 10,476명{sup(1)}</em></div><div><b>0.886<small></small></b><span>Reader AUC</span><em>AI 없이 0.861{sup(2)}</em></div><div><b>−10<small>%</small></b><span>Reading time</span><em>18,680건{sup(3)}</em></div><div><b>54.1<small>%</small></b><span>TB triage specificity</span><em>민감도 90% 기준, 3,727명{sup(4)}</em></div></div><p class="ft">핵심 논문의 성능지표와 임상적 의의 · 2026-12-17 문헌 기준 · 허가권자 주식회사 루닛</p></div><figure class="oh"><img src="{COVER}" alt="흉부 X-ray 위에 AI가 검출한 우하폐야 병변을 색으로 표시한 영상"><figcaption>Jin KN, et al. Eur Radiol 2022, Fig. 3b. CC BY 4.0</figcaption></figure><span class="pg">1 / 10</span></article>''')

# 2. 근거 요약
def es(n, name, pop, ver, perf, key):
    return f'<tr><td><a href="{doi(n)}" target="_blank" rel="noopener">{name}</a>{sup(n)}</td><td>{pop}</td><td>{ver}</td><td class="mx">{perf}</td><td>{key}</td></tr>'
S.append(f'''<article class="sl " data-t="Evidence Summary" data-n="Summary" aria-label="2 / 10 Evidence Summary" hidden><header><p class="q">Evidence summary</p><h2>검진, 외래, 판독 업무, 결핵 선별에서 근거를 확인했습니다</h2></header><table class="es ext"><thead><tr><th>Paper</th><th>Population</th><th>Ver.</th><th>Performance</th><th>Key finding</th></tr></thead><tbody><tr class="g ok"><th colspan="5">AI와 함께 판독</th></tr>{es(1, "Nam 2023", "검진 RCT, n=10,476", "미기재", "검출률 <b>0.25→0.59%</b>", "조치가 필요한 폐결절 검출 증가")}{es(2, "Jin 2022", "3개 기관 외래, n=6,006", "미기재", "AUC <b>0.861→0.886</b>", "의사 판독 정확도 소폭 향상")}{es(3, "Shin 2023", "실제 판독 18,680건", "v3", "<b>14.8→13.3초</b>", "AI 정상 판정 영상에서 단축")}<tr class="g"><th colspan="5">AI 단독 성능</th></tr>{es(4, "Tavaziva 2022", "결핵 증상 3,727명", "v3.1.0.0", "특이도 <b>54.1%</b>", "독립 메타분석, 비교 제품과 유사")}<tr class="g wn"><th colspan="5">효과가 확인되지 않은 환경</th></tr>{es(5, "Hwang 2023", "응급실 RCT, n=3,576", "v2.0.2.0", "민감도 <b>66.0 vs 67.2%</b>", "당직 판독 정확도 차이 없음")}</tbody></table><footer>2026-12-17 문헌 기준 · 허가권자 주식회사 루닛 · maiLink 연동 버전(CXR3 v3.1.8, CXR4 v4.0.1)을 명시해 평가한 논문은 확인하지 못함 · 연구마다 대상과 기준이 달라 수치를 직접 비교할 수 없음</footer><span class="pg">2 / 10</span></article>''')

# 3. 작동 방식
S.append(f'''<article class="sl " data-t="작동 방식" data-n="How it works" aria-label="3 / 10 작동 방식" hidden><header><p class="q">How it works</p><h2>이상 소견의 위치와 점수를 표시하고, 판독의가 확정합니다</h2></header><div class="how"><figure class=""><button type="button" class="zm" data-z aria-label="maiLink 연동 화면. 흉부 X-ray 위 병변 표시와 소견별 점수 크게 보기"><img src="{SCREEN}" alt="maiLink 연동 화면. 흉부 X-ray 위 병변 표시와 소견별 점수"></button><figcaption>maiLink 연동 화면, CXR4 v4.0.1 · 평가용 영상</figcaption></figure><div><dl class="abc"><div><dt>A</dt><dd><b>Localization</b>이상 소견 위치를 윤곽선과 색으로 표시</dd></div><div><dt>B</dt><dd><b>Findings</b>소견 10종별 점수, 결핵 점수 별도</dd></div><div><dt>C</dt><dd><b>Reader</b>판독의가 소견 입력 후 최종 확정</dd></div></dl><table class="mt kv"><thead><tr><th>허가 정보</th><th></th></tr></thead><tbody><tr><td>사용목적</td><td>흉부 X-ray 이상 부위 검출, 판독의 진단 결정 보조</td></tr><tr><td>허가번호</td><td>제허 20-896호, 2등급</td></tr><tr><td>허가 버전</td><td>CXR v3.1.x · CXR4 v4.0.x</td></tr><tr><td>혁신의료기술</td><td>2024-03 ~ 2027-02<br>비급여 상한 3,100원</td></tr></tbody></table></div></div><footer>허가 정보: 식품의약품안전처 · 혁신의료기술: 보건복지부 고시 제2023-216호, 제2024-206호 · 대상: 만 14세 이상, PA·AP 흉부 X-ray</footer><span class="pg">3 / 10</span></article>''')

# 4~8. 논문
S.append(paper(4, 1, "Randomized trial", "0.59", "%", "조치가 필요한 폐결절 검출률. AI 없이 0.25%",
    "Radiology", "AI Improves Nodule Detection on Chest Radiographs in a Health Screening Population: A Randomized Controlled Trial", "Nam JG, et al.", "서울대학교병원 건강검진센터", "2023;307(2):e221894",
    "건강검진 RCT에서 조치가 필요한 폐결절 검출률이 0.25%에서 0.59%로 높아졌습니다",
    "<h5>Detection rate, %</h5>" + bars([("조치가 필요한 폐결절 · P=.008", [("Without AI", 0.25, "0.25%", "rd"), ("With AI", 0.59, "0.59%", "ai")]), ("악성 폐결절 · P=.008", [("Without AI", 0.0, "0.0%", "rd"), ("With AI", 0.15, "0.15%", "ai")])], 0.7, "조치가 필요한 폐결절: 3개월 내 CT로 확인한 Lung-RADS 4. 공개 수치로 새로 그림"),
    table(["Metric", "Result"], [["Detection OR", "2.4 <small>(1.3~4.7)</small>"], ["악성 폐결절", "0명 → 8명"], ["위양성 의뢰율", "56.0% → 45.9% <small>P=.14</small>"], ["n", "10,476명, 군별 5,238명"]]),
    "실제 검진 환경에서 무작위 배정으로 비교했습니다. 위양성 의뢰율은 유의한 차이가 없었습니다.",
    "단일기관, 공개표지 설계입니다. 병기나 생존 같은 환자 결과는 평가하지 않았습니다.",
    "Pragmatic open-label RCT, single center, 버전 미기재 (신의료기술평가보고서 PV-2023-13에 신청 기기 연구로 수록) · Radiology 2023;307(2):e221894 · 2026 정정문 e269006", 1))

S.append(paper(5, 2, "Reader study", "0.886", "", "의사 12명 평균 AUC. AI 없이 0.861",
    "European Radiology", "Diagnostic effect of artificial intelligence solution for referable thoracic abnormalities on chest radiography: a multicenter respiratory outpatient diagnostic cohort study", "Jin KN, et al.", "서울대학교 보라매병원 외", "2022;32(5):3469-3479",
    "외래 환자 판독에서 의사의 AUC가 0.861에서 0.886으로 높아졌습니다",
    "<h5>Reader performance, 의사 12명 평균</h5>" + forest([("AUC", 0.861, None, None, "rd", "0.861"), ("AUC + AI", 0.886, None, None, "ai", "0.886"), ("AUAFROC", 0.797, None, None, "rd", "0.797"), ("AUAFROC + AI", 0.822, None, None, "ai", "0.822"), ("AI 단독 AUC", 0.867, None, None, "ot", "0.867")], 0.78, 0.90, [0.78, 0.81, 0.84, 0.87, 0.90]) + '<p class="cap">가로축은 0.78부터 시작. AUAFROC는 병변 위치 정확도까지 반영. 공개 수치로 새로 그림</p>',
    table(["Metric", "Result"], [["Reader AUC", "0.861 → 0.886 <small>P=.003</small>"], ["AUAFROC", "0.797 → 0.822 <small>P=.003</small>"], ["AI 단독", "민감도 88.5%, 특이도 72.3%"], ["n", "6,006명, 판독 230건"]]),
    "실제 외래 연속 환자 자료에서 AI가 의사의 판독을 도왔습니다.",
    "후향 설계이며 CT를 시행한 환자만 포함했습니다. 저자는 향상 폭이 작아 전향 연구가 필요하다고 보았습니다.",
    "Retrospective, 3 centers, 결절·경화·기흉, 임계값 15% · European Radiology 2022;32(5):3469-3479", 2))

S.append(paper(6, 3, "Reading time", "−10", "%", "1건당 판독 시간, 14.8초 → 13.3초",
    "npj Digital Medicine", "The impact of artificial intelligence on the reading times of radiologists for chest radiographs", "Shin HJ, et al.", "용인세브란스병원", "2023;6(1):82",
    "판독 시간은 줄었고, 단축은 AI가 정상으로 본 영상에 집중되었습니다",
    "<h5>Reading time, seconds per radiograph</h5>" + bars([("전체 · P&lt;.001", [("Without AI", 14.8, "14.8초", "rd"), ("With AI", 13.3, "13.3초", "ai")]), ("AI 정상 판정 · P&lt;.001", [("Without AI", 13.1, "13.1초", "rd"), ("With AI", 10.8, "10.8초", "ai")]), ("AI 이상 판정 · P=.452", [("Without AI", 18.4, "18.4초", "rd"), ("With AI", 18.6, "18.6초", "ai")])], 20),
    table(["평균, 초", "Without", "With AI"], [["전체", "14.8", "13.3"], ["AI 정상 판정", "13.1", "10.8"], ["AI 이상 판정", "18.4", "18.6"]]),
    "실제 판독 업무에서 측정했습니다. AI 결과를 함께 볼 때 정상 영상의 판독이 빨라졌습니다.",
    "단일기관 연구이며 두 기간의 환자 구성이 조금 다릅니다. AI가 이상으로 본 영상은 시간이 줄지 않았습니다.",
    "Prospective observational, single center, 영상의학과 의사 11명, 18,680건, version 3 · npj Digital Medicine 2023;6(1):82", 3))

S.append(paper(7, 4, "Independent meta-analysis", "54.1", "%", "민감도 90% 기준 특이도. 비교 제품과 유사",
    "Clinical Infectious Diseases", "Chest X-ray Analysis With Deep Learning-Based Software as a Triage Test for Pulmonary Tuberculosis: An Individual Patient Data Meta-Analysis of Diagnostic Accuracy", "Tavaziva G, et al.", "McGill University Health Centre 외, 캐나다", "2022;74(8):1390-1400",
    "결핵 선별 정확도는 다른 상용 AI와 비슷했습니다",
    "<h5>Specificity at 90% sensitivity, % (95% CI)</h5>" + forest([("Lunit v3.1.0.0", 54.1, 44.6, 63.3, "ai", "54.1"), ("CAD4TB v6", 56.9, 51.7, 61.9, "ot", "56.9"), ("qXR v2", 60.5, 51.7, 68.6, "ot", "60.5")], 40, 70, [40, 50, 60, 70])
    + '<h5 class="t2">Sensitivity difference, Lunit, %p (95% CI)</h5>' + forest([("HIV 감염인", 2.2, -3.6, 6.3, "ai", "+2.2"), ("도말 음성 결핵", -17.2, -24.6, -10.5, "ai", "−17.2")], -30, 10, [-30, -20, -10, 0, 10], ref=0)
    + '<p class="cap">하위군은 각각 HIV 비감염인, 도말 양성 결핵과 비교. 공개 수치로 새로 그림</p>',
    table(["Metric", "Result"], [["특이도", "54.1% <small>(44.6~63.3)</small>"], ["도말 음성", "민감도 −17.2%p"], ["n", "3,727명, 4개 연구"]]),
    "제조사와 무관한 연구진이 개별 환자 자료로 3개 제품을 같은 조건에서 비교했습니다.",
    "결핵 증상으로 내원한 환자 대상입니다. 저자는 사용 집단에 맞춘 임계값 설정이 필요하다고 보았습니다.",
    "IPD meta-analysis, 배양·핵산증폭검사 기준, v3.1.0.0 · Clinical Infectious Diseases 2022;74(8):1390-1400", 4))

S.append(paper(8, 5, "Emergency department", "67.2", "%", "AI 보조 민감도. AI 없이 66.0%, P=.917",
    "Korean Journal of Radiology", "Conventional Versus Artificial Intelligence-Assisted Interpretation of Chest Radiographs in Patients With Acute Respiratory Symptoms in Emergency Department: A Pragmatic Randomized Clinical Trial", "Hwang EJ, et al.", "서울대학교병원", "2023;24(3):259-270",
    "응급실 당직 판독에서는 AI 보조 여부에 따른 차이가 없었습니다",
    "<h5>Acute thoracic disease, %</h5>" + bars([("민감도 · P=.917", [("Without AI", 66.0, "66.0%", "rd"), ("With AI", 67.2, "67.2%", "ai")]), ("위양성률 · P=.985", [("Without AI", 18.5, "18.5%", "rd"), ("With AI", 19.3, "19.3%", "ai")])], 80),
    table(["Metric", "Without", "With AI"], [["민감도", "66.0%", "67.2%"], ["위양성률", "18.5%", "19.3%"], ["n", "1,815명", "1,761명"]], hi=()),
    "실제 응급실 환경의 무작위 배정 연구입니다. 당직 전공의 판독의 정확도는 달라지지 않았습니다.",
    "이전 버전(v2.0.2.0)과 코로나19 유행기 환경입니다. 검진 RCT(Paper 1)와 대상과 판독자가 다릅니다.",
    "Pragmatic RCT, single center, 급성 호흡기 증상 성인 3,576명, v2.0.2.0 · Korean Journal of Radiology 2023;24(3):259-270", 5))

# 9. 임상 활용
S.append(f'''<article class="sl " data-t="Clinical use" data-n="Clinical use" aria-label="9 / 10 Clinical use" hidden><header><p class="q">Clinical implications</p><h2>판독을 돕는 참고 정보로 쓰고, 최종 판단은 의료진이 합니다</h2></header><div class="ci3"><section class="ok"><h3>활용</h3><dl><dt>검진 판독</dt><dd>조치가 필요한 폐결절 검출 보조{sup(1)}</dd><dt>외래 판독</dt><dd>판독 정확도 소폭 향상{sup(2)}</dd><dt>판독 업무</dt><dd>AI 정상 판정 영상의 판독 시간 단축{sup(3)}</dd></dl></section><section class="wn"><h3>주의</h3><dl><dt>응급실 당직 판독</dt><dd>정확도 개선이 확인되지 않음{sup(5)}</dd><dt>도말 음성 결핵</dt><dd>민감도가 낮아짐{sup(4)}</dd><dt>버전 차이</dt><dd>연동 버전을 명시해 평가한 논문 미확인</dd></dl></section><section><h3>함께 확인</h3><dl><dt>결핵 선별</dt><dd>사용 집단 기준 임계값 설정{sup(4)}</dd><dt>확진 검사</dt><dd>CT 등 추가 검사와 임상 양상</dd><dt>환자 결과</dt><dd>병기·생존 영향은 평가되지 않음{sup(1)}</dd></dl></section></div><p class="note">AI 결과만으로 흉부질환을 확진하지 않습니다</p><footer>논문 결과와 혁신의료기술 고시 참고사항에 근거한 제안이며 진료지침이 아님</footer><span class="pg">9 / 10</span></article>''')

# 10. 참고문헌
li = "".join(f'<li>{c} {dlink(i + 1)}</li>' for i, (c, _) in enumerate(REF))
S.append(f'''<article class="sl refs" data-t="References" data-n="References" aria-label="10 / 10 References" hidden><header><p class="q">References</p></header><ol class="rf">{li}</ol><p class="cap">확인 범위: 본문 2~5 · 초록과 신의료기술평가보고서 1 · 서지 정보 PubMed<br>이미지: 1장 2번 논문 Fig. 3b, CC BY 4.0, 일부 자르기 · 3장 maiLink 연동 화면, 빈 영역 제외 재배치 · 그 외 그래프는 공개 수치로 새로 작성<br>이해관계: 허가권자 주식회사 루닛의 제품을 다룸. 2번 저자 2명, 5번 저자 2명 루닛 연구비 수혜(해당 연구와 무관), 5번 중 1명 루닛 스톡옵션 보유. 3번 없음. 4번 루닛 관련 신고 없음. 1번은 원문 미확인</p><span class="pg">10 / 10</span></article>''')

EXTRA = ".how .zm{background:#000}.how .zm img{height:470px;object-fit:contain}.oh img{object-position:30% center}.oh::before{width:90px}.mts span{white-space:nowrap}"
LAND = f'''<main class="page"><p class="crumb">마이링크 연동 AI / Lunit INSIGHT CXR</p><div class="hero"><div><span class="ct">흉부</span><h1>Lunit INSIGHT CXR</h1><p class="co">(주)루닛</p><p class="lead">흉부 X-ray에서 이상 소견의 위치와 소견별 점수를 표시해 판독을 보조합니다.</p><dl><dt>입력</dt><dd>흉부 X-ray (PA·AP)</dd><dt>출력</dt><dd>이상 소견 위치, 소견별 점수</dd></dl></div><img src="{SCREEN}" alt="Lunit INSIGHT CXR maiLink 연동 화면"></div>
<h2>Clinical Evidence</h2><section class="band"><div><h3>Evidence Brief</h3><p>핵심 논문의 성능지표와 임상적 의의</p></div><button type="button" id="open">브리핑 열기</button></section></main>'''
DLG = ('<dialog id="dk" tabindex="-1" aria-label="Lunit INSIGHT CXR 논문 브리핑"><div class="bar"><b>Lunit INSIGHT CXR Evidence Brief</b><span class="sp"></span><button type="button" data-a="print">인쇄·PDF</button><button type="button" data-a="full">전체 화면</button><button type="button" data-a="close" aria-label="닫기">✕</button></div>'
       f'<div class="vp"><div class="stage">{"".join(S)}</div></div><aside class="nt" hidden><b>발표자 메모</b><p></p></aside><nav class="ctl"><button type="button" data-a="prev" aria-label="이전 장">←</button><div class="dots"></div><button type="button" data-a="next" aria-label="다음 장">→</button></nav><div class="zoom" hidden><img alt=""><p></p></div></dialog>')
html = (f'<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lunit INSIGHT CXR Evidence Brief</title>'
        f'<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable.min.css"><style>{CSS}{EXTRA}\n</style></head><body>\n{LAND}\n{DLG}\n<script>{JS}</script></body></html>')
assert html.count('class="sl') == 10
(R / "brief" / "768.html").write_text(html, encoding="utf-8")
print("brief/768.html", len(html))
