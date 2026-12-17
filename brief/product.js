const params = new URLSearchParams(location.search);
const internal = params.get('view') === 'internal';
const brief = document.querySelector('#brief');
const stage = brief.querySelector('.stage');
const viewport = brief.querySelector('.viewport');
const tabs = brief.querySelector('.tabs');
const page = document.querySelector('#product');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

function sourceLink(url, text) {
  if (!url) return '';
  const target = new URL(url, new URL('../', location.href));
  if (!['http:', 'https:'].includes(target.protocol)) return '';
  return `<a href="${esc(target.href)}" target="_blank" rel="noopener">${esc(text)} ↗</a>`;
}

function studyEntries(product) {
  const { entries } = BRIEF_EVIDENCE[product.id] || { entries: [] };
  const studies = product.evidence.studies || [];
  const doiOf = value => String(value ?? '').toLowerCase();
  return entries.map(entry => {
    const study = studies.find(item => (
      entry.doi && doiOf(item.doi) === doiOf(entry.doi) ||
      entry.study && item.knowledge_ids?.study_id === entry.study ||
      entry.page && !item.doi && item.hta?.page === entry.page
    ));
    const highlight = (product.evidence.highlights || []).find(item =>
      entry.doi && doiOf(item.doi) === doiOf(entry.doi));
    const patches = (typeof BRIEF_VERIFIED !== 'undefined' && BRIEF_VERIFIED[product.id]?.entries) || {};
    const patch = patches[doiOf(entry.doi)] || patches[entry.title] || patches[String(entry.page ?? '')] || patches[entry.study] || {};
    const record = { ...study, ...entry, ...patch };
    record.kind ||= '동료심사 논문';
    record.url = entry.url || (record.doi ? 'https://doi.org/' + record.doi : study?.url);
    record.meaning ||= highlight?.m;
    record.designLabel ||= ({
      META: '체계적 고찰 또는 메타분석',
      RCT: '무작위 배정 연구',
      PRO: '전향 연구',
      RET: '후향·검증 연구'
    })[study?.design_type];
    return record;
  });
}

function productImage(product, showCaption = true) {
  const image = product.image || {};
  if (!image.file) return '';
  const src = new URL('../img/' + image.file, location.href);
  return `<figure><img src="${esc(src.href)}" alt="${esc(product.product)} 제품 화면">
    ${showCaption ? `<figcaption>${image.is_mock ? '시연용 데이터 · ' : ''}${esc(image.caption)}${image.source ? ' · ' + esc(image.source) : ''}</figcaption>` : ''}</figure>`;
}

