/* Internal knowledge transfer: product -> specification -> access -> evidence. */
function ktText(v){return esc(String(v??'확인 필요').replace(/\bAUC\b/g,'AUROC').replace(/\bSEN\b/g,'민감도').replace(/\bSPE\b/g,'특이도').replace(/\bPerformance\b/g,'성능'));}
function ktStatus(p,key){
 const r=p.regulatory;if(/비해당/.test(r.kr_status||''))return '의료기기 비해당';
 if(key==='MFDS')return (r.mfds_lookup?.length||/제[허인신]\s*\d/.test(r.mfds||''))?'보유':'미확인';
 const records=r.official_registry?.[key.toLowerCase()]?.records||[];
 if(key==='CE'){const E=r.official_registry?.ce?.eudamed||[];if(E.some(x=>x.product_match&&x.status==='EU 시장 유통'))return '보유';if(E.some(x=>x.product_match))return 'EU 유통 중단';return records.some(x=>x.product_match)?'보유':'미확인';}
 if(records.some(x=>['same_name','version_specific','same_product'].includes(x.relation)))return '보유';
 return records.length?'별도 품목':'미확인';
}
function ktBadges(p){
 if(/비해당/.test(p.regulatory.kr_status||''))return '<span class="reg-badge">의료기기 비해당</span>';
 return ['MFDS','CE','FDA'].map(k=>{const s=ktStatus(p,k);return `<span class="reg-badge ${s==='보유'?'held':s==='별도 품목'?'separate':''}" title="${k==='CE'&&s==='미확인'?'해당 제품의 인증 범위 미확인. 제조사 인증서만으로 보유로 표시하지 않습니다.':k==='FDA'&&s==='보유'?'공식 DB의 제품명·버전 기준. 현재 연동 버전과의 동일 여부는 상세 근거를 확인하세요.':''}">${k} · ${s}</span>`}).join('');
}
/* Overview 범위 막대. 자료(논문·제출 임상자료·허가자료)마다 AI 단독 대표값 1개를 골라 집계했다.
   제외: 의사+AI 병용값, 예후 예측, 하위군, 메타분석 통합값, 정상 배제 등 다른 용도의 기준점, 익명 제품.
   [지표, 최저, 최고, 자료 수, 최저 출처, 최고 출처] */
const KT_RANGE={
 768:[['AUROC',.714,.99,21,'코로나19 폐렴, RT-PCR 기준 (2020)','건강검진 10,285건, 폐암 10건'],['민감도',58.3,97,14,'응급실 폐렴 377명','비결핵 흉부 이상 517건'],['특이도',64.3,97.7,11,'파키스탄 결핵, 배양 기준','폐 조직검사 후 기흉 1,757명']],
 854:[['AUROC',.745,.959,12,'생검한 미세석회화 435건','한국·미국·영국 개발 검증'],['민감도',67.1,96.6,11,'한국 검진 89,855명','유방암 환자 123명 (암 환자만 포함)'],['특이도',75.6,96.3,10,'FDA 단독 성능 2,412건','홍콩 유증상 환자 398명']],
 9001:[['AUROC',.91,.939,4,'실제 검진 167,860건','FDA 단독 성능 3,277건'],['민감도',73,91.1,2,'실제 검진 167,860건','FDA 단독 성능 3,277건']],
 9004:[['AUROC',.985,.99,2,'시험 영상 200장','학회 초록'],['민감도',97.6,98,2,'학회 초록','간질성 폐질환'],['특이도',97.9,99,3,'학회 초록','시험 영상 200장 · 간질성 폐질환']],
 293:[['AUROC',.835,.939,2,'대만 33명','확증 임상 1,000장'],['민감도',81.3,100,3,'C4 병변 110건','대만 33명'],['특이도',52.6,80,3,'대만 33명','확증 임상 1,000장']],
 820:[['AUROC',.92,.976,2,'싱가포르 189명','검증 237명 (우측)'],['민감도',78,92.7,2,'수면장애 환자 74명','불확실한 파킨슨증 176명'],['특이도',66.7,81.9,2,'수면장애 환자 74명','불확실한 파킨슨증 176명']],
 309:[['AUROC',.75,.907,2,'초기 모델 외부 검증','확증 임상 964건'],['민감도',74.6,77,2,'확증 임상 964건','초기 모델 외부 검증'],['특이도',72,88.1,2,'초기 모델 외부 검증','확증 임상 964건']],
 493:[['AUROC',.967,.992,4,'서울대병원 응급실 6,057명','외부 검증 49,841명'],['민감도',90,96,4,'은평성모병원 응급실 436명 (2026)','은평성모병원 도입 후 415명 (2025)'],['특이도',95.7,100,4,'서울대병원 응급실 6,057명','은평성모병원 응급실 436명 (2026, 반올림 값)']],
 941:[['민감도',91.4,95.2,3,'당뇨망막병증','황반변성'],['특이도',98.7,99.6,3,'녹내장','황반변성']],
 686:[['AUROC',.7,.713,2,'외부 검증 104,769건','개발 연구']],
 656:[['AUROC',.7,.765,2,'외부 검증 5,942건','개발 연구 128,181명']],
 531:[['AUROC',.912,.93,2,'공개 데이터셋','다기관 전향 평가']]
};
function ktRangeBars(p){
 const R=KT_RANGE[p.id];if(!R)return '';
 return `<div class="ktrg"><div class="ktrg-h">자료별 범위 (최저~최고)</div>${R.map(([m,lo,hi,n,a,b])=>{
  const au=m==='AUROC',f=v=>au?(v<1?String(+v.toFixed(3)):'1.0'):v+'%',pos=v=>au?(v-.5)/.5*100:v;
  const tip=`최저 ${f(lo)}: ${a}\n최고 ${f(hi)}: ${b}\n자료 ${n}건의 AI 단독 성능입니다. 대상·질환·기준이 서로 달라 제품 간 순위로 볼 수 없습니다.`;
  return `<div class="ktrg-r gl" tabindex="0" data-tip-t="${m} 범위" data-tip="${esc(tip)}"><span>${m}</span><b>${f(lo)}</b><i><u style="left:${pos(lo).toFixed(1)}%;width:${Math.max(3,pos(hi)-pos(lo)).toFixed(1)}%"></u></i><b>${f(hi)}</b><em>${n}건</em></div>`;
 }).join('')}</div>`;
}
/* 지표 이름과 실제 값을 쉬운 말로 푼다. */
function ktExplain(k,v){
 const N=(String(v).match(/\d+(?:\.\d+)?/g)||[]).map(Number),x=N[0],t=(f=n=>n)=>N.length>1&&/~/.test(v)?`${f(N[0])}~${f(N[1])}`:`${f(x)}`,R=n=>Math.round(n),c=n=>Math.round(100-n);
 const cnt=()=>t(R),les=/병변/.test(k)?'병변':'경우';
 if(/95% CI/.test(k))return '결과의 불확실성을 감안한 범위(95% 신뢰구간)의 가장 낮은 값입니다. 실제 성능이 이보다 낮을 가능성은 크지 않다는 뜻입니다.';
 if(/AUROC/.test(k)){const a=N.length?N.map(n=>R(n*100)).join('·'):'';return `이상이 있는 경우와 없는 경우를 구분하는 능력입니다. 0.5는 우연, 1.0은 완벽한 구분입니다.${a?`\n${v}: 이상이 있는 쪽과 없는 쪽을 하나씩 뽑으면 100번 중 약 ${a}번 이상이 있는 쪽에 더 높은 점수를 줍니다.`:''}`;}
 if(/민감도/.test(k))return `실제로 이상이 있는 ${les}를 AI가 찾아내는 비율입니다. 높을수록 놓침이 적습니다.\n${v}: 이상이 있는 ${les} 100건 중 ${x===100&&N.length<2?'':'약 '}${cnt()}건을 찾습니다.`;
 if(/특이도/.test(k))return `실제로 이상이 없는 경우를 AI가 정상으로 판정하는 비율입니다. 높을수록 불필요한 추가 검사가 적습니다.\n${v}: 정상 100건 중 ${x===100&&N.length<2?'':'약 '}${cnt()}건을 정상으로 판정합니다.`;
 if(/위양성률/.test(k))return `이상이 없는데 AI가 이상으로 표시하는 비율입니다(100 − 특이도). 낮을수록 좋습니다.\n${v}: 정상 100건 중 ${x===100&&N.length<2?'':'약 '}${cnt()}건을 이상으로 표시합니다.`;
 if(/정확도/.test(k))return `정상과 이상을 합쳐 맞게 판정한 비율입니다. 대상 중 환자 비율에 따라 달라집니다.\n${v}: 100건 중 ${x===100&&N.length<2?'':'약 '}${cnt()}건을 맞게 판정합니다.`;
 if(/F1/.test(k))return `정밀도(양성 판정 중 실제 환자 비율)와 재현율(민감도)의 조화평균입니다. 1에 가까울수록 놓침과 잘못된 양성 판정이 모두 적습니다.\n계산식: 2 × (정밀도 × 재현율) ÷ (정밀도 + 재현율)`;
 if(/NPV/.test(k))return `AI가 음성으로 판정했을 때 실제로도 음성일 확률(음성예측도)입니다. 질환이 드문 집단에서는 높게 나옵니다.\n${v}: 음성 판정 1,000건 중 약 ${R(x*10)}건이 실제 음성입니다.`;
 if(/ICC/.test(k))return `AI와 사람의 측정값이 얼마나 일치하는지 나타냅니다. 1에 가까울수록 일치하며, 보통 0.9 이상이면 매우 높은 일치로 봅니다.`;
 if(/κ/.test(k))return `우연히 일치할 가능성을 뺀 분류 일치도입니다. 1은 완전 일치, 0은 우연 수준이며, 보통 0.8을 넘으면 매우 높은 일치로 봅니다.`;
 if(/MAE/.test(k))return `AI 값과 기준 값의 차이를 평균한 오차입니다. 낮을수록 정확합니다.\n${v}: 기준과 평균 ${v} 차이가 납니다.`;
 if(/HR/.test(k))return `기준 집단과 비교한 사건 발생 위험의 비율(위험비)입니다. 1보다 크면 위험이 높습니다.\n${v}: 기준 집단의 약 ${v}배입니다. AI의 정확도를 뜻하는 값은 아닙니다.`;
 if(/발생률비/.test(k))return `가장 위험한 집단의 발생률이 가장 낮은 집단의 몇 배인지 나타냅니다.\n${v}: 약 ${R(x)}배입니다.`;
 if(/오즈비/.test(k))return `가장 위험한 집단과 가장 낮은 집단의 질환 오즈(있을 확률÷없을 확률)를 비교한 값입니다. 클수록 집단 구분이 뚜렷합니다.`;
 return '';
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
 return `<div class="kt-metrics">${label?`<div class="gl" tabindex="0" data-tip-t="AUROC" data-tip="${esc(ktExplain('AUROC',label))}"><small>AUROC</small><b>${esc(label)}</b></div>`:''}${tiles.filter(x=>!label||!/^AUROC/.test(x.k)).map(x=>{const e=ktExplain(x.k,x.v);return `<div${e?` class="gl" tabindex="0" data-tip-t="${ktText(x.k)}" data-tip="${esc(e)}"`:''}><small>${ktText(x.k)}</small><b>${ktText(x.v)}</b><sup>${x.r||''}</sup></div>`}).join('')}</div>`;
}
/* Overview용 허가 배지. 보유는 채움, 근거 없음은 흐린 테두리.
   별도 품목 허가(!): 같은 제품 계열인데 허가 기능·모델이 다르면 채움+!, 같은 회사의 다른 제품이면 테두리+!. */
const KT_FDA_OTHER_PRODUCT=new Set(['936','820']);
function ktBadgesShort(p){
 const r=p.regulatory;if(/비해당/.test(r.kr_status||''))return '<span class="rg">의료기기 비해당</span>';
 const reg=r.official_registry||{},ds=x=>`${x.number} · ${x.device}${x.decision_date?` (${x.decision_date})`:''}${x.scope?`\n  범위: ${x.scope}`:''}`;
 const b=(k,cls,warn,t,tip)=>`<span class="rg gl ${cls}" tabindex="0" data-tip-t="${esc(t)}" data-tip="${esc(tip)}">${k}${warn?'<i class="warn" aria-label="확인 필요">!</i>':''}</span>`;
 const kr=ktStatus(p,'MFDS')==='보유',F=reg.fda?.records||[],own=F.filter(x=>x.relation!=='separate_product'),sep=F.filter(x=>x.relation==='separate_product'),ce=ktStatus(p,'CE'),cr=reg.ce?.records||[];
 const other=KT_FDA_OTHER_PRODUCT.has(String(p.id));
 const fda=own.length?b('FDA','on',false,'FDA 허가',own.map(ds).join('\n')+(sep.length?'\n별도 품목: '+sep.map(ds).join('\n'):''))
  :sep.length?b('FDA',other?'sep':'on',true,other?'FDA: 같은 회사의 다른 제품이 허가됨':'FDA 허가 있음 · 연동 제품과 범위가 다름',sep.map(ds).join('\n')+(other?'\n연동 제품 자체의 FDA 허가는 확인되지 않았습니다.':'\n연동 제품의 기능 전체가 허가된 것은 아닙니다.'))
  :b('FDA','',false,'FDA','공식 등록 근거를 확인하지 못했습니다. 미허가로 확정한 것은 아닙니다.');
 return b('MFDS',kr?'on':'',false,kr?`식약처 ${r.kr_status||''}`:'식약처',kr?(r.mfds||'보유'):'허가·인증·신고 근거를 확인하지 못했습니다.')
  +b('CE',ce==='보유'?'on':'',false,'CE',ce==='보유'?cr.filter(x=>x.product_match).map(x=>`${x.number} · ${x.holder}`).join('\n'):cr.length?`제조사 인증서(${cr[0].number})는 확인했으나, 이 제품이 인증 범위에 포함되는지는 확인되지 않았습니다.`:'공식 인증서 근거를 확인하지 못했습니다. 미보유로 확정한 것은 아닙니다.')+fda;
}
function ktMetricBasis(p){const x=p.technical.perf?.refs?.[0];return x?`<p class="ius metric-basis" title="${ktText(x.t)} · ${ktText(x.src)}"><b>지표 기준</b> ${ktText(x.t)} · ${ktText(x.src)}</p>`:'';}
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
/* 소개 순서: 대표 논문(highlights) → 독립·외부 검증 → 설계(메타·RCT·전향·후향) → 표본 큰 순 → 최신 순 */
function ktN(s){const m=String(s.n||'').replace(/,/g,'').match(/\d+(\.\d+)?\s*(만)?/);return m?parseFloat(m[1]?m[0]:m[0])*(m[2]?10000:1):0;}
function ktIntro(p){const H=(p.evidence.highlights||[]).map(h=>(h.doi||'').toLowerCase()).filter(Boolean),rank={META:0,RCT:1,PRO:2,RET:3};
 const hi=s=>{const i=H.indexOf((s.doi||'').toLowerCase());return i<0?99:i},ind=s=>typeof indep==='function'&&indep(s)?0:1;
 return [...ktPapers(p)].sort((a,b)=>hi(a)-hi(b)||ind(a)-ind(b)||(rank[a.design_type]??4)-(rank[b.design_type]??4)||ktN(b)-ktN(a)||Number(b.year||0)-Number(a.year||0));}
