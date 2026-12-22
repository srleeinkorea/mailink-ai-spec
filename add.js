/* 제품 추가 팝업 (숨은 단축키: A 키를 5번 연속 누름. 화면에 버튼이나 주소는 두지 않음)
   - 제품명·제조사만 필수로 입력받아 data/added_products.json에 저장. 저장 즉시 이 브라우저에, 1~2분 뒤 모든 방문자에게 반영
   - 저장에는 편집 모드와 같은 GitHub 토큰을 사용 (이 브라우저에만 보관)
   - 입력하지 않은 항목은 비워 두어 '확인 필요'로 표시. 추정값을 넣지 않음
   - 필드와 검사 기준은 scripts/added_products.py와 같게 유지 */
const AD_FILE="data/added_products.json",AD_CACHE="mlAdded.v1",AD_TTL=10*60*1000,AD_PENDING="조사 전",AD_DONE="조사 완료",AD_UNKNOWN="확인 필요";
const AD_LEDGER_URL="https://emedi.mfds.go.kr/brd/view/MNU30115?pageNum=1&ntceSn=3472";
const AD_FIELDS=[
 {k:"product",t:"제품명",max:100,req:1,ph:"예: 제조사가 공개한 정식 제품명"},
 {k:"vendor",t:"제조사",max:100,req:1,list:()=>[...new Set(P.map(p=>p.vendor))].sort()},
 {k:"category",t:"임상 분야",max:30,options:()=>CATS},
 {k:"input_data",t:"입력 검사",max:100,ph:"예: 흉부 X-ray, 뇌 MRI",list:()=>[...new Set(P.map(p=>p.general.input_data).filter(Boolean))].sort()},
 {k:"task",t:"주요 기능",max:1000,area:1,ph:"제조사 자료에 적힌 기능을 그대로 한 문장으로"},
 {k:"source_url",t:"출처 주소",max:500,type:"url",ph:"https://",hint:"위 내용을 확인할 수 있는 공개 페이지 (제조사 제품 페이지 등)"},
 {k:"ledger_no",max:40,hidden:1},
 {k:"disease",t:"대상 질환",max:200},
 {k:"id",t:"maiLink 제품 ID",max:6,hint:"숫자만 입력합니다. 비워 두면 임시 ID를 자동으로 붙이며, 저장 후에는 바꿀 수 없습니다."}
];
/* 목록에서 뺀 제품의 조사 자료가 남아 있는 ID. 새 제품에 쓰면 남의 근거가 붙으므로 막음 (scripts/added_products.py와 같게) */
const AD_RESERVED=/^(714|90\d\d)$/;
const AD={base:[],list:[]};
const adPending=p=>p.added?.status===AD_PENDING;
const adUrl=v=>{try{const u=new URL(v);return /^https?:$/.test(u.protocol)&&!!u.hostname}catch{return false}};
/* 값이 올바르면 빈 문자열, 아니면 화면에 보일 이유 */
function adError(e){
 for(const f of AD_FIELDS){const v=e[f.k];
  if(!v){if(f.req)return `${f.t}을(를) 입력해 주세요.`;continue}
  if(typeof v!=="string"||v.length>f.max)return `${f.t}은(는) ${f.max}자까지 입력할 수 있습니다.`}
 if(e.category&&!CATS.includes(e.category))return "임상 분야를 목록에서 골라 주세요.";
 if(e.source_url&&!adUrl(e.source_url))return "출처 주소는 https:// 로 시작하는 전체 주소를 입력해 주세요.";
 if(e.id&&!/^[1-9]\d{0,5}$/.test(e.id))return "maiLink 제품 ID는 1~6자리 숫자로 입력해 주세요.";
 if(e.id&&AD_RESERVED.test(e.id))return `ID ${e.id}에는 이전 조사 자료가 남아 있어 사용할 수 없습니다. 비워 두면 임시 ID가 붙습니다.`;
 return ""}
