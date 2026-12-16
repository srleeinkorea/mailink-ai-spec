/* Internal knowledge transfer: product -> specification -> access -> evidence. */
function ktText(v){return esc(String(v??'확인 필요').replace(/\bAUC\b/g,'AUROC').replace(/\bSEN\b/g,'민감도').replace(/\bSPE\b/g,'특이도').replace(/\bPerformance\b/g,'성능'));}
function ktStatus(p,key){
 const r=p.regulatory;if(/비해당/.test(r.kr_status||''))return '의료기기 비해당';
 if(key==='MFDS')return (r.mfds_lookup?.length||/제[허인신]\s*\d/.test(r.mfds||''))?'보유':'미확인';
 const records=r.official_registry?.[key.toLowerCase()]?.records||[];
 if(key==='CE')return records.some(x=>x.product_match)?'보유':'미확인';
 if(records.some(x=>['same_name','version_specific','same_product'].includes(x.relation)))return '보유';
 return records.length?'별도 품목':'미확인';
}
function ktBadges(p){
 if(/비해당/.test(p.regulatory.kr_status||''))return '<span class="reg-badge">의료기기 비해당</span>';
 return ['MFDS','CE','FDA'].map(k=>{const s=ktStatus(p,k);return `<span class="reg-badge ${s==='보유'?'held':s==='별도 품목'?'separate':''}" title="${k==='CE'&&s==='미확인'?'해당 제품의 인증 범위 미확인. 제조사 인증서만으로 보유로 표시하지 않습니다.':k==='FDA'&&s==='보유'?'공식 DB의 제품명·버전 기준. 현재 연동 버전과의 동일 여부는 상세 근거를 확인하세요.':''}">${k} · ${s}</span>`}).join('');
}
/* 같은 지표의 자료가 둘 이상이고 값이 다르면 지표 아래에 범위를 표시한다. */
function ktTileRange(p,label){
 const key=(String(label).match(/^(AUROC|민감도|특이도)/)||[])[1],R=(p.evidence.range_data?.records||[]).filter(x=>x.metric===key);
 if(!key||!R.length)return '';
 const v=R.flatMap(x=>x.values),lo=Math.min(...v),hi=Math.max(...v),pct=key==='AUROC'?'':'%',n=new Set(R.map(x=>(x.url||x.source).split('#')[0])).size;
 return lo===hi?'':`<span class="m-range" title="확인된 자료 ${n}건의 최저~최고">범위 ${lo}~${hi}${pct}</span>`;
}
/* Overview용 짧은 처리 시간. 조건·출처는 상세 페이지의 원문을 따른다. */
function ktShortTime(v){
 let t=String(v||'').replace(/\([^)]*\)/g,' ').replace(/약|≈/g,' ').replace(/\s*[–~-]\s*/g,'~').replace(/초/g,' sec').replace(/분/g,' min');
 if(/이내/.test(t))t=t.replace(/이내/g,'').replace(/(\d)/,'≤$1');
 if(/슬라이스당/.test(t))t=t.replace(/슬라이스당/g,'')+'/slice';
 return t.replace(/\s*\/\s*/g,'/').replace(/<\s+/g,'<').replace(/\s+/g,' ').trim();
}
function ktMetrics(p){
 const m=M(p),f=p.technical.perf||{},tiles=f.tiles||[];
 if(!tiles.length)return '<p class="ius">공개 성능 수치 확인 필요</p>';
 const label=m.auroc_display;
 return `<div class="kt-metrics">${label?`<div><small>AUROC</small><b>${esc(label)}</b>${ktTileRange(p,'AUROC')}</div>`:''}${tiles.filter(x=>!label||!/^AUROC/.test(x.k)).map(x=>`<div><small>${ktText(x.k)}</small><b>${ktText(x.v)}</b><sup>${x.r||''}</sup>${/~/.test(x.v)?'':ktTileRange(p,x.k)}</div>`).join('')}</div>`;
}
function ktMetricBasis(p){const x=p.technical.perf?.refs?.[0];return x?`<p class="ius metric-basis"><b>지표 기준</b> ${ktText(x.t)} · ${ktText(x.src)}</p>`:'';}
function ktRanges(p){
 const data=p.evidence.range_data||{},R=data.records||[];
 if(!R.length)return `<p class="ius">자료별 범위: 확인 필요 · 출처와 평가 기준이 확인된 AI 단독 수치만 집계합니다.</p>`;
 const groups={};for(const x of R)(groups[x.metric]??=[]).push(x);
 return `<details class="kt-range"><summary>자료별 범위 · 확인된 대표자료 포함</summary><p class="ius">${ktText(data.note)} 대상·버전·질환이 다른 자료의 단순 최저·최고이며 제품 간 순위를 뜻하지 않습니다.</p>${Object.entries(groups).map(([k,L])=>{
  const vals=L.flatMap(x=>x.values),lo=Math.min(...vals),hi=Math.max(...vals),pct=k!=='AUROC'?'%':'',n=new Set(L.map(x=>(x.url||x.source).split('#')[0])).size;
  return `<div class="range-line"><b>${ktText(k)}</b><span>${lo}${pct}${hi!==lo?' ~ '+hi+pct:''}</span><span>${n}건${lo===hi?' · 단일 점추정치':''}</span></div><ul class="range-sources">${L.map(x=>`<li>${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${ktText(x.source)} ↗</a>`:ktText(x.source)} · ${x.values.map(v=>v+pct).join(' / ')} · ${ktText(x.target)}</li>`).join('')}</ul>`;
 }).join('')}</details>`;
}
function ktSorted(S){const rank={META:0,RCT:1,PRO:2,RET:3};return [...S].sort((a,b)=>(rank[a.design_type]??4)-(rank[b.design_type]??4)||Number(b.year||0)-Number(a.year||0)||String(a.title).localeCompare(String(b.title)));}
function ktPapers(p){return ktSorted((p.evidence.studies||[]).filter(s=>s.material_type==='paper'));}
function ktOther(p){return ktSorted((p.evidence.studies||[]).filter(s=>s.material_type!=='paper'));}
function ktSourceLabel(s){return ({paper:'동료심사 논문',conference_abstract:'학회 초록',clinical_report_summary:'제출 임상자료 공개 요약',regulatory:'허가·규제 자료',manufacturer_or_press:'제조사 자료·언론 보도',background:'간접·참고 연구',other:'기타 자료',unverified:'자료 성격 확인 필요'})[s.material_type]||'확인 필요';}
function ktDesign(s){return ({META:'메타분석·체계적 고찰',RCT:'RCT',PRO:'전향 연구',RET:'후향·검증 연구'})[s.design_type]||'연구 유형 확인 필요';}
function ktOriginal(s){
 if(s.hta&&s.csr)return `<button type="button" class="pdfb" data-pdf="${esc(s.hta.pdf)}#page=${s.hta.page}" data-pdft="${esc(s.title)} · 공개 평가 요약">공개 요약 원문</button>`;
 const u=s.doi?'https://doi.org/'+s.doi:s.url;
 return u?`<a href="${esc(u)}" target="_blank" rel="noopener">원문 ↗</a>`:'<span class="ius">원문 확인 필요</span>';
}
function ktPaperRow(s,p){
 CURP=p;const detail=study(s);
 return `<article class="paper-line" data-material="${esc(s.material_type)}"><span class="paper-year">${s.year||'연도 확인 필요'}</span><div class="paper-journal"><b>${ktText(s.venue||'출처 확인 필요')}</b><small>${ktSourceLabel(s)} · ${ktDesign(s)}</small></div><div class="paper-content"><b>${esc(s.title)}</b><span>대상: ${ktText(s.n||s.subj||'확인 필요')}</span><span>주요 결과: ${ktText(s.result||'확인 필요')}</span><details class="paper-detail"><summary>상세 · 한계점·이해관계</summary>${detail}</details></div><div class="paper-link">${ktOriginal(s)}</div></article>`;
}
function ktPaperList(p,other=false){
 const S=other?ktOther(p):ktPapers(p);if(!S.length)return `<p class="ius">${other?'등록된 기타 자료가 없습니다.':'동료심사 논문 확인 필요'}</p>`;
 return `<div class="paper-list">${S.slice(0,5).map(s=>ktPaperRow(s,p)).join('')}${S.length>5?`<details class="paper-all"><summary>전체 보기 · 나머지 ${S.length-5}건 (총 ${S.length}건)</summary>${S.slice(5).map(s=>ktPaperRow(s,p)).join('')}</details>`:''}</div>`;
}
function ktCore(p){
 const S=ktPapers(p),H=p.evidence.highlights||[],selected=[];
 for(const h of H){const s=S.find(s=>s.doi&&s.doi.toLowerCase()===h.doi?.toLowerCase());if(s&&!selected.includes(s))selected.push(s);if(selected.length===3)break;}
 for(const s of S){if(selected.length>=Math.min(3,S.length))break;if(!selected.includes(s)&&s.result)selected.push(s);}
 if(!selected.length)return '<p class="ius">직접 성능을 확인할 핵심 논문은 확인 필요입니다. 공개 임상자료와 기타 자료를 함께 확인하세요.</p>';
 return `<div class="core-evidence">${selected.map(s=>`<article><span class="ius">${ktDesign(s)} · ${s.year||'연도 확인 필요'} · ${esc(s.venue||'')}</span><h4>${esc(s.title)}</h4><p>대상: ${ktText(s.n||'확인 필요')}</p><p>${ktText(s.result||'확인 필요')}</p>${ktOriginal(s)}</article>`).join('')}</div>`;
}
function ktTraining(p){
 const t=p.technical,S=t.training_src||[];
 return S.length?S.map(x=>`<div class="training-item">${x.basis_label?`<b>${esc(x.basis_label)}</b><br>`:''}${ktText(x.v)}<div class="ius">${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.src)} ↗</a>`:esc(x.src||'출처 확인 필요')}${x.yr?' · '+esc(x.yr)+'년':''}${x.yb?' · '+esc(x.yb):''}</div></div>`).join(''):'확인 필요';
}
function ktSpec(p){
 const t=p.technical,r=p.regulatory,g=p.general,LM=t.limits||{};
 return kv([
 ['사용목적',r.intended_use||g.task],['대상',[g.disease,t.age,t.population].filter(has).join(' · '),0,LM.population],
 ['입력',[g.input_data,t.input_format].filter(has).join(' · ')||'확인 필요'],['입력 항목',inItems(t.input_items),1],
 ['출력',t.output||'확인 필요',0,LM.output],['처리 시간',t.processing_time||'확인 필요',0,LM.processing_time],
 ['알고리즘',algoV(p)||'확인 필요',1,LM.algorithm],['학습 데이터',ktTraining(p),1,LM.training],
 ['연동 사양',kv([['입력 형식',t.input_format||'확인 필요'],['출력 형식',t.output_format||'확인 필요'],['배포 방식',t.deployment||'확인 필요',0,LM.deployment],['연동 방식',t.integration||'확인 필요'],['분석 시작 조건',t.trigger||'확인 필요',0,LM.trigger],['연동 버전',p.evidence.current_version||'확인 필요'],['버전 참고',p.evidence.version_note]]),1]
 ])+ (t.output_items?`<details class="kt-fold"><summary>출력 항목 상세</summary>${outItems(t.output_items)}</details>`:'');
}
function ktClinicalDocs(p){
 const D=p.evidence.clinical_documents||[];
 if(!D.length&&/비해당/.test(p.regulatory.kr_status||''))return '<p class="ius">의료기기 비해당 제품의 건강관리 관련 연구입니다. 의료기기 허가 임상자료와 구분됩니다.</p>';
 return `<div class="clinical-docs" id="s-clinical"><h4>임상시험 결과·제출 임상자료</h4>${D.length?'<p class="ius">문서별 주요 결과와 공개 평가보고서의 해당 페이지입니다. 제출 임상시험 결과보고서 전체 원문과 구분됩니다.</p>':'<p class="ius">제품과 허가번호가 일치하는 공개 임상시험 결과보고서 원문·요약: 확인 필요</p>'}${D.map(x=>`<article class="clinical-document"><span class="ius">${esc(x.type)}</span><h5>${esc(x.title)}</h5><p>대상: ${ktText(x.target)}${x.design?' · '+ktText(x.design):''}</p><p><b>주요 결과</b> ${ktText(x.result)}</p><button class="pdfb" type="button" data-pdf="${esc(x.file)}#page=${x.page}" data-pdft="${esc(x.title)} · ${x.page}${x.end_page?'~'+x.end_page:''}쪽">결과 원문 ${x.page}${x.end_page?'~'+x.end_page:''}쪽 보기</button> <button class="pdfb" type="button" data-pdf="${esc(x.file)}" data-pdft="${esc(x.source)} 전체 공개 평가보고서">공개 평가보고서 전체 보기</button><div class="ius">출처: ${esc(x.source)} · ${esc(x.note||'제출보고서 전체 원문은 미확보입니다.')}</div></article>`).join('')}</div>`;
}
function ktAccess(p){
 const r=p.regulatory,b=r.reimb||{},g=b.gongpyo||{};
 return `<div class="kt-reg-badges">${ktBadges(p)}</div>${kv([['식약처 구분',r.kr_status],['식약처 등급·번호',r.mfds||'확인 필요'],['식약처 제출문서·공개자료',(/비해당/.test(r.kr_status||'')?'의료기기 비해당':mfdsDocuments(p))+(p.evidence.clinical_documents?.length?`<a href="#" data-jump="clinical">제출 임상자료 공개 요약 ${p.evidence.clinical_documents.length}건 · 주요 결과·원문 보기 →</a>`:''),1],['CE',regulatoryHtml(r,'ce')||'확인 필요',1],['FDA',regulatoryHtml(r,'fda')||'확인 필요',1]])}
 <h3>급여·사용 조건</h3>${kv([['급여 구분',b.type||'확인 필요'],['사용기간',b.period||(/해당 없음/.test(b.type||'')?'해당 없음':'확인 필요')],['가격',hiraPriceHtml(b.price)||'확인 필요',1]])}
 <details class="kt-fold"><summary>고시 전문·사용대상·평가보고서</summary>${kv([['고시번호',b.notice||r.hta_report?.notice||'확인 필요'],['고시 참고',b.note],...Object.entries(g).map(([k,v])=>[k,Array.isArray(v)?v.join('\n'):v])])}${r.hta_report?htaBtn(r.hta_report,p,'신의료기술평가보고서 전체 보기'):''}${b.pdf?`<button class="pdfb" type="button" data-pdf="${esc(b.pdf)}#page=${b.page||1}" data-pdft="${esc(p.product)} · 고시·평가결과">고시·평가결과 원문 보기</button>`:''}${b.url?` <a href="${esc(b.url)}" target="_blank" rel="noopener">공식 출처 ↗</a>`:''}${kv([['허가 확인 메모',[r.reg_note,r.fda_note].filter(has).join(' · ')],['기타 해외 등록',r.overseas||r.other],['출시 시기',p.market?.on_market_since]])}</details>`;
}
function ktEvidence(p){
 const f=p.technical.perf||{},m=M(p),refs=f.refs||[];
 return `<h3>핵심 근거</h3>${ktCore(p)}<div class="kt-performance"><h3>성능</h3>${ktMetrics(p)}${refs.map((x,i)=>`<p class="ius"><b>${i+1}. 지표 기준</b> ${ktText(x.t)} · ${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${ktText(x.src)} ↗</a>`:ktText(x.src)}</p>`).join('')}${f.table?`<details class="kt-fold"><summary>질환별·항목별 성능</summary><div class="tbl"><table><thead><tr>${f.table.head.map(x=>`<th>${ktText(x)}</th>`).join('')}</tr></thead><tbody>${f.table.rows.map(row=>`<tr>${row.map(x=>`<td>${ktText(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`:''}${f.none?`<p>${ktText(f.none)}</p>`:''}${f.note?`<p class="ius">${ktText(f.note)}</p>`:''}${f.more?.length?`<details class="kt-fold"><summary>추가 성능·연구별 결과</summary>${f.more.map(x=>`<p>${ktText(x.t)}<br><span class="ius">${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${ktText(x.src)} ↗</a>`:ktText(x.src)}</span></p>`).join('')}</details>`:''}${ktRanges(p)}</div>
 ${ktClinicalDocs(p)}<h3>전체 논문 <small>${ktPapers(p).length}건</small></h3><p class="ius">메타분석 → RCT → 전향 → 후향·검증 연구, 같은 유형 안에서는 최신순입니다.</p>${ktPaperList(p)}
 <details class="kt-fold other-materials"><summary>기타 자료 · ${ktOther(p).length}건</summary><p class="ius">학회 초록·허가 자료·제조사 자료·언론 보도·간접 연구를 논문과 구분합니다.</p>${ktPaperList(p,true)}</details>
 ${p.evidence.ctgov?.length?`<details class="kt-fold"><summary>등록 임상시험 · ${p.evidence.ctgov.length}건</summary>${ctBlock(p.evidence.ctgov)}</details>`:''}${p.evidence.notes?`<p class="ius">${ktText(p.evidence.notes)}</p>`:''}`;
}
function ktPending(p){
 const items=[...(p.verification_needed||[])],r=p.regulatory;
 if(!/비해당/.test(r.kr_status||'')){
  if(ktStatus(p,'CE')==='미확인')items.push('CE: 해당 제품·모델의 인증번호 및 인증 범위 확인 필요');
  if(ktStatus(p,'FDA')!=='보유')items.push(ktStatus(p,'FDA')==='별도 품목'?'FDA: 별도 품목의 자료만 확인됨. 현재 연동 제품·버전과의 동일성 확인 필요':'FDA: 해당 제품의 공식 등록번호·원문 확인 필요');
  if(r.reimb?.price?.status!=='verified')items.push('심평원 가격: 해당 제품·기술에 적용할 공개 가격 확인 필요');
 }
 return items.length?`<details class="kt-fold pending-items"><summary>확인 필요 · ${items.length}개 항목</summary><ul>${items.map(x=>`<li>${ktText(x)}</li>`).join('')}</ul></details>`:'';
}
function detail(p){
 CURP=p;const g=p.general,t=p.technical,e=p.evidence,l=lvOf(p),f=t.perf||{},tiles=f.tiles||[];
 const coreMetric=M(p).auroc_display?'AUROC '+M(p).auroc_display:tiles[0]?tiles[0].k+' '+tiles[0].v:'';
 const headline=l==='E'?`성능 근거 미확인 · 참고자료 ${ktOther(p).length}건`:(tiles.length?`${coreMetric} · ${(f.refs?.[0]?.t||'대상 확인 필요').split('(')[0]} · ${f.refs?.[0]?.src||'기준 확인 필요'}`:e.headline||'핵심 결과 확인 필요');
 const sections=[['tech','Spec',ktSpec(p)],['access','인증·급여',ktAccess(p)],['ev','근거',ktEvidence(p)],['src','출처',srcTable(srcList(p,e.studies||[]))+ktPending(p)]];
 app.innerHTML=`<div class="wrap kt-detail"><div class="crumb"><a href="#/">마이링크 연동 AI</a> / ${esc(p.product)}</div><section class="kt-intro" id="s-intro"><div class="dh"><div><span class="ius">${esc(p.category)}</span><h1>${esc(p.product)}</h1><div class="co">${vLink(p.vendor)}</div><p class="psl">${ktText(g.summary_line||g.task||'제품 설명 확인 필요')}</p><dl class="psum"><dt>입력</dt><dd>${ktText(g.input_data||'확인 필요')}</dd><dt>출력</dt><dd>${ktText(t.output||'확인 필요')}</dd></dl></div><aside class="evbox compact-evidence"><div class="t">${lvBadge(l)}<div>근거 수준 ${l}<small>${l==='E'?'성능 근거 미확인':LV[l]}</small></div></div><p>${ktText(headline)}</p></aside></div>${productGallery(p)||'<p>제품 화면 확인 필요</p>'}</section>
 <nav class="tabs" id="tabs"><a href="#" data-jump="intro">제품 소개</a>${sections.map(([k,title])=>`<a href="#" data-jump="${k}">${title}</a>`).join('')}</nav>${sections.map(([k,title,html])=>`<section class="ds" id="s-${k}"><h2>${title}</h2>${html}</section>`).join('')}<p><a href="#/">← 목록으로</a></p></div>`;
 const ss=[...document.querySelectorAll('.kt-intro,.kt-detail>.ds,.kt-detail .ds')],links=[...document.querySelectorAll('#tabs a')];
 const io=new IntersectionObserver(entries=>entries.forEach(x=>{if(x.isIntersecting)links.forEach(a=>a.classList.toggle('on','s-'+a.dataset.jump===x.target.id))}),{rootMargin:'-60px 0px -65% 0px'});ss.forEach(x=>io.observe(x));
}
function ktSpecPerf(p){
 const T=p.technical.perf?.tiles||[],pick=re=>T.filter(x=>re.test(x.k));
 const sub=x=>x.k.replace(/\s*민감도\s*/,'').replace(/[()]/g,'').trim();
 const sens=pick(/민감도/),spec=pick(/특이도/);
 // 위양성률은 원자료의 특이도에서만 계산: 100 - 특이도. 범위는 순서를 뒤집고 소수 자릿수는 유지.
 const fpr=v=>{const n=String(v).match(/\d+(?:\.\d+)?/g);if(!n)return null;const d=Math.max(...n.map(x=>(x.split('.')[1]||'').length));return n.map(x=>(100-Number(x)).toFixed(d)).reverse().join('~')+'%'};
 const none='<span class="spec-none">—<span class="sr">공개 수치 없음</span></span>';
 return {
  sens:sens.length?sens.map(x=>`<div><b>${ktText(x.v)}</b>${sub(x)?`<small>${ktText(sub(x))}</small>`:''}</div>`).join(''):none,
  fpr:spec.length&&fpr(spec[0].v)?`<b>${fpr(spec[0].v)}</b><small>특이도 ${ktText(spec[0].v)}</small>`:none,
  other:sens.length||spec.length?'':T.slice(0,2).map(x=>`${ktText(x.k)} ${ktText(x.v)}`).join(' · ')
 };
}
/* 출판사·학회가 직접 공개한 Journal Impact Factor만 기재한다. [값, 연도, 출처] */
const KT_JIF_RSNA='https://www.rsna.org/media/press/2026/2662',KT_JIF_ESR='https://journals.myesr.org/eur-radiol/news/impact-factor-2025/',KT_JIF_MDPI='https://www.mdpi.com/about/journals';
const KT_JIF={
 'Radiology':[17.6,2025,KT_JIF_RSNA],'Radiology: Artificial Intelligence':[20.1,2025,KT_JIF_RSNA],'Radiology: Cardiothoracic Imaging':[4.5,2025,KT_JIF_RSNA],
 'European Radiology':[6.0,2025,KT_JIF_ESR],'Insights into Imaging':[5.6,2025,KT_JIF_ESR],'European Radiology Experimental':[4.7,2025,'https://journals.myesr.org/eur-radiol-exp/news/impact-factor-2025/'],
 'Scientific Reports':[4.9,2025,'https://www.nature.com/srep/journal-impact'],'npj Digital Medicine':[18.0,2025,'https://www.nature.com/npjdigitalmed/journal-impact'],'Nature Communications':[15.7,2024,'https://www.nature.com/ncomms/journal-information'],
 'Korean Journal of Radiology':[6.1,2025,'https://www.kjronline.org/'],'American Journal of Roentgenology':[7.4,2025,'https://ajronline.org/journal/ajr'],'European Journal of Radiology':[3.9,2025,'https://www.sciencedirect.com/journal/european-journal-of-radiology'],
 'The Lancet Digital Health':[25.7,2025,'https://www.thelancet.com/journals/landig/home'],'JAMA Network Open':[11.7,2025,'https://jamanetwork.com/journals/jamanetworkopen/pages/for-authors'],'JAMA Oncology':[23.9,2025,'https://www.wolterskluwer.com/ja-jp/solutions/ovid/jama-oncology-13521'],
 'Journal of the American College of Radiology':[5.3,2025,'https://www.acr.org/News-and-Publications/2026/jacr-impact-factor-increase'],'JMIR Medical Informatics':[5.0,2025,'https://blog.jmir.org/jmir-publications-reports-its-2025-journal-impact-factors-and-rankings'],
 'Diagnostics':[3.8,2025,KT_JIF_MDPI],'Cancers':[4.8,2025,KT_JIF_MDPI],'Journal of Clinical Medicine':[3.3,2025,KT_JIF_MDPI],'Sensors':[4.0,2025,KT_JIF_MDPI]
};
function ktJif(s){
 const x=KT_JIF[String(s.venue||'').replace(/\s+20\d\d$/,'')];
 return x?`<a class="jif" href="${x[2]}" target="_blank" rel="noopener" title="${x[1]}년 Journal Impact Factor · 출처 열기">IF ${x[0].toFixed(1)}${x[1]===2025?'':` (${x[1]})`}</a>`:'<span class="jif none">IF 미확인</span>';
}
/* 저널명에 마우스를 올리거나 누르면 뜨는 저널 정보. 자체 점수를 만들지 않고 외부 지표만 나열한다. */
function ktJournal(s){
 const v=String(s.venue||'확인 필요'),key=v.replace(/\s+20\d\d$/,''),I=window.KT_JOURNALS?.items||{},x=I[key]||I[key==='PLoS ONE'?'PLOS ONE':''],f=KT_JIF[key],L=[];
 if(x){
  const H=[...new Map(Object.values(I).map(j=>[j.p+j.h,j.h])).values()];
  if(x.p)L.push('발행: '+x.p);
  L.push('인용 영향력: '+(f?`IF ${f[0].toFixed(1)} (${f[1]})`:'IF 미확인'));
  L.push(`장기 영향력: h-index ${x.h} · 이 표의 저널 ${H.length}종 중 ${H.filter(h=>h>x.h).length+1}위`);
  L.push('전문가 등급: '+(x.jufo?`JUFO ${x.jufo}/3 (${['','기본','선도','최상위'][x.jufo]})`:'JUFO 1~3등급에서 확인 안 됨'));
  L.push('MEDLINE 색인: '+(x.med?'등재':'확인 안 됨'));
  if(x.doaj)L.push('오픈액세스 목록(DOAJ): 등재');
  L.push(`저널 단위 정보이며 개별 논문의 질과는 다릅니다. ${window.KT_JOURNALS.date} 조회`);
 }else if(/^(RSNA|ECR|KATRDIC)\b|Proceedings|Workshop|학회\)/.test(v))L.push('학회 발표·논문집입니다. IF·JUFO·MEDLINE 같은 학술지 지표를 적용하지 않습니다.');
 else L.push('공개 지표를 확인하지 못했습니다.');
 return `<span class="gl jn" tabindex="0" data-tip-t="${esc(v)}" data-tip="${esc(L.join('\n'))}">${ktText(v)}</span>`;
}
/* 연구 설계 문구와 제목에 적힌 내용만 판정한다. 적혀 있지 않으면 미기재(–). */
function ktAppraise(s){
 const t=[s.design,s.title].filter(Boolean).join(' ');
 const multi=/다기관|multi-?\s?(cent(er|re)|site)|([2-9]|\d{2,})\s*개\s*(기관|병원|건진센터)|\d개·[^ ]+ \d개 병원/i.test(t)?'o':/단일\s*기관|single[- ]?cent(er|re)/i.test(t)?'x':'u';
 const ext=/외부\s*(검증|평가|데이터|기관|\()|external (validation|evaluation)/i.test(t)?'o':/내부\s*검증/.test(t)?'x':'u';
 const m=(k,v)=>`<span class="ap ${v}">${{o:'○',x:'×',u:'–'}[v]} ${k}<i class="sr">${{o:' 해당',x:' 해당 없음',u:' 미기재'}[v]}</i></span>`;
 return `<b>${ktDesign(s)}</b>${m('다기관',multi)}${m('외부 검증',ext)}`;
}
function ktTitleLink(s){const u=s.doi?'https://doi.org/'+s.doi:s.url;return u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(s.title)} ↗</a>`:`${esc(s.title)} <small>원문 확인 필요</small>`;}
function ktLimits(s){
 return [s.expert?ktText(s.expert):'',s.coi?`<span class="coi"><b>이해관계</b> ${ktText(s.coi)}</span>`:''].filter(Boolean).join('')||'<span class="spec-none">—</span>';
}
function ktSpecMore(b){
 const g=b.closest('tbody'),open=b.getAttribute('aria-expanded')!=='true';
 g.querySelectorAll('tr[data-extra]').forEach(x=>x.hidden=!open);b.setAttribute('aria-expanded',String(open));
 b.textContent=open?'접기':`나머지 ${b.dataset.n}건 더 보기`;if(!open)g.scrollIntoView({block:'start'});
}
/* 논문 1편 = 1행. 제품 정보는 왼쪽 칸 하나로 병합한다. */
function ktSpecGroup(p){
 const MAX=10,S=ktPapers(p),o=ktOther(p).length,f=ktSpecPerf(p),r=p.technical.perf?.refs?.[0],more=S.length-MAX;
 const row=(k,v)=>`<div><dt>${k}</dt><dd>${v||'<span class="spec-none">확인 필요</span>'}</dd></div>`,txt=v=>v?ktText(v):'';
 const src=r?.url?` <a href="${esc(r.url)}" target="_blank" rel="noopener" title="${ktText(r.t)} · ${ktText(r.src)}">출처 ↗</a>`:'';
 const info=`<th scope="rowgroup" class="c-prod" rowspan="${Math.max(S.length,1)+(more>0?1:0)}"><div class="prod"><a class="prod-n" href="#/p/${esc(p.id)}">${esc(p.product)}</a><dl>${row('회사',vLink(p.vendor))}${row('입력',txt(p.general.input_data))}${row('대상',txt(p.technical.population))}${row('출력',txt(p.technical.output))}${row('민감도',f.sens)}${row('위양성률',f.fpr)}${f.other?row('기타 지표',f.other):''}${src?row('수치',src):''}${row('논문',S.length+'건')}</dl></div></th>`;
 if(!S.length)return `<tbody><tr>${info}<td colspan="7" class="spec-none">등록된 논문 없음${o?` · <a href="#/p/${esc(p.id)}">기타 자료 ${o}건 보기</a>`:''}</td></tr></tbody>`;
 return `<tbody>${S.map((s,i)=>`<tr${i>=MAX?' data-extra hidden':''}>${i?'':info}<td class="p-ti">${ktTitleLink(s)}</td><td>${ktJournal(s)}${ktJif(s)}</td><td class="p-yr">${s.year||'—'}</td><td class="p-ap">${ktAppraise(s)}</td><td>${ktText(s.n||s.subj||'확인 필요')}</td><td>${ktText(s.result||'확인 필요')}</td><td class="p-li">${ktLimits(s)}</td></tr>`).join('')}${more>0?`<tr class="spec-more"><td colspan="7"><button type="button" aria-expanded="false" data-n="${more}" onclick="ktSpecMore(this)">나머지 ${more}건 더 보기</button></td></tr>`:''}</tbody>`;
}
function resView(L){
 return `<div class="vertical-spec"><p class="ius spec-note">위양성률은 공개된 특이도로 계산한 값입니다(100 − 특이도). 제품마다 평가 대상과 기준이 달라 수치로 제품 간 우열을 비교할 수 없습니다.<br>평가: ○ 해당 · × 해당 없음 · – 미기재(연구 설계 문구와 제목 기준). IF는 출판사·학회가 공개한 2025년 값이며 연도가 다르면 표시했습니다. 저널 단위 지표로, 개별 논문의 질을 뜻하지 않습니다. 저널명에 마우스를 올리면 발행처, h-index, 전문가 등급(JUFO), MEDLINE 색인 여부가 나옵니다.</p><div class="spec-wrap"><table class="spec-table"><thead><tr>${[['제품','c-prod'],['논문명','p-ti'],['저널 · IF','p-jo'],['연도','p-yr'],['평가','p-ap'],['대상','p-n'],['주요 결과','p-re'],['한계점','p-li']].map(([t,c])=>`<th scope="col" class="${c}">${t}</th>`).join('')}</tr></thead>${L.map(ktSpecGroup).join('')}</table></div></div>`;
}
