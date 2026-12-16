/* Static-page application components. No medical values are authored here. */
function knowledgeState(){return window.KT_GRAPH||{products:{},metrics:{},sources:{}};}
function evidenceBadge(p){const l=lvOf(p);return `<span class="evidence-level ${l}"><span class="letter" aria-hidden="true">${l}</span><span>근거 ${l} · ${esc(LV[l])}</span></span>`;}
function formatMeasurement(m){
 if(m.value===null||m.value===undefined)return m.reported_value||'확인 필요';
 const raw=String(m.reported_value||''),digits=(raw.match(/\.(\d+)/)||[])[1]?.length||0;
 return new Intl.NumberFormat('ko-KR',{minimumFractionDigits:Math.min(digits,6),maximumFractionDigits:Math.min(Math.max(digits,0),6)}).format(m.value)+(m.unit==='percent'?'%':'');
}
function sourceLink(id,label,locator){const s=knowledgeState().sources[id];return s?.url?`<a class="source-link" data-source-id="${esc(id)}" href="${esc(locator||s.url)}" target="_blank" rel="noopener">${esc(label||s.label)} ↗</a>`:`<span class="meta-text">${esc(label||s?.label||'출처')} · 원문 확인 필요</span>`;}
function srcTable(L){const sources=Object.values(knowledgeState().sources);return `<ul class="source-list">${L.map(x=>{const s=x.url&&sources.find(s=>s.url?.split('#')[0]===x.url.split('#')[0]);return `<li><span class="meta-text">${esc(x.kind)}</span><div>${s?sourceLink(s.id,x.label,x.url):x.url?`<a class="source-link" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)} ↗</a>`:esc(x.label)}<p class="meta-text">${esc(x.used)}</p></div></li>`}).join('')}</ul>`;}
function ktMetrics(p){
 const g=knowledgeState(),ids=g.products[String(p.id)]?.metric_ids||[];
 if(!ids.length)return '<p class="meta-text">공개 성능 수치 확인 필요</p>';
 return `<dl class="metric-list">${ids.map(id=>{const m=g.metrics[id];return `<div class="metric-row" data-metric-id="${esc(id)}"><dt><span class="metric-name">${ktText(m.name)}</span><b class="metric-value">${esc(formatMeasurement(m))}</b></dt><dd class="metric-context"><p><b>대상·연구 조건</b> ${ktText(m.sample)}</p><p><b>연구 버전</b> ${ktText(m.product_version)}</p><p><b>연동 버전</b> ${ktText(m.integrated_version)}</p>${sourceLink(m.source_id,null,m.source_locator)}${m.status==='needs_review'?`<p class="notice-warning">${esc(m.uncertainty)}</p>`:''}</dd></div>`}).join('')}</dl>`;
}
function facetDefs(){return [
 ['cat','분야',p=>p.category],['mod','검사 종류',p=>modGroup(p)],['vendor','제조사',p=>p.vendor],['lv','근거 수준',p=>lvOf(p)],['reg','공식 허가·인증 보유',p=>regs(p)]
 ];}