const adValid=e=>!!e&&!!e.id&&!adError(e)&&[AD_PENDING,AD_DONE].includes(e.status);
/* 빌드된 제품이 있으면 조사된 값은 두고 기본 정보만 덮어씀. 없으면 빈 제품을 만듦 */
function adProduct(e,built){
 if(built&&built.added.at===e.at)return built;
 const b=built||{market:{},technical:{},evidence:{studies:[],metrics:{}},regulatory:{kr_status:"확인 중",reimb:{type:"공개 자료 미확인"}}};
 return {...b,id:e.id,product:e.product,vendor:e.vendor,category:e.category||AD_UNKNOWN,sources:e.source_url?[e.source_url]:[],added:{status:e.status,at:e.at,ledger_no:e.ledger_no||null},
  general:{...b.general,input_data:e.input_data||null,task:e.task||null,disease:e.disease||null}}}
function adMerge(base,list){
 const m=new Map(list.filter(adValid).map(e=>[e.id,e])),out=[];
 for(const p of base){if(!p.added){out.push(p);m.delete(p.id);continue}
  const e=m.get(p.id);if(e){out.push(adProduct(e,p));m.delete(p.id)}}
 return [...out,...[...m.values()].map(e=>adProduct(e))]}
/* 저장 직후에는 배포가 끝날 때까지 이 브라우저의 저장본을 사용 */
async function adLoad(base){
 AD.base=base;
 try{const r=await fetch(AD_FILE+"?v="+Date.now(),{cache:"no-store"});const j=r.ok?await r.json():[];AD.list=Array.isArray(j)?j:[]}catch{AD.list=[]}
 try{const c=JSON.parse(localStorage.getItem(AD_CACHE)||"null");if(c&&Date.now()-c.t<AD_TTL&&Array.isArray(c.list))AD.list=c.list}catch{}
 return adMerge(base,AD.list)}
const AD_TODO='<p class="ius">조사 전입니다. 공개 원문을 확인한 뒤 채워집니다.</p>';
const adBanner=p=>adPending(p)?`<div class="note ad-note"><b>조사 전 제품</b> 기본 정보만 등록되어 있습니다. 허가·급여·임상 근거는 아직 조사하지 않았습니다.</div>`:"";
const adCard=()=>`<div class="ev"><span class="chip">조사 전</span></div><p class="ius">기본 정보만 등록되어 있습니다. 허가·급여·임상 근거는 아직 조사하지 않았습니다.</p>`;

function adInput(f,v,edit){
 if(f.hidden)return `<input type="hidden" name="${f.k}" value="${esc(v||"")}">`;
 const a=`id="ad-${f.k}" name="${f.k}" maxlength="${f.max}"${f.req?" required":""}${f.hint?` aria-describedby="adh-${f.k}"`:""}${f.ph?` placeholder="${esc(f.ph)}"`:""}`;
 const c=f.options?`<select id="ad-${f.k}" name="${f.k}"${f.req?" required":""}><option value="">선택하세요</option>${f.options().map(o=>`<option${o===v?" selected":""}>${esc(o)}</option>`).join("")}</select>`
  :f.area?`<textarea ${a} rows="3">${esc(v||"")}</textarea>`
  :`<input ${a} type="${f.type||"text"}" value="${esc(v||"")}" autocomplete="off"${f.k==="id"?' inputmode="numeric" pattern="[1-9][0-9]{0,5}"'+(edit?" readonly":""):""}${f.list?` list="adl-${f.k}"`:""}>${f.list?`<datalist id="adl-${f.k}">${f.list().map(o=>`<option value="${esc(o)}">`).join("")}</datalist>`:""}`;
 return `<div class="ad-f"><label for="ad-${f.k}">${f.t}${f.req?' <em>필수</em>':""}</label>${c}${f.hint?`<small id="adh-${f.k}">${esc(f.hint)}</small>`:""}</div>`}
