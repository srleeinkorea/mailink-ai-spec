"""Knowledge transfer presentation metadata. Source-backed corrections only."""
import json
import re
import copy
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def material_type(s):
    text = ' '.join(str(s.get(k) or '') for k in ('title', 'venue', 'design'))
    if s.get('csr'):
        return 'clinical_report_summary'
    if re.search(r'학회\s*초록|학술대회|ASCO|conference abstract|meeting abstract|\bsuppl\b', text, re.I):
        return 'conference_abstract'
    if s.get('bg'):
        return 'background'
    if re.search(r'FDA|510\(k\)|식약처|허가사항|규제기관', str(s.get('venue') or ''), re.I):
        return 'regulatory'
    if s.get('vendor') or re.search(r'보도|사업보고서|브로슈어|보도자료|홈페이지|제조사\s*(발표|자료)|언론', text):
        return 'manufacturer_or_press'
    if re.search(r'학위논문|arxiv|preprint|사전논문', text, re.I):
        return 'other'
    if not s.get('venue') or s.get('design') == '미확인':
        return 'unverified'
    return 'paper'


def design_type(s):
    text = ' '.join(str(s.get(k) or '') for k in ('title', 'design'))
    if re.search(r'meta.analysis|systematic review|메타|체계적.*고찰', text, re.I):
        return 'META'
    if re.search(r'sample size for a randomi[sz]ed', text, re.I):
        return 'RET'
    if re.search(r'설계 논문|연구 계획서', text):  # 결과가 아직 없는 시험 계획은 RCT로 세지 않음
        return 'PRO'
    if re.search(r'RCT|randomi[sz]ed controlled|무작위.*(대조|시험)', text, re.I) and not re.search(r'비무작위|non.random', text, re.I):
        return 'RCT'
    if re.search(r'prospective|전향', text, re.I):
        return 'PRO'
    return 'RET'


