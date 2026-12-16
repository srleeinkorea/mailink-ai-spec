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
function ktMetrics(p){
 const m=M(p),f=p.technical.perf||{},tiles=f.tiles||[];
 if(!tiles.length)return '<p class="ius">공개 성능 수치 확인 필요</p>';
 const label=m.auroc_display;
 return `<div class="kt-metrics">${label?`<div><small>AUROC</small><b>${esc(label)}</b></div>`:''}${tiles.filter(x=>!label||!/^AUROC/.test(x.k)).map(x=>`<div><small>${ktText(x.k)}</small><b>${ktText(x.v)}</b><sup>${x.r||''}</sup></div>`).join('')}</div>`;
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
 CURP=p;const detail=study(s).replace("<h3>","<h4>").replace("</h3>","</h4>");
 return `<article class="paper-line" data-material="${esc(s.material_type)}" data-study-id="${esc(s.knowledge_ids?.study_id||'')}" data-source-id="${esc(s.knowledge_ids?.source_id||'')}"><span class="paper-year">${s.year||'연도 확인 필요'}</span><div class="paper-journal"><b>${ktText(s.venue||'출처 확인 필요')}</b><small>${ktSourceLabel(s)} · ${ktDesign(s)}</small></div><div class="paper-content"><b>${esc(s.title)}</b><span>대상: ${ktText(s.n||s.subj||'확인 필요')}</span><span>주요 결과: ${ktText(s.result||'확인 필요')}</span><details class="paper-detail"><summary>상세 · 한계점·이해관계</summary>${detail}</details></div><div class="paper-link">${ktOriginal(s)}</div></article>`;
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
 ])+ (t.output_items?`<details class="kt-fold"><summary>출력 항목 상세</summary>${outItems(t.output_items).replaceAll("<h4","<h3").replaceAll("</h4>","</h3>")}</details>`:'');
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
 return `<h3>핵심 근거</h3>${ktCore(p)}<div class="kt-performance"><h3>성능</h3>${ktMetrics(p)}${f.table?`<details class="kt-fold"><summary>질환별·항목별 성능</summary><div class="tbl"><table><thead><tr>${f.table.head.map(x=>`<th>${ktText(x)}</th>`).join('')}</tr></thead><tbody>${f.table.rows.map(row=>`<tr>${row.map(x=>`<td>${ktText(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`:''}${f.none?`<p>${ktText(f.none)}</p>`:''}${f.note?`<p class="ius">${ktText(f.note)}</p>`:''}${f.more?.length?`<details class="kt-fold"><summary>추가 성능·연구별 결과</summary>${f.more.map(x=>`<p>${ktText(x.t)}<br><span class="ius">${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${ktText(x.src)} ↗</a>`:ktText(x.src)}</span></p>`).join('')}</details>`:''}${ktRanges(p)}</div>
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
function renderProductDetail(p){
 CURP=p;const g=p.general,t=p.technical,e=p.evidence,l=lvOf(p),f=t.perf||{},tiles=f.tiles||[];
 const coreMetric=M(p).auroc_display?'AUROC '+M(p).auroc_display:tiles[0]?tiles[0].k+' '+tiles[0].v:'';
 const headline=l==='E'?`성능 근거 미확인 · 참고자료 ${ktOther(p).length}건`:(tiles.length?`${coreMetric} · ${(f.refs?.[0]?.t||'대상 확인 필요').split('(')[0]} · ${f.refs?.[0]?.src||'기준 확인 필요'}`:e.headline||'핵심 결과 확인 필요');
 const sections=[['tech','Spec',ktSpec(p)],['access','인증·급여',ktAccess(p)],['ev','근거',ktEvidence(p)],['src','출처',srcTable(srcList(p,e.studies||[]))+ktPending(p)]];
 app.innerHTML=`<div class="wrap kt-detail"><div class="crumb"><a href="#/">마이링크 연동 AI</a> / ${esc(p.product)}</div><section class="kt-intro" id="s-intro"><div class="dh"><div><span class="ius">${esc(p.category)}</span><h1>${esc(p.product)}</h1><div class="co">${vLink(p.vendor)}</div><p class="psl">${ktText(g.summary_line||g.task||'제품 설명 확인 필요')}</p><dl class="psum"><dt>입력</dt><dd>${ktText(g.input_data||'확인 필요')}</dd><dt>출력</dt><dd>${ktText(t.output||'확인 필요')}</dd></dl></div><aside class="evbox compact-evidence">${evidenceBadge(p)}<p>${ktText(headline)}</p></aside></div>${productGallery(p)||'<p>제품 화면 확인 필요</p>'}</section>
 <nav class="tabs" id="tabs"><a href="#" data-jump="intro">제품 소개</a>${sections.map(([k,title])=>`<a href="#" data-jump="${k}">${title}</a>`).join('')}</nav>${sections.map(([k,title,html])=>`<section class="ds" id="s-${k}"><h2>${title}</h2>${html}</section>`).join('')}<p><a href="#/">← 목록으로</a></p></div>`;
 const ss=[...document.querySelectorAll('.kt-intro,.kt-detail>.ds,.kt-detail .ds')],links=[...document.querySelectorAll('#tabs a')];
 const io=new IntersectionObserver(entries=>entries.forEach(x=>{if(x.isIntersecting)links.forEach(a=>a.classList.toggle('on','s-'+a.dataset.jump===x.target.id))}),{rootMargin:'-60px 0px -65% 0px'});ss.forEach(x=>io.observe(x));
}
function resView(L){
 return `<div class="vertical-spec"><p class="ius">제품 이해 → 사양 → 관련 논문 순서입니다. 상세 정보와 인증·급여는 제품명을 선택해 확인하세요.</p>${L.map(p=>`<article class="spec-product"><header><label class="meta-text"><input type="checkbox" data-pick="${p.id}"${st.pick.includes(p.id)?' checked':''} aria-label="${esc(p.product)} 비교 선택"> 비교</label><h2><a href="#/p/${p.id}">${esc(p.product)}</a></h2><span>${vLink(p.vendor)}</span></header><p>${ktText(p.general.summary_line||p.general.task)}</p><div class="kt-reg-badges">${ktBadges(p)}</div>${kv([['입력',p.general.input_data],['대상',p.technical.population||'확인 필요'],['출력',p.technical.output],['처리 시간',p.technical.processing_time||'확인 필요'],['연동',p.technical.integration||p.technical.deployment||'확인 필요']])}<h3>관련 논문 · ${ktPapers(p).length}건</h3>${ktPaperList(p)}${ktOther(p).length?`<details class="kt-fold"><summary>기타 자료 · ${ktOther(p).length}건</summary>${ktPaperList(p,true)}</details>`:''}<a href="#/p/${p.id}">제품 상세·전체 근거 보기 ↗</a></article>`).join('')}</div>`;
}