function adOpen(id){
 let d=document.getElementById("adDlg");
 if(!d){d=document.createElement("dialog");d.id="adDlg";d.setAttribute("aria-labelledby","adTitle");document.body.append(d)}
 const old=id?AD.list.find(e=>e.id===id):null;
 const F=r=>AD_FIELDS.filter(f=>!!f.req===r).map(f=>adInput(f,old?.[f.k],!!old)).join("");
 const L=AD.list.filter(adValid);
 d.innerHTML=`<div class="ad"><div class="ad-h"><h1 id="adTitle">제품 ${old?"수정":"추가"}</h1><button type="button" class="btn sm" data-ad-close>닫기</button></div>
 <div><p>제품명과 제조사만 입력하면 목록·상세·비교 화면이 만들어집니다. 입력하지 않은 항목은 '확인 필요'로 표시됩니다.</p></div>
 <div class="note"><b>공개 사이트에 바로 올라갑니다.</b> 공개된 정보만 입력해 주세요. 환자 정보, 계약 가격, 미공개 연구 자료는 입력하지 마세요.</div>
 <form id="adForm">${F(true)}<div class="ad-led" id="adLed" aria-live="polite"></div><details class="kt-fold" id="adMore"${old?" open":""}><summary>선택 정보 (비워 두어도 됩니다)</summary>${F(false)}</details>
 <p class="ad-err" id="adErr" role="alert"></p><div class="ad-act"><button type="submit" class="btn pri">${old?"수정 내용 저장":"사이트에 추가"}</button>${old?'<button type="button" class="btn" data-ad-edit="">취소</button>':""}</div>
 <p class="ius">저장하려면 이 저장소의 Contents 쓰기 권한이 있는 GitHub 토큰이 필요합니다. 처음 한 번만 입력합니다. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">토큰 만들기 ↗</a></p></form>
 ${!old&&L.length?`<section class="ds"><h2>추가한 제품</h2><div class="tbl"><table><thead><tr><th>제품</th><th>제조사</th><th>상태</th><th></th></tr></thead><tbody>${L.map(e=>`<tr><td><a href="#/p/${e.id}" data-ad-close>${esc(e.product)}</a></td><td>${esc(e.vendor)}</td><td>${esc(e.status)}</td><td><button type="button" class="btn sm" data-ad-edit="${e.id}">수정</button>${e.status===AD_PENDING?` <button type="button" class="btn sm" data-ad-del="${e.id}">삭제</button>`:""}</td></tr>`).join("")}</tbody></table></div></section>`:""}</div>`;
 const form=document.getElementById("adForm");
 for(const k of ["product","vendor"])form.elements[k].addEventListener("change",()=>{adUnpick(form);adSuggest(form)});
 form.elements.task.dataset.led=old?.ledger_no?old.task||"":"";adSuggest(form);
 form.addEventListener("submit",ev=>{ev.preventDefault();adSubmit(ev.target,old)});
 d.querySelectorAll("[data-ad-del]").forEach(b=>b.addEventListener("click",()=>adDelete(b.dataset.adDel)));
 d.querySelectorAll("[data-ad-edit]").forEach(b=>b.addEventListener("click",()=>adOpen(b.dataset.adEdit)));
 d.querySelectorAll("[data-ad-close]").forEach(b=>b.addEventListener("click",()=>d.close()));
 if(!d.open)d.showModal();d.scrollTop=0;form.elements.product.focus()}
/* 한글 입력 상태(ㅁ)에서도 같은 자리의 키로 인식. 입력칸·편집 중인 글자·열린 팝업에서는 세지 않음 */
let adK=0,adKT=0;
addEventListener("keydown",e=>{
 const t=e.target;if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||document.querySelector("dialog[open]"))return;
 if(e.code!=="KeyA"){adK=0;return}
 const now=Date.now();adK=now-adKT<1500?adK+1:1;adKT=now;
 if(adK>=5){adK=0;e.preventDefault();if(AD.base.length)adOpen()}});