/* 논문 슬라이드 그림: 허락받은 원본(study.fig) → 공개 라이선스 원본(study.figLabel) → 공개 수치로 다시 그린 도표 */
function paperFigure(product, study, registries) {
  const [figures, redraws] = registries || [{}, {}];
  if (study.fig?.img) {
    const src = new URL('../' + study.fig.img, location.href).href;
    return `<figure class="paper-figure"><a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(study.fig.alt || study.fig.caption || '')}" loading="lazy" onerror="this.closest('figure').remove()"></a>
      <figcaption>${esc(study.fig.caption || '')}${study.fig.credit ? ' · ' + esc(study.fig.credit) : ''}</figcaption></figure>`;
  }
  const doi = String(study.doi || '').toLowerCase();
  const key = doi || study.redrawKey;
  if (!key) return '';
  const work = figures[doi];
  const license = String(work?.license_xml || work?.license || '').toLowerCase();
  const pick = study.figLabel && /^(cc by(?: 4\.0)?|cc0)$/.test(license) &&
    work?.figs?.find(item => item.label === study.figLabel && /^https:\/\//.test(item.img || ''));
  if (pick) {
    return `<figure class="paper-figure"><a href="${esc(pick.img)}" target="_blank" rel="noopener"><img src="${esc(pick.img)}" alt="${esc([pick.label, pick.title].filter(Boolean).join(' '))}" loading="lazy"></a>
      <figcaption>${esc([pick.label, pick.title].filter(Boolean).join(' '))} · ${esc(license.toUpperCase())} · ${sourceLink(work.url || study.url, '논문 원문')}</figcaption></figure>`;
  }
  const drawing = redraws[product.id + '|' + key] || redraws[key];
  if (!drawing?.charts?.length) return '';
  return `<div class="paper-figure paper-chart">${drawing.charts.slice(0, 2).map(chart => renderEvidenceChart(chart, esc)).join('')}
    <p>원문 그림 아님 · ${esc(drawing.src || '공개 논문')} 수치로 다시 그림 · ${sourceLink(study.url, '원문 그림 보기')}</p></div>`;
}


/* 820: grouped evidence summary, following the 493 Evidence Brief convention. */
function pdEvidenceSummary(){
  const ref=(doi,label,no)=>`<a href="https://doi.org/${doi}" target="_blank" rel="noopener">${label}<sup>[${no}]</sup></a>`;
  const w=ref('10.1186/s41747-026-00832-w','Wallert 2026',1);
  const p=ref('10.3348/kjr.2025.0208','Park 2025',2);
  const s=ref('10.3174/ajnr.a8585','Suh 2025',3);
  const group=label=>`<tr class="es-group"><th colspan="5" scope="rowgroup">${label}</th></tr>`;
  const row=(ref,n,version,result,meaning)=>`<tr><td>${ref}</td><td>${n}</td><td class="es-version">${version}</td><td class="es-result">${result}</td><td>${meaning}</td></tr>`;
  return `<header><p class="eyebrow">Evidence summary</p><h2>판독 보조 · AI 자동 분석 성능 · 흑질 고신호 정량 근거</h2></header>
    <p class="pd-summary-context">현행 Heuron PD = Heuron IPD(나이그로좀 분석) + Heuron NM(뉴로멜라닌 정량). 아래는 관련 IPD·NI 모듈 연구입니다.</p>
    <table class="grouped-summary"><colgroup><col style="width:12%"><col style="width:22%"><col style="width:20%"><col style="width:24%"><col style="width:22%"></colgroup>
    <thead><tr><th scope="col">문헌</th><th scope="col">대상</th><th scope="col">버전</th><th scope="col">결과</th><th scope="col">임상적 의미</th></tr></thead>
    <tbody>
    ${group('판독 보조 효과 (AI 없이 → AI 보조)')}
    ${row(w,'원인 감별이 어려운 파킨슨증후군 180명<br>판독자 4명','IPD v1.0.1.9<br>NI v1.0.0.18','정확도 <b>79.5% → 87.0%</b><br>SEN 87.8% → 87.3%<br>SPE 71.3% → 86.8%','판독 정확도 개선(4명 중 2명 유의)')}
    ${row(p,'파킨슨병 59명·정상 80명<br>판독자 4명','IPD v1.0.1.0','판독자 일치도 κ <b>0.73 → 0.87</b><br>특이도 3명 개선','정상 소견의 과판독 감소 및 일관성 향상')}
    ${group('AI 자동 분석 성능')}
    ${row(w,'원인 감별이 어려운 파킨슨증후군<br>178건 분석 성공','IPD v1.0.1.9','정확도 <b>86.0%</b><br>민감도 90.5% · 특이도 81.9%','퇴행성·비퇴행성 파킨슨증 구분 지원')}
    ${row(s,'외부 검증 237명<br>파킨슨병 168·대조 69','IPD v1.0.1.10','좌·우 AUC <b>0.967 / 0.976</b><br>환자 SEN 97.0% · SPE 95.7%<br>H&Y 1–2.5: 97.8% / 93.6% / 0.957<br>H&Y 3–5: 97.9% / 80.0% / 0.889','본태성 떨림·약물유발 파킨슨증 감별 근거<br>H&Y 병기별 SEN / SPE / AUC (p=0.55, AUC 차이 비유의)')}
    ${group('흑질 고신호 부피 정량 (NI)')}
    ${row(s,'동일 외부 검증 237명','NI v1.0.0.19','좌·우 AUC <b>0.915 / 0.928</b><br>환자 SEN 96.4% · SPE 73.9%<br>H&Y 1–2.5: 1.98 ± 1.63 mm³<br>H&Y 3–5: 1.43 ± 1.19 mm³','병기 3–5에서 고신호 부피 감소 (p=0.008) · 신경세포 수 직접 측정 아님')}
    </tbody></table>
    <footer>SEN=민감도 · SPE=특이도 · H&Y=Hoehn & Yahr 운동 병기. IPD·NI 연구 결과이며 현행 PD 통합 제품·NM 정량 성능을 직접 검증한 결과가 아닙니다. NI의 고신호 부피와 NM의 뉴로멜라닌은 별도 지표이며, 비전형 파킨슨증 감별 성능은 확인되지 않았습니다.</footer>`;
}
function pdHowItWorks(product, official){
  return {title:'How it works',style:'pd-how',body:`<header><p class="eyebrow">How it works</p><h2>뇌 MRI에서 나이그로좀과 뉴로멜라닌을 분석합니다</h2></header>
    <div class="ich-how-grid"><div>${productImage(product)}<ol class="ich-how-steps"><li><b>입력</b> 뇌 MRI</li><li><b>AI 분석</b> IPD 분류 · NM 정량</li><li><b>의료진</b> 원본 영상 및 임상소견 대조</li></ol></div><div>
    <dl class="pd-how-facts"><dt>분석</dt><dd>IPD: 좌·우 나이그로좀-1 신호 소실 여부를 분류. NM: 뉴로멜라닌 영역을 정량 분석.</dd><dt>출력</dt><dd>나이그로좀 위치 및 신호 이상 표시, 흑질 고신호 및 뉴로멜라닌 정량 정보.</dd><dt>임상 활용</dt><dd>흑질의 작은 구조는 육안 판독이 어려워 위치를 제시하면 재검토가 쉽고, 정량값은 육안 차이를 수치로 비교하는 데 도움을 줍니다. 신경세포 변성을 직접 확진하는 검사는 아닙니다.</dd></dl></div></div>
    <footer><a href="../#/p/820" target="_blank" rel="noopener">제품 상세 · 허가사항 · 전체 화면 보기 ↗</a></footer>`};
}

/* Reusable data-driven brief components; PD is the first product using them. */
function evidenceMetrics(items) {
  return '<div class="metrics pd-cover-metrics">'+items.map(([value,label,context,doi,num])=>
    '<div><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span><small>'+esc(context)+' · '+sourceLink('https://doi.org/'+doi,'['+num+']')+'</small></div>').join('')+'</div>';
}
function evidenceTable(headers, rows) {
  return '<table class="pd-detail-table"><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row">'+esc(v)+'</th>':'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function pdCoverMetrics() {
  return evidenceMetrics([
    ['79.5% → 87.0%','보조 판독 정확도','원인 감별이 어려운 파킨슨증후군 180명 · 판독자 4명','10.1186/s41747-026-00832-w',1],
    ['0.73 → 0.87','판독자 간 일치도 (κ)','139명 · 판독자 4명','10.3348/kjr.2025.0208',2],
    ['0.967 / 0.976','좌·우 나이그로좀 AUC','외부 검증 237명 · IPD','10.3174/ajnr.a8585',3],
    ['97.0% / 95.7%','환자 단위 SEN / SPE','동일 외부 검증 · IPD','10.3174/ajnr.a8585',3]
  ]);
}
function pdComparisonChart(title, rows, suffix, source) {
  return '<figure class="pd-chart"><h3>'+esc(title)+'</h3><div class="pd-chart-legend"><span>■ AI 미사용 / NI</span><span>■ AI 보조 / IPD</span></div>'+
    rows.map(([label,a,b])=>'<div class="pd-chart-row"><b>'+esc(label)+'</b><div><div class="pd-track"><i style="width:'+a+'%"></i><strong>'+a+suffix+'</strong></div><div class="pd-track after"><i style="width:'+b+'%"></i><strong>'+b+suffix+'</strong></div></div></div>').join('')+
    '<figcaption>논문 보고 수치로 재구성 · 원본 Figure 아님 · '+source+'</figcaption></figure>';
}
function pdPaperSlide(product, study, number, visuals) {
  const doi=study.doi;
  const src=sourceLink(study.url,'논문 원문 ['+(number+1)+']');
  const w=doi==='10.1186/s41747-026-00832-w', p=doi==='10.3348/kjr.2025.0208', s=doi==='10.3174/ajnr.a8585';
  if(!w&&!p&&!s) return null;
  const d=w?{
    headline:'AI 보조 판독 정확도 개선은 주로 특이도 상승에서 비롯됨',
    name:'Wallert et al. · 2026', metric:'79.5% → 87.0%', label:'4명 평균 정확도 · 판단 불가 제외',
    background:'원인 감별이 어려운 파킨슨증에서 SMWI가 퇴행성 여부 판단을 도울 수 있는지 평가.',
    design:'180명 (퇴행성 84 / 비퇴행성 96), 3T SMWI, 영상의학과 전문의 4명 순차 판독. DAT-SPECT 반영 최종 임상진단 기준. IPD 1.0.1.9 + NI 1.0.0.18.',
    table:evidenceTable(['지표','AI 미사용','AI 보조','AI 자동 분석¹'],[['정확도','79.5%','87.0%','86.0%'],['SEN','87.8%','87.3%','90.5%'],['SPE','71.3%','86.8%','81.9%'],['Fleiss κ','0.65','0.86','–'],['판단 불가','8.3%','6.0%','–']]),
    tableNote:'¹ 분석 성공 178명. 판독 정확도는 판단 불가 제외. 판독자 4명 중 2명에서 정확도 개선 유의.',
    figure:paperFigure(product,study,visuals),
    interpretation:'Fig. 3: 정확도는 4명 모두 개선됐으나 R3·R4만 유의함. R2·R4의 민감도는 낮아졌고, R4 특이도는 47.6%에서 90.0%, 위양성은 43건에서 8건으로 개선됨.',
    meaning:'정상 소견을 퇴행성으로 과판독하는 오류를 줄이고 판독 기준을 일관되게 맞추는 데 도움.',
    limit:'단일 MRI 장비, DAT-SPECT와 MRI 평균 1.8년 간격, 순차 판독 사이 washout 없음. DAT-SPECT 대체·비전형 파킨슨증 감별은 미입증.',
    title:'Diagnostic accuracy and reliability of susceptibility map-weighted imaging in patients with clinically uncertain parkinsonian syndromes'
  }:p?{
    headline:'숙련도에 따라 추가 판독 이득이 다름', name:'Park et al. · 2025', metric:'κ 0.73 → 0.87', label:'판독자 4명 간 일치도',
    background:'정상 나이그로좀-1 구조를 비정상으로 오인하는 판독 오류가 AI로 감소하는지 평가.',
    design:'139명 (파킨슨병 59 / 정상 80), 278개 좌·우 영역. 단일기관 후향 분석, 2개월 washout 교차 판독. IPD 1.0.1.0, DaT PET 및 임상 평가.',
    table:evidenceTable(['판독자','AI 미사용 SPE','AI 보조 SPE'],[['A','86%','94%'],['B','96%','95%'],['C','91%','97%'],['D','90%','97%']]),
    tableNote:'AI 자동 판정 264/278 영역 일치(95.0%). A·C·D 특이도 개선 유의. 전공의 순재분류지수 12.8%, 숙련군 0.8%(비유의).',
    figure:pdComparisonChart('판독자별 특이도 (%)',[['A',86,94],['B',96,95],['C',91,97],['D',90,97]],'%',src).replace('AI 미사용 / NI','AI 미사용').replace('AI 보조 / IPD','AI 보조'),
    interpretation:'A·C·D의 특이도가 증가한 반면 B는 1%p 감소. AI는 전공의·경험이 적은 판독자에게 더 큰 도움을 보였음.',
    meaning:'정상 구조의 과판독을 줄이는 데 도움이 될 수 있으나 숙련 판독자에게 동일한 이득을 보장하지 않음.',
    limit:'정상 대조군과 파킨슨병의 사례-대조 설계. 감별질환 미포함, 영역 단위 평가이며 환자 단위 성능 아님.'
  }:{
    headline:'자동 분류 성능과 병기별 흑질 고신호 정량', name:'Suh et al. · 2025', metric:'0.967 / 0.976', label:'외부 검증 IPD 좌 / 우 AUC',
    background:'나이그로좀-1 고신호 분류와 부피 정량이 특발성 파킨슨병 감별에 유용한지 평가.',
    design:'학습 450명, 외부 검증 237명 (PD 168 / 본태성 떨림 58 / 약물유발 11). FP-CIT PET 기준. IPD 1.0.1.10 / NI 1.0.0.19.',
    table:evidenceTable(['평가','SEN','SPE','AUC'],[['IPD 전체 환자','97.0%','95.7%','–'],['IPD 좌','95.1%','95.9%','0.967'],['IPD 우','94.6%','95.8%','0.976'],['H&Y 1–2.5','97.8%','93.6%','0.957'],['H&Y 3–5','97.9%','80.0%','0.889'],['NI 전체 환자','96.4%','73.9%','–'],['NI 좌','87.8%','83.6%','0.915'],['NI 우','89.2%','85.9%','0.928']]),
    tableNote:'병기별 AUC 차이 비유의(p=0.55). H&Y=Hoehn & Yahr 운동 병기.',
    figure:pdComparisonChart('좌·우 AUC 비교 (×100)',[['좌',91.5,96.7],['우',92.8,97.6]],'',src).replace('AI 미사용 / NI','NI 부피 정량').replace('AI 보조 / IPD','IPD 자동 분류'),
    interpretation:'NI 부피: H&Y 1–2.5에서 1.98±1.63 mm³, H&Y 3–5에서 1.43±1.19 mm³(p=0.008). 병기가 높은 집단의 고신호 부피가 작았음.',
    meaning:'육안으로 모호한 고신호를 수치로 비교할 수 있음. 신경세포 수를 직접 측정하거나 개인의 진행을 예측하는 근거는 아님.',
    limit:'후향 검증·높은 PD 비율, 비전형 파킨슨증 제외, 판독 보조 효과 및 종단 변화 검증 아님. NI와 NM은 다른 지표.'
  };
  return {title:'논문 '+(number+1),style:'paper pd-paper',body:'<aside class="paper-rail"><p class="eyebrow">Paper · ['+(number+1)+']</p><strong class="paper-metric">'+esc(d.metric)+'</strong><p>'+esc(d.label)+'</p><div class="citation"><b>'+esc(d.name)+'</b><p>'+esc(study.venue||'')+'</p><p>'+esc(d.title||study.title)+'</p>'+src+'<small>DOI: '+esc(doi)+'</small></div></aside><div class="paper-body"><h2>'+esc(d.headline)+'</h2><div class="pd-paper-grid"><div><section><h3>연구 배경 · 방법</h3><p>'+esc(d.background)+'</p><p>'+esc(d.design)+'</p></section><section><h3>주요 성능지표</h3>'+d.table+'<p class="pd-table-note">'+esc(d.tableNote)+'</p></section></div><div><section><h3>연구 결과 시각화</h3>'+(d.figure||'<p>원본 그림은 '+src+'에서 확인할 수 있습니다.</p>')+'<p class="pd-interpretation">'+esc(d.interpretation)+'</p></section><section class="meaning"><h3>임상적 의미</h3><p>'+esc(d.meaning)+'</p></section><section class="limitations"><h3>한계 · 해석 시 고려</h3><p>'+esc(d.limit)+'</p></section></div></div></div>'};
}
function pdReport(product) {
  const doc=product.regulatory.mfds_documents?.documents?.[0];
  if(!doc?.file) return null;
  return {title:'Report',style:'pd-report',body:'<header><p class="eyebrow">Report · 규제기관 공개 자료</p><h2>Heuron IPD 허가 성능 기준과 현행 PD 허가 범위</h2></header>'+
    '<dl class="evidence-facts"><dt>공개 자료</dt><dd>식약처 Heuron IPD (제허 21-257호) 성능·기능 및 특성 발췌본</dd><dt>허가 성능 기준</dt><dd><b>민감도 93% 이상 · 특이도 90% 이상</b> — 실제 임상시험 관찰값이 아님</dd><dt>현행 통합 제품</dt><dd>Heuron PD · PD-PNX01 · D 제허 25-368호 (2025-06-02), IPD와 NM 기능 통합</dd><dt>자료 범위</dt><dd>IPD의 공개 발췌본이며 PD 통합 모델 또는 NM의 임상 성능 시험성적서가 아님. 전체 임상자료 및 제품 일치 NECA 보고서는 확보되지 않음.</dd></dl><footer>'+sourceLink(doc.file+'#page='+(doc.result_page||1),'식약처 공개 허가사항 원문 [4]')+'</footer>'};
}
function pdLimitations(product) {
  return {title:'Limitations',style:'pd-limitations',body:'<header><p class="eyebrow">Limitations · 내부 검토용</p><h2>임상 적용 전 검토해야 할 근거의 한계</h2></header>'+evidenceTable(['검토 항목','논문에서 확인된 한계','내부 검토 및 확인 사항'],[
    ['Wallert [1]','정확도 4명 중 2명만 유의. R2·R4 민감도 감소. 판단 불가 8.3% → 6.0%.','판단 불가·누락도 오답 처리 시 72.9% → 80.8% (표 3 자체 계산). AI 자동 분석 86.0%와 보조 87.0%는 산출 분모가 다름.'],
    ['Park [2]','숙련군 NRI 0.8% 비유의. B 특이도 96% → 95%. 영역 오분류 포함.','AI 결과를 무조건 신뢰하지 않도록 원본 영상 재확인. 실제 감별 환자군에서 검증 필요.'],
    ['Suh [3]','H&Y 3–5 특이도 80.0%, 병기별 AUC 차이 비유의(p=0.55).','병기별 표본 불균형·불확실성 고려. NI 정량 결과를 NM 또는 개인의 진행 추적 근거로 전용 불가.'],
    ['버전·일반화','연구 IPD·NI 버전 및 MRI 프로토콜 상이. 현행 PD는 IPD+NM 통합.','허가 PD-PNX01 v1.0.0.x와 실제 연동 버전의 동등성·촬영 조건 검증 자료 확인.'],
    ['검증되지 않은 효과','DAT-SPECT가 기준 진단에 포함된 연구. 비전형 파킨슨증 및 환자 예후 근거 부족.','DAT 검사 대체, 치료 결정, 질병 진행 예측, 환자 예후 개선으로 확대 해석 금지.']
  ])+'<footer>논문에서 보고한 제한과 내부 검토 해석을 구분했습니다. 원문 [1]–[3] 및 허가 자료 [4] 참조.</footer>'};
}

function buildSlides(product, studies, official, visuals) {
  const content = BRIEF_EVIDENCE[product.id] || {};
  const review = BRIEF_REVIEW[product.id];
  const ev = product.evidence;
  const reg = product.regulatory;
  const tech = product.technical;
  const general = product.general;
  const isPD = String(product.id)==='820';
  const image = productImage(product, !isPD);
  const row = (heading, value) => value ? `<dt>${heading}</dt><dd>${esc(value)}</dd>` : '';
  const state = '대표 근거 자료 ' + studies.length + '건';
  const source = study => sourceLink(study.url, study.doi ? '논문 확인' : '자료 원문');
  const heading = (label, title) => `<header><p class="eyebrow">${label}</p><h2>${esc(title)}</h2></header>`;
  const listed = (title, content) => ({ title, body: content, style: '' });

  const clinical = CLINICAL_BRIEFS[product.id] && { ...CLINICAL_BRIEFS[product.id], ...((typeof BRIEF_VERIFIED !== 'undefined' && BRIEF_VERIFIED[product.id]?.clinical) || {}) };
  const title = clinical?.title || content.coverTitle;
  const tags = (clinical?.tags || content.coverTags)?.map(tag => `<li>${esc(tag)}</li>`).join('');
  const summaryTitle = clinical?.heading || content.summaryTitle;
  const slides = [{
    title: 'Brief', style: isPD ? 'cover pd-cover' : 'cover', body: `<div class="cover-copy">
      <p class="eyebrow">Evidence Brief${internal ? ' · 내부 검토용' : ''}</p>
      ${title ? `<p class="cover-product">${esc(product.product)}</p>` : ''}
      <h1>${esc(title || product.product)}</h1>
      ${clinical ? '' : `<p class="cover-lead">${esc(content.topline || review?.scope || general.summary_line || general.task)}</p>`}
      ${tags ? `<ul class="cover-tags" aria-label="주요 기능">${tags}</ul>` : ''}
      ${isPD ? pdCoverMetrics() : clinical ? '' : `<div class="metrics">${studies.slice(0, 2).filter(s => s.metric).map(s =>
        `<div><strong>${esc(s.metric)}</strong><span>${esc(s.label)}</span><small>${esc(s.kind)}</small></div>`).join('')}</div>`}
      <p class="cover-state">${esc(isPD ? "IPD·NI 관련 연구 · 통합 PD/NM 자체 성능 아님" : clinical ? product.vendor : state + ' · ' + product.vendor)}</p></div>${image}`
  }, String(product.id)==='820' ? {title:'근거 요약', style:'pd-evidence-summary', body:pdEvidenceSummary()} : listed('근거 요약', `${heading('Evidence summary', summaryTitle || '대표 근거 요약')}
    ${clinical ? `<p class="clinical-context">${esc(clinical.context)}</p>` : summaryTitle ? '' : `<p class="study-state">${esc(state)}</p>`}
    <table><thead><tr><th>연구·자료</th><th>평가 대상</th><th>주요 결과</th></tr></thead>
    <tbody>${studies.map(s => `<tr><td><b>${esc(s.venue || s.kind)} ${esc(s.year)}</b><small>${esc(s.kind)} · ${source(s)}</small></td>
    <td>${esc(s.n || '공개 규모 미확인')}${s.version ? `<small>${esc(s.version)}</small>` : ''}</td>
    <td>${esc(s.summaryFinding || [s.metric, s.label].filter(Boolean).join(' · ') || s.result)}</td></tr>`).join('')}</tbody></table>
    <footer>${esc(clinical?.limit || content.summaryNote || '연구마다 평가 대상, 지표와 비교 기준이 다릅니다.')}</footer>`)
  ];

  if (String(product.id)==='493') {
    // 493 has one dedicated workflow page; avoid repeated generic gallery / evidence graphics.
    slides.splice(2, 0, ...ichFigureSlides(image, sourceLink, product, official));
  } else if (String(product.id)==='820') {
    // Combine product screen and regulatory/function information into one page.
    slides.splice(2, 0, pdHowItWorks(product, official));
  } else {
    slides.splice(2, 0, ...briefVisualSlides(product, studies, visuals, esc, sourceLink));
  }

  studies.forEach((study, number) => { const pd = isPD && pdPaperSlide(product, study, number, visuals); if(pd){slides.push(pd);return;} const figure = paperFigure(product, study, visuals); slides.push({
    title: study.doi && !study.kind.startsWith('배경') ? '논문 ' + (number + 1) : '자료 ' + (number + 1),
    style: 'paper' + (figure ? ' has-figure' : ''),
    body: `<aside class="paper-rail"><p class="eyebrow">${esc(study.kind)}</p>
      ${study.metric ? `<strong class="paper-metric">${esc(study.metric)}</strong>` : ''}
      <p>${esc(study.label)}</p>
      <div class="citation"><b>${esc(study.venue || study.kind)} ${esc(study.year)}</b>
        <p>${esc(study.title)}</p>${source(study)}
        ${study.extra ? sourceLink(study.extra[1], study.extra[0]) : ''}</div></aside>
      <div class="paper-body"><h2>${esc(study.label || study.title)}</h2>
        <div class="paper-cols"><div class="paper-text">
        <dl>${row('연구 설계', study.designLabel)}${row('평가 대상', study.n || '공개 규모 미확인')}${row('연구 모델', study.version)}</dl>
        <section><h3>주요 결과</h3><p>${esc(study.result)}</p></section>
        ${study.meaning ? `<section class="meaning"><h3>임상적 의미</h3><p>${esc(study.meaning)}</p></section>` : ''}
        <section class="limitations"><h3>한계 · 해석 시 고려</h3><p>${esc(study.limit)}</p></section>
        ${internal && study.verifiedAt ? `<p class="verify-note${study.verified ? '' : ' warn'}">원문 대조 ${esc(study.verifiedAt)} · ${study.verified ? '수치·설계·제품명 확인' : '일부 미확인 — 제품 귀속·본문 수치를 원문에서 다시 확인 필요'}</p>` : ''}</div>${figure}</div></div>`
  }); });

  for (const section of content.sections || []) {
    if (section.internal && !internal) continue;
    const facts = section.facts
      ? `<dl class="evidence-facts">${section.facts.map(([label, value]) => row(esc(label), value)).join('')}</dl>` : '';
    const table = section.columns ? `<table><thead><tr>${section.columns.map(label =>
      `<th scope="col">${esc(label)}</th>`).join('')}</tr></thead><tbody>${section.rows.map(([label, ...values]) =>
      `<tr><th scope="row">${esc(label)}</th>${values.map(value => `<td>${esc(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
    const links = section.links.map(([label, url]) => sourceLink(url, label)).join(' · ');
    slides.push(listed(section.title, `<header><h2>${esc(section.heading)}</h2></header>${facts}${table}<footer>${links}</footer>`));
  }

  if (isPD) { const report=pdReport(product); if(report) slides.push(report); if(internal) slides.push(pdLimitations(product)); }
  if (review) {
    const evidenceLinks = studies.slice(0, 2).map(source).filter(Boolean).join(' · ');
    slides.push(listed('임상적 의의', `<header><h2>임상적 의미와 적용 범위</h2></header>
      <dl class="evidence-facts">${isPD ? row('판독 보조', '파킨슨증 원인 감별이 어려운 환자에서 원본 SMWI와 함께 나이그로좀-1 소실 여부 및 좌우 차이를 확인해 추가 평가 판단을 지원합니다.')+row('정량 정보', '육안으로 평가하기 어려운 흑질 신호의 차이를 수치로 비교할 수 있습니다. NI의 고신호 부피와 NM의 뉴로멜라닌 영역은 서로 다른 지표입니다.')+row('적용 한계', 'AI 결과는 신경학적 진찰 및 기타 검사와 함께 해석해야 하며, 파킨슨병 확진·비전형 파킨슨증 감별·DAT-SPECT 대체 또는 개인별 진행 예측 근거는 아닙니다.') : row('설명할 수 있는 기능', review.scope)+row('연구 결과의 의미', review.use)}</dl>
      <footer>${[official, evidenceLinks].filter(Boolean).join(' · ')}</footer>`));
    if (internal && !isPD) {
      slides.push(listed('대외 응대 Q&A', `<header><h2>제품 문의에 답하기</h2></header>
        <dl class="evidence-facts">${row('질문', review.question)}
        ${row('답변', review.answer)}</dl>
        <footer>${[official, evidenceLinks].filter(Boolean).join(' · ')}</footer>`));
    }
  }

  if (internal && !isPD) {
    const reimbursement = reg.reimb;
    const permitDocument = reg.mfds_documents?.documents?.find(document => document.result_page);
    slides.push(listed('검토 메모', `${heading('Internal review', '제품 버전과 추가 확인 항목')}
      <dl class="evidence-facts">${row('연동 버전', ev.current_version || '확인 필요')}
      ${row('연구 모델과 비교', ev.version_note || '논문의 연구 모델과 허가·연동 버전 대조')}
      ${row('허가 성능 기준', permitDocument?.result || tech.limits?.mfds_perf || '허가 문서의 기준 확인 필요')}
      ${row('신의료기술·급여 자료', [reimbursement?.type, reimbursement?.period].filter(Boolean).join(' · '))}
      ${row('추가 확인', reimbursement?.note)}</dl>
      <footer>${[
        permitDocument && sourceLink(permitDocument.file + '#page=' + permitDocument.result_page, '식약처 공개 허가사항'),
        sourceLink(reimbursement?.url, '고시·평가 자료')
      ].filter(Boolean).join(' · ')}</footer>`));
  }

  slides.push(listed('원문', `${heading('References', '참고문헌과 원문')}
    <ol class="references">${studies.map(study => `<li><b>${esc(study.title)}</b>
      <div>${esc([study.kind, study.venue, study.year].filter(Boolean).join(' · '))}</div>
      ${source(study)}${study.extra ? ' · ' + sourceLink(study.extra[1], study.extra[0]) : ''}</li>`).join('')}${isPD && reg.mfds_documents?.documents?.[0] ? '<li><b>식약처 Heuron IPD 제허 21-257호 공개 성능 발췌본</b><div>허가 성능 기준 · 현행 PD 임상시험 성적서 아님</div>'+sourceLink(reg.mfds_documents.documents[0].file,'허가 원문')+'</li>' : ''}</ol>
    <footer><a href="../#/p/${encodeURIComponent(product.id)}" target="_blank" rel="noopener">제품 상세의 전체 근거 ↗</a>${official ? ' · ' + official : ''}</footer>`));
  return slides;
}

async function mount(product) {
  const studies = studyEntries(product);
  const title = product.product + ' Evidence Brief' + (internal ? ' · 내부용' : '');
  document.title = title;
  brief.setAttribute('aria-label', title);
  document.querySelector('#brief-title').textContent = title;
  page.innerHTML = `<p><a href="../#/p/${encodeURIComponent(product.id)}">마이링크 연동 AI ↗</a></p>
    <h1>${esc(product.product)}</h1><p>${esc(BRIEF_EVIDENCE[product.id]?.topline || BRIEF_REVIEW[product.id]?.scope || product.general.summary_line || product.general.task)}</p>
    <button type="button" id="open-brief">브리핑 열기</button>`;
  const official = sourceLink(product.technical.key_features_source?.url || product.general.vendor_url, '제조사 제품 자료');
  const detailedBrief = DETAILED_BRIEF[product.id];
  if (detailedBrief) {
    const link = brief.querySelector('#detailed-brief');
    link.href = internal ? detailedBrief.internal : detailedBrief.public;
    link.hidden = false;
  }
  const slides = buildSlides(product, studies, official, await BRIEF_VISUALS);
  stage.innerHTML = slides.map((slide, index) =>
    `<article class="slide ${slide.style}" aria-label="${index + 1} / ${slides.length} ${slide.title}" hidden>
      ${slide.body}<span class="page-number">${index + 1} / ${slides.length}</span></article>`).join('');
  tabs.innerHTML = slides.map((slide, index) =>
    `<button type="button" data-slide="${index}" aria-label="${index + 1}장 ${slide.title}">${slide.title}</button>`).join('');

  let current = 0;
  const previousButton = brief.querySelector('[data-action="prev"]');
  const nextButton = brief.querySelector('[data-action="next"]');
  function go(index) {
    current = Math.max(0, Math.min(index, slides.length - 1));
    const focused = document.activeElement;
    const atStart = current === 0;
    const atEnd = current === slides.length - 1;
    [...stage.children].forEach((slide, number) => { slide.hidden = number !== current; });
    [...tabs.children].forEach((tab, number) => tab.setAttribute('aria-current', String(number === current)));
    if (tabs.contains(focused) || (atStart && focused === previousButton) || (atEnd && focused === nextButton)) {
      tabs.children[current].focus({ preventScroll: true });
    }
    tabs.children[current].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    previousButton.disabled = atStart;
    nextButton.disabled = atEnd;
    viewport.scrollTop = 0;
  }
  const actions = {
    prev: () => go(current - 1),
    next: () => go(current + 1),
    close: () => brief.close(),
    print: () => window.print(),
    full: () => document.fullscreenElement ? document.exitFullscreen() : brief.requestFullscreen?.().catch(() => {})
  };
  brief.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset.action) actions[button.dataset.action]();
    if (button?.dataset.slide !== undefined) go(Number(button.dataset.slide));
  });
  brief.addEventListener('keydown', event => {
    if (event.target.closest('a,input,textarea')) return;
    const route = { ArrowLeft: actions.prev, ArrowRight: actions.next, PageUp: actions.prev,
      PageDown: actions.next, Home: () => go(0), End: () => go(slides.length - 1) };
    if (route[event.key]) {
      event.preventDefault();
      route[event.key]();
    }
  });
  brief.addEventListener('close', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    if (parent !== window) parent.postMessage('brief-close', location.origin);
    else document.querySelector('#open-brief').focus();
  });
  new ResizeObserver(() => {
    const scale = Math.min((viewport.clientWidth - 24) / 1280, (viewport.clientHeight - 16) / 720);
    stage.style.setProperty('--scale', Math.max(scale, 0.1));
  }).observe(viewport);
  function open() {
    go(0);
    brief.showModal();
  }
  document.querySelector('#open-brief').addEventListener('click', open);
  open();
}

fetch('../products.json')
  .then(response => {
    if (!response.ok) throw new Error('Products unavailable');
    return response.json();
  })
  .then(({ products }) => {
    const product = products.find(item => item.id === params.get('product'));
    if (!product) throw new Error('Product unavailable');
    mount(product);
  })
  .catch(() => {
    page.innerHTML = '<p>제품 근거를 불러오지 못했습니다.</p><a href="../#/">제품 목록으로 돌아가기</a>';
    if (parent !== window) {
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = '닫기';
      close.onclick = () => parent.postMessage('brief-close', location.origin);
      page.append(close);
    }
  });