function readURLState(){
 const u=new URL(location.href),q=u.searchParams;
 st.q=q.get('q')||'';st.view=q.get('view')==='spec'||location.hash==='#/spec'?'res':'card';
 const sort=q.get('sort')||'name';st.sort=[['name','lv','vendor','cat','n','auc'].includes(sort)?sort:'name',q.get('dir')==='desc'?-1:1];
 for(const [key] of facetDefs())st.f[key]=q.getAll(key).flatMap(x=>x.split('|')).filter(Boolean);
 st.pick=(q.get('compare')||'').split(',').filter(id=>P.some(p=>p.id===id)).slice(0,4);
}
function stateQuery(){const q=new URLSearchParams();if(st.q)q.set('q',st.q);if(st.view==='res')q.set('view','spec');if(st.sort[0]!=='name')q.set('sort',st.sort[0]);if(st.sort[1]===-1)q.set('dir','desc');for(const [key] of facetDefs())if(st.f[key]?.length)q.set(key,st.f[key].join('|'));if(st.pick.length)q.set('compare',st.pick.join(','));return q;}
function syncURLState(){const u=new URL(location.href);for(const key of ['q','view','sort','dir','cat','mod','vendor','lv','reg','compare'])u.searchParams.delete(key);for(const [key,value] of stateQuery())u.searchParams.set(key,value);if(u.hash==='#/spec')u.hash='#/';history.replaceState(history.state,'',u);}
function rememberListPosition(){try{sessionStorage.setItem('mailink-scroll:'+stateQuery().toString(),String(scrollY));}catch{}}
function restoreListPosition(){let y=0;try{y=Number(sessionStorage.getItem('mailink-scroll:'+stateQuery().toString())||0);}catch{}requestAnimationFrame(()=>scrollTo(0,y));}
function filtered(){
 const q=st.q.normalize('NFKC').trim().toLocaleLowerCase();
 return P.filter(p=>(!q||[p.product,p.vendor,p.category,p.general.summary_line,p.general.input_data,p.general.disease,p.general.task].join(' ').normalize('NFKC').toLocaleLowerCase().includes(q))&&facetDefs().every(([key,,fn])=>!st.f[key]?.length||[].concat(fn(p)).some(v=>st.f[key].includes(v))));
}
function facetHTML(scope){return facetDefs().map(([key,label,fn])=>{
 const opts=[...new Set(P.flatMap(p=>[].concat(fn(p))))].filter(Boolean).sort((a,b)=>String(a).localeCompare(String(b),'ko'));
 return `<fieldset class="facet-group"><legend>${label}</legend>${opts.map((value,i)=>`<label class="facet-choice" for="${scope}-${key}-${i}"><input id="${scope}-${key}-${i}" type="checkbox" data-f="${key}" value="${esc(value)}"${st.f[key]?.includes(value)?' checked':''}><span>${key==='lv'?esc(value+' · '+LV[value]):esc(value)}</span><em>${P.filter(p=>[].concat(fn(p)).includes(value)).length}</em></label>`).join('')}</fieldset>`;
}).join('');}
function createFilterDialog(){let d=document.getElementById('filterDialog');if(!d){d=document.createElement('dialog');d.id='filterDialog';d.className='ds-dialog filter-dialog';d.setAttribute('aria-labelledby','filterTitle');d.innerHTML='<div class="dialog-head"><h2 id="filterTitle">제품 필터</h2><button type="button" data-filter-close>닫기</button></div><div class="dialog-body" id="mobileFilters"></div><div class="dialog-actions"><button class="secondary-button" type="button" data-clr="1">초기화</button><button class="primary-button" type="button" data-filter-close>적용 결과 보기</button></div>';document.body.append(d);}d.querySelector('#mobileFilters').innerHTML=facetHTML('mobile');return d;}
function thumbnail(p){
 const images=p.image?.gallery||[p.image].filter(Boolean);
 const image=images.find(x=>x.file?.startsWith('viewer/'))||images.find(x=>/viewer|client/i.test(x.capture_type||''))||images[0];
 return image?.file?`<a class="product-thumbnail" href="#/p/${p.id}" tabindex="-1" aria-hidden="true"><img src="img/${esc(image.file)}" alt="${esc(p.product)} 제품 화면" loading="lazy" width="160" height="100"></a>`:`<div class="product-thumbnail empty">제품 화면 확인 필요</div>`;
}
function productRow(p){return `<article class="product-row" data-product-id="${p.id}"><label class="compare-pick"><input type="checkbox" data-pick="${p.id}"${st.pick.includes(p.id)?' checked':''} aria-label="${esc(p.product)} 비교 선택"></label>${thumbnail(p)}<div class="product-copy"><h2><a href="#/p/${p.id}">${esc(p.product)}</a></h2><div class="product-vendor">${vLink(p.vendor)}</div><p class="product-purpose">${ktText(p.general.summary_line||p.general.task)}</p>${p.id==='536'?'<p class="notice-warning">Risser 기능의 현재 연동·허가 범위 확인 필요</p>':''}<div class="product-meta"><span>${esc(modGroup(p))}</span>${evidenceBadge(p)}</div><div class="product-meta">${ktBadges(p)}</div></div></article>`;}
function sortedProducts(L){const [key,dir]=st.sort;return [...L].sort((a,b)=>{
 let x,y;if(key==='lv'){x=lvOf(a);y=lvOf(b);}else if(key==='n'){x=ktPapers(a).length;y=ktPapers(b).length;}else if(key==='auc'){x=M(a).auroc;y=M(b).auroc;if(x==null||y==null)return Number(x==null)-Number(y==null);}else{x=key==='vendor'?a.vendor:key==='cat'?a.category:a.product;y=key==='vendor'?b.vendor:key==='cat'?b.category:b.product;}
 return (typeof x==='number'?x-y:String(x).localeCompare(String(y),'ko'))*dir||a.product.localeCompare(b.product,'ko');
});}
function rows(){
 const container=document.getElementById('rows');if(!container)return;
 const L=sortedProducts(filtered());container.setAttribute('aria-busy','true');
 container.className='product-results';container.innerHTML=L.length?(st.view==='res'?resView(L):L.map(productRow).join('')):'<div class="empty-state"><h2>검색 결과가 없습니다</h2><p>다른 검색어를 입력하거나 필터를 초기화하세요.</p><button type="button" class="secondary-button" data-reset-search>검색·필터 초기화</button></div>';
 container.setAttribute('aria-busy','false');document.getElementById('cnt').textContent=L.length+'개 제품';
 document.querySelectorAll('#vt [data-view]').forEach(b=>{const selected=b.dataset.view===(st.view||'card');b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});
 const selected=facetDefs().reduce((n,[key])=>n+(st.f[key]?.length||0),0);const trigger=document.getElementById('filterTrigger');if(trigger)trigger.textContent='필터'+(selected?' · '+selected:'');
 document.querySelectorAll('[data-f]').forEach(x=>x.checked=st.f[x.dataset.f]?.includes(x.value)||false);
 syncURLState();stripDecorativeEmoji();bar();
}
function list(){
 app.innerHTML=`<div class="wrap"><section class="page-intro"><h1>의료 AI 제품·근거</h1><p>제품의 용도, 허가 상태, 임상 근거를 확인하는 내부 Knowledge Transfer 자료입니다.</p><time datetime="2026-12-16">조사 기준일 2026-12-16</time></section><div class="workspace-toolbar"><div class="search-field"><label for="q">제품·제조사·질환 검색</label><input id="q" type="search" placeholder="제품명, 제조사, 검사 종류 또는 질환" value="${esc(st.q)}" autocomplete="off"></div><div class="toolbar-actions"><button class="mobile-only" id="filterTrigger" type="button" aria-haspopup="dialog" aria-controls="filterDialog">필터</button><button class="secondary-button" type="button" data-reset-search>초기화</button></div></div><div class="main-shell"><aside class="filter-sidebar" aria-label="제품 필터">${facetHTML('desktop')}</aside><section aria-label="제품 목록"><div class="results-head"><div class="view-tabs" id="vt" role="tablist" aria-label="제품 목록 보기"><button role="tab" id="overviewTab" data-view="card" aria-controls="rows" aria-selected="${st.view!=='res'}">Overview</button><button role="tab" id="specTab" data-view="res" aria-controls="rows" aria-selected="${st.view==='res'}">Spec</button></div><label class="sort-field" for="fsort">정렬 <select id="fsort">${[['name','제품명'],['lv','근거 수준'],['vendor','제조사'],['cat','분야'],['n','논문 수'],['auc','대표 AUROC · 조건 확인']].map(([v,label])=>`<option value="${v}"${st.sort[0]===v?' selected':''}>${label}</option>`).join('')}</select></label></div><p class="comparison-note">제품별 연구 대상·버전·조건이 달라 성능 수치를 직접 비교할 수 없습니다. 좌우 AUROC처럼 단일 대표값이 없는 제품은 수치 정렬에서 제외합니다.</p><p class="results-count" id="cnt" role="status" aria-live="polite"></p><div id="rows" role="tabpanel" tabindex="0"></div></section></div></div>`;
 document.getElementById('q').addEventListener('input',e=>{st.q=e.target.value;rows();});document.getElementById('fsort').addEventListener('change',e=>{const key=e.target.value;st.sort=[key,['n','auc'].includes(key)?-1:1];rows();});rows();restoreListPosition();
}
function detail(p){renderProductDetail(p);const box=document.querySelector('.compact-evidence');if(box&&knowledgeState().products[p.id]?.metric_ids.length)box.insertAdjacentHTML('beforeend','<p class="meta-text">연구 결과의 기준입니다. 현재 연동 버전과의 동일성은 별도 확인이 필요합니다.</p>');if(p.id==='536'&&/Risser/.test(p.general.summary_line||'')){const note='<p class="notice-warning">확인 필요: Risser 관련 설명이 현재 연동된 Pine-DXC 허가·모듈 범위에 포함되는지 원문 대조가 필요합니다.</p>';document.querySelector('.kt-intro .psl')?.insertAdjacentHTML('afterend',note);}stripDecorativeEmoji();}
function ktAccess(p){
 const r=p.regulatory,b=r.reimb||{},unknown='<span class="meta-text">확인 필요</span>';
 if(/비해당/.test(r.kr_status||''))return '<p>의료기기 비해당</p><p class="meta-text">허가된 의료기기의 진단 성능과 구분하여 관련 연구·출처를 확인하세요.</p>';
 const docs=r.mfds_documents?.documents||[],clinical=p.evidence.clinical_documents||[];
 const price=b.price?.status==='verified'?`<b>비급여 상한 ${Number(b.price.ceiling_krw).toLocaleString('ko-KR')}원</b>`:unknown;
 return `<div class="kt-reg-badges">${ktBadges(p)}</div>${kv([['식약처 등급·번호',r.mfds?esc(r.mfds):unknown,1]])}${mfdsLink(p)}
 <details class="kt-fold"><summary>식약처 공개 문서 · ${docs.length}건${docs.length?'':' / 원문 확인 필요'}</summary>${mfdsDocuments(p)}</details>
 ${clinical.length?`<p><a href="#" data-jump="clinical">임상자료 공개 요약 ${clinical.length}건 · 주요 결과와 원문 보기 →</a></p>`:''}
 ${['ce','fda'].map(k=>`<details class="kt-fold"><summary>${k.toUpperCase()} · ${ktStatus(p,k.toUpperCase())} / 번호·범위·공식 원문</summary>${regulatoryHtml(r,k)||unknown}</details>`).join('')}
 <h3>급여·사용 조건</h3>${kv([['급여 구분',b.type?esc(b.type):unknown,1],['사용기간',b.period?esc(b.period):unknown,1],['가격',price,1]])}
 ${b.price?`<details class="kt-fold"><summary>가격 기준·신고 예시·심평원 출처</summary>${hiraPriceHtml(b.price)}</details>`:''}
 <details class="kt-fold"><summary>고시 전문·사용대상·평가보고서</summary>${kv([['고시번호',b.notice||r.hta_report?.notice||'확인 필요'],['고시 참고',b.note],...Object.entries(b.gongpyo||{}).map(([k,v])=>[k,Array.isArray(v)?v.join('\n'):v])])}${r.hta_report?htaBtn(r.hta_report,p,'신의료기술평가보고서 전체 보기'):''}${b.pdf?`<button class="pdfb" type="button" data-pdf="${esc(b.pdf)}#page=${b.page||1}" data-pdft="${esc(p.product)} · 고시·평가결과" data-pdfs="한국보건의료연구원">고시·평가결과 원문 보기</button>`:''}${b.url?` <a href="${esc(b.url)}" target="_blank" rel="noopener">공식 출처 ↗</a>`:''}${kv([['허가 확인 메모',[r.reg_note,r.fda_note].filter(has).join(' · ')],['기타 해외 등록',r.overseas||r.other]])}</details>`;
}
function compare(){
 const L=st.pick.map(id=>P.find(p=>p.id===id)).filter(Boolean);
 app.innerHTML=`<div class="wrap"><section class="page-intro"><h1>제품 비교</h1><p>${L.length}개 제품의 용도·사양·허가·근거를 같은 순서로 확인합니다.</p></section><p class="comparison-note">연구 대상·질환·버전·판정 기준이 서로 달라 성능 수치를 직접 순위로 비교할 수 없습니다. 출처와 연구 조건을 먼저 확인하세요.</p>${L.length<2?'<p class="empty-state">목록에서 제품을 2개 이상 선택하세요. 최대 4개까지 비교할 수 있습니다.</p>':`<div class="compare-grid">${L.map(p=>`<article class="compare-column"><h2><a href="#/p/${p.id}">${esc(p.product)}</a></h2><p class="meta-text">${esc(p.vendor)}</p>${evidenceBadge(p)}<p>${ktText(p.general.summary_line||p.general.task)}</p>${kv([['입력',p.general.input_data],['대상',p.technical.population],['출력',p.technical.output],['처리 시간',p.technical.processing_time],['연동',p.technical.integration||p.technical.deployment]])}<div class="kt-reg-badges">${ktBadges(p)}</div><h3>연구별 성능</h3>${ktMetrics(p)}</article>`).join('')}</div>`}<p><a href="#/">목록으로 돌아가기</a></p></div>`;syncURLState();stripDecorativeEmoji();
}
function stripDecorativeEmoji(){
 document.querySelectorAll('button,summary,.pdfb,.logo').forEach(el=>{const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=walker.nextNode())){const original=n.nodeValue,replaced=original.replace(/\p{Extended_Pictographic}\uFE0F?/gu,'');if(replaced!==original)n.nodeValue=replaced.trimStart();}});
}
function openSourceDocument(trigger){
 const old=document.getElementById('mfdsM');if(old?.open)old.close();let d=document.getElementById('sourceDialog');
 if(!d){d=document.createElement('dialog');d.id='sourceDialog';d.className='ds-dialog source-dialog';d.setAttribute('aria-labelledby','sourceTitle');d.innerHTML='<div class="dialog-head"><h2 id="sourceTitle">원문 보기</h2><button type="button" data-source-close>닫기</button></div><p class="meta-text" id="sourceAuthority"></p><iframe title="원문 PDF"></iframe><div class="dialog-actions"><a id="sourceNewTab" target="_blank" rel="noopener">새 창에서 원문 열기 ↗</a></div>';document.body.append(d);d.addEventListener('close',()=>{d.querySelector('iframe').src='about:blank';d._returnFocus?.focus();});d.querySelector('[data-source-close]').onclick=()=>d.close();}
 d._returnFocus=trigger;const file=trigger.dataset.pdf;d.querySelector('#sourceTitle').textContent=trigger.dataset.pdft||'원문 PDF';d.querySelector('#sourceAuthority').textContent='출처: '+(trigger.dataset.pdfs||(file.startsWith('hta/')?'한국보건의료연구원':file.startsWith('mfds/')?'식약처 의료기기안심책방':'문서에 기재된 발행기관'));d.querySelector('iframe').src=file;d.querySelector('#sourceNewTab').href=file;d.showModal();d.querySelector('[data-source-close]').focus();
}
function initializeKnowledgeUI(){
 readURLState();const root=document.documentElement;if(!root.dataset.theme){let stored;try{stored=localStorage.getItem('mls-theme');}catch{}root.dataset.theme=stored||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');}
 const theme=document.getElementById('themeBtn');const updateTheme=()=>{const dark=root.dataset.theme==='dark';theme.textContent=dark?'라이트 모드':'다크 모드';theme.setAttribute('aria-pressed',String(dark));theme.setAttribute('aria-label',dark?'라이트 모드로 전환':'다크 모드로 전환');};updateTheme();new MutationObserver(updateTheme).observe(root,{attributes:true,attributeFilter:['data-theme']});
 new MutationObserver(()=>stripDecorativeEmoji()).observe(document.body,{childList:true,subtree:true});
 initializeUpdates();
}
document.addEventListener('click',e=>{
 const pdf=e.target.closest('[data-pdf]');if(pdf){e.preventDefault();e.stopImmediatePropagation();openSourceDocument(pdf);return;}
 if(e.target.closest('#skipMain')){e.preventDefault();app.focus();app.scrollIntoView();return;}
 if(e.target.closest('#filterTrigger')){const d=createFilterDialog();d.showModal();d.querySelector('[data-filter-close]').focus();return;}
 if(e.target.closest('[data-filter-close]')){document.getElementById('filterDialog').close();document.getElementById('filterTrigger')?.focus();return;}
 if(e.target.closest('[data-reset-search]')){st.q='';for(const key in st.f)st.f[key]=[];const q=document.getElementById('q');if(q)q.value='';rows();q?.focus();return;}
 if(e.target.closest('[data-app-retry]')){location.reload();return;}
 const link=e.target.closest('a');if((link&&/^#\/(?:p\/|compare)/.test(link.getAttribute('href')||''))||e.target.closest('#cmpGo')){if(document.getElementById('rows'))rememberListPosition();syncURLState();}
},true);
document.addEventListener('change',e=>{if(e.target.matches('[data-f],[data-pick]'))queueMicrotask(()=>syncURLState());});
document.addEventListener('keydown',e=>{const tab=e.target.closest('#vt [role=tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...document.querySelectorAll('#vt [role=tab]')];const i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(tabs.indexOf(tab)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[i].focus();tabs[i].click();});
document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const d=document.querySelector('dialog[open]');if(!d)return;const F=[...d.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select,textarea,summary,iframe,[tabindex="0"]')].filter(x=>x.getClientRects().length);if(!F.length)return;const first=F[0],last=F[F.length-1],active=document.activeElement;if(!d.contains(active)||(!e.shiftKey&&active===last)){e.preventDefault();first.focus();}else if(e.shiftKey&&active===first){e.preventDefault();last.focus();}},true);
addEventListener('popstate',()=>{if(P.length)readURLState();});