def apply(products):
    supplemental = json.loads((ROOT / 'data' / 'clinical_documents.json').read_text(encoding='utf-8'))
    ranges = json.loads((ROOT / 'data' / 'evidence_ranges.json').read_text(encoding='utf-8'))
    for p in products:
        key = str(p['id']);e = p['evidence'];t = p['technical'];r = p['regulatory']
        e['clinical_documents'] = supplemental.get(key, [])
        e['range_data'] = copy.deepcopy(ranges.get(key, {}))
        if e['range_data'].get('include_primary'):
            # Representative values have one authored source: performance.yaml.
            # Range membership is generated, rather than independently typed.
            for tile in (t.get('perf') or {}).get('tiles',[]):
                label=re.sub(r' \((좌|우)\)$','',tile['k'])
                if label not in ('AUROC','민감도','특이도') or not re.fullmatch(r'\d+(\.\d+)?%?',str(tile['v'])):
                    continue
                ref=t['perf']['refs'][tile['r']-1]
                e['range_data'].setdefault('records',[]).append(dict(metric=label,values=[float(str(tile['v']).rstrip('%'))],source=ref['src'],url=ref.get('url'),target=ref['t'],label=tile['k'],representative=True))
        e['range_policy'] = '자료별 범위는 출처·평가 대상이 확인된 AI 단독 점추정치와 확인된 대표자료를 포함함. 동일 출처는 한 번만 집계하며 판독 보조·비교 제품·신뢰구간·하위군은 제외함.'
        for s in e.get('studies', []):
            s['material_type'] = material_type(s)
            s['design_type'] = design_type(s)
            if s['material_type'] == 'conference_abstract':
                s['source_label'] = '학회 초록'
            elif s.get('csr'):
                s['source_label'] = '신의료기술평가보고서에 공개된 제출 임상자료 요약'
            if key == '768' and s.get('csr'):
                s['year'] = 2023
                s['source_note'] = 'NECA PV-2023-13 표 3.1의 보고서 표기 연도. 시험 수행연도와 구분.'
            # Normalise terminology in displayed prose, without changing identifiers/titles.
            for field in ('result','plain','detail'):
                if isinstance(s.get(field),str):
                    s[field] = re.sub(r'\bAUC\b','AUROC',s[field])
        e['papers'] = sum(s['material_type'] == 'paper' for s in e.get('studies', []))
        # Do not carry sensitivity/specificity from an older, different study into
        # a newly selected representative source that reports only AUROC.
        f=t.get('perf') or {}
        m=e.setdefault('metrics',{})
        for field in ('auroc','sens','spec'):
            m.pop(field,None)
        for tile in f.get('tiles',[]):
            tile['k']=re.sub(r'\bAUC\b','AUROC',tile['k'])
            field={'AUROC':'auroc','민감도':'sens','특이도':'spec'}.get(tile['k'])
            if field and re.fullmatch(r'\d+(\.\d+)?%?',str(tile['v'])):
                m[field]=float(str(tile['v']).rstrip('%'))
        if key == '656':
            e['metrics'].update(sens=80.5,spec=61.3)
            e['metrics'].pop('sen',None);e['metrics'].pop('spe',None)
        if key == '820':
            e['metrics']['auroc_display'] = '좌 0.967 / 우 0.976'
            e['metrics']['auroc'] = None
            e['metrics']['basis'] = 'AJNR 2025, 검증 237명(파킨슨병 168명), Heuron IPD 분류 성능. 좌우 흑질 단위 결과이며 Heuron NI 정량 결과와 구분.'
            e['headline'] = 'Heuron IPD 분류 AUROC 좌 0.967 / 우 0.976 · 검증 237명 (AJNR 2025)'
        if key == '293':
            e['metrics']['reader'] = '국내 확증 임상 1,000장·판독자 15명: AUROC 0.891→0.937 (PV-2025-7, 17쪽). 별도 미국 허가 품목 CadAI-B Dx, 797건·판독자 16명: AULROC 0.766→0.873 (FDA K260086, 17쪽).'
            e['metrics']['other'] = '대표값은 국내 확증 임상 1,000장의 AI 단독 성능임. FDA CadAI-B Dx와 국내 판독 보조 결과는 시험·지표가 다름.'
        if key == '9001':
            for item in t.get('training_src',[]):
                item['basis_label'] = '허가 자료 기준' if '식약처' in item.get('src','') else '개발 논문 기준' if '논문' in item.get('src','') else 'FDA 변경 허가 자료 기준'
                if '식약처' in item.get('src',''):
                    item['yb'] = '최초 허가일임. 이 DBT 학습자료 항목이 작성·변경된 시점은 확인 필요'
            t['training_asof'] = None
        if key == '655':
            t['perf']['tiles'] = [dict(k='내부 검증 AUROC (남)',v='0.96',r=1),dict(k='내부 검증 AUROC (여)',v='0.94',r=1),dict(k='외부 검증 AUROC (여)',v='0.90',r=1)]
            t['perf']['refs'][0]['t'] = '361,239명 개발 코호트, 심혈관질환 2년 예측. 남 0.96·여 0.94는 NHIS 내부 검증, 여 0.90은 Rotterdam 외부 검증. 서로 다른 검증 집단.'
            t['perf']['note'] = 'PLOS ONE 2019 초록과 본문 대조: 여성 0.94와 0.90은 각각 내부·외부 검증 결과로 수치 충돌이 아님. 현행 10개 질환 전체 성능과 구분됨.'
            for s in e.get('studies',[]):
                if s.get('doi') == '10.1371/journal.pone.0222809':
                    s['result'] = '심혈관질환 2년 예측 AUROC: NHIS 내부 검증 남 0.96·여 0.94, Rotterdam 외부 검증 여 0.90. 검증 집단이 서로 다름.'
                    s['plain'] = s['result']
            e['headline'] = '심혈관질환 2년 예측: 내부 검증 남 0.96·여 0.94 / 외부 검증 여 0.90'
        pending = []
        if not e['range_data'].get('records'):
            pending.append('자료별 범위: 해당 제품의 AI 단독 점추정치·평가 기준을 확인할 자료 추가 확인 필요')
        if not e.get('clinical_documents') and not re.search('비해당',r.get('kr_status','')):
            pending.append('식약처 제출 임상시험 결과보고서 전체 원문·공개 요약: 확인 필요')
        elif e.get('clinical_documents'):
            pending.append('식약처 제출 임상시험 결과보고서 전체 원문: 미확보. 아래 문서는 공개 평가보고서의 요약이며 제출보고서 전체와 구분됨.')
        if key == '9001':pending.append('DBT 학습 데이터 약 18만 장 항목의 변경 허가일·수집기간 및 개발 논문 데이터와의 중복 여부: 확인 필요')
        if key == '293':pending.append('국내 확증 임상 ROC 결과와 2026 Ultrasonography 논문 AULROC 결과의 데이터 중복·분석 차이: 확인 필요')
        if key == '820':pending.append('AJNR 2025 연구 버전과 현재 maiLink 연동 버전의 동일 여부: 확인 필요')
        if e.get('level') in (None,'E'):
            e['headline'] = f"성능 근거 미확인 · 참고자료 {len(e.get('studies',[]))}건"
        for field in ('input_format','output_format','processing_time','algorithm','training_src'):
            if not t.get(field):pending.append({'input_format':'입력 파일 형식','output_format':'출력 파일 형식','processing_time':'처리 시간','algorithm':'알고리즘','training_src':'학습 데이터'}[field]+': 확인 필요')
        p['verification_needed'] = pending
        p['kt_reviewed_at'] = '2026-12-16'
        # Keep the provenance but do not expose a confirmed HTTP 404 as a working link.
        def fix_links(x):
            if isinstance(x,dict):
                for field in ('url','source_url'):
                    value=x.get(field) or ''
                    if any(token in value for token in ('T202304384.pdf','VUNO%20Company%20Brochure%20KR-1.pdf','idxno=411822')):
                        x['unavailable_'+field]=value;x[field]=None
                        if x.get('caption'):x['caption']+=' · 기존 출처 링크 404, 원문 재확인 필요'
                        if x.get('src'):x['src']+=' · 기존 원문 링크 404, 재확인 필요'
                for v in list(x.values()):fix_links(v)
            elif isinstance(x,list):
                for v in x:fix_links(v)
        fix_links(p)
        if key in ('236','9004','508'):
            pending.append('기존 출처 링크 HTTP 404: 대체 원문 확인 필요 (캡처·수치는 보존, 깨진 링크는 비활성화)')
