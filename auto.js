/* 제품 추가 시 공개 DB 자동 조회
   - 식약처 디지털의료기기 대장(저장소 보관본), 미국 FDA 510(k)(openFDA), PubMed, ClinicalTrials.gov
   - 이름이 원문에 실제로 나온 자료만 후보로 올리고, 제조사까지 함께 확인된 것만 미리 선택함. 나머지는 사용자가 고름
   - 저장 값은 식별번호·제목·날짜 등 원문 그대로이며 화면에 '자동 수집 · 검증 전'으로 표시. 수치 해석·요약은 하지 않음
   - 저장 형식은 scripts/added_products.py의 check_auto와 같게 유지 */
/* 공식 DB에 쓰인 제조사 영문명. 여기에 없으면 사용자에게 물어봄 */
const AU_VENDOR={"뷰노":"VUNO","루닛":"Lunit","코어라인소프트":"Coreline","휴런":"Heuron","빔웍스":"BeamWorks"};
const AU_SRC={fda:["미국 FDA 510(k)","https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm"],papers:["PubMed","https://pubmed.ncbi.nlm.nih.gov/"],trials:["ClinicalTrials.gov","https://clinicaltrials.gov/"]};
const AU_ID={fda:/^(K|DEN|BK)\d{6}$/,papers:/^\d{1,9}$/,trials:/^NCT\d{8}$/};
const auUrl=(k,id)=>k==="fda"?`https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=${id}`:k==="papers"?`https://pubmed.ncbi.nlm.nih.gov/${id}/`:`https://clinicaltrials.gov/study/${id}`;
const auToday=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
const auClean=(s,n)=>String(s??"").replace(/\s+/g," ").trim().slice(0,n);
const auNorm=s=>String(s||"").toLowerCase().replace(/[^0-9a-z가-힣]+/g," ").trim();
const auHas=(text,name)=>!!auNorm(name)&&(" "+auNorm(text)+" ").includes(" "+auNorm(name)+" ");
const auLatin=s=>/[A-Za-z]{2}/.test(s||"");
/* 검색할 이름: 전체 이름 + 다른 뜻으로 쓰일 가능성이 낮은 고유 단어 (예: VUNO Med-DeepCARS → DeepCARS) */
function auNames(product){
 const full=String(product).replace(/["()[\]]/g," ").replace(/[가-힣]+/g," ").replace(/\s+/g," ").trim();
 if(!auLatin(full))return [];
 const word=full.split(/[\s\-–:]+/).filter(w=>w.length>=6&&/[a-z][A-Z]|[A-Z]{2}[a-z]/.test(w));
 return [...new Set([full,...word])].filter(x=>auNorm(x).length>=3)}
const auVendor=(vendor,en)=>en||Object.entries(AU_VENDOR).find(([k])=>String(vendor).includes(k))?.[1]||(auLatin(vendor)&&!/[가-힣]/.test(vendor)?String(vendor).replace(/\b(inc|co|ltd|corp|corporation|limited)\b\.?/gi,"").replace(/[,.]+/g," ").trim():"");
async function auGet(url,type="json"){const go=()=>fetch(url,{signal:AbortSignal.timeout(15000)});let r=await go();
 if(r.status===429){await new Promise(x=>setTimeout(x,1500));r=await go()}
 if(r.status===404)return null;if(!r.ok)throw r.status;return r[type]()}

async function auFda(names,vendor){
 const q=[...names.map(n=>`device_name:"${n}"`),...(vendor?[`applicant:"${vendor}"`]:[])].join(" OR ").replace(/ OR /g,"+OR+");if(!q)return {items:[],total:0};
 const j=await auGet(`https://api.fda.gov/device/510k.json?limit=50&search=${q.split("+OR+").map(encodeURIComponent).join("+OR+")}`);
 const items=(j?.results||[]).filter(x=>AU_ID.fda.test(x.k_number)).map(x=>{const byName=names.some(n=>auHas(x.device_name,n)),byVendor=!!vendor&&auHas(x.applicant,vendor);
  return {id:x.k_number,title:auClean(x.device_name,300),info:auClean([x.applicant,x.decision_date].filter(Boolean).join(" · "),200),on:byName&&byVendor,why:byName&&byVendor?"":byName?"제품명은 같지만 제조사가 확인되지 않음":"같은 제조사의 다른 이름"}});
 items.sort((a,b)=>b.on-a.on);return {items:items.slice(0,20),total:items.length}}
async function auPapers(names,vendor){
 if(!names.length)return {items:[],total:0};
 const base="https://eutils.ncbi.nlm.nih.gov/entrez/eutils/",s=await auGet(`${base}esearch.fcgi?db=pubmed&retmode=json&retmax=30&term=${encodeURIComponent(names.map(n=>`"${n}"[tiab]`).join(" OR "))}`);
 const ids=s?.esearchresult?.idlist;if(!Array.isArray(ids))throw "형식";if(!ids.length)return {items:[],total:0};
 const doc=new DOMParser().parseFromString(await auGet(`${base}efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(",")}`,"text"),"text/xml");
 if(doc.querySelector("parsererror"))throw "형식";
 const tx=(n,q)=>n.querySelector(q)?.textContent||"";
 const items=[...doc.querySelectorAll("PubmedArticle")].map(a=>{
  const head=tx(a,"ArticleTitle")+" "+[...a.querySelectorAll("Abstract AbstractText")].map(x=>x.textContent).join(" "),named=names.some(n=>auHas(head,n));
  const whole=head+" "+[...a.querySelectorAll("Affiliation,CoiStatement")].map(x=>x.textContent).join(" "),on=named&&!!vendor&&auHas(whole,vendor);
  const year=tx(a,"JournalIssue PubDate Year")||(tx(a,"JournalIssue PubDate MedlineDate").match(/\d{4}/)||[""])[0];
  return {id:tx(a,"MedlineCitation > PMID"),title:auClean(tx(a,"ArticleTitle"),500),info:auClean([tx(a,"Journal ISOAbbreviation"),year].filter(Boolean).join(" · "),200),on,named,why:on?"":"제품명은 나오지만 제조사가 확인되지 않음"}}).filter(x=>x.named&&AU_ID.papers.test(x.id)).map(({named,...x})=>x);
 items.sort((a,b)=>b.on-a.on);return {items,total:Math.max(+s.esearchresult.count||0,items.length)}}
async function auTrials(names,vendor){
 if(!names.length)return {items:[],total:0};
 const j=await auGet(`https://clinicaltrials.gov/api/v2/studies?pageSize=30&query.term=${encodeURIComponent(names.map(n=>`"${n}"`).join(" OR "))}`);
 const ST={COMPLETED:"완료",RECRUITING:"모집 중",NOT_YET_RECRUITING:"모집 전",ACTIVE_NOT_RECRUITING:"진행 중 (모집 종료)",UNKNOWN:"상태 불명",WITHDRAWN:"철회",TERMINATED:"조기 종료",ENROLLING_BY_INVITATION:"초청 등록 중",SUSPENDED:"중단"};
 if(!Array.isArray(j?.studies))throw "형식";
 const items=j.studies.map(x=>{const p=x.protocolSection||{},text=JSON.stringify(p),on=names.some(n=>auHas(text,n))&&!!vendor&&auHas(text,vendor),status=p.statusModule?.overallStatus;
  return {id:p.identificationModule?.nctId,title:auClean(p.identificationModule?.briefTitle,500),info:auClean([ST[status]||status,p.sponsorCollaboratorsModule?.leadSponsor?.name].filter(Boolean).join(" · "),200),on,named:names.some(n=>auHas(text,n)),why:on?"":"제품명은 나오지만 제조사가 확인되지 않음"}}).filter(x=>x.named&&AU_ID.trials.test(x.id)).map(({named,...x})=>x);
 items.sort((a,b)=>b.on-a.on);return {items,total:items.length}}
/* 한 곳이 실패해도 나머지는 계속함. 실패는 '없음'과 구분해 남김 */
async function auCollect(v,step=()=>{}){
 const names=auNames(v.product_en||v.product),vendor=auVendor(v.vendor,v.vendor_en),out={at:auToday(),names,vendor};
 const run=[["fda",auFda],["papers",auPapers],["trials",auTrials]];
 await Promise.all(run.map(async([k,f])=>{
  if(!names.length&&!(k==="fda"&&vendor)){out[k]={state:"skipped",items:[],total:0};step(k,out[k]);return}
  try{out[k]={state:"ok",...await f(names,vendor)}}catch{out[k]={state:"failed",items:[],total:0}}
  step(k,out[k])}));
 return out}
/* 저장할 형식: 고른 자료만 남김 */
const auPack=a=>a?{at:a.at,...Object.fromEntries(Object.keys(AU_SRC).map(k=>[k,{state:a[k].state,items:a[k].items.filter(x=>x.on).map(({id,title,info})=>({id,title,info}))}]))}:undefined;
/* 저장된 값을 다시 고칠 수 있는 형식으로 */
const auUnpack=a=>a?{at:a.at,names:[],vendor:"",saved:true,...Object.fromEntries(Object.keys(AU_SRC).map(k=>{const items=(a[k]?.items||[]).map(x=>({...x,on:true,why:""}));return [k,{state:a[k]?.state||"skipped",items,total:items.length}]}))}:null;

/* ---------- 제품 상세 표시 ---------- */
const AU_MARK='<span class="chip au-mark">자동 수집 · 검증 전</span>';
const auItems=(p,k)=>(p.added?.auto?.[k]?.items||[]).filter(x=>AU_ID[k].test(x?.id||""));
function auList(p,k){
 const a=p.added?.auto,s=a?.[k]?.state,[name,url]=AU_SRC[k],src=`<a href="${url}" target="_blank" rel="noopener">${name} ↗</a>`,L=auItems(p,k);
 if(L.length)return `<ul class="au-list">${L.map(x=>`<li><a href="${auUrl(k,x.id)}" target="_blank" rel="noopener">${esc(x.title)} ↗</a><div class="ius">${esc(x.info)} · ${esc(x.id)}</div></li>`).join("")}</ul><p class="ius">출처: ${src} · ${esc(a.at)} 조회</p>`;
 return `<p class="ius">${s==="ok"?`${src}에서 이 제품으로 확인된 자료가 없습니다 (${esc(a.at)} 조회). 자료가 없다고 확정한 것은 아닙니다.`:s==="failed"?`${src}을(를) 조회하지 못했습니다 (${esc(a.at)}).`:"아직 조회하지 않았습니다."}</p>`}
const auSec=(t,n,h)=>`<h3>${t}${n?` <span class="ius">${n}건</span>`:""} ${n?AU_MARK:""}</h3>${h}`;
function auAccess(p){
 const l=p.added?.auto?.ledger,no=p.added?.ledger_no;
 const kr=no?kv([["허가·인증·신고번호",l?.no||no],["대장 품목명",l?.name],["업체명",l?.vendor],["구분·등급",l?[l.kind,l.grade&&l.grade+"등급"].filter(Boolean).join(" · "):null],["일자",l?.date]])+`<p class="ius">출처: <a href="${AD_LEDGER_URL}" target="_blank" rel="noopener">식약처 디지털의료기기 제조 대장 ↗</a> ('26.12.14 기준)</p>`:'<p class="ius">연결된 식약처 대장 품목이 없습니다. 허가가 없다고 확정한 것은 아닙니다.</p>';
 return `<h3>식약처 ${no?AU_MARK:""}</h3>${kr}${auSec("미국 FDA",auItems(p,"fda").length,auList(p,"fda"))}<h3>CE·급여</h3><p class="ius">제품명으로 자동 조회할 수 있는 공개 DB가 없어 조사 전입니다. 공개 원문을 확인한 뒤 채워집니다.</p>`}
const auEvidence=p=>`${auSec("논문",auItems(p,"papers").length,auList(p,"papers"))}${auSec("등록 임상시험",auItems(p,"trials").length,auList(p,"trials"))}<p class="ius">제목·서지 정보만 모은 것입니다. 근거 수준과 성능 수치는 원문을 확인한 뒤 표시합니다.</p>`;
const auCount=p=>[["허가 정보",(p.added?.ledger_no?1:0)+auItems(p,"fda").length],["논문",auItems(p,"papers").length],["임상시험",auItems(p,"trials").length]].filter(x=>x[1]).map(([t,n])=>`${t} ${n}건`).join(" · ");