/* 식약처 대장(저장소 보관본)에서 이름이 맞는 품목을 찾아 보여 줌. 자동으로 고르지 않고, 사용자가 고른 품목의 사용목적만 옮김 */
const adNorm=s=>String(s||"").toLowerCase().replace(/주식회사|\(주\)|㈜|\(유\)|유한회사/g,"").replace(/[^0-9a-z가-힣]/g,"");
function adFind(L,product,vendor){
 const i=n=>L.header.indexOf(n),N=i("명칭"),V=i("제조업소명"),p=adNorm(product),v=adNorm(vendor);
 const R=L.rows.map(r=>{const a=adNorm(r[V]);
  return {name:r[N],vendor:r[V],no:r[i("허가/인증/신고번호")].replace(/\s+/g," ").trim(),date:r[i("허가/인증/신고일자")],use:r[i("사용목적")].replace(/\s+/g," ").trim(),
   s:(p.length>1&&adNorm(r[N]).includes(p)?2:0)+(v.length>1&&a&&(a.includes(v)||v.includes(a))?1:0)}}).filter(x=>x.s).sort((a,b)=>b.s-a.s);
 const named=R.filter(x=>x.s>1);return {named:named.length>0,total:(named.length?named:R).length,items:(named.length?named:R).slice(0,5)}}
function adUnpick(form){const t=form.elements.task;form.elements.ledger_no.value="";if(t.dataset.led&&t.value===t.dataset.led)t.value="";t.dataset.led=""}
async function adSuggest(form){
 const box=document.getElementById("adLed"),p=form.elements.product.value.trim(),v=form.elements.vendor.value.trim(),no=form.elements.ledger_no;
 if(!p||!v){box.innerHTML="";return}
 let L;try{L=await ledger()}catch{LED=null;box.innerHTML='<p class="ius">식약처 대장을 불러오지 못했습니다. 그대로 추가할 수 있습니다.</p>';return}
 if(!box.isConnected||p!==form.elements.product.value.trim()||v!==form.elements.vendor.value.trim())return;
 const F=adFind(L,p,v),src=`<a href="${AD_LEDGER_URL}" target="_blank" rel="noopener">식약처 디지털의료기기 제조 대장 ↗</a> ('26.12.14 기준)`;
 if(!F.items.length){box.innerHTML=`<p class="ius">${src}에서 이름이 맞는 품목을 찾지 못했습니다. 허가가 없다는 뜻은 아니며, 그대로 추가할 수 있습니다.</p>`;return}
 box.innerHTML=`<b>${F.named?"이 제품이 맞나요?":"제품명이 맞는 품목은 없고, 같은 제조사의 품목이 있습니다."}</b> <span class="ius">${src}${F.total>5?` · ${F.total}건 중 5건`:""}. 고르면 사용목적이 '주요 기능'에 채워집니다. 고르지 않아도 됩니다.</span>
 <ul>${F.items.map((x,i)=>`<li><div><b>${esc(x.name)}</b><div class="ius">${esc(x.vendor)} · ${esc(x.no)} · ${esc(x.date)}</div><div class="ius">${esc(x.use.length>120?x.use.slice(0,120)+"…":x.use)}</div></div><button type="button" class="btn sm${x.no===no.value?" pri":""}" data-led="${i}" aria-pressed="${x.no===no.value}">${x.no===no.value?"선택됨":"선택"}</button></li>`).join("")}</ul>`;
 box.querySelectorAll("[data-led]").forEach(b=>b.addEventListener("click",()=>{
  const x=F.items[+b.dataset.led],same=no.value===x.no,t=form.elements.task;adUnpick(form);
  if(!same){no.value=x.no;t.value=x.use.slice(0,1000);t.dataset.led=t.value;document.getElementById("adMore").open=true}
  adSuggest(form)}))}