function ktMetricOf(s){const t=String(s.result||'');const m=t.match(/(AUROC|AUC|민감도|특이도|정확도|Sensitivity|Specificity|F1|NPV|PPV|ICC|MAE|오즈비|HR)[^0-9]{0,12}(\d+(\.\d+)?\s*%?)/i);return m?`${m[1].replace(/^AUC$/i,'AUROC')} ${m[2]}`:'';}
/* AI 모델 성능 상세: 평가별 비교표 + 원문 표 (data/performance_detail.yaml). 원문에 보고된 값만 표시 */
const KT_PM=[['auroc','AUROC'],['sens','민감도','Recall'],['spec','특이도'],['ppv','양성예측도','PPV·정밀도'],['npv','음성예측도','NPV'],['acc','정확도'],['f1','F1-score']];
function ktModelPerf(p){
 const f=p.technical.perf||{},E=f.evals||[],B=f.tables||[];if(!E.length&&!B.length)return '';
 const C=KT_PM.filter(([k])=>E.some(e=>e.m[k])),ln=x=>x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${ktText(x.src)} ↗</a>`:ktText(x.src);
 const cell=v=>{if(!v)return '<td class="pmx" title="값 없음 또는 미확인">—</td>';const m=String(v).match(/^(.*?) \((.+)\)$/);return `<td><b>${esc(m?m[1]:v)}</b>${m?`<small>${esc(m[2])}</small>`:''}</td>`};
 return `<div class="kt-pm">${E.length?`<div class="pmw"><table class="pmt"><thead><tr><th>평가</th>${C.map(([,t,s])=>`<th>${t}${s?`<small>${s}</small>`:''}</th>`).join('')}<th class="pms">출처</th></tr></thead><tbody>${E.map(e=>`<tr><th scope="row">${ktText(e.t)}<small>${ktText(e.n)}</small></th>${C.map(([k])=>cell(e.m[k])).join('')}<td class="pms">${ln(e)}</td></tr>`).join('')}</tbody></table></div>`:''}
 <p class="ius">작은 글씨는 95% 신뢰구간. —: 값 없음 또는 미확인. 평가마다 대상·기준이 달라 수치를 직접 비교하기 어려움.${E.some(e=>e.m.f1)?' F1-score: 정밀도와 재현율(민감도)의 조화평균, 2 × (정밀도 × 재현율) ÷ (정밀도 + 재현율), 1에 가까울수록 우수.':''}${E.some(e=>e.m.ppv)?' 양성예측도는 대상군의 유병률에 따라 크게 달라짐.':''}</p>
 ${B.map((t,i)=>`<details class="kt-fold"${i?'':' open'}><summary>${ktText(t.t)}</summary><div class="pmw"><table class="pmt"><thead><tr>${t.head.map(x=>`<th>${ktText(x)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map((x,j)=>j?`<td>${esc(x)}</td>`:`<th scope="row">${ktText(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div><p class="ius">출처: ${ln(t)}${t.note?` · ${ktText(t.note)}`:''}</p></details>`).join('')}</div>`;
}
function ktDash(p,perf){
 const S=ktPapers(p),O=ktOther(p),f=p.technical.perf||{},tiles=f.tiles||[],l=lvOf(p);
 const yrs=S.map(s=>parseInt(s.year)).filter(Boolean),ind=S.filter(s=>typeof indep==='function'&&indep(s)).length;
 const pro=S.filter(s=>['META','RCT','PRO'].includes(s.design_type)).length,mx=Math.max(0,...S.map(ktN));
 const D=[['META','메타분석'],['RCT','RCT'],['PRO','전향적'],['RET','후향적·검증'],['','기타']].map(([k,t])=>[t,S.filter(s=>k?s.design_type===k:!['META','RCT','PRO','RET'].includes(s.design_type)).length]).filter(x=>x[1]);
 const dm=Math.max(1,...D.map(x=>x[1]));
 const kpi=(v,t)=>`<div><b>${v}</b><span>${t}</span></div>`;
 return `<div class="evdash">
  <div class="evk">${kpi(lvBadge(l),'근거 수준')}${kpi(S.length,'동료심사 논문')}${kpi(S.filter(s=>/SCIE/.test(ktWosOf(s)||'')).length,'SCIE 게재')}${kpi(ind,'독립·외부 검증')}${kpi(pro,'메타·RCT·전향')}${kpi(mx?mx.toLocaleString():'—','최대 표본')}${kpi(yrs.length?Math.min(...yrs)+'–'+Math.max(...yrs):'—','출판 연도')}${kpi(O.length,'기타 자료')}</div>
  <div class="evg"${perf?'':' style="grid-template-columns:1fr"'}>
   ${perf?`<div class="evc"><h4>성능 지표</h4><div class="kt-performance">${perf}</div></div>`:''}
   <div class="evc"><h4>연구 설계 분포</h4>${D.length?D.map(([t,n])=>`<div class="er"><span>${t}</span><div class="eb"><i style="width:${n/dm*100}%"></i></div><b>${n}</b></div>`).join(''):'<p class="ius">논문 없음</p>'}</div>
  </div>
 </div>`;}
function ktOther(p){return ktSorted((p.evidence.studies||[]).filter(s=>s.material_type!=='paper'));}
function ktSourceLabel(s){return ({paper:'동료심사 논문',conference_abstract:'학회 초록',clinical_report_summary:'제출 임상자료 공개 요약',regulatory:'허가·규제 자료',manufacturer_or_press:'제조사 자료·언론 보도',background:'간접·참고 연구',other:'기타 자료',unverified:'자료 성격 확인 필요'})[s.material_type]||'확인 필요';}
function ktDesign(s){return ({META:'메타분석·체계적 고찰',RCT:'RCT',PRO:'전향적 연구',RET:'후향적·검증 연구'})[s.design_type]||'연구 유형 확인 필요';}
function ktOriginal(s){
 if(s.hta&&s.csr)return `<button type="button" class="pdfb" data-pdf="${esc(s.hta.pdf)}#page=${s.hta.page}" data-pdft="${esc(s.title)} · 공개 평가 요약">공개 요약 원문</button>`;
 const u=s.doi?'https://doi.org/'+s.doi:s.url;
 return u?`<a href="${esc(u)}" target="_blank" rel="noopener">원문 ↗</a>`:'<span class="ius">원문 확인 필요</span>';
}
function ktPaperRow(s,p){
 const km=ktKey(s,p),rk=p.id+'::'+revKey(s);STK.set(rk,{s,p});
 return `<article class="pl2"><p class="pl2m">${[s.year,s.venue||ktSourceLabel(s),ktDesign(s)].filter(Boolean).map(x=>ktText(x)).join(' · ')}${ktWos(s)}</p><p class="pl2k">${km?esc(km):'요약 작성 전'}</p><p class="pl2t">${ktTitleLink(s)}</p><button type="button" class="pl2b" data-rev="${esc(rk)}">논문 요약</button></article>`;
}
function ktPaperList(p,other=false){
 const S=other?ktOther(p):ktIntro(p);if(!S.length)return `<p class="ius">${other?'등록된 기타 자료가 없습니다.':'동료심사 논문 확인 필요'}</p>`;
 return `<div class="paper-list">${S.slice(0,10).map(s=>ktPaperRow(s,p)).join('')}${S.length>10?`<details class="paper-all"><summary>전체 보기 · 나머지 ${S.length-10}건 (총 ${S.length}건)</summary>${S.slice(10).map(s=>ktPaperRow(s,p)).join('')}</details>`:''}</div>`;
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
/* GP 방식 골연령 모델 설명. 마우스를 올리거나 눌러서 본다. */
const KT_GP='왼손·손목 X선을 성별·나이별 표준 영상 도감과 비교해, 가장 비슷한 영상의 나이를 골연령으로 정하는 방식. 이 제품은 GP 방식으로 학습한 AI가 골연령 추정.\n참고: 도감은 1931~1942년 미국 아동 영상이 바탕이라, 한국 소아의 실제 나이와 차이가 있을 수 있음.\n\n다른 골연령 평가 방식\n· TW(Tanner-Whitehouse, TW2·TW3): 손·손목 뼈를 하나씩 등급으로 매기고 점수를 합산\n· Fels: 손·손목 뼈의 여러 성숙 지표를 통계적으로 계산\n· Sauvegrain: 팔꿈치 X선으로 평가하며, 주로 사춘기에 사용';
function ktGp(v){return has(v)?ktText(v).replace(/Greulich-Pyle \(GP\) 방식의 골연령 모델|GP 방식/,m=>`<span class="gl" tabindex="0" data-tip-t="${m}" data-tip="${esc(KT_GP)}">${m}</span>`):v;}
/* Heuron PD: clinical context, separate from the approved intended use. */
const KT_PD_PURPOSE = '흑질은 중뇌에서 도파민을 만들어 운동을 조절하는 부위입니다. 파킨슨병에서는 이 부위의 도파민 신경세포가 감소합니다.\n\n① 나이그로좀 자동 분석 — 나이그로좀-1은 흑질 내 작은 신경세포 집단으로, 파킨슨병 등 신경퇴행성 파킨슨증에서는 특정 MRI의 정상 고신호(제비꼬리 징후)가 감소하거나 소실될 수 있습니다. 육안 식별이 어렵고 판독자별 차이가 있어 자동 분석은 일관된 이상 소견 평가를 돕습니다.\n\n② 뉴로멜라닌 정량 분석 — 도파민 신경세포 내 색소인 뉴로멜라닌과 관련된 MRI 신호나 영역의 크기가 신경세포 소실에 따라 감소할 수 있습니다. 정량화하면 육안으로 판단하기 어려운 차이를 수치로 비교할 수 있습니다.\n\n두 결과는 상호 보완적인 영상 정보이며, 단독으로 파킨슨병을 확진하거나 진행 정도를 단정할 수 없습니다.\n근거: PMID 30363419, 33418131, 37915245.';
function ktPurposeLabel(p){
 return String(p.id)==='820' ? `사용목적 <button type="button" class="gl ez" style="background:transparent" aria-label="나이그로좀과 뉴로멜라닌의 분석 이유" data-tip-t="왜 이 두 가지를 분석할까?" data-tip="${esc(KT_PD_PURPOSE)}">?</button>` : '사용목적';
}
/* Heuron PD: explain the clinical purpose of each existing output, not new functionality. */
const KT_PD_OUTPUT_TIPS = {
 '나이그로좀 영역 시각화':'나이그로좀-1은 매우 작고 MRI에서 주변 조직과 구분하기 어려울 수 있습니다. 분석 영역을 영상에 표시하면 의료인이 AI가 어느 부위를 평가했는지 확인하고 좌우 소견과 원본 영상을 대조할 수 있습니다.\n근거: PMID 30363419, 40736409.',
 '도파민 신경세포 변성 유무':'흑질의 도파민 신경세포 소실은 파킨슨병의 주요 병리 변화입니다. 나이그로좀 고신호의 감소·소실 같은 MRI 소견을 통해 신경퇴행성 파킨슨증 가능성을 판단하는 데 참고할 수 있습니다. MRI는 신경세포 자체를 직접 관찰하는 검사가 아니며, 이 결과는 변성 유무의 확정 판정이 아닙니다.\n근거: PMID 30363419.',
 '흑질 고신호 정량':'나이그로좀-1에 해당하는 흑질의 고신호(DNH)는 신경퇴행성 파킨슨증에서 감소하거나 소실될 수 있습니다. 영상 신호의 특징을 수치화하면 단순 육안 판정 외에 좌우 차이와 이상 정도를 객관적으로 비교하는 데 도움이 됩니다. 수치가 신경세포 수나 질환 진행 정도를 직접 의미하지는 않습니다.\n근거: PMID 30363419, 37915245.'
};
function ktPdOutput(p,compact=false){
 const html=compact?ktText(p.technical.output||'확인 필요'):ktLines(p.technical.output);
 if(String(p.id)!=='820')return html;
 return html.replace(/나이그로좀 영역 시각화|도파민 신경세포 변성 유무|흑질 고신호 정량/g,m=>`<span class="gl" tabindex="0" data-tip-t="${esc(m)} · 왜 필요한가?" data-tip="${esc(KT_PD_OUTPUT_TIPS[m])}">${esc(m)}</span>`);
}
function ktOutputLabel(p){
 if(String(p.id)!=='820')return '출력';
 const tip='시각화는 분석 위치를 확인하고, 변성 관련 소견은 진단 판단을 돕고, 고신호 정량은 육안으로 구분하기 어려운 차이를 수치로 비교하기 위한 정보입니다. 각 출력 항목에 마우스를 올리면 자세한 이유를 볼 수 있습니다.';
 return `출력 <button type="button" class="gl ez" style="background:transparent" aria-label="출력 항목의 임상적 활용 이유" data-tip-t="왜 이 결과를 제공할까?" data-tip="${esc(tip)}">?</button>`;
}
function ktSpec(p){
 const t=p.technical,r=p.regulatory,g=p.general,LM=t.limits||{};
 return kv([
 [ktPurposeLabel(p),ktGp(r.intended_use||g.task),1],['대상',ktSub([['질환',g.disease],['연령',t.age],['환자군',t.population]]),1,LM.population],
 ['입력',ktSub([['검사',g.input_data],['형식',t.input_format,1]]),1],['입력 항목',inItems(t.input_items),1],
 [ktOutputLabel(p),ktPdOutput(p),1,LM.output],['처리 시간',ktLines(t.processing_time),1,LM.processing_time],
 ['알고리즘',algoV(p)||'확인 필요',1,LM.algorithm],['학습 데이터',ktTraining(p),1,LM.training],
 ['연동 사양',kv([['입력 형식',ktLines(t.input_format,1),1],['출력 형식',ktLines(t.output_format,1),1],['배포 방식',ktLines(t.deployment,1),1,LM.deployment],['연동 방식',ktLines(t.integration,1),1],['분석 시작 조건',ktLines(t.trigger,1),1,LM.trigger],['연동 버전',p.evidence.current_version||'확인 필요'],['버전 참고',p.evidence.version_note]]),1]
 ])+ (t.output_items?`<details class="kt-fold"><summary>출력 항목 상세</summary>${outItems(t.output_items)}</details>`:'');
}
/* 제조사 홈페이지 기재 사항 중 논문·허가 등 공개 자료로 확인되지 않았거나 다른 항목. 확인된 내용은 Spec·Evidence에 반영 */
const KT_VC={'원문과 다름':'diff','공개 자료 미확인':'unv','추가 확인 필요':'unv','미공개':'unv','허가 사용목적 외':'off','별도 품목 자료':'oth'};
function ktVendorClaims(p){
 const v=p.vendor_claims,S=v?.sources||[];if(!v?.claims?.length)return '';
 return `<p class="ius">제조사 홈페이지 기재 내용 중 논문·허가사항 등 공개 자료로 확인되지 않았거나 공개 자료와 다른 항목. 확인된 내용은 Spec·Evidence에 반영. 확인일 ${esc(v.checked_at||'확인 필요')} · ${S.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join(' · ')}</p><div class="tbl vclaim"><table><thead><tr><th style="width:30%">제조사 기재</th><th style="width:118px">확인 결과</th><th>공개 자료 확인 내용</th></tr></thead><tbody>${v.claims.map(c=>`<tr><td>${ktText(c.claim)}${S[c.page]?`<div class="ius">${esc(S[c.page].short||S[c.page].label)}</div>`:''}</td><td><span class="chip ${KT_VC[c.status]||''}">${esc(c.status)}</span></td><td>${ktText(c.basis)}</td></tr>`).join('')}</tbody></table></div>`;
}
function ktClinicalDocs(p){
 const D=p.evidence.clinical_documents||[];
 if(!D.length&&/비해당/.test(p.regulatory.kr_status||''))return '<p class="ius">의료기기 비해당 제품의 건강관리 관련 연구입니다. 의료기기 허가 임상자료와 구분됩니다.</p>';
 return `<div class="clinical-docs" id="s-clinical"><h4>임상시험 결과·제출 임상자료</h4>${D.length?'<p class="ius">문서별 주요 결과와 공개 평가보고서의 해당 페이지입니다. 제출 임상시험 결과보고서 전체 원문과 구분됩니다.</p>':'<p class="ius">제품과 허가번호가 일치하는 공개 임상시험 결과보고서 원문·요약: 확인 필요</p>'}${D.map(x=>`<article class="clinical-document"><span class="ius">${esc(x.type)}</span><h5>${esc(x.title)}</h5><p>대상: ${ktText(x.target)}${x.design?' · '+ktText(x.design):''}</p><p><b>주요 결과</b> ${ktText(x.result)}</p><button class="pdfb" type="button" data-pdf="${esc(x.file)}#page=${x.page}" data-pdft="${esc(x.title)} · ${x.page}${x.end_page?'~'+x.end_page:''}쪽">결과 원문 ${x.page}${x.end_page?'~'+x.end_page:''}쪽 보기</button> <button class="pdfb" type="button" data-pdf="${esc(x.file)}" data-pdft="${esc(x.source)} 전체 공개 평가보고서">공개 평가보고서 전체 보기</button><div class="ius">출처: ${esc(x.source)} · ${esc(x.note||'제출보고서 전체 원문은 미확보입니다.')}</div></article>`).join('')}</div>`;
}
/* 급여 자료가 없는 제품은 구분만 표시하고 사용기간·가격·고시·보고서 칸은 만들지 않는다. */
function ktNoReimb(p){const t=p.regulatory.reimb?.type||'';return /해당 없음/.test(t)?'해당 없음':!t||/미확인/.test(t)?'미확인':'';}
function ktAccess(p){
 const r=p.regulatory,b=r.reimb||{},g=b.gongpyo||{},none=ktNoReimb(p);
 return `<div class="kt-reg-badges">${ktBadges(p)}</div>${kv([['식약처 구분',r.kr_status],['식약처 등급·번호',r.mfds||'확인 필요'],['식약처 제출문서·공개자료',(/비해당/.test(r.kr_status||'')?'의료기기 비해당':ktFoldH('식약처 공개 문서 · 항목별 보기',mfdsDocuments(p)))+(p.evidence.clinical_documents?.length?`<a href="#" data-jump="clinical">제출 임상자료 공개 요약 ${p.evidence.clinical_documents.length}건 · 주요 결과·원문 →</a>`:''),1],['CE',ktRegFold(regulatoryHtml(r,'ce'))||'확인 필요',1],['FDA',ktRegFold(regulatoryHtml(r,'fda'))||'확인 필요',1],...(none?[['기타 해외 등록',r.overseas||r.other]]:[])])}
 <h3>급여·사용 조건</h3>${none?kv([['급여 구분',`<span>${none}</span>`,1]]):`${kv([['급여 구분',b.type||'확인 필요'],['사용기간',b.period||(/해당 없음/.test(b.type||'')?'해당 없음':'확인 필요')],['가격',hiraPriceHtml(b.price)||'확인 필요',1]])}
 <details class="kt-fold"><summary>고시 전문·사용대상·평가보고서</summary>${kv([['고시번호',b.notice||r.hta_report?.notice||'확인 필요'],['고시 참고',b.note],...Object.entries(g).map(([k,v])=>{const t=Array.isArray(v)?v.join('\n'):v;return [k,typeof t==='string'?esc(t).replace(/\n/g,'<br>'):t,typeof t==='string']})])}${r.hta_report||b.pdf||b.url?`<div class="kt-docrow">${r.hta_report?htaBtn(r.hta_report,p,'신의료기술평가보고서 전체 보기'):''}${b.pdf?`<button class="pdfb" type="button" data-pdf="${esc(b.pdf)}#page=${b.page||1}" data-pdft="${esc(p.product)} · 고시·평가결과">고시·평가결과 원문 보기</button>`:''}${b.url?`<a href="${esc(b.url)}" target="_blank" rel="noopener">공식 출처 ↗</a>`:''}</div>`:''}${kv([['허가 확인 메모',[r.reg_note,r.fda_note].filter(has).join(' · ')],['기타 해외 등록',r.overseas||r.other],['출시 시기',p.market?.on_market_since]])}</details>`}`;
}
/* 근거 섹션: 대표 논문 → 성능 지표 → 주제별 임상적 유용성 → 허가 임상자료 → 전체 논문 → 기타 자료. 세부 내용은 '요약 보기' 모달 한 곳에 모은다. */
function ktEvidence(p){
 const f=p.technical.perf||{},refs=f.refs||[],e=p.evidence,S=ktPapers(p),O=ktOther(p),ct=e.ctgov||[],T=ktTop3(p);
 const perf=`${ktMetrics(p)}${refs.map((x,i)=>`<p class="ius"><b>${i+1}. 지표 기준</b> ${ktText(x.t)} · ${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${ktText(x.src)} ↗</a>`:ktText(x.src)}</p>`).join('')}${f.table&&!f.evals?`<details class="kt-fold"><summary>질환별·항목별 성능</summary><div class="tbl"><table><thead><tr>${f.table.head.map(x=>`<th>${ktText(x)}</th>`).join('')}</tr></thead><tbody>${f.table.rows.map(row=>`<tr>${row.map(x=>`<td>${ktText(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`:''}${f.none?`<p>${ktText(f.none)}</p>`:''}${f.note?`<p class="ius">${ktText(f.note)}</p>`:''}${f.more?.length?`<details class="kt-fold"><summary>추가 성능·연구별 결과</summary>${f.more.map(x=>`<p>${ktText(x.t)}<br><span class="ius">${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${ktText(x.src)} ↗</a>`:ktText(x.src)}</span></p>`).join('')}</details>`:''}${ktRanges(p)}`;
 const etc=`${O.length?`<details class="kt-fold other-materials"><summary>학회 초록·허가 자료·제조사 자료·보도·간접 연구 · ${O.length}건</summary>${ktPaperList(p,true)}</details>`:''}${ct.length?`<details class="kt-fold"><summary>등록 임상시험 · ${ct.length}건</summary>${ctBlock(ct)}</details>`:''}${e.notes?`<p class="ius">${ktText(e.notes)}</p>`:''}`;
 const sec=[
  ['ev-dash','요약','근거 수준 · 성능 지표 · 논문 구성',ktDash(p,perf)],
  ktModelPerf(p)?['ev-pm','AI 모델 성능','AI model performance · 평가별 지표',ktModelPerf(p)]:null,
  ['ev-top','대표 논문',T.length?`${T.length}편`:'',T.length?ktTop3Html(p,T):`<p class="ius">동료심사 논문 미확인${O.length?` · 아래 기타 자료 ${O.length}건 참고`:''}</p>`,`${ktHasBrief(p)?`<button type="button" class="evx dkb" data-deck="${esc(p.id)}">외부 발표용</button><button type="button" class="evx dkb" data-deck="${esc(p.id)}i">내부 발표용</button>`:''}${T.length?`<button type="button" class="evx" data-copy3="${esc(p.id)}">요약 복사</button>`:''}`],
  e.benefit?['ev-ben','주제별 임상적 유용성','AI 사용 전후 비교',ktBenefit(e.benefit)]:null,
  ['ev-docs','허가 임상자료','',ktClinicalDocs(p).replace('<h4>임상시험 결과·제출 임상자료</h4>','')],
  S.length?['ev-all','전체 논문',`${S.length}편 · ${[['META','메타분석'],['RCT','RCT'],['PRO','전향적'],['RET','후향적']].map(([k,t])=>[t,S.filter(s=>s.design_type===k).length]).filter(x=>x[1]).map(([t,n])=>t+' '+n).join(' · ')} · 대표 논문·독립 검증·설계·표본 순`,ktPaperList(p)]:null,
  etc?['ev-etc','기타 자료','',etc]:null
 ].filter(Boolean).sort((a,b)=>(b[0]==='ev-top')-(a[0]==='ev-top'));
 return sec.map(([id,t,sub,html,extra])=>`<div class="evs" id="${id}"><h3 class="evh">${t}${sub?`<small>${sub}</small>`:''}${extra||''}</h3>${html}</div>`).join('');
}
/* 논문별 Key message: data/paper_notes.txt → paper_notes.js */
function ktKey(s,p){const k=s.knowledge_ids?.study_id?s.knowledge_ids.study_id.slice(6,14):'NOID',N=window.KT_NOTES||{};return N[k+'@'+p.id]||N[k]||'';}
/* 대표 논문: highlights(제품 소개용 선별) 우선, 부족하면 논문 유형 순 상위로 채움 */
function ktTop3(p){
 const A=p.evidence.studies||[],H=p.evidence.highlights||[],byDoi=d=>d&&A.find(s=>s.doi&&s.doi.toLowerCase()===d.toLowerCase());
 const C=H.slice(0,3).map(h=>({h,s:byDoi(h.doi)}));
 for(const s of ktPapers(p)){if(C.length>=3)break;if(!C.some(c=>c.s===s)&&s.result&&!/초록이 없어/.test(s.result)&&ktKey(s,p))C.push({s,auto:1});}
 return C;
}
window.KT_COPY=window.KT_COPY||{};
function ktTop3Html(p,C){
 if(!C.length)return '<p class="ius">대표 논문: 확인 필요 (동료심사 논문 미확인)</p>';
 const meta=s=>[[s.venue,s.year].filter(Boolean).join(' '),ktDesign(s),s.n].filter(Boolean);
 const url=(h,s)=>s?.doi?'https://doi.org/'+s.doi:h?.doi?'https://doi.org/'+h.doi:s?.url||'';
 C.forEach(c=>{if(c.s)STK.set(p.id+'::'+revKey(c.s),{s:c.s,p})});
 KT_COPY[p.id]=[`${p.product} · 대표 논문 ${C.length}편`,...C.map((c,i)=>{const s=c.s,h=c.h;return [`${i+1}. ${h?h.t:ktKey(s,p)}`,`   - 출처: ${s?meta(s).join(' · '):h.src}`,...(h?.r||[]).map(([k,a,b])=>`   - ${k}: ${a?a+' → ':''}${b}`),!h&&s.result?`   - 주요 결과: ${s.result}`:'',h?.m?`   - 임상적 의미: ${h.m}`:'',h?.l?`   - 한계: ${h.l}`:'',url(h,s)?`   - ${url(h,s)}`:''].filter(Boolean).join('\n')})].join('\n\n');
 return `<div class="top3">${C.map(c=>{const s=c.s,h=c.h,R=h?.r||[];
  return `<article><p class="t3s">${s?meta(s).slice(0,2).map(x=>ktText(x)).join(' · ')+ktWos(s):esc(h.src||'')}${c.auto?' · 자동 선정':''}</p><h4>${esc(h?h.t:ktKey(s,p))}</h4>${R.length?`<dl class="t3r">${R.map(([k,a,b])=>`<dt>${esc(k)}</dt><dd>${has(a)?`${esc(a)} → `:''}<b>${esc(b)}</b></dd>`).join('')}</dl>`:''}${h?.m?`<p class="t3m">${esc(h.m)}</p>`:''}${s?`<button type="button" class="pl2b" data-rev="${esc(p.id+'::'+revKey(s))}">논문 요약</button>`:url(h,s)?`<a class="pl2b" href="${esc(url(h,s))}" target="_blank" rel="noopener">원문 ↗</a>`:''}</article>`}).join('')}</div>`;
}
/* 주제별 임상적 유용성 (신의료기술평가보고서 기준): 질문 목록을 먼저 보이고 근거 카드는 펼쳐서 확인 */
function ktBenefit(b){
 const pb=(pg,l)=>`<button type="button" class="pdfb" data-pdf="${esc(b.pdf)}#page=${pg}" data-pdfs="한국보건의료연구원" data-pdft="신의료기술평가보고서 ${esc(b.no)} · ${pg}쪽">${l}</button>`;
 const bar=(l,v,x,c)=>`<div class="bnr"><span>${l}</span><i class="${c}" style="width:${Math.max(2,v/(x.max||Math.max(x.a,x.b))*100).toFixed(1)}%"></i><b>${v}${esc(x.u||'')}</b></div>`;
 const card=x=>`<article><h5>${esc(x.t)}</h5>${x.a!=null?`<div class="bnc">${bar('AI 없이',x.a,x,'o')}${bar('AI 사용',x.b,x,'n')}</div>`:`<div class="bnv">${esc(x.v)}</div>`}<dl><dt>대상</dt><dd>${esc(x.who)}</dd>${x.p?`<dt>통계</dt><dd>p${/^</.test(x.p)?'':'='}${esc(x.p)}</dd>`:''}<dt>참고 사항</dt><dd>${esc(x.lim)}</dd></dl>${x.doi?`<a href="https://doi.org/${esc(x.doi)}" target="_blank" rel="noopener">${x.cite?`논문: ${esc(x.cite)}`:'논문 보기'} ↗</a>`:pb(x.page,`보고서 ${x.page}쪽`)}</article>`;
 return `<div class="bnx kt-ben"><p class="ius">근거 기준: 한국보건의료연구원 신의료기술평가보고서 ${esc(b.no)} 및 인용 논문</p>${b.groups.map(g=>`<details class="kt-fold ben-q"><summary>${esc(g.q)}<small>근거 ${g.items.length}건</small></summary><div class="bng">${g.items.map(card).join('')}</div></details>`).join('')}<div class="note"><b>평가위원회 의견 (요약)</b> ${b.page?pb(b.page,`보고서 ${b.page}쪽`):''}<br>${esc(b.panel)}${b.note?`<br><br><b>함께 볼 근거</b><br>${esc(b.note)} <a href="https://doi.org/${esc(b.note_doi)}" target="_blank" rel="noopener">논문 보기 ↗</a>`:''}</div></div>`;
}
document.addEventListener('click',e=>{
 const c=e.target.closest('[data-copy3]');
 if(c){const t=KT_COPY[c.dataset.copy3];if(t&&navigator.clipboard)navigator.clipboard.writeText(t).then(()=>{const o=c.textContent;c.textContent='복사됨';setTimeout(()=>c.textContent=o,1500)});return}
 const j=e.target.closest('[data-evj]');if(j){e.preventDefault();document.getElementById(j.dataset.evj)?.scrollIntoView({behavior:'smooth',block:'start'})}
});
function ktPending(p){
 const items=[...(p.verification_needed||[])],r=p.regulatory;
 if(ktNoReimb(p))items.push(...[r.reg_note,r.fda_note].filter(has));
 if(!/비해당/.test(r.kr_status||'')){
  if(ktStatus(p,'CE')==='미확인')items.push('CE: 해당 제품·모델의 인증번호 및 인증 범위 확인 필요');
  if(ktStatus(p,'FDA')!=='보유')items.push(ktStatus(p,'FDA')==='별도 품목'?'FDA: 별도 품목의 자료만 확인됨. 현재 연동 제품·버전과의 동일성 확인 필요':'FDA: 해당 제품의 공식 등록번호·원문 확인 필요');
  if(r.reimb?.price?.status!=='verified')items.push('심평원 가격: 해당 제품·기술에 적용할 공개 가격 확인 필요');
 }
 return items.length?`<details class="kt-fold pending-items"><summary>확인 필요 · ${items.length}개 항목</summary><ul>${items.map(x=>`<li>${ktText(x)}</li>`).join('')}</ul></details>`:'';
}
/* 상단 근거 요약: 등급 위치(A~E) · 논문 구성 · 대표 성능과 지표 뜻 · 해당 논문의 의미 */
const KT_LVS={A:'제품을 직접 쓴 전향 연구·RCT 또는 독립 연구진의 외부 검증이 여러 건',B:'제품을 쓴 동료심사 논문 또는 외부·다기관 검증이 있음',C:'규제기관 제출 자료 또는 소규모·단일기관 연구만 있음',D:'제조사 발표·언론 보도 위주, 연구 설계 확인 불가',E:'공개 논문·규제 자료 미확인 (근거 부재가 아닌 공개 자료 미확인)'};
function ktAside(p){
 const l=lvOf(p),S=ktPapers(p),O=ktOther(p),f=p.technical.perf||{},T=f.tiles||[],ref=f.refs?.[0];
 const scale=`<div class="asc" role="img" aria-label="근거 수준 ${l}, A~E 5단계 중 ${'ABCDE'.indexOf(l)+1}단계">${[...'ABCDE'].map(k=>`<i class="${k===l?'lv '+k:''}">${k}</i>`).join('')}</div>`;
 const D=[['META','메타분석'],['RCT','RCT'],['PRO','전향적'],['RET','후향적']].map(([k,t])=>[t,S.filter(s=>s.design_type===k).length]).filter(x=>x[1]);
 const yrs=S.map(s=>parseInt(s.year)).filter(Boolean),ind=S.filter(s=>typeof indep==='function'&&indep(s)).length;
 const lit=S.length?`<b>${S.length}편</b><small>${[D.map(([t,n])=>`${t} ${n}`).join(' · '),ind?`독립·외부 검증 ${ind}`:'',yrs.length?(Math.min(...yrs)===Math.max(...yrs)?`${yrs[0]}년`:`${Math.min(...yrs)}–${Math.max(...yrs)}년`):''].filter(Boolean).join(' · ')}</small>`:`<b>미확인</b>${O.length?`<small>기타 자료 ${O.length}건 (학회 초록·규제 자료 등)</small>`:''}`;
 const r1=T.filter(t=>(t.r||1)===1);
 const doi=(ref?.url||'').replace(/^https?:\/\/(dx\.)?doi\.org\//i,'').toLowerCase(),rs=doi&&(p.evidence.studies||[]).find(s=>(s.doi||'').toLowerCase()===doi),km=rs&&ktKey(rs,p);
 const perf=r1.length?`<div class="asv"><b>${r1.map(t=>`${esc(t.k)} ${esc(t.v)}`).join(' · ')}</b></div>${ref?`<small class="asr">${ktText(ref.t)} · ${ktText(ref.src)}</small>`:''}${km?`<small class="asr">의미: ${esc(km)}</small>`:''}`:`<b>${l==='E'?'공개 성능 수치 미확인':ktText(p.evidence.headline||'공개 성능 수치 미확인')}</b>`;
 const oth=[...T.filter(t=>t.r>1).map(t=>({v:`${t.k} ${t.v}`,d:f.refs?.[t.r-1]?.t||'',src:f.refs?.[t.r-1]?.src||''})),...(f.more||[]).map(m=>{const i=m.t.indexOf(': ');return i>0?{v:m.t.slice(i+2),d:m.t.slice(0,i),src:m.src}:{v:m.t,d:'',src:m.src}})].slice(0,4);
 const othH=oth.length?`<dt>연구별 성능</dt><dd>${oth.map(o=>`<div class="asv"><b>${ktText(o.v)}</b><small>${[o.d,o.src].filter(Boolean).map(ktText).join(' · ')}</small></div>`).join('')}</dd>`:'';
 return `<div class="pc ktas"><div class="rt">${cardRt(p)}</div></div>${adPending(p)?'':`<p class="asg"><b>근거 수준 ${l}</b>${esc(KT_LVS[l]||'')}</p>`}${adPending(p)?'':'<a href="#" class="asm" data-jump="ev">Evidence에서 전체 근거 →</a>'}`;
}
const ktLinks=g=>{const L=[['회사소개',g.company_url],['제품소개',g.product_url]].filter(x=>x[1]);return L.length?`<nav class="kt-links" aria-label="공식 사이트">${L.map(([t,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${t} <span aria-hidden="true">↗</span></a>`).join('')}</nav>`:''};
/* 사이트에서 추가한 제품은 전용 브리프가 만들어진 뒤에만 브리프 버튼을 보인다. */
const ktHasBrief=p=>!p.added||Object.hasOwn(KT_BRIEF,p.id);
function detail(p){
 CURP=p;const g=p.general,t=p.technical,e=p.evidence,l=lvOf(p),f=t.perf||{},tiles=f.tiles||[];
 const coreMetric=M(p).auroc_display?'AUROC '+M(p).auroc_display:tiles[0]?tiles[0].k+' '+tiles[0].v:'';
 const headline=l==='E'?`성능 근거 미확인 · 참고자료 ${ktOther(p).length}건`:(tiles.length?`${coreMetric} · ${(f.refs?.[0]?.t||'대상 확인 필요').split('(')[0]} · ${f.refs?.[0]?.src||'기준 확인 필요'}`:e.headline||'핵심 결과 확인 필요');
 const sections=[['tech','Spec',ktSpec(p)],['ev','Evidence',adPending(p)?(p.added.auto?auEvidence(p):AD_TODO):ktEvidence(p)],['access','인증·급여',adPending(p)?(p.added.auto||p.added.ledger_no?auAccess(p):AD_TODO):ktAccess(p)],...(p.vendor_claims?.claims?.length?[['vendor','제조사 기재 확인',ktVendorClaims(p)]]:[]),['src','출처',ktSrcFold(srcList(p,e.studies||[]))+(adPending(p)?'':ktPending(p))]];
 app.innerHTML=`<div class="wrap kt-detail"><div class="crumb"><a href="#/">마이링크 연동 AI</a> / ${esc(p.product)}</div><section class="kt-intro" id="s-intro"><div class="dh"><div><span class="ius">${p.category===AD_UNKNOWN?'임상 분야 확인 필요':esc(p.category)}</span><h1>${esc(p.product)}</h1>${p.aka?`<p class="ius" title="식약처 허가 제품명으로 표기합니다">식약처 허가 제품명 · 이전 표기 ${esc(p.aka)}</p>`:''}<div class="co">${vLink(p.vendor)}</div><p class="psl">${ktGp(g.summary_line||g.task||'제품 설명 확인 필요')}</p>${ktLinks(g)}<dl class="psum"><dt>입력</dt><dd>${ktText(g.input_data||'확인 필요')}</dd><dt>${ktOutputLabel(p)}</dt><dd>${ktPdOutput(p,true)}</dd></dl>${ktIntroSay(p)}</div><aside class="evbox compact-evidence">${ktAside(p)}${ktHasBrief(p)?`<button type="button" class="dkb2" data-deck="${esc(p.id)}">외부 발표용</button><button type="button" class="dkb2 int" data-deck="${esc(p.id)}i">내부 발표용</button>`:''}</aside></div>${adBanner(p)}${productGallery(p)||'<p>제품 화면 확인 필요</p>'}</section>
 <nav class="tabs" id="tabs"><a href="#" data-jump="intro">제품 소개</a>${sections.map(([k,title])=>`<a href="#" data-jump="${k}">${title}</a>`).join('')}</nav>${sections.map(([k,title,html])=>`<section class="ds" id="s-${k}"><h2>${title}</h2>${html}</section>`).join('')}<p><a href="#/">← 목록으로</a></p></div>`;
 ktGloss(app.querySelector('.kt-detail'));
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
/* 연동·형식 용어 설명 */
const KT_FMT=[['Encapsulated PDF','PDF 문서를 DICOM 파일로 감싸 영상과 같은 검사 안에 PACS로 저장하는 방식'],['DICOM Secondary Capture','AI 결과를 그림 한 장으로 만들어 원본 검사에 추가하는 DICOM 영상. 어느 PACS에서나 보이지만 표시를 끄거나 고칠 수 없음'],['Secondary Capture','AI 결과를 그림 한 장으로 만들어 원본 검사에 추가하는 DICOM 영상. 어느 PACS에서나 보이지만 표시를 끄거나 고칠 수 없음'],['DICOM SC','Secondary Capture. AI 결과를 그림 한 장으로 만들어 원본 검사에 추가하는 DICOM 영상'],['Basic Text SR','글자로 된 판독 결과를 정해진 구조로 담는 DICOM 문서(Structured Report). 판독문에 자동으로 옮길 수 있음'],['Private tag','DICOM 파일에 제조사가 따로 정한 정보 칸. 값을 활용하려면 PACS에서 별도 설정이 필요할 수 있음'],['DICOM Gateway','촬영 장비·PACS와 AI 서버 사이에서 영상을 자동으로 받아 전달하는 중계 프로그램'],['DICOM gateway','촬영 장비·PACS와 AI 서버 사이에서 영상을 자동으로 받아 전달하는 중계 프로그램'],['GSPS','Grayscale Softcopy Presentation State. 원본 영상 위에 AI 표시(윤곽선·화살표·글자)를 덧씌우는 DICOM 정보. 원본은 그대로 두고 PACS에서 표시를 켜고 끌 수 있으나, PACS가 지원해야 함'],['SC','Secondary Capture. AI 결과를 그림 한 장으로 만들어 원본 검사에 추가하는 DICOM 영상'],['HL7','병원 정보시스템끼리 검사 결과 같은 글자 정보를 주고받는 국제 표준'],['DICOM','의료영상을 저장하고 주고받는 국제 표준 형식(.dcm). 영상과 함께 환자·촬영 정보가 들어 있음'],['PACS','병원의 의료영상 저장·조회 시스템'],['HIS','병원정보시스템. 접수·처방·검사 결과 등을 관리'],['EMR','전자의무기록'],['NIfTI','뇌 MRI 연구에서 많이 쓰는 3차원 영상 파일 형식'],['XML','데이터를 항목별 태그로 구분해 저장하는 글자 파일. 심전도 장비의 파형 저장에 쓰임'],['CSV','값을 쉼표로 구분한 표 형식 파일. 엑셀에서 열 수 있음'],['FFDM','Full-Field Digital Mammography. 유방 전체를 한 번에 찍는 디지털 유방촬영'],['B-mode','초음파의 기본 흑백 단면 영상'],['On-premise','병원 안에 서버를 두고 쓰는 설치형'],['Cloud-based','병원 밖 클라우드 서버에서 분석하는 방식'],['SaaS','설치 없이 인터넷으로 접속해 쓰는 구독형 서비스'],['Hybrid solution','병원 내 서버와 클라우드를 함께 쓰는 방식'],['Locally on dedicated hardware','병원 안에 둔 전용 서버(장비)에 설치하는 방식'],['Locally virtualized','병원 서버 안에 가상 컴퓨터를 만들어 설치하는 방식'],['On-device','촬영 장비 옆의 전용 PC에서 바로 분석하는 방식'],['Standalone PC','다른 시스템과 연결하지 않고 PC 한 대에서 쓰는 방식'],['On demand','사용자가 요청할 때만 분석'],['워크리스트','판독할 검사 목록 화면. AI 점수로 순서를 정하는 데 쓰임']];
const KT_FMTM=new Map(KT_FMT),KT_FMTX=new RegExp('(?<![A-Za-z])(?:'+KT_FMT.map(x=>x[0].replace(/[-.]/g,'\\$&')).sort((a,b)=>b.length-a.length).join('|')+')(?![A-Za-z])','g');
function ktTerms(v,seen){
 let o='',i=0;for(const m of String(v).matchAll(KT_FMTX)){o+=esc(v.slice(i,m.index));i=m.index+m[0].length;
  o+=seen.has(m[0])?esc(m[0]):`<span class="gl" tabindex="0" data-tip-t="${esc(m[0])}" data-tip="${esc(KT_FMTM.get(m[0]))}">${esc(m[0])}</span>`;seen.add(m[0])}
 return o+esc(v.slice(i));
}
/* ' · '로 이어진 긴 문장을 줄로 나누고, 끝의 출처 괄호는 작은 글씨로 분리한다. 괄호 안의 ' · '는 나누지 않는다. */
function ktLines(v,terms){
 if(!has(v))return '<span class="spec-none">확인 필요</span>';
 const s=ktText(v).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&'),A=[];let d=0,b='';
 for(let i=0;i<s.length;i++){const c=s[i];if('([{'.includes(c))d++;if(')]}'.includes(c))d=Math.max(0,d-1);if(!d&&s.startsWith(' · ',i)){A.push(b);b='';i+=2}else b+=c}A.push(b);
 const seen=new Set(),f=x=>terms?ktTerms(x,seen):esc(x),SRC=/제조사|식약처|매뉴얼|설명서|카탈로그|브로슈어|규격서|소개|안내|교육자료|허가|신고|고시|평가|기준|연구|FDA|20\d\d/;
 const li=A.map(x=>x.trim()).filter(Boolean).map(x=>{const m=x.match(/^(.+?)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)(\.?)$/);return m&&SRC.test(m[2])?`${f(m[1])}<small class="ln-src">${f(m[2])}</small>`:f(x)});
 return li.length>1?`<ul class="ln">${li.map(x=>`<li>${x}</li>`).join('')}</ul>`:li[0];
}
function ktSub(rows){const R=rows.filter(r=>has(r[1]));return R.length?`<dl class="sub">${R.map(([l,v,t])=>`<div><dt>${l}</dt><dd>${ktLines(v,t)}</dd></div>`).join('')}</dl>`:'확인 필요'}
/* 식약처 공개 문서를 항목별로 연다. 식약처가 외부 사이트 안에 띄우는 것을 막아 두어 사본이 없는 문서는 새 창의 공식 품목 검색 화면으로 연결한다. (문서 직접 주소는 열리지 않을 때가 있음) */
const KT_MFDS_ITEMS=[['p','모양 및 구조 · 작용원리','모양및구조-작용원리'],['o','모양 및 구조 · 외형','모양및구조-외형'],['d','모양 및 구조 · 치수','모양및구조-치수(공개)'],['c','모양 및 구조 · 특성','모양및구조-특성(공개)'],['m','원재료','원재료(공개)'],['f','성능','성능'],['u','사용방법','사용방법'],['w','사용 시 주의사항','사용시주의사항'],['e','사용기한','사용기한'],['s','저장방법','저장방법']];
function ktMfdsDocs(p){
 const d=p.regulatory.mfds_documents||{},docs=d.documents||[],M=(window.KT_MFDS||{})[p.id],base='https://emedi.mfds.go.kr';
 const here0=c=>docs.find(x=>c==='p'?/작용원리/.test(x.title):c==='f'?/성능/.test(x.title):false);
 const page=(no,k)=>`${base}/${k==='D'?'digitSearch':'search'}/data/MNU20237?itemNoFullname=${encodeURIComponent(no.replace(/^D /,'').replace(/\s/g,''))}&searchYn=true`;
 const perf=docs.filter(x=>/성능/.test(x.title)).map(x=>`<p class="md-sum"><b>허가 성능 기준</b>${x.part?` ${esc(x.part)} ·`:''} ${esc(x.result)}</p>`).join('');
 if(!M)return `<div class="mfds-document-list">${perf}<p class="ius">식약처에 공개된 항목별 문서를 확인하지 못했습니다.</p>${mfdsLink(p)}</div>`;
 // 한 제품이 여러 허가 품목으로 구성된 경우(예: Heuron PD = Heuron IPD + Heuron NM) 품목마다 표를 따로 그림
 const tab=(G,key,here)=>{
  const K=['D','L'].filter(k=>G[k]),head=k=>k==='D'?'현행 허가':G.D?'전환 전 허가':'허가';
  const cell=(k,c,n)=>{const f=G[k].f[c],x=k==='L'||!G.L?here(c):null;
   const a=x?`<button type="button" class="pdfb" data-pdf="${esc(x.file)}" data-pdft="${esc(p.product)} · ${esc(x.title)}">바로 보기</button>`:'';
   const L=(window.KT_MFDS_LOCAL||{})[`${key}_${k}_${c}`],t=KT_MFDS_ITEMS.find(z=>z[0]===c)[1];
   const b=L?`<button type="button" class="pdfb" data-pdf="${esc(L)}" data-pdft="${esc(G.label||p.product)} · ${esc(G[k].no)} · ${esc(t)}">바로 보기</button>`:a;
   return f||b?`<div class="regdocs">${b}${f&&!L?`<a class="pdfb" href="${esc(page(G[k].no,k))}" target="_blank" rel="noopener">식약처에서 찾기 ↗</a>`:''}</div>`:'<span class="spec-none">공개 안 됨</span>'};
  const cap=M.parts?`<h4 class="md-part">${esc(G.label||'')}</h4>`:'';
  return `${cap}<div class="md-wrap"><table class="md-tab"><thead><tr><th scope="col">공개 항목</th>${K.map(k=>`<th scope="col">${head(k)}<small><a href="${esc(page(G[k].no,k))}" target="_blank" rel="noopener">${esc(G[k].no)} ↗</a></small></th>`).join('')}</tr></thead><tbody>${KT_MFDS_ITEMS.filter(([c])=>K.some(k=>G[k].f[c])||here(c)).map(([c,t,n])=>`<tr><th scope="row">${t}</th>${K.map(k=>`<td>${cell(k,c,n)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`};
 const tables=tab(M,p.id,here0)+(M.parts||[]).map(G=>tab(G,`${p.id}/${G.code}`,()=>null)).join('');
 const parts=M.parts?`${esc(p.product)}의 허가 문서는 ${[M,...M.parts].map(G=>esc(G.label)).join(' · ')} 품목별로 따로 공개되어 있습니다. `:'';
 return `<div class="mfds-document-list">${perf}${tables}${mfdsLink(p)}<p class="ius">${parts}${M.note?esc(M.note)+'입니다. ':''}${M.D&&M.L?'작용원리·외형·성능 등은 디지털의료기기로 전환되기 전 허가번호로 공개되어 있습니다. ':''}식약처가 공개한 항목만 표시합니다. 문서는 식약처 의료기기안심책방 공개 원본을 그대로 보관한 것입니다(2026-12-17 저장). 임상시험·시험검사 성적서 원문은 공개되지 않습니다. 2026-12-17 조회</p></div>`;
}
/* Web of Science 색인 배지. data/journal_wos.json(Clarivate Master Journal List 공개 검색) → journals.js wos */
function ktWosOf(s){const v=String(s?.venue||'').replace(/\s+20\d\d$/,''),I=window.KT_JOURNALS?.items||{};return (I[v]||I[v==='PLoS ONE'?'PLOS ONE':'']||{}).wos||null;}
function ktIndexMeaning(code){
 const D={
  SCIE:'Science Citation Index Expanded · 자연과학·공학·의학 분야의 학술지를 평가·색인하는 Web of Science 핵심 컬렉션입니다. 흔히 말하는 SCI급의 대표적인 현재 색인입니다.',
  SCI:'Science Citation Index · 과거에 사용되던 과학기술 분야 색인 명칭입니다. 현재 저널 정보에서는 통상 SCIE 여부를 확인합니다.',
  SSCI:'Social Sciences Citation Index · 사회과학 분야 학술지를 평가·색인하는 Web of Science 핵심 컬렉션입니다.',
  AHCI:'Arts & Humanities Citation Index · 예술·인문학 분야 학술지를 평가·색인하는 Web of Science 핵심 컬렉션입니다.',
  ESCI:'Emerging Sources Citation Index · Web of Science의 등재 초기·신흥 학술지 컬렉션입니다. SCIE·SSCI·AHCI와는 구분해 표시합니다.',
  SCOPUS:'Scopus · Elsevier가 운영하는 초록·인용 데이터베이스입니다. Web of Science 색인과는 별도의 데이터베이스입니다.',
  KCI:'Korea Citation Index · 한국연구재단이 운영하는 국내 학술지 인용·색인 데이터베이스입니다.'
 };
 return D[code]||'학술지 색인 데이터베이스에 등재되었음을 뜻합니다. 등재 사실만으로 개별 논문의 연구 품질이 보장되는 것은 아닙니다.';
}
function ktWos(s){
 const w=ktWosOf(s);if(!w)return '';
 const codes=w.split('+'),sc=codes.includes('SCIE');
 const tip=codes.map(k=>k+': '+ktIndexMeaning(k)).join('\n\n')+'\n\n조회 기준: Clarivate Master Journal List '+(window.KT_JOURNALS?.wos_asof||'기준일 미상')+'. 색인은 저널 단위 정보이며 논문 자체의 품질 등급은 아닙니다.';
 return ` <span class="wosb ${sc?'wos-scie':'wos-esci'} gl" tabindex="0" data-tip-t="저널 색인: ${esc(w.replace('+',' · '))}" data-tip="${esc(tip)}" title="${esc(tip)}" aria-label="${esc('저널 색인 '+w+'. 마우스를 올리면 의미를 확인할 수 있습니다.')}">${sc?'SCIE':w}</span>`;
}
/* 저널명에 마우스를 올리거나 누르면 뜨는 저널 정보. 자체 점수를 만들지 않고 외부 지표만 나열한다. */
function ktJcr(s){
 const q=s.jcr_quartile||s.jcr_q||null,field=s.jcr_category||s.jcr_field||null,year=s.jcr_year||null;
 const v=q?String(q).toUpperCase():'미확인';
 const tip=[field?'JCR 분야: '+field:'JCR 분야: 미확인',year?'JCR 기준 연도: '+year:'JCR 기준 연도: 미확인','JCR 사분위는 분야별 저널 순위이며 개별 논문의 품질 점수가 아닙니다.'].join(' · ');
 return `<span class="jif ${q?'':'none'}" title="${esc(tip)}">${q?esc(v):'JCR Q 미확인'}</span>`;
}
function ktAuthorRole(s){
 const r=s.author_role||s.author_position||s.contributor_role||'';
 const map={first:'제1저자',first_author:'제1저자','제1저자':'제1저자',corresponding:'교신저자',corresponding_author:'교신저자','교신저자':'교신저자','co-first':'공동 제1저자',co_first:'공동 제1저자','공동제1저자':'공동 제1저자','co-author':'공동저자',coauthor:'공동저자','공동저자':'공동저자'};
 const v=map[String(r).toLowerCase()]||r;
 return v?`<span class="ius">${esc(v)}</span>`:'<span class="ius">미확인</span>';
}
function ktJournal(s){
 const v=String(s.venue||'확인 필요'),key=v.replace(/\s+20\d\d$/,''),I=window.KT_JOURNALS?.items||{},x=I[key]||I[key==='PLoS ONE'?'PLOS ONE':''],f=KT_JIF[key],L=[];
 if(x){
  const H=[...new Map(Object.values(I).map(j=>[j.p+j.h,j.h])).values()];
  L.push('Web of Science 색인: '+(x.wos?x.wos.replace('+',' · '):'핵심 컬렉션(SCIE·SSCI·AHCI·ESCI)에서 확인 안 됨')+(x.wos_note?` (${x.wos_note})`:'')+` · Clarivate 목록 ${window.KT_JOURNALS.wos_asof||''} 조회, 현재 목록은 SCI를 따로 구분하지 않음`);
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
/* 논문명은 원문 PDF가 등록된 경우 기존 PDF 모달로 연다. */
function ktTitleLink(s){
 const f=(window.KT_PDFS||{})[(s.doi||'').toLowerCase()];
 if(f)return '<a href="'+esc(f.f)+'" data-pdf="'+esc(f.f)+'" data-pdft="'+esc(s.title)+'" data-pdfs="'+esc([s.venue,s.year,f.v,f.l,'doi:'+s.doi].filter(Boolean).join(' · '))+'" title="원문 PDF 보기">'+esc(s.title)+' <span class="pdft">PDF</span></a>';
 const u=s.doi?'https://doi.org/'+s.doi:s.url;return u?'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(s.title)+' ↗</a>':esc(s.title)+' <small>원문 확인 필요</small>';}
function ktLimits(s){
 return [s.expert?`<span class="nbox">${ktText(s.expert)}</span>`:'',s.coi?`<span class="coi"><b>이해관계</b> ${ktText(s.coi)}</span>`:''].filter(Boolean).join('')||'<span class="spec-none">—</span>';
}
function ktNote(s,p){
 const k=s.knowledge_ids?.study_id?s.knowledge_ids.study_id.slice(6,14):'NOID',N=window.KT_NOTES||{},v=N[k+'@'+p.id]||N[k];
 return v?`<span class="sig"><b>Key message</b> ${esc(v)}</span>`:'';
}
function ktSpecMore(b){
 const g=b.closest('tbody'),open=b.getAttribute('aria-expanded')!=='true';
 g.querySelectorAll('tr[data-extra]').forEach(x=>x.hidden=!open);b.setAttribute('aria-expanded',String(open));
 b.textContent=open?'접기':`나머지 ${b.dataset.n}건 더 보기`;if(!open)g.scrollIntoView({block:'start'});
}
/* 논문 1편 = 1행. 제품 정보는 왼쪽 칸 하나로 병합한다. */
function ktSpecGroup(p){
 const MAX=10,S=ktPapers(p),o=ktOther(p).length,f=ktSpecPerf(p),r=p.technical.perf?.refs?.[0],more=S.length-MAX;
 const row=(k,v)=>`<div><dt>${/^(민감도|위양성률)$/.test(k)?`<span class="gl" tabindex="0" data-tip-t="${k}" data-tip="${esc(ktExplain(k,String(v).replace(/<small>.*?<\/small>/g,'').replace(/<[^>]+>/g,' ').trim().match(/^[\d.~]+%$/)?.[0]||'').replace(/\n:.*$/,''))}">${k}</span>`:k}</dt><dd>${v||'<span class="spec-none">확인 필요</span>'}</dd></div>`,txt=v=>v?ktText(v):'';
 const src=r?.url?` <a href="${esc(r.url)}" target="_blank" rel="noopener" title="${ktText(r.t)} · ${ktText(r.src)}">출처 ↗</a>`:'';
 const info=`<th scope="rowgroup" class="c-prod" rowspan="${Math.max(S.length,1)+(more>0?1:0)}"><div class="prod"><a class="prod-n" href="#/p/${esc(p.id)}">${esc(p.product)}</a><dl>${row('회사',vLink(p.vendor))}${row('입력',txt(p.general.input_data))}${row('대상',txt(p.technical.population))}${row('출력',txt(p.technical.output))}${row('민감도',f.sens)}${row('위양성률',f.fpr)}${f.other?row('기타 지표',f.other):''}${src?row('수치',src):''}${row('논문',S.length+'건')}</dl></div></th>`;
 if(!S.length)return `<tbody><tr>${info}<td colspan="8" class="spec-none">등록된 논문 없음${o?` · <a href="#/p/${esc(p.id)}">기타 자료 ${o}건</a>`:''}</td></tr></tbody>`;
 return `<tbody>${S.map((s,i)=>`<tr${i>=MAX?' data-extra hidden':''}>${i?'':info}<td class="p-ti">${ktTitleLink(s)}</td><td>${ktJournal(s)}${ktWos(s)}${ktJif(s)}<div class="jcr-cell">${ktJcr(s)}</div></td><td class="p-yr">${s.year||'—'}</td><td>${ktAuthorRole(s)}</td><td class="p-ap">${ktAppraise(s)}</td><td>${ktText(s.n||s.subj||'확인 필요')}</td><td>${ktText(s.result||'확인 필요')}${ktNote(s,p)}</td><td class="p-li">${ktLimits(s)}</td></tr>`).join('')}${more>0?`<tr class="spec-more"><td colspan="8"><button type="button" aria-expanded="false" data-n="${more}" onclick="ktSpecMore(this)">나머지 ${more}건 더 보기</button></td></tr>`:''}</tbody>`;
}
function resView(L){
 return `<div class="vertical-spec"><p class="ius spec-note">위양성률은 공개된 특이도로 계산한 값입니다(100 − 특이도). 제품마다 평가 대상과 기준이 달라 수치로 제품 간 우열을 비교할 수 없습니다.<br>평가: ○ 해당 · × 해당 없음 · – 미기재(연구 설계 문구와 제목 기준). 색인과 JIF는 저널 기준 정보이며 JIF·JCR Q는 논문 자체의 품질 점수가 아닙니다. JIF는 공개 출처와 기준 연도를 함께 표시합니다. JCR Q와 저자 역할은 논문별 근거가 확인된 경우에만 표시하고, 확인되지 않은 값은 미확인으로 남깁니다. 저널명에 마우스를 올리면 발행처, h-index, 전문가 등급(JUFO), MEDLINE 색인 여부가 나옵니다. 의의는 정리된 요약을 바탕으로 작성한 해석이며 저자의 결론과 다를 수 있습니다.</p><div class="spec-wrap"><table class="spec-table"><thead><tr>${[['제품','c-prod'],['논문명','p-ti'],['저널 · 색인 · JIF · JCR Q','p-jo'],['출판연도','p-yr'],['저자 역할','p-role'],['평가','p-ap'],['대상','p-n'],['주요 결과 · 의의','p-re'],['참고','p-li']].map(([t,c])=>`<th scope="col" class="${c}">${t}</th>`).join('')}</tr></thead>${L.map(ktSpecGroup).join('')}</table></div></div>`;
}
/* 원문 링크: 전문이 공개된 논문은 Europe PMC 전문을 먼저, 출판사(DOI) 페이지는 함께 표시. 출판사 사이트가 열리지 않아도 원문을 볼 수 있게 한다. */
function ktOrigLinks(f,u,label='원문'){
 const a=(h,t)=>`<a href="${esc(h)}" target="_blank" rel="noopener">${t} ↗</a>`;
 return f?.pmcid?a(`https://europepmc.org/article/PMC/${f.pmcid}`,label)+(u?' · '+a(u,'출판사 페이지'):''):u?a(u,label):'';
}
/* 주요 결과 표: highlights의 tables. 셀 [AI 없이, AI 보조, 차이, 95% CI 하한, 상한, p] 또는 단일 값 */
function ktResTable(t){
 const cell=c=>{if(!Array.isArray(c))return `<b>${esc(c)}</b>`;
  const [a,b,d,lo,hi,p]=c,sig=/^</.test(p)||+p<.05,zero=+lo<=0&&+hi>=0,n=v=>String(v).replace('-','−');
  return `<span class="rt-v">${esc(a)} → <b>${esc(b)}%</b></span><span class="rt-d${sig?'':' ns'}">${+d>0?'+':''}${esc(n(d))}%p${sig?'':' · 유의한 차이 없음'}</span><small>95% CI ${esc(n(lo))}~${esc(n(hi))} · p${/^</.test(p)?'':'='}${esc(p)}${sig&&zero?'<br>신뢰구간에 0이 포함되어 해석에 주의':''}</small>`};
 return `<h5 class="rt-t">${esc(t.t)}</h5><div class="rt-w" tabindex="0" role="region" aria-label="${esc(t.t)}"><table class="rt"><thead><tr>${t.head.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(([l,s,...C])=>`<tr><th scope="row">${esc(l)}${s?`<small>${esc(s)}</small>`:''}</th>${C.map((c,i)=>`<td data-l="${esc(t.head[i+1])}">${cell(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="rvs">출처: ${esc(t.src)} · 소수점 첫째 자리로 반올림해 표시 값의 차이와 0.1%p 다를 수 있음 · CI (Confidence Interval, 신뢰구간)</p>`;
}
/* 논문 요약 모달 (index.html openRev에서 호출). 비어 있는 항목은 표시하지 않는다. */
let KT_FIG=null;function ktFigs(){const j=u=>fetch(u).then(r=>r.ok?r.json():{works:{}}).catch(()=>({works:{}}));return KT_FIG||(KT_FIG=Promise.all([j('data/figures.json?v=20261228-s3'),j('data/figure_redraw.json?v=20261230-pl'),j('data/paper_summary.json?v=20261231-cver18')]).then(([a,b,c])=>({...a,redraw:b.works||{},redraw_asof:b.asof,summary:c.works||{}})));}
/* 원문 그림을 쓸 수 없는 논문: 논문 공개 수치로 새로 그린 도표 (data/figure_redraw.json) */

/* Heuron PD featured papers only. Source-specific interpretations for the Evidence tab review dialog. */
function ktPdReview(d,p,sec,dl,figs,s,b,f){
 if(String(p.id)!=='820')return '';
 const table=(head,rows)=>`<div style="width:100%;min-width:0"><table style="width:100%!important;min-width:0!important;max-width:100%!important;table-layout:fixed;border-collapse:collapse;text-align:left;font-variant-numeric:tabular-nums"><thead><tr>${head.map(h=>`<th style="padding:8px 6px;white-space:normal!important;overflow-wrap:anywhere;border-bottom:1px solid currentColor">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,i)=>`<td style="padding:7px 6px;white-space:normal!important;overflow-wrap:anywhere;border-bottom:1px solid rgba(128,128,128,.24)">${i===0?'<b>'+esc(v)+'</b>':esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

 const originalFigures=(labels)=>{
  const found=labels.map(label=>f?.figs?.find(g=>g.label===label)).filter(Boolean);
  if(!found.length)return '';
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;margin:12px 0 4px;align-items:start">${found.map(g=>`<figure style="margin:0;min-width:0;border:1px solid rgba(128,128,128,.22);border-radius:8px;overflow:hidden;padding:10px"><button type="button" class="kt-fig-zoom" aria-label="그림 확대 보기" title="클릭하여 확대" style="display:block;width:100%;padding:0;border:0;background:transparent;cursor:zoom-in"><img src="${esc(g.img)}" alt="${esc(g.label)}" loading="lazy" style="display:block;max-width:100%;width:100%;max-height:380px;object-fit:contain;background:white"></button><figcaption style="margin-top:8px;line-height:1.6;font-size:.93em"><b>${esc(g.label)}</b><p style="margin:4px 0">${esc(ktPdFigureNote(d,p,g.label))}</p></figcaption></figure>`).join('')}</div><p class="rvs" style="margin:5px 0 12px">원문 그림 · ${esc(String(f.license_xml||f.license||'라이선스 원문 확인').toUpperCase())} · <a href="${esc(f.url)}" target="_blank" rel="noopener">그림 출처 ↗</a></p>`;
 };
 const isWallert=d==='10.1186/s41747-026-00832-w',isPark=d==='10.3348/kjr.2025.0208';
 const methodsFigures=isWallert?originalFigures(['Fig. 1','Fig. 2','Fig. 4']):isPark?originalFigures(['Fig. 1','Fig. 2','Fig. 3']):'';
 const resultFigures=isWallert?originalFigures(['Fig. 3']):isPark?'':figs;
 const limitFigures=isPark?originalFigures(['Fig. 4','Fig. 5','Fig. 6']):'';
 const paper=(title,url,info,summary,bg,methods,results,meaning,limits,review,figNote='')=>`<h3 class="rv2k">${esc(title)}</h3><p class="rv2m">${esc(info)} ${ktWos(s)} · ${ktOrigLinks(f,url,'논문 원문')}${b?.pmid?` · <a href="https://pubmed.ncbi.nlm.nih.gov/${esc(b.pmid)}/" target="_blank" rel="noopener">PubMed ↗</a>`:""}</p><p class="rv2t">${esc(d==="10.1186/s41747-026-00832-w"?"Diagnostic accuracy and reliability of susceptibility map-weighted imaging in patients with clinically uncertain parkinsonian syndromes":s.title)}</p>${sec('핵심 요약',`<p>${summary}</p>`)}${sec('연구 배경',`<p>${bg}</p>`)}${sec('연구 방법',dl(methods)+methodsFigures)}${sec('주요 결과',results+(!isWallert&&!isPark?figNote:'')+resultFigures)}${sec('임상적 의의',`<p>${meaning}</p>`)}${sec('한계 · 저자 제시',`<p>${limits}</p>`+limitFigures)}${sec('검토 의견 · 논문 외 해석',`<p>${review}</p>`)}`;
 if(d==='10.1186/s41747-026-00832-w')return paper('임상적으로 불확실한 파킨슨증후군에서 AI 미사용 대비 판독 정확도 향상(79.5% → 87.0%) 확인(후향적 판독자 연구)','https://doi.org/'+d,'Wallert et al. · European Radiology Experimental 10(1):184 · 2026-11-14 · Amsterdam UMC 등','CUPS 환자 180명에서 전문의 4명의 평균 정확도는 <b>79.5% → 87.0%</b>, Fleiss κ는 <b>0.65 → 0.86</b>. 특이도가 71.3%에서 86.8%로 개선된 반면 민감도는 87.8%에서 87.3%로 거의 동일.','CUPS는 임상 진찰만으로 퇴행성 원인(파킨슨병 등)과 비퇴행성 원인(약물 유발 등)을 감별하기 어려운 파킨슨증후군. SMWI는 흑질 나이그로좀-1의 고신호를 시각화하여 신경퇴행 관련 변화 평가. 기존 MRI에 추가할 수 있는 진단 보조 기법인지 검토.',[['대상','DAT-SPECT 시행 CUPS 180명 · 퇴행성 84명, 비퇴행성 96명 · 평균 67.9세'],['설계','후향적 선별 후 동의 및 연구용 MRI 촬영'],['장비','단일 3T Philips Ingenia · SMWI 약 5분'],['연구 모델','Heuron IPD 1.0.1.9(정상/비정상 분류) · Heuron NI 1.0.0.18(고신호 부피 정량)'],['NI의 의의','육안으로 모호한 고신호 감소를 객관적으로 표현하는 영상 지표이며, 도파민 신경세포 수를 직접 측정하지 않음.'],['판독','전문의 4명(경력 8~30년) · AI 미사용 후 AI 보조 순차 재판독'],['기준 표준','DAT-SPECT를 반영한 신경과 최종 임상 진단']],table(['지표','AI 미사용','AI 보조','AI 자동 분석'],[['정확도','79.5%','87.0%','86.0%'],['민감도','87.8%','87.3%','90.5%'],['특이도','71.3%','86.8%','81.9%'],['판단 불가','8.3%','6.0%','–'],['Fleiss κ','0.65','0.86','–']])+'<p>판독자 4명 평균, AI 자동 분석은 IPD 결과(178명). 정확도는 판단 불가·누락 사례 제외.</p><h5>판독자별 정확도 (Figure 3)</h5>'+table(['판독자','AI 미사용','AI 보조','유의한 개선'],[['1','82.8%','85.7%','아니오'],['2','82.6%','86.2%','아니오'],['3','80.1%','85.7%','예'],['4','72.6%','90.6%','예']])+'<p>R4 특이도 47.6% → 90.0%, 위양성 43건 → 8건. R2·R4 민감도는 각각 96.2% → 89.3%, 97.6% → 91.1%로 감소.</p>','과잉 판독 경향이 있는 판독자의 위양성 감소와 판독자 간 편차 축소를 뒷받침. 저자는 SMWI를 DAT 영상의 MRI 기반 대안 후보로 제시했으나 전향적 검증 필요.','DAT-SPECT와 MRI 간격 평균 1.8년(최대 4.5년), 단일 장비·프로토콜, 판독 사이 지정된 washout 없음, 병리 확진 부재 및 비정형 파킨슨증 소수.','Table 3의 전체 180명 기준 정답률을 자체 계산하면 판단 불가·누락을 오답 처리했을 때 72.9% → 80.8%. AI 자동 분석 86.0%와 보조 판독 87.0%는 기술적 비교로, AI 보조의 추가 효과를 확정할 수 없음. DAT-SPECT가 기준 표준에 포함되므로 대체·동등성을 입증하지 못함.','<p class="rvs">원문 본문 및 Table 3 대조 · 아래 그림마다 실제 해석 표시.</p>');
 if(d==='10.3348/kjr.2025.0208')return paper('나이그로좀-1 판독에서 AI 미사용 대비 판독자 간 일치도 향상(κ 0.73 → 0.87) 확인(후향적 교차 판독 연구)','https://doi.org/'+d,'Park et al. · Korean Journal of Radiology 26(8):771–781 · 2025','139명 교차 판독에서 4명 중 3명의 특이도가 유의하게 개선. 판독자 간 일치도는 <b>κ 0.73 → 0.87</b>, 경험이 적은 판독자의 순재분류 개선(NRI)은 12.8%로 경험이 많은 판독자의 0.8%보다 큼.','흑질 나이그로좀-1의 정상 고신호 소실은 파킨슨병의 영상학적 표지 중 하나지만, 모호한 영상과 판독자 경험에 따라 판독 결과가 달라질 수 있음.',[['대상','파킨슨병 59명, 정상 대조군 80명 · 총 139명'],['설계','후향적 진단 환자-대조군 연구 · 2개월 간격 교차 판독'],['검사','3T SMwI · 좌우 나이그로좀-1 각각 정상/비정상 평가'],['연구 모델','Heuron IPD v1.0.1.0 · YOLOX 및 SparseInst'],['판독','숙련 신경영상 전문의 2명, 경험이 적은 전공의 2명'],['기준 표준','임상 진단 및 파킨슨병 환자의 DaT PET 결과']],table(['지표','AI 미사용','AI 보조','p값'],[['특이도 A','86%','94%','0.004'],['특이도 C','91%','97%','0.024'],['특이도 D','90%','97%','0.012'],['Fleiss κ','0.73','0.87','–']])+table(['순재분류 개선(NRI)','결과'],[['숙련 판독자','0.8%'],['경험 적은 판독자','12.8%'],['판독자 D','15.3%'],['판독자 C','10.3%'],['판독자 A','7.3%'],['판독자 B','−5.7% (비유의)']]),'경험이 적은 판독자의 분류 개선과 판독 표준화 가능성 제시. 다만 AI와 사람 모두 오류가 발생할 수 있어 원영상 검토 중요.','정상 대조군 DaT PET 미시행, 감별 대상 질환군 부재, 연령 분포 불균형, 편의 표본 및 실제 전뇌 MRI 판독과 다른 실험 환경.','확진 파킨슨병과 건강 대조군의 구분 성능은 원인 감별이 어려운 실제 환자군에 그대로 적용할 수 없음. NRI는 단순 정확도 차이와 다른 지표이며, Figure 4~6은 AI 과신 위험 제시.','<p class="rvs">원문 본문 대조 · Figure 4~6의 오분류 사례도 함께 확인 필요.</p>');
 if(d==='10.3174/ajnr.a8585')return paper('파킨슨병 감별에서 FP-CIT PET 대비 AI 단독 판정의 높은 일치도(민감도 97.0%, 특이도 95.7%) 확인(후향적 외부 검증)','https://doi.org/'+d,'Suh et al. · AJNR 46(5):999–1006 · 2025','237명 외부검증에서 Heuron IPD는 환자 단위 민감도 97.0%, 특이도 95.7% 보고. Heuron NI 부피는 H&Y 3–5에서 1–2.5보다 유의하게 작음.','나이그로좀-1 고신호의 소실 및 감소는 파킨슨병의 영상학적 표지이며, 자동 분류와 정량화가 감별진단에 도움이 되는지 평가.',[['대상','학습 450명 · 외부 검증 237명(파킨슨병 168명, 본태성 떨림 58명, 약물유발 파킨슨증 11명)'],['연구 모델','Heuron IPD v1.0.1.10 · Heuron NI v1.0.0.19'],['기준 표준','18F-FP-CIT PET'],['H&Y','Hoehn & Yahr: 파킨슨병의 운동 증상 병기. 1–2.5와 3–5로 나누어 분석']],table(['모델 / 단위','민감도','특이도','AUC'],[['IPD · 좌','95.1%','95.9%','0.967'],['IPD · 우','94.6%','95.8%','0.976'],['IPD · 환자','97.0%','95.7%','미보고'],['NI · 좌','87.8%','83.6%','0.915'],['NI · 우','89.2%','85.9%','0.928'],['NI · 환자','96.4%','73.9%','미보고']])+'<h5>H&Y 병기별 Heuron IPD 성능</h5>'+table(['병기','민감도','특이도','AUC'],[['1–2.5','97.8%','93.6%','0.957'],['3–5','97.9%','80.0%','0.889']])+'<p>병기 간 AUC 차이 비유의(p = 0.55). 출처: Online Supplemental Data. </p><h5>Heuron NI 고신호 부피 (평균 ± SD)</h5>'+table(['병기','부피 (mm³)'],[['1–2.5','1.98 ± 1.63'],['3–5','1.43 ± 1.19']])+'<p>p = 0.008. 진행 병기에서 고신호 부피가 작은 경향을 보였으나 신경세포 수 또는 개인의 병기를 직접 측정하는 지표는 아님.</p>','IPD와 NI 연구 결과는 나이그로좀-1의 분류와 정량을 통한 감별진단 보조 및 병기별 영상 표지의 연관성을 뒷받침.','후향적 자료이며 오분류 발생. 임상·영상 종합 평가와 다양한 환경에서의 추가 검증 필요.','H&Y 병기별 성능은 표본 구성과 신뢰구간을 고려 필요. 3–5군 특이도의 95% CI는 28.4–99.5%로 넓음. NI의 병기별 단면 비교는 longitudinal 추적 성능이나 뉴로멜라닌(NM) 성능 증명 아님.','<p>좌우 AUC는 흑질 단위에서 평가한 값이며, 환자 단위 민감도·특이도와 구분 필요.</p>');
 return '';
}
function ktPdFigureNote(d,p,label){
 if(String(p.id)!=='820')return '';
 const notes={
 '10.1186/s41747-026-00832-w':{
 'Fig. 1':'환자 선별 및 각 판독자의 정답·오답·판단 불가 흐름. 정확도 계산에서 판단 불가를 제외하므로 전체 180명 기준 정답률과 구분하여 해석 필요.',
 'Fig. 2':'A: 중뇌를 기준으로 SMWI 단면 설정. B: 비퇴행성 환자는 나이그로좀-1 고신호가 보이고 DAT-SPECT도 정상. C: 파킨슨병 환자는 고신호가 소실되고 DAT-SPECT도 비정상. MRI는 도파민 신경세포를 직접 세는 검사가 아님.',
 'Fig. 3':'정확도: 모든 판독자에서 향상되었으나 판독자 3·4만 통계적으로 유의하게 개선. 민감도: 판독자 2·4에서 감소. 특이도: 모든 판독자에서 향상되었으며 판독자 4의 개선 폭(47.6% → 90.0%)이 가장 큼. 정확도 향상은 주로 위양성 감소에 기인.',
 'Fig. 4':'실제 판독지는 연속 SMWI 영상에서 정상~비정상 5단계와 영상 품질 기록. 판단 불가가 존재하는 실제 영상 평가를 이해하는 데 참고.'},
 '10.3348/kjr.2025.0208':{
 'Fig. 1':'선별 과정: 파킨슨병 59명과 건강 대조군 80명 비교. 실제 CUPS 감별 환자군과 다르므로 적용 범위 구분 필요.',
 'Fig. 2':'AI가 좌우 흑질을 검출하고 나이그로좀-1 고신호의 비정상 가능성과 부피를 계산하여 판독에 참고할 결과 제시.',
 'Fig. 3':'A: 정상에서는 저신호–고신호–저신호의 3층 구조 관찰. B: 파킨슨병에서는 이 구조 소실. 두 영역을 AI가 각각 분류하는 근거.',
 'Fig. 4':'A: 정상 고신호가 보이는데 우측 비정상으로 분류한 위양성. B: 위치가 다르고 3층 구조가 불분명한 고신호를 정상으로 판단한 위음성. AI 결과를 원영상과 함께 확인해야 하는 이유.',
 'Fig. 5':'모호한 고신호가 남은 파킨슨병 환자 2명. AI를 본 뒤 일부 판독자가 비정상에서 정상으로 변경. 도움뿐 아니라 잘못된 AI 결과에 영향을 받을 가능성도 제시.',
 'Fig. 6':'DaT PET·임상 진단은 파킨슨병이지만 AI와 판독자 4명 모두 SMWI를 정상으로 평가한 사례. 정상 SMWI만으로 퇴행성 파킨슨증을 배제할 수 없음.'}
 };return notes[d]?.[label]||'';
}

/* 논문 요약 상세 원고 (data/paper_summary.json). 요약 → 주요 결과 → 그림 해석 → 임상적 의미 → 출처 순서로 표시한다. */
function ktVBars(c){
 const f=v=>v>=1000?v.toLocaleString('en-US'):v;const W=560,H=250,L=44,T=36,B=34,w=(W-L-8)/c.x.length,y=v=>H-B-(H-T-B)*v/c.max,b=Math.min(28,w*.34),ticks=[];
 for(let v=0;v<=c.max;v+=c.step)ticks.push(v);
 const label=c.series.map(q=>`${q.l} ${c.x.map((x,i)=>`${x} ${f(q.v[i])}${c.unit}`).join(', ')}`).join('. ');
 return `<div class="psv"><p class="psk">${c.series.map(q=>`<span><i style="background:${q.c}"></i>${esc(q.l)}</span>`).join('')}</p><div class="psx"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><text x="4" y="12">${esc(c.y)}</text>${ticks.map(v=>`<line x1="${L}" x2="${W-8}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-7}" y="${y(v)+4}" text-anchor="end">${f(v)}</text>`).join('')}${c.x.map((x,i)=>{const m=L+w*(i+.5),n=c.series.length;return c.series.map((q,j)=>{const x0=m+(j-n/2)*(b+3)+1.5;return `<rect x="${x0}" y="${y(q.v[i])}" width="${b}" height="${H-B-y(q.v[i])}" fill="${q.c}"/><text class="n" x="${x0+b/2}" y="${y(q.v[i])-5}" text-anchor="middle">${f(q.v[i])}</text>`}).join('')+`<text x="${m}" y="${H-12}" text-anchor="middle">${esc(x)}</text>`}).join('')}</svg></div></div>`;
}
/* 7개 섹션 논문 요약 (2026-12-30 통합 프롬프트). R.methods가 있는 원고만 이 형식으로 표시하고, 나머지는 기존 5개 섹션 유지 */
function ktForest(c){
 const W=640,L=190,R0=150,T=10,rh=30,H=T+rh*c.rows.length+30,x=v=>L+(W-L-R0)*(v-c.min)/(c.max-c.min);
 const ticks=[];for(let v=c.min;v<=c.max+1e-9;v+=c.step)ticks.push(+v.toFixed(2));
 const label=c.rows.map(r=>`${r.l} ${r.v} (${r.lo}~${r.hi})`).join('. ');
 return `<div class="psv"><div class="psx"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.y+'. '+label)}">${ticks.map(v=>`<line x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${H-26}"/><text x="${x(v)}" y="${H-10}" text-anchor="middle">${v.toFixed(2)}</text>`).join('')}<line x1="${x(1)}" x2="${x(1)}" y1="${T}" y2="${H-26}" style="stroke:#333;stroke-width:1.4"/>${c.margin?`<line x1="${x(c.margin)}" x2="${x(c.margin)}" y1="${T}" y2="${H-26}" style="stroke:#c0392b;stroke-dasharray:4 3;stroke-width:1.4"/>`:''}${c.rows.map((r,i)=>{const y=T+rh*i+rh/2;return `<text x="4" y="${y+4}">${esc(r.l)}</text><line x1="${x(r.lo)}" x2="${x(r.hi)}" y1="${y}" y2="${y}" style="stroke:#1f5fa8;stroke-width:2.4"/><rect x="${x(r.v)-5}" y="${y-5}" width="10" height="10" fill="#1f5fa8"/><text class="n" x="${W-R0+10}" y="${y+4}">${r.v.toFixed(2)} (${r.lo.toFixed(2)}~${r.hi.toFixed(2)})</text>`}).join('')}</svg></div><p class="psk">${esc(c.y)}${c.margin?` · 붉은 점선: 비열등성 한계 ${c.margin}`:''} · 검은 선: 기준(1.00)</p></div>`;
}
function ktTips(html,T){
 if(!T?.length)return html;const used=ktTips.used;
 for(const [k,v] of T){if(used.has(k))continue;const e=esc(k);let i=html.indexOf(e);
  while(i>=0&&(html.lastIndexOf('<',i)>html.lastIndexOf('>',i)||html.lastIndexOf('<svg',i)>html.lastIndexOf('</svg>',i)))i=html.indexOf(e,i+1);
  if(i<0)continue;
  html=html.slice(0,i)+`<span class="pstip" tabindex="0" role="button" aria-label="${e}: ${esc(v)}">${e}<span class="pstip-b" role="tooltip">${esc(v)}</span></span>`+html.slice(i+e.length);used.add(k);}
 return html;
}
ktTips.used=new Set();
document.addEventListener('pointerover',e=>ktTipFit(e.target));document.addEventListener('focusin',e=>ktTipFit(e.target));
function ktTipFit(t){const a=t?.closest?.('.pstip');if(!a)return;const b=a.querySelector('.pstip-b');if(!b)return;b.style.left='0px';requestAnimationFrame(()=>{const r=b.getBoundingClientRect(),m=a.closest('.mb,.ps')?.getBoundingClientRect()||{left:0,right:innerWidth},over=r.right-Math.min(m.right,innerWidth)+8;if(over>0)b.style.left=Math.max(-(a.getBoundingClientRect().left-Math.max(m.left,0)-8),-over)+'px';});}
function ktFlowSvg(c){
 const C=c.cols,W=640,cw=150,gap=(W-cw*C.length)/(C.length-1),bh=46,bg=10;
 const hs=C.map(col=>col.boxes.length*bh+(col.boxes.length-1)*bg),H=Math.max(...hs)+44,top=30;
 const cx=i=>i*(cw+gap);
 let g='';
 C.forEach((col,i)=>{const y0=top+(H-44-hs[i])/2;
  g+=`<text x="${cx(i)+cw/2}" y="16" text-anchor="middle" style="font-weight:700;fill:#555">${esc(col.h||'')}</text>`;
  col.boxes.forEach((b,j)=>{const y=y0+j*(bh+bg),L=[].concat(b.t);const fill=b.k==='ai'?'#e8f0fb':b.k==='end'?'#fdf1e6':'#f4f5f7',st=b.k==='ai'?'#1f5fa8':b.k==='end'?'#d0802b':'#9aa0a6';
   g+=`<rect x="${cx(i)}" y="${y}" width="${cw}" height="${bh}" rx="8" style="fill:${fill};stroke:${st};stroke-width:1.2"/>`+L.map((t,k)=>`<text x="${cx(i)+cw/2}" y="${y+bh/2+4+(k-(L.length-1)/2)*15}" text-anchor="middle" style="fill:#222;${k?'font-size:11px;fill:#555':'font-weight:600'}">${esc(t)}</text>`).join('');});
  if(i<C.length-1){const ym=top+(H-44)/2;g+=`<line x1="${cx(i)+cw+4}" x2="${cx(i+1)-8}" y1="${ym}" y2="${ym}" style="stroke:#666;stroke-width:1.6"/><path d="M${cx(i+1)-8},${ym-5} L${cx(i+1)-1},${ym} L${cx(i+1)-8},${ym+5}Z" style="fill:#666"/>`+(col.a?`<text x="${cx(i)+cw+gap/2}" y="${ym-8}" text-anchor="middle" style="font-size:11px;fill:#555">${esc(col.a)}</text>`:'');}
 });
 return `<div class="psv psflowv"><div class="psx"><svg viewBox="-2 0 ${W+4} ${H}" role="img" aria-label="${esc(c.label||'연구 흐름')}">${g}</svg></div></div>`;
}
function ktMatrix(m){
 return `<div class="pst psmx" tabindex="0" role="region" aria-label="${esc(m.t||'비교 방식')}">${m.t?`<h5>${esc(m.t)}</h5>`:''}<table><thead><tr><th scope="col">${esc(m.head[0])}</th>${m.head.slice(1).map(h=>`<th scope="col" style="text-align:center">${esc(h)}</th>`).join('')}</tr></thead><tbody>${m.rows.map(([l,...C])=>`<tr><th scope="row">${esc(l)}</th>${C.map(c=>`<td style="text-align:center">${c?'<span class="psdot" aria-label="포함">●</span>':'<span aria-label="미포함" style="color:#bbb">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table>${m.note?`<p class="rvs">${esc(m.note)}</p>`:''}</div>`;
}
function ktPaperSummary7(R,s,li,paras,table,fig,sec,src){
 ktTips.used=new Set();const t=h=>ktTips(h,R.terms);
 const flow=R.flow?.length?`<ol class="psflow">${R.flow.map(([k,v])=>`<li><b>${esc(k)}</b> ${esc(v)}</li>`).join('')}</ol>`:'';
 const res=(R.results||[]).map(b=>b.forest?`${b.t?`<h5>${esc(b.t)}</h5>`:''}${ktForest(b.forest)}${b.src?`<p class="rvs">원문 그림 아님 · ${esc(b.src)}</p>`:''}`:table(b)+(b.note?`<p class="rvs">${esc(b.note)}</p>`:'')).join('');
 const blocks=L=>(L||[]).map(b=>`<div class="psbk">${blk(b)}</div>`).join('');
 const blk=b=>b.fold?`<details class="psfold"><summary>${esc(b.fold)}</summary><div class="psfoldb">${blocks(b.blocks)}</div></details>`:b.bul?`${b.t?`<h5 class="psbh">${esc(b.t)}</h5>`:''}<ul class="psbul">${b.bul.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:b.p?paras([b.p]):b.list?li(b.list):b.fig?fig(b.fig):b.forest?`${b.t?`<h5>${esc(b.t)}</h5>`:''}${ktForest(b.forest)}${b.src?`<p class="rvs">원문 그림 아님 · ${esc(b.src)}</p>`:''}`:b.head?table(b)+(b.note?`<p class="rvs">${esc(b.note)}</p>`:''):'';
 const story=R.findings?.length?R.findings.map((f,i)=>`<div class="psfd"><h5 class="psfh"><i>결과 ${String(i+1).padStart(2,"0")}</i>${esc(f.h)}</h5>${blocks(f.blocks)}</div>`).join(''):'';
 const nh=(n,x)=>`<i class="psn">0${n}</i>${x}`;
 const key=R.key?.length?`<div class="pskey"><b>Key message</b><ul>${R.key.map(x=>x.text?`<li class="pskr"><b>${esc(x.label)}</b><div><p>${esc(x.text)}</p><p class="pskc"><span>임상적 해석</span>${esc(x.clin)}</p></div></li>`:`<li>${esc(x)}</li>`).join('')}</ul></div>`:'';
 return `<div class="ps ps7${story?' ps7n':''}"><p class="rv2m">${ktSourceLabel(s)} · ${ktText(ktDesign(s))}${ktWos(s)}</p><h3 class="rv2k">${esc(R.title)}</h3>${key}
 ${sec(story?nh(1,'연구 개요'):'1. 연구 개요',t(paras(R.overview||[])))}
 ${story?sec(nh(2,'연구 방법'),(R.design?ktFlowSvg(R.design):'')+(R.matrix?ktMatrix(R.matrix):'')+t(blocks(R.mblocks)))+sec(nh(3,'주요 결과'),t(story))+sec(nh(4,'임상적 의미 및 한계'),t(blocks(R.cblocks)))+src.replace('<h4>출처</h4>','<h4>'+nh(5,'출처')+'</h4>')+'</div>':''}`+(story?'':`
 ${sec('2. 연구 방법',(R.design?ktFlowSvg(R.design):'')+(R.matrix?ktMatrix(R.matrix):'')+t(li(R.methods)+flow))}
 ${sec('3. 주요 결과',t(res+(R.points?.length?li(R.points):'')))}
 ${sec('4. 결과 해설',t(paras(R.interp||[])))}
 ${sec('5. 그림·표 해설',t((R.figs||[]).map(fig).join('')))}
 ${sec('6. 임상적 의미 및 한계',t(paras(R.meaning||[])+(R.limits?.length?li(R.limits):'')))}
 ${src.replace('<h4>출처</h4>','<h4>7. 출처</h4>')}</div>`);
}
function ktPaperSummaryC(R,s,p,b,F,u,sec,dl){
 const seven=!!R.methods,ref=h=>seven?h.replace(/\s*\(((?:pp?\.|Table|Fig\.)[^()]*)\)(\.?)$/,'$2 <span class="psref">$1</span>'):h;
 const li=L=>`<ul class="psl">${L.map(([k,v])=>seven?`<li><b>${esc(k)}</b><span>${ref(esc(v))}</span></li>`:`<li><b>${esc(k)}:</b> ${esc(v)}</li>`).join('')}</ul>`,paras=L=>L.map(t=>Array.isArray(t)?`<div class="psb"><h5>${esc(t[0])}</h5><p>${ref(esc(t[1]))}</p></div>`:`<p>${ref(esc(t))}</p>`).join('');
 const table=t=>`${t.t?`<h5>${esc(t.t)}</h5>`:''}<div class="pst" tabindex="0" role="region" aria-label="${esc(t.t||'주요 결과')}"><table><thead><tr>${t.head.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(([l,...C])=>`<tr><th scope="row">${esc(l)}</th>${C.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const d=(s.doi||'').toLowerCase(),X=F.redraw?.[p.id+'|'+d]||F.redraw?.[d];
 const fig=g=>`<div class="psf"><h5>${esc(g.label)}${g.title?`. ${esc(g.title)}`:''}</h5>${g.chart?ktVBars(g.chart)+`<p class="rvs">원문 그림 아님 · ${esc(g.chart.src)}</p>`:g.redraw&&X?.charts?`<div class="rv2c">${X.charts.map(c=>renderEvidenceChart(c,esc)).join('')}</div><p class="rvs">원문 그림 아님 · 논문 공개 수치로 새로 그림</p>`:g.flow?ktFlowSvg(g.flow)+`<p class="rvs">원문 그림 아님 · ${esc(g.flow.src)}</p>`:g.img?`<button type="button" class="kt-fig-zoom" aria-label="${esc(g.label)} 확대 보기" title="클릭하여 확대"><img src="${esc(g.img)}" alt="${esc(g.label+' '+g.title)}" loading="lazy" referrerpolicy="no-referrer"></button><p class="rvs">원문 그림을 변경 없이 표시 · ${esc(R.lic)} · <a href="${esc(u)}" target="_blank" rel="noopener">원문에서 확인 ↗</a></p>`:''}${g.cap?`<p class="pscap">${esc(g.cap)}</p>`:''}${g.items?.length?li(g.items):''}</div>`;
 const src=sec('출처',`<p>${esc(R.cite)} <a href="${esc(u)}" target="_blank" rel="noopener">원문 ↗</a>${(R.more||[]).map(([t,h])=>`<br><a href="${esc(h)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}</p>`+dl([['제품 버전',esc(R.ver||'')],['이해관계',esc(R.coi||'')],['라이선스',esc(R.lic||'')],['PMID',(s.pmid||b?.pmid)?`<a href="https://pubmed.ncbi.nlm.nih.gov/${esc(s.pmid||b.pmid)}/" target="_blank" rel="noopener">${esc(s.pmid||b.pmid)}</a>`:''],['확인 범위',esc(R.basis)],['확인 불가 항목',esc(R.unchecked||'')]]));
 if(R.methods)return ktPaperSummary7(R,s,li,paras,table,fig,sec,src);
 return `<div class="ps"><p class="rv2m">${ktSourceLabel(s)} · ${ktText(ktDesign(s))}${ktWos(s)}</p><h3 class="rv2k">${esc(R.title)}</h3>
 ${sec('요약',paras(R.summary)+li(R.facts))}
 ${sec('주요 결과',R.tables.map(table).join('')+li(R.defs))}
 ${sec('그림 해석',R.figs.map(fig).join(''))}
 ${sec('임상적 의미',paras(R.meaning))}
 ${sec('출처',`<p>${esc(R.cite)} <a href="${esc(u)}" target="_blank" rel="noopener">원문 ↗</a>${(R.more||[]).map(([t,h])=>`<br><a href="${esc(h)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}</p>`+dl([['제품 버전',esc(R.ver||'')],['이해관계',esc(R.coi||'')],['라이선스',esc(R.lic||'')],['PMID',(s.pmid||b?.pmid)?`<a href="https://pubmed.ncbi.nlm.nih.gov/${esc(s.pmid||b.pmid)}/" target="_blank" rel="noopener">${esc(s.pmid||b.pmid)}</a>`:''],['확인 범위',esc(R.basis)]]))}</div>`;
}

function ktPaperSummaryTab(btn,version){
 const root=btn.closest('.ps-compare');if(!root)return;
 root.querySelectorAll('[data-ps-tab]').forEach(b=>{const on=b.dataset.psTab===version;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));});
 root.querySelectorAll('[data-ps-panel]').forEach(p=>{p.hidden=p.dataset.psPanel!==version;});
}
function ktPaperSummary(R,s,p,b,F,u,sec,dl){
 const current=ktPaperSummaryC(R,s,p,b,F,u,sec,dl);
 const d=(s.doi||'').toLowerCase();
 const k=String(p.id)==='768'&&d==='10.3390/diagnostics13081430'?'768|id8:12008a34':String(p.id)+'|'+(d||'id8:'+(s.knowledge_ids?.study_id||'').slice(6,14));
 const pilot=String(p.id)==='854'&&d==='10.1016/s2589-7500(23)00153-x';
 const brief=window.KT_GPT_BRIEFS?.[k];
 if(!pilot&&!brief)return current;
 if(!window.__ktPaperCompareHandler){
  window.__ktPaperCompareHandler=true;
  document.addEventListener('click',function(e){const btn=e.target.closest&&e.target.closest('[data-ps-tab]');if(btn)ktPaperSummaryTab(btn,btn.dataset.psTab);});
 }
 const tabs='<div class="ps-compare-bar"><div class="ps-compare-tabs" role="tablist" aria-label="논문 요약 버전"><button type="button" role="tab" aria-selected="false" data-ps-tab="c">C ver</button><button type="button" class="on" role="tab" aria-selected="true" data-ps-tab="gpt">GPT ver</button></div><span class="ps-compare-note">논문 원문 기반 독립 비교</span></div>';
 const style=`<style>
 .ps-compare-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 0 12px;border-bottom:1px solid var(--line);margin-bottom:8px}.ps-compare-tabs{display:inline-flex;gap:4px;padding:3px;border:1px solid var(--line);border-radius:9px;background:var(--sec)}.ps-compare-tabs button{border:1px solid transparent;border-radius:7px;padding:7px 14px;background:transparent;color:var(--fg2);font:inherit;font-size:13px;font-weight:650;cursor:pointer}.ps-compare-tabs button.on{background:var(--card);border-color:var(--line);color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.08)}.ps-compare-note{font-size:11.5px;color:var(--fg2)}.ps-compare [hidden]{display:none!important}</style>`;
 return '<div class="ps-compare">'+style+tabs+'<div data-ps-panel="c" hidden>'+current+'</div><div data-ps-panel="gpt">'+(pilot?ktPaperSummaryGPT(s):ktGptBrief(s,brief))+'</div></div>';
}
function ktPaperSummaryGPT(s){
 const tip=(label,desc)=>`<abbr class="g-eb-tip gl" tabindex="0" data-tip-t="${esc(label)}" data-tip="${esc(desc)}" title="${esc(desc)}">${esc(label)}</abbr>`;
 const jif=KT_JIF[String(s.venue||'').replace(/\s+20\d\d$/,'')];
 const n=55581, fmt=x=>x.toLocaleString('en-US'), pct=x=>(100*x/n).toFixed(2)+'%';
 const rows=[
  {name:'전문의 2명',readers:[1,1,0],cancer:250,abnormal:4104,recall:1629,biopsy:386,noCancer:[3854,1379,136],note:'스웨덴 표준',rr:1},
  {name:'전문의 1명 + AI',readers:[1,0,1],cancer:261,abnormal:4972,recall:1556,biopsy:403,noCancer:[4711,1295,142],note:'주 비교군',rr:1.04,low:1.00,high:1.09,superiority:'0.017'},
  {name:'AI 단독',readers:[0,0,1],cancer:246,abnormal:3162,recall:861,biopsy:349,noCancer:[2916,615,103],note:'추가 비교군',rr:.98,low:.93,high:1.04,superiority:'0.73'},
  {name:'전문의 2명 + AI',readers:[1,1,1],cancer:269,abnormal:6002,recall:1716,biopsy:414,noCancer:[5733,1447,145],note:'추가 비교군',rr:1.08,low:1.04,high:1.11,superiority:'<0.0001'}
 ];
 const pos=x=>((x-.8)/.35*100).toFixed(4)+'%';
 const marker=(x,kind)=>`<i class="${kind}" style="left:${pos(x)}" aria-hidden="true"></i>`;
 const cells=(r)=>[r.abnormal,r.recall,r.biopsy].map(v=>`<td><strong>${fmt(v)}</strong><small>${pct(v)}</small></td>`).join('');
 const ciRow=(r,i)=>`<div class="g-eb-ci-row${i===1?' g-eb-primary':''}">
 <div class="g-eb-ci-name"><b>${r.name}</b><span>${r.note}</span></div>
 <div class="g-eb-n"><strong>${r.cancer}</strong><small>${pct(r.cancer)}</small></div>
 <div class="g-eb-track" role="img" aria-label="${r.low!==undefined?`상대비 ${r.rr.toFixed(2)}, 95% 신뢰구간 ${r.low.toFixed(2)}~${r.high.toFixed(2)}`:'기준군 상대비 1.00'}">
 ${marker(.85,'g-eb-limit')}${marker(1,'g-eb-baseline')}${r.low!==undefined?`<i class="g-eb-range" style="left:${pos(r.low)};width:${((r.high-r.low)/.35*100).toFixed(4)}%"></i>`:''}${marker(r.rr,'g-eb-point')}</div>
 <div class="g-eb-ci-value"><b>${r.rr.toFixed(2)}</b><small>${r.low!==undefined?`(${r.low.toFixed(2)}–${r.high.toFixed(2)})`:'기준'}</small></div></div>`;
 const section=(heading,body)=>`<section class="g-eb-section"><h4>${heading}</h4>${body}</section>`;
 const card=(label,value,detail='')=>`<div class="g-eb-stat"><span>${label}</span><strong>${value}</strong>${detail?`<small>${detail}</small>`:''}</div>`;
 const readCard=(r,i)=>`<div class="g-eb-reader${i===1?' g-eb-primary':''}"><span>${r.note}</span><b>${r.name}</b><div class="g-eb-readers">${r.readers.map((on,j)=>`<span class="${on?'is-used':'not-used'}" aria-label="${['전문의 1','전문의 2','AI'][j]} ${on?'포함':'제외'}">${['MD1','MD2','AI'][j]}${on?'':' ×'}</span>`).join('')}</div></div>`;
 return `<article class="gpt-eb">
 <style>
 .gpt-eb{width:100%;min-width:0;color:var(--fg);font-size:14px;line-height:1.6;word-break:keep-all;overflow-wrap:break-word;container-type:inline-size}
 .gpt-eb *{box-sizing:border-box}.gpt-eb h3,.gpt-eb h4,.gpt-eb h5,.gpt-eb p{margin:0}
 .gpt-eb h3{font-size:clamp(20px,4cqi,28px);line-height:1.34;letter-spacing:-.65px}
 .gpt-eb h4{font-size:18px;font-weight:780;letter-spacing:-.3px;margin-bottom:12px}
 .gpt-eb h5{font-size:15px;font-weight:740;margin-bottom:10px}
 .gpt-eb p{margin:7px 0}.gpt-eb small{font-size:12px;color:var(--fg2);display:block}.gpt-eb ul{padding-left:20px;margin:6px 0}.gpt-eb li{margin:5px 0}
 .gpt-eb .g-eb-meta{font-size:12px;color:var(--fg2);margin-bottom:7px;font-weight:650}
 .gpt-eb .g-eb-head{padding:12px 0 18px;border-bottom:1px solid var(--line)}
 .gpt-eb .g-eb-sub{color:var(--fg2);margin:7px 0 15px}
 .gpt-eb .g-eb-takeaway{background:var(--pri-soft);border-left:4px solid var(--pri);padding:12px 15px;border-radius:0 9px 9px 0;color:var(--fg);font-weight:650}
 .gpt-eb .g-eb-section{padding:20px 0;border-bottom:1px solid var(--line);min-width:0}
 .gpt-eb .g-eb-section:last-child{border-bottom:0}
 .gpt-eb .g-eb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:10px;width:100%;margin:12px 0}
 .gpt-eb .g-eb-stat,.gpt-eb .g-eb-reader,.gpt-eb .g-eb-box{border:1px solid var(--line);border-radius:10px;background:var(--card);padding:12px;min-width:0}
 .gpt-eb .g-eb-stat{display:flex;flex-direction:column;gap:3px;text-align:center;justify-content:center}
 .gpt-eb .g-eb-stat>span,.gpt-eb .g-eb-reader>span{font-size:12px;color:var(--fg2);font-weight:650}
 .gpt-eb .g-eb-stat strong{font-size:22px;line-height:1.3;letter-spacing:-.5px;color:var(--pri);font-variant-numeric:tabular-nums}
 .gpt-eb .g-eb-note{font-size:12px;color:var(--fg2);line-height:1.55;margin-top:9px}
 .gpt-eb .g-eb-flow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:12px 0}
 .gpt-eb .g-eb-step{position:relative;display:flex;flex-direction:column;justify-content:center;gap:4px;min-width:0;min-height:100px;text-align:center;padding:10px 7px;border:1px solid var(--line);border-radius:10px;background:var(--sec)}
 .gpt-eb .g-eb-step:not(:last-child):after{content:'›';position:absolute;right:-12px;top:50%;transform:translate(50%,-50%);color:var(--fg3);font-size:20px;font-weight:700}
 .gpt-eb .g-eb-step b{font-size:15px;line-height:1.35}.gpt-eb .g-eb-step strong{color:var(--pri);font-size:21px;font-variant-numeric:tabular-nums}
 .gpt-eb .g-eb-primary{background:var(--pri-soft);border-color:var(--pri)}
 .gpt-eb .g-eb-reader{display:flex;flex-direction:column;gap:5px;text-align:center;justify-content:center}.gpt-eb .g-eb-reader>b{font-size:14px}
 .gpt-eb .g-eb-readers{display:flex;justify-content:center;gap:4px;flex-wrap:wrap}
 .gpt-eb .g-eb-readers span{border:1px solid var(--line2);border-radius:5px;padding:3px 5px;font-size:11px;font-weight:700;white-space:nowrap}
 .gpt-eb .g-eb-readers .is-used{color:var(--pri-t);background:var(--card);border-color:var(--pri)}
 .gpt-eb .g-eb-readers .not-used{color:var(--fg3);text-decoration:line-through;background:var(--sec)}
 .gpt-eb .g-eb-result{border:1px solid var(--line);border-radius:11px;padding:14px;background:var(--card);margin-top:12px;min-width:0}
 .gpt-eb .g-eb-ci-row,.gpt-eb .g-eb-ci-axis{display:grid;grid-template-columns:minmax(110px,1.2fr) minmax(65px,.6fr) minmax(120px,2fr) minmax(83px,.75fr);align-items:center;gap:10px;padding:10px 8px}
 .gpt-eb .g-eb-ci-row{border:1px solid transparent;border-bottom:1px solid var(--line);min-width:0}
 .gpt-eb .g-eb-ci-row.g-eb-primary{border:1px solid var(--pri);border-radius:7px}
 .gpt-eb .g-eb-ci-name b{display:block;font-size:13px}.gpt-eb .g-eb-ci-name span{font-size:11px;color:var(--fg2)}
 .gpt-eb .g-eb-ci-value,.gpt-eb .g-eb-n{text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap}
 .gpt-eb .g-eb-ci-value b,.gpt-eb .g-eb-n strong{font-size:16px;line-height:1.3}
 .gpt-eb .g-eb-ci-value small,.gpt-eb .g-eb-n small{font-size:11px}
 .gpt-eb .g-eb-track{position:relative;height:31px;border-bottom:1px solid var(--line2);background:linear-gradient(90deg,var(--sec) 0 14.2857%,transparent 14.2857%)}
 .gpt-eb .g-eb-track i{position:absolute;display:block;transform:translateX(-50%)}
 .gpt-eb .g-eb-track .g-eb-limit{height:100%;top:0;border-left:2px dashed #b86e19}
 .gpt-eb .g-eb-track .g-eb-baseline{height:100%;top:0;border-left:1px solid var(--fg3)}
 .gpt-eb .g-eb-track .g-eb-range{height:4px;top:calc(50% - 2px);transform:none;background:var(--pri);border-radius:4px}
 .gpt-eb .g-eb-track .g-eb-point{width:10px;height:10px;top:calc(50% - 5px);background:var(--pri);border:1px solid var(--card);border-radius:50%}
 .gpt-eb .g-eb-ci-axis{font-size:11px;color:var(--fg2);padding-top:7px;padding-bottom:4px;text-align:center}
 .gpt-eb .g-eb-axis-track{position:relative;height:22px}.gpt-eb .g-eb-axis-track b{position:absolute;transform:translateX(-50%);font-size:10px;white-space:nowrap}
 .gpt-eb .g-eb-ci-legend{display:flex;gap:10px 18px;flex-wrap:wrap;justify-content:center;color:var(--fg2);font-size:12px;margin-top:8px}
 .gpt-eb .g-eb-ci-legend span{display:inline-flex;align-items:center;gap:5px}.gpt-eb .g-eb-ci-legend i{width:18px;border-top:2px dashed #b86e19}.gpt-eb .g-eb-ci-legend .base{border-top:2px solid var(--fg3)}
 .gpt-eb .g-eb-table-wrap{overflow-x:auto;max-width:100%;border:1px solid var(--line);border-radius:10px;margin-top:10px}
 .gpt-eb table{width:100%;border-collapse:collapse;font-size:12.5px;min-width:440px;table-layout:fixed}
 .gpt-eb th,.gpt-eb td{padding:11px 8px;border-bottom:1px solid var(--line);text-align:center;vertical-align:middle;white-space:normal}
 .gpt-eb thead th{background:var(--sec);color:var(--fg);font-size:12px;font-weight:700}.gpt-eb thead th:first-child,.gpt-eb tbody th{text-align:left}
 .gpt-eb tbody th{background:var(--card);color:var(--fg);font-size:12.5px;font-weight:650}.gpt-eb tbody tr.g-eb-primary th{background:var(--pri-soft);color:var(--fg)}.gpt-eb td strong{font-size:15px;font-variant-numeric:tabular-nums}.gpt-eb td small{font-size:11px}
 .gpt-eb tr:last-child td,.gpt-eb tr:last-child th{border-bottom:0}
 .gpt-eb .g-eb-change{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,142px),1fr));gap:10px;margin:12px 0}
 .gpt-eb .g-eb-change .g-eb-stat{background:var(--sec)}
 .gpt-eb .g-eb-change .g-eb-stat strong{font-size:22px}
 .gpt-eb .g-eb-meaning{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:10px;margin-top:12px}
 .gpt-eb .g-eb-box h5{margin-bottom:5px}.gpt-eb .g-eb-box p{margin:4px 0}
 .gpt-eb .g-eb-tip{color:inherit;text-decoration:underline dotted;text-underline-offset:3px;cursor:help}
 .gpt-eb details{padding:10px 12px;border:1px solid var(--line);border-radius:8px;margin-top:12px}
 .gpt-eb summary{font-size:13px;color:var(--pri);font-weight:650;cursor:pointer}
 .gpt-eb .g-eb-links{display:flex;gap:8px 18px;flex-wrap:wrap;margin:10px 0}
 .gpt-eb a{color:var(--pri);font-weight:650}
 @container (max-width:580px){
 .gpt-eb .g-eb-ci-row,.gpt-eb .g-eb-ci-axis{grid-template-columns:minmax(0,1fr) 65px 91px;gap:6px;padding:7px 5px}
 .gpt-eb .g-eb-ci-row .g-eb-track{grid-column:1/-1;grid-row:2;margin:0 7px;height:25px}.gpt-eb .g-eb-axis-track{grid-column:1/-1;grid-row:2;margin:0 7px}
 .gpt-eb .g-eb-ci-axis>span:nth-child(4){grid-column:3;grid-row:1}
 .gpt-eb .g-eb-flow{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gpt-eb .g-eb-step:not(:last-child):after{display:none}
 .gpt-eb .g-eb-result{padding:9px}
 }
 </style>
 <header class="g-eb-head">
 <p class="g-eb-meta">ScreenTrustCAD · The Lancet Digital Health · 2023;5:e703–e711 ${ktWos(s)}</p>
 <h3>스웨덴 유방암 검진에서 전문의 1명과 AI 조합의 암 검출 비열등성 확인</h3>
 <p class="g-eb-sub">전향적 인구 기반 동일 대상 판독자 비교 연구 · 비열등성 설계 · 단일기관</p>
 <div class="g-eb-takeaway"><b>핵심 결론</b> · 스웨덴 유방암 검진의 표준인 전문의 2명 독립 판독 대비 전문의 1명과 AI 조합의 암 검출 비열등성 확인. 초기 이상 판정 증가와 추가검사 목적 소환 감소를 동반한 결과</div>
 </header>
 ${section('연구 목적 및 대상',`<p>스웨덴 국가 유방촬영 검진 지침에 따른 표준 판독 절차에서 전문의 1명을 AI로 대체할 가능성 평가. AI 단독 및 전문의 2명과 AI 조합을 포함한 네 가지 초기 판독 방식 비교</p>
 <div class="g-eb-grid">${card('검진 대상 연령','40–74세','정규 검진 참여 여성')}${card('판독 전문의','11명','경력 중앙값 17년')}${card('연구 기간','2021–2022','2021.04.01–2022.06.09')}</div>
 <div class="g-eb-flow" aria-label="연구 대상자 선정 흐름">
 <div class="g-eb-step"><b>검진 참여</b><strong>59,375명</strong></div>
 <div class="g-eb-step"><b>선정 기준 충족</b><strong>58,344명</strong><small>1,031명 제외*</small></div>
 <div class="g-eb-step g-eb-primary"><b>최종 분석</b><strong>55,581명</strong><small>보형물 보유 2,763명 제외</small></div>
 <div class="g-eb-step"><b>검진 발견 암</b><strong>269명</strong><small>조직검사 414명 중 확진</small></div></div>
 <p class="g-eb-note">* 특별 감시 프로그램 참여 820명 및 연령 기준 외 211명. 출처: 원문 Figure 1, Table 1(정정본)</p>
 <div class="g-eb-meaning"><div class="g-eb-box"><h5>연구 기관</h5><p>스웨덴 스톡홀름 Capio Sankt Göran Hospital</p><small>Philips Microdose SI Universal 유방촬영 장비</small></div><div class="g-eb-box"><h5>AI 제품 및 판정 기준</h5><p>Lunit INSIGHT MMG v1.1.6 · 이상 점수 53.4</p><small>후향적 유방촬영 6,625건으로 기준 설정 후 연구 기간 중 고정</small></div></div>`)}
 ${section('판독 절차 및 비교 설계',`<h5>실제 연구에서 시행한 판독·진단 절차</h5>
 <div class="g-eb-flow"><div class="g-eb-step"><b>초기 독립 판독</b><span>전문의 2명 + AI</span><small>상호 판정 비공개</small></div><div class="g-eb-step"><b>하나라도 이상 판정</b><span>합의 판독 대상</span><small>모두 정상 시 결과 통보</small></div><div class="g-eb-step"><b>전문의 2명 합의 판독</b><span>AI 결과 확인 가능</span><small>추가검사 여부 결정</small></div><div class="g-eb-step"><b>소환 및 추가검사</b><span>필요 시 조직검사</span><small>병리 결과로 확진</small></div></div>
 <h5>동일한 검진 영상에 대한 네 가지 초기 판독 조합</h5>
 <div class="g-eb-grid">${rows.map(readCard).join('')}</div>
 <p class="g-eb-note">MD1·MD2: 초기 판독 전문의 1·2. 초기 판독 참여 조합을 달리한 동일 대상 ${tip('paired-reader','동일한 검진 영상에 여러 판독자의 판정을 적용하여 대상자 차이에 따른 영향을 줄인 비교 설계')} 비교. 전문의 1명 조합에는 최초 판독 전문의(MD1) 사용. 네 개 독립 무작위 배정군 연구가 아닌 단일군 연구. AI 단독 역시 이후 합의 판독 및 임상 진단에 전문의 참여. MD2 판독 누락 124건(0.2%)은 사전 통계계획에 따라 AI 판정으로 대체</p>
 <div class="g-eb-meaning"><div class="g-eb-box"><h5>일차 평가변수</h5><p>유방촬영 후 3개월 이내 검진으로 발견된 조직검사 확진 유방암</p><small>침윤암 및 유관상피내암 포함</small></div><div class="g-eb-box"><h5>${tip('비열등성','사전에 정한 허용 한계보다 성능 저하가 크지 않음을 통계적으로 평가하는 방식')} 판정 기준</h5><p>암 검출 상대비의 허용 하한 0.85<br>단측 유의수준 0.025</p><small>스웨덴 표준 대비 상대적 감소 15% 이내</small></div></div>`)}
 ${section('암 검출 성능',`<p>동일한 분석 대상 55,581명에서 스웨덴 표준 판독 대비 각 조합의 암 검출 수 및 상대비 비교</p>
 <div class="g-eb-result"><h5>검진 발견 유방암 · 비열등성 평가</h5>
 <div class="g-eb-ci-axis"><span>초기 판독 방식</span><span>검출(명)</span><div class="g-eb-axis-track"><b style="left:${pos(.85)}">0.85</b><b style="left:${pos(1)}">1.00</b><b style="left:${pos(1.15)};transform:translateX(-100%)">1.15</b></div><span>상대비<br>(${tip('95% CI','95% 신뢰구간. 추정치 주변의 통계적 불확실성 범위')})</span></div>
 ${rows.map(ciRow).join('')}
 <div class="g-eb-ci-legend"><span><i></i>비열등성 한계 0.85</span><span><i class="base"></i>표준 기준 1.00</span></div>
 <p class="g-eb-note">상대비: 각 판독 조합에서 검출한 암 수를 스웨덴 표준 판독의 250명으로 나눈 값. 출처: 원문 Table 2, Figure 2A · 수치 기반 자체 시각화</p></div>
 <ul><li><b>주 비교:</b> 전문의 1명 + AI 조합에서 표준 판독 대비 11명 추가 검출. 비열등성 확인(p&lt;0.0001); 원문 우월성 검정 p=0.017</li><li>AI 단독 및 전문의 2명 + AI 역시 비열등성 기준 충족(각 p&lt;0.0001). AI 단독의 우월성 미확인(p=0.73)</li><li>전문의 2명 + AI의 암 검출 우월성 확인(p&lt;0.0001). 다중 비교 보정 미실시로 해석 주의</li></ul>`)}
 ${section('판독 업무량 및 추가검사 부담',`<p>초기 이상 판정은 합의 판독 대상 규모, 소환은 합의 판독 후 추가검사 대상으로 결정된 규모를 의미. 모두 동일한 분석 대상 55,581명 기준</p>
 <div class="g-eb-table-wrap" tabindex="0" role="region" aria-label="판독 조합별 이상 판정 소환 및 조직검사 결과"><table><thead><tr><th scope="col">초기 판독 방식</th><th scope="col">이상 판정<br><small>합의 판독 대상</small></th><th scope="col">${tip('소환','검진 결과 확인을 위해 추가 영상검사 등으로 다시 방문하도록 결정한 환자')}<br><small>합의 판독 후</small></th><th scope="col">조직검사</th></tr></thead>
 <tbody>${rows.map((r,i)=>`<tr ${i===1?'class="g-eb-primary"':''}><th scope="row">${r.name}</th>${cells(r)}</tr>`).join('')}</tbody></table></div>
 <h5 style="margin-top:15px">전문의 1명 + AI 적용 시의 운영상 변화</h5>
 <div class="g-eb-change">${card('초기 이상 판정','+21%','4,104명 대비 4,972명 · +868명')}${card('합의 후 소환','−4%','1,629명 대비 1,556명 · −73명')}${card('조직검사','+4%','386명 대비 403명 · +17명')}</div>
 <p><b>해석:</b> 초기 의심 소견의 증가와 전문의 합의 판독 부담 확대. 반면 추가검사 목적 소환 감소 및 암 검출 유지. 초기 판독 인력 절감 가능성과 합의 판독 업무량 변화의 동시 고려 필요</p>
 <details><summary>암 미확진 여성의 단계별 판정 결과 및 상대비</summary>
 <p class="g-eb-note">아래 수치는 전체 판정 건수가 아닌 검진 발견 암 미확진 여성에 해당하는 건수. 음성 대상의 병리학적 질병 부재가 모두 확인된 것은 아니므로 절대 위양성률과 구분</p>
 <div class="g-eb-table-wrap" tabindex="0" role="region" aria-label="암 미확진 여성의 단계별 결과"><table><thead><tr><th>판독 방식</th><th>이상 판정</th><th>소환</th><th>조직검사</th></tr></thead><tbody>${rows.map((r,i)=>`<tr ${i===1?'class="g-eb-primary"':''}><th scope="row">${r.name}</th>${r.noCancer.map((v,j)=>`<td><strong>${fmt(v)}</strong><small>${i===0?'기준':(v/rows[0].noCancer[j]).toFixed(2)+'배'}</small></td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="g-eb-note">주 비교군의 암 미확진 여성 이상 판정 상대비 1.22(95% CI 1.19–1.25), 소환 상대비 0.94(0.92–0.96), 조직검사 상대비 1.04(0.99–1.10). 출처: 원문 Table 2, Figure 2B</p></details>
 <p class="g-eb-note">출처: 원문 Table 2 · 전체 대상 대비 비율 직접 환산·표시. 상대 변화율은 원문 보고값의 백분율 환산. 상대비는 원문 분석 설명과 실제 수치를 기준으로 비교 조합 ÷ 표준 조합으로 계산(표 각주 표기 방향과 상이)</p>`)}
 ${section('임상적 의미 및 적용 조건',`<div class="g-eb-meaning"><div class="g-eb-box"><h5>확인된 근거</h5><ul><li>실제 검진 절차에 AI를 독립 판독자로 포함한 전향적 평가</li><li>전문의 1명 + AI의 암 검출 비열등성</li><li>판독 조합에 따른 합의 판독·소환·조직검사 부담의 차이</li></ul></div><div class="g-eb-box"><h5>임상 적용 시 고려사항</h5><ul><li>초기 전문의 판독 건수 절감 가능성 및 추가 합의 판독 업무량 평가</li><li>AI 결과를 검토하는 전문의 합의 판독 체계 유지</li><li>도입 전 현지 검진 절차·장비·대상군에 대한 검증 및 도입 후 성능 모니터링</li></ul></div></div>
 <h5 style="margin-top:15px">연구의 한계</h5><ul><li>단일기관·특정 유방촬영 장비·AI 버전에 한정된 결과로 타국 검진 환경으로 일반화 제한</li><li>${tip('검진 양성자 중심 검증 설계','추가 검사 대상자 위주로 조직검사를 시행하여 검진 음성자의 실제 암 여부를 일괄 확인하지 않은 설계')}: 절대 민감도·특이도·음성예측도 직접 산출 불가</li><li>단일군 동일 대상 비교 설계로 판독 조합별 ${tip('간격암','검진에서 발견되지 않고 다음 정기 검진 전 진단되는 암')} 발생률 비교 불가</li><li>실제 합의 판독 과정에서는 모든 AI 정보 확인 가능. 네 가지 판독 조합별 독립적인 후속 진료 절차 재현 아님</li><li>유방 보형물 보유 여성 및 정규 검진 대상 외 여성 제외, 다중 비교 보정 미실시</li><li>환자 예후·유방암 사망률 개선 및 실제 비용 절감 미입증</li></ul>
 <p class="g-eb-note">본 결과는 초기 영상 판독 방식의 비교 근거이며 전문의의 임상적 판단 없이 AI 단독 진단을 수행할 수 있다는 의미 아님</p>`)}
 ${section('논문 정보 및 검증 범위',`<p>Dembrower K, Crippa A, Colón E, Eklund M, Strand F, and the ScreenTrustCAD Trial Consortium. Artificial intelligence for breast cancer detection in screening mammography in Sweden: a prospective, population-based, paired-reader, non-inferiority study. <i>Lancet Digital Health.</i> 2023;5:e703–e711.</p>
 <div class="g-eb-links"><a href="https://doi.org/10.1016/S2589-7500(23)00153-X" target="_blank" rel="noopener">논문 원문</a><a href="https://doi.org/10.1016/S2589-7500(23)00181-4" target="_blank" rel="noopener">정정문</a><a href="https://clinicaltrials.gov/study/NCT04778670" target="_blank" rel="noopener">임상시험 등록 NCT04778670</a></div>
 <ul><li><b>출처 확인:</b> 제공된 정정 반영 논문 본문, Table 1–2, Figure 1–3 대조. 부록 미확인</li><li><b>도해:</b> 원문 자료의 수치·절차를 바탕으로 독립 구성. 원문 Figure 이미지 복제 아님</li><li><b>연구비:</b> Swedish Research Council, Swedish Cancer Society, Region Stockholm, Lunit 지원. 원문상 지원 기관의 연구 설계·자료 수집·분석·해석·보고서 작성 참여 없음</li><li><b>이해관계:</b> Lunit의 연구 병원 비용 지원 및 저자 Fredrik Strand의 Lunit·Pfizer 강연료 수령 공개</li><li><b>저널 지표:</b> ${ktJournal(s)} · ${ktWos(s)||"색인 미확인"} · ${jif?`JIF ${jif[0].toFixed(1)} (${jif[1]}년)`:"JIF 미확인"} · ${ktJcr(s)} · 저널 단위 지표로 개별 논문의 성과와 구분</li><li><b>저자 역할:</b> Karin Dembrower(제1저자·교신저자)</li></ul>`)}
 </article>`;
}
function ktRev(s,p,B,F){
 const d=(s.doi||'').toLowerCase(),b=d&&B.works?B.works[d]:null,f=d&&F.works?F.works[d]:null;
 const h=(p.evidence.highlights||[]).find(x=>d&&(x.doi||'').toLowerCase()===d),km=ktKey(s,p),u=s.doi?'https://doi.org/'+s.doi:s.url;
 const noAbs=/초록이 없어/.test(s.result||'');
 const sec=(t,html)=>html?`<section class="rv2s"><h4>${t}</h4>${html}</section>`:'';
 const dl=L=>{L=L.filter(([,v])=>has(v));return L.length?`<dl class="rv2d">${L.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`:''};
 const D=(s.detail||[]).filter(has);
 const res=h?.tables?.length?`${h.lead?`<p class="rt-lead">${esc(h.lead)}</p>`:''}${h.points?.length?`<ol class="rt-k">${h.points.map(([a,b])=>`<li><b>${esc(a)}</b>${esc(b)}</li>`).join('')}</ol>`:''}${h.rest?`<p>${esc(h.rest)}</p>`:''}${h.tables.map(ktResTable).join('')}${h.extra?`<p>${esc(h.extra)}</p>`:''}`:(h?.r?.length?`<dl class="t3r rv2r">${h.r.map(([k,a,v])=>`<dt>${esc(k)}</dt><dd>${has(a)?`${esc(a)} → `:''}<b>${esc(v)}</b></dd>`).join('')}</dl>`:'')+(D.length?`<ul>${D.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:(!noAbs&&has(s.result)?`<p>${ktText(s.result)}</p>`:''));
 const lim=[h?.l,s.expert].filter(has);
 const cut=(L,n,w)=>L.length>n?L.slice(0,n).join(', ')+` 외 ${L.length-n}${w}`:L.join(', ');
 const pdFigList=String(p.id)==='820'&&['10.1186/s41747-026-00832-w','10.3348/kjr.2025.0208'].includes(d)?f?.figs?.filter(g=>g.label):f?.figs;
 const figs=pdFigList?.length?`<div class="rv2f">${pdFigList.map((g,i)=>`<figure${i>3?' hidden':''}><button type="button" class="kt-fig-zoom" aria-label="그림 확대 보기" title="클릭하여 확대" style="display:block;width:100%;padding:0;border:0;background:transparent;cursor:zoom-in"><img src="${esc(g.img)}" alt="${esc((g.label||'')+' '+(g.title||''))}" loading="lazy"></button><figcaption><b>${esc(g.label||'')}</b> ${ktPdFigureNote(d,p,g.label)?`<p style="margin:6px 0;line-height:1.55">${esc(ktPdFigureNote(d,p,g.label))}</p>`:esc(g.title||'')}${!ktPdFigureNote(d,p,g.label)&&g.caption&&g.caption!==g.title?`<small>${esc(g.caption)}</small>`:''}</figcaption></figure>`).join('')}</div>${pdFigList.length>4?`<button type="button" class="evx" onclick="this.previousElementSibling.querySelectorAll('figure[hidden]').forEach(x=>x.hidden=false);this.remove()">그림 ${pdFigList.length-4}개 더 보기</button>`:''}<p class="rvs">출처: ${esc(f.cite||'')} · ${esc(String(f.license_xml||f.license||'라이선스 원문 확인').toUpperCase())} · <a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.source||'Europe PMC')} 원문 ↗</a> · 원문 그림을 변경 없이 표시</p>`
  :(()=>{const k=d||('id8:'+(s.knowledge_ids?.study_id||'').slice(6,14)),X=F.redraw?.[p.id+'|'+k]||F.redraw?.[k];return X?.charts?.length?`${X.img?`<figure class="rv2o"><button type="button" class="kt-fig-zoom" aria-label="그림 확대 보기" title="클릭하여 확대" style="display:block;width:100%;padding:0;border:0;background:transparent;cursor:zoom-in"><img src="${esc(X.img)}" alt="${esc(X.img_alt||'')}" loading="lazy" onerror="this.closest('figure').remove()"></button><figcaption>${esc(X.img_cap||'')}</figcaption></figure>`:''}<div class="rv2c">${X.charts.map(chart=>renderEvidenceChart(chart,esc)).join('')}</div><p class="rvs">원문 그림 아님 · ${esc(({'초록':'논문 초록'})[X.src||'초록']||X.src)} 수치로 새로 그림${X.why?` · ${esc(X.why)}`:''}${(X.orig||u)?` · <a href="${esc(X.orig||(f?.pmcid?`https://europepmc.org/article/PMC/${f.pmcid}`:u))}" target="_blank" rel="noopener">${esc(X.orig_label||'원문 그림 보기')} ↗</a>`:''}</p>`:''})()||(u?`<p class="ius">원문 그림은 공개 라이선스 본문이 없어 원문에서 확인 · <a href="${esc(f?.pmcid?`https://europepmc.org/article/PMC/${f.pmcid}`:u)}" target="_blank" rel="noopener">원문 그림 보기 ↗</a></p>`:'');
 const R=F.summary?.[p.id+'|'+(d||'id8:'+(s.knowledge_ids?.study_id||'').slice(6,14))]||(String(p.id)==='768'&&d==='10.3390/diagnostics13081430'?F.summary?.['768|id8:12008a34']:null); if(R)return ktPaperSummary(R,s,p,b,F,u,sec,dl);
 const featured=ktPdReview(d,p,sec,dl,figs,s,b,f); if(featured)return featured;
 const H=s.hta?`신의료기술평가보고서 ${esc(s.hta.no)} ${esc(s.hta.page)}쪽`:'';
 return `<p class="rv2m">${[[s.venue,s.year].filter(Boolean).join(' '),ktSourceLabel(s),ktDesign(s)].filter(Boolean).map(x=>ktText(x)).join(' · ')}${ktWos(s)}</p>
 <h3 class="rv2k">${esc(km||h?.t||'요약 작성 전')}</h3>
 <p class="rv2t">${esc(s.title)} ${ktOrigLinks(f,u)}</p>
 ${sec('요약',has(s.plain)?`<p>${esc(s.plain)}</p>`:noAbs?'<p class="ius">공개 초록이 없어 결과 미확인</p>':'')}
 ${sec('주요 결과',res)}
 ${sec('임상적 의미',h?.m?`<p>${esc(h.m)}</p>`:'')}
 ${sec('한계·주의',lim.length?`<ul>${lim.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'')}
 ${sec('그림',figs)}
 ${sec('연구 정보',dl([['대상',ktText(s.subj||s.n||'')],['설계',ktText(s.design||'')],['방법',s.method?esc(s.method):''],['제품 버전',s.version?esc(s.version):''],['제품 확인',s.name_note?esc(s.name_note):''],['이해관계',s.coi?esc(s.coi):''],['수록 보고서',H]]))}
 ${sec('서지 정보',dl([['학술지',esc([s.venue,b&&[b.vol&&`Vol. ${b.vol}`,b.iss&&`No. ${b.iss}`,b.pg&&`pp. ${b.pg}`].filter(Boolean).join(', ')].filter(has).join(' · '))],['게재일',esc(b?.date||s.year||'')],['저자',b?.au?.length?esc(cut(b.au,6,'명')):''],['소속',b?.inst?.length?esc(cut(b.inst,4,'곳')):''],['DOI',s.doi?`<a href="https://doi.org/${esc(s.doi)}" target="_blank" rel="noopener">${esc(s.doi)}</a>`:''],['PMID',(s.pmid||b?.pmid)?`<a href="https://pubmed.ncbi.nlm.nih.gov/${esc(s.pmid||b.pmid)}/" target="_blank" rel="noopener">${esc(s.pmid||b.pmid)}</a>`:''],['열람·라이선스',esc([b&&OAK[b.oa],(f?.license||b?.lic||'').toUpperCase()].filter(has).join(' · '))]]))}
 <p class="rvs">한 줄 요약·요약은 초록·공개 자료 기준 정리 (원문 전체 대조 전) · 서지: ${esc(B.source||'OpenAlex')}${F.asof?` · 그림: Europe PMC (${esc(F.asof)} 조회)`:''}</p>`;
}

/* 그림 주소가 열리지 않으면 빈 칸 대신 안내 문구를 표시한다. */
document.addEventListener('error', event => {
  const btn = event.target.closest?.('#revM .kt-fig-zoom');
  if (!btn || event.target.tagName !== 'IMG' || btn.closest('.rv2o')) return;
  const p = document.createElement('p');
  p.className = 'ius';
  p.textContent = '그림을 불러오지 못했습니다. 원문에서 확인해 주세요.';
  btn.replaceWith(p);
}, true);

/* Paper review figures: accessible in-page image viewer. No new tab or navigation. */
document.addEventListener('click', event => {
  const trigger = event.target.closest('#revM .kt-fig-zoom');
  if (!trigger) return;
  const thumb = trigger.querySelector('img');
  if (!thumb) return;
  event.preventDefault();
  let dialog = document.getElementById('ktFigViewer');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'ktFigViewer';
    dialog.setAttribute('aria-label','논문 그림 확대');
    dialog.style.cssText = 'box-sizing:border-box;width:min(94vw,1200px);height:min(92dvh,960px);max-width:94vw;max-height:92dvh;margin:auto;padding:0;border:1px solid #56616d;border-radius:12px;background:#141a21;color:#f5f6f6;overflow:hidden';
    const style = document.createElement('style');
    style.textContent = '#ktFigViewer::backdrop{background:rgba(0,0,0,.78)} #ktFigViewer[open]{display:flex;flex-direction:column} #ktFigViewer button{flex:none;min-height:36px;padding:0 14px;border:1px solid #7b8794;border-radius:8px;background:#2a333e;color:#fff;font-size:14px;font-weight:600;cursor:pointer} #ktFigViewer button:hover{background:#3b4754} #ktFigViewer button:focus-visible{outline:2px solid #ffbd4a;outline-offset:2px}';
    document.head.append(style);
    dialog.innerHTML = '<div style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid #56616d"><b data-fig-title style="flex:1;overflow-wrap:anywhere">논문 그림</b><button type="button" data-fig-scale>원본 크기</button><button type="button" data-fig-close aria-label="그림 확대 닫기">닫기 ×</button></div><div data-fig-scroll style="flex:1;min-height:0;overflow:auto;display:flex;align-items:center;justify-content:center;background:#0c1015"><img data-fig-image alt="" style="display:block;max-width:100%;max-height:100%;object-fit:contain;background:white"></div><div data-fig-caption style="padding:10px 16px;max-height:22%;overflow:auto;font-size:14px;line-height:1.5"></div>';
    document.body.append(dialog);
    const im=dialog.querySelector('[data-fig-image]'), sb=dialog.querySelector('[data-fig-scale]');
    dialog.natural=()=>{const r=im.naturalWidth/(im.clientWidth||1);return r>1.05?r:2};
    dialog.zoom=imgZoom(dialog.querySelector('[data-fig-scroll]'),im,{dbl:true,onchange:s=>{sb.textContent=s>1?'화면에 맞춤':im.naturalWidth&&dialog.natural()===2?'2배 확대':'원본 크기'}});
    dialog.addEventListener('click', e => {
      if(e.target===dialog || e.target.closest('[data-fig-close]')) dialog.close();
      if(e.target.closest('[data-fig-scale]')) { const z=dialog.zoom; z.scale>1?z.reset():z.to(dialog.natural()); }
    });
  }
  const caption = trigger.closest('figure')?.querySelector('figcaption');
  const image = dialog.querySelector('[data-fig-image]');
  image.src=thumb.currentSrc||thumb.src;
  image.alt=thumb.alt||'논문 그림';
  dialog.zoom.reset();
  dialog.querySelector('[data-fig-title]').textContent=caption?.querySelector('b')?.textContent||thumb.alt||'논문 그림';
  dialog.querySelector('[data-fig-caption]').textContent=caption?.textContent?.trim()||'';
  dialog.showModal();
  dialog.addEventListener('close',()=>{image.removeAttribute('src');trigger.focus({preventScroll:true});},{once:true});
});

/* 제품 페이지 보완 (2026-12-31): 첫 화면 안내, 긴 표 접기, 용어 풀이 */
const ktFoldH=(t,h)=>h&&h.length>400?`<details class="kt-fold"><summary>${t}</summary>${h}</details>`:h;
const ktRegFold=h=>{if(!h)return h;const m=h.match(/^<div class="registry-entry"><p>(.*?)<\/p>([\s\S]*)<\/div>$/);return m&&m[2].length>200?`<div class="registry-entry"><p>${m[1]}</p><details class="kt-fold"><summary>등록 정보 자세히 보기</summary>${m[2]}</details></div>`:h};
function ktSrcFold(L){const A=L.filter(x=>x.kind!=='논문·자료'),B=L.filter(x=>x.kind==='논문·자료');return (A.length?srcTable(A):'')+(B.length?`<details class="kt-fold"><summary>논문·자료 ${B.length}건 · Evidence의 논문 목록과 같은 자료</summary>${srcTable(B)}</details>`:'')}
const KT_GUIDE=[['AI의 역할','의료진의 판독과 판단을 돕는 도구. 최종 판단은 의료진이 내림'],['근거 수준 A~E','공개된 연구의 양과 질을 이 사이트 기준으로 나눈 등급. A가 가장 높음. 제품의 우열을 뜻하지 않음'],['AUROC','질환이 있는 경우와 없는 경우를 구분하는 능력. 0.5는 우연 수준, 1에 가까울수록 정확'],['민감도','실제 질환이 있는 사람 중 AI가 이상으로 찾아낸 비율'],['특이도','실제 질환이 없는 사람 중 AI가 정상으로 판정한 비율'],['수치 비교','연구마다 대상과 기준이 달라 제품 간 수치를 직접 비교하기 어려움'],['확인 필요','공개 자료에서 아직 확인하지 못한 항목. 기능이나 자료가 없다는 뜻이 아님'],['점선 밑줄','마우스를 올리거나 누르면 용어 풀이 표시']];
function ktIntroSay(p){
 if(adPending(p))return '';
 const H=(p.evidence.highlights||[]).slice(0,3);
 return `${H.length?`<div class="kt-say"><b>대표 연구 결과</b><ul>${H.map(h=>`<li>${esc(h.t)}</li>`).join('')}</ul><a href="#" data-evj="ev-top">대표 논문 보기 →</a></div>`:''}<details class="kt-fold kt-guide"><summary>처음 보는 독자를 위한 읽는 법</summary><dl>${KT_GUIDE.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></details>`;
}
const KT_GLOSS=[['평가유예 신의료기술','안전성이 확인된 기술을 정식 평가 전에 일정 기간 비급여로 쓸 수 있게 한 제도'],['혁신의료기술','잠재 가치가 인정된 기술을 근거를 쌓는 조건으로 일정 기간 쓸 수 있게 한 제도'],['양성예측도','AI가 이상으로 판정한 사람 중 실제 질환이 있는 비율(positive predictive value, PPV)'],['음성예측도','AI가 정상으로 판정한 사람 중 실제 질환이 없는 비율(negative predictive value, NPV)'],['AUROC','area under the receiver operating characteristic curve. 질환 유무를 구분하는 능력. 0.5는 우연 수준, 1에 가까울수록 정확'],['민감도','sensitivity. 실제 질환이 있는 사람 중 이상으로 찾아낸 비율'],['특이도','specificity. 실제 질환이 없는 사람 중 정상으로 판정한 비율'],['비열등성','non-inferiority. 미리 정한 허용 범위 안에서 비교 대상보다 나쁘지 않음. 더 낫다는 뜻은 아님'],['이중 판독','double reading. 영상 한 건을 판독자 2명이 각자 판독하는 방식'],['합의 판독','consensus discussion. 이상 판정이 나온 검사를 판독자들이 함께 다시 검토하는 단계'],['소환율','recall rate. 검진받은 사람 중 추가 검사를 받도록 다시 부른 비율'],['간격암','interval cancer. 검진에서 정상 판정을 받은 뒤 다음 검진 전에 진단되는 암'],['위양성','false positive. 질환이 없는데 이상으로 판정된 경우'],['메타분석','meta-analysis. 여러 연구의 결과를 통계적으로 합쳐 분석하는 방법'],['전향적','prospective. 계획을 먼저 세우고 그 뒤에 생기는 자료를 모으는 연구 방식'],['후향적','retrospective. 이미 쌓인 기록을 돌아보며 분석하는 연구 방식'],['외부 검증','external validation. 개발에 쓰지 않은 다른 기관의 자료로 성능을 확인하는 것'],['EUDAMED','European Database on Medical Devices. 유럽연합의 의료기기 등록 데이터베이스'],['510(k)','미국 FDA(Food and Drug Administration, 식품의약국)의 시판 전 신고 절차. 기존 허가 제품과 동등함을 확인받음'],['DICOM','Digital Imaging and Communications in Medicine. 의료 영상 저장·전송 표준 형식'],['PACS','picture archiving and communication system. 병원의 의료 영상 저장·조회 시스템']];
function ktGloss(root){
 try{if(!root||(typeof ED!=='undefined'&&ED.on))return}catch(e){}
 const SKIP='a,button,summary,h1,h2,nav,script,style,svg,table,select,option,textarea,input,label,.pstip,.kt-guide,[title],dialog';
 root.querySelectorAll(':scope>.kt-intro,:scope>.ds').forEach(sec=>{
  const used=new Set(),w=document.createTreeWalker(sec,NodeFilter.SHOW_TEXT),N=[];let n;while(n=w.nextNode())N.push(n);
  for(const node of N){
   if(!node.parentElement||node.parentElement.closest(SKIP))continue;
   let cur=node;
   for(const [k,v] of KT_GLOSS){
    if(used.has(k))continue;const tx=cur.nodeValue,i=tx.indexOf(k);if(i<0)continue;
    if(/^[A-Za-z0-9]/.test(k)&&(/[A-Za-z0-9]/.test(tx[i-1]||'')||/[A-Za-z0-9]/.test(tx[i+k.length]||'')))continue;
    used.add(k);const mid=cur.splitText(i),rest=mid.splitText(k.length),sp=document.createElement('span');
    sp.className='pstip';sp.tabIndex=0;sp.setAttribute('role','button');sp.setAttribute('aria-label',k+': '+v);
    const b=document.createElement('span');b.className='pstip-b';b.setAttribute('role','tooltip');b.textContent=v;
    mid.parentNode.replaceChild(sp,mid);sp.append(k,b);cur=rest;
   }
  }
 });
}