const adKey=e=>(e.product+"|"+e.vendor).toLowerCase().replace(/\s+/g,"");
/* 삭제한 제품의 ID가 다시 쓰이지 않도록 순번 대신 6자리 난수를 사용 */
const adNextId=list=>{const used=new Set([...AD.base,...list].map(x=>x.id));let id;do id=String(900000+Math.floor(Math.random()*100000));while(used.has(id));return id};
async function adSubmit(form,old){
 const err=document.getElementById("adErr"),btn=form.querySelector("[type=submit]"),v={};
 for(const f of AD_FIELDS){const x=form.elements[f.k].value.replace(/\s+/g," ").trim();if(x)v[f.k]=x}
 err.textContent=adError(v);if(err.textContent)return;
 if(!await edAsk(old?"수정 내용을 저장할까요?":"공개 사이트에 추가할까요?",{msg:`${v.product} · ${v.vendor}`,ok:"저장"}))return;
 btn.disabled=true;
 try{let saved;
  await adSave(list=>{
   const others=[...AD.base.filter(p=>!p.added),...list].filter(x=>x.id!==old?.id);
   const same=others.find(x=>adKey(x)===adKey(v));if(same)throw `이미 등록된 제품입니다 (ID ${same.id}).`;
   if(old&&!list.some(e=>e.id===old.id))throw "다른 곳에서 삭제된 제품입니다. 새로고침 후 다시 확인해 주세요.";
   if(!old&&v.id&&others.some(x=>x.id===v.id))throw `ID ${v.id}은(는) 이미 사용 중입니다.`;
   const cur=old&&list.find(e=>e.id===old.id);
   saved={...v,id:old?old.id:v.id||adNextId(list),status:cur?cur.status:AD_PENDING,at:new Date().toISOString()};
   return cur?list.map(e=>e.id===old.id?saved:e):[...list,saved]},`제품 ${old?"수정":"추가"}: ${v.product}`);
  document.getElementById("adDlg").close();
  if(location.hash==="#/p/"+saved.id)route();else location.hash="#/p/"+saved.id;
  await edAsk("사이트에 저장했습니다.",{msg:"다른 방문자에게는 1~2분 뒤에 보입니다."})}
 catch(e){err.textContent=typeof e==="string"?e:"저장하지 못했습니다. 인터넷 연결을 확인해 주세요."}
 finally{btn.disabled=false}}
async function adDelete(id){
 const e=AD.list.find(x=>x.id===id);if(!e||!await edAsk("이 제품을 사이트에서 삭제할까요?",{msg:`${e.product} · ${e.vendor}`,ok:"삭제"}))return;
 try{await adSave(list=>{if(list.find(x=>x.id===id)?.status===AD_DONE)throw "조사가 끝난 제품은 이 화면에서 삭제할 수 없습니다.";return list.filter(x=>x.id!==id)},`제품 삭제: ${e.product}`);st.pick=st.pick.filter(x=>x!==id);if(location.hash==="#/p/"+id)location.hash="#/";else route();adOpen()}
 catch(x){document.getElementById("adErr").textContent=typeof x==="string"?x:"삭제하지 못했습니다. 인터넷 연결을 확인해 주세요."}}
/* 저장소의 최신 목록을 읽어 change를 적용한 뒤 저장. 그 사이 다른 저장이 있었으면 한 번 다시 시도 */
async function adSave(change,message){
 let t=localStorage.getItem(ED_TOK);
 if(!t){t=await edAsk("GitHub 토큰 입력",{input:"password",ok:"저장",msg:`저장소 ${ED_REPO}의 Contents 쓰기 권한이 있는 토큰. 이 브라우저에만 보관되고 사이트에는 올라가지 않습니다.`});if(!t)throw "토큰을 입력하지 않아 저장하지 않았습니다."}
 const api=`https://api.github.com/repos/${ED_REPO}/contents/${AD_FILE}`,h={Authorization:"Bearer "+t.trim(),Accept:"application/vnd.github+json"};
 const fail=s=>{if([401,403,404].includes(s)){localStorage.removeItem(ED_TOK);return `토큰 권한을 확인해 주세요 (${s}). 다시 저장하면 토큰을 새로 입력할 수 있습니다.`}return `저장하지 못했습니다 (${s}).`};
 for(let i=0;;i++){
  const g=await fetch(api+"?ref=main",{headers:h,cache:"no-store"});if(!g.ok)throw fail(g.status);
  localStorage.setItem(ED_TOK,t.trim());
  const j=await g.json(),cur=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g,"")),c=>c.charCodeAt(0))));
  const next=change(cur),body={message,branch:"main",sha:j.sha,content:btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(next,null,1)+"\n")))};
  const r=await fetch(api,{method:"PUT",headers:h,body:JSON.stringify(body)});
  if((r.status===409||r.status===422)&&!i)continue;
  if(!r.ok)throw fail(r.status);
  localStorage.setItem(AD_CACHE,JSON.stringify({t:Date.now(),list:next}));
  AD.list=next;P=adMerge(AD.base,next);return}}
