/* 제품 관리 팝업: 추가·수정·삭제·복원 (숨은 단축키: A 키를 5번 연속 누름. 화면에 버튼이나 주소는 두지 않음)
   - 제품명·제조사만 필수로 입력받아 data/added_products.json에 저장. 저장 즉시 이 브라우저에, 1~2분 뒤 모든 방문자에게 반영
   - 저장에는 편집 모드와 같은 GitHub 토큰을 사용 (이 브라우저에만 보관)
   - 입력하지 않은 항목은 비워 두어 '확인 필요'로 표시. 추정값을 넣지 않음
   - 허가·논문·임상시험 자동 조회는 auto.js
   - 삭제: 추가한 조사 전 제품은 항목째 지움. 나머지는 data/hidden_products.json에 올려 사이트에서만 내리고 자료는 보존
   - 필드와 검사 기준은 scripts/added_products.py와 같게 유지 */
const AD_FILE="data/added_products.json",AD_HIDE="data/hidden_products.json",AD_CACHE="mlAdded.v2:",AD_TTL=10*60*1000,AD_PENDING="조사 전",AD_DONE="조사 완료",AD_UNKNOWN="확인 필요";
const AD_LEDGER_URL="https://emedi.mfds.go.kr/brd/view/MNU30115?pageNum=1&ntceSn=3472";
const AD_FIELDS=[
 {k:"product",t:"제품명",max:100,req:1,ph:"예: 제조사가 공개한 정식 제품명"},
 {k:"vendor",t:"제조사",max:100,req:1,list:()=>[...new Set(P.map(p=>p.vendor))].sort()},
 {k:"product_en",t:"영문 제품명",max:100,ask:1,hint:"FDA·PubMed는 영문으로 검색합니다."},
 {k:"vendor_en",t:"제조사 영문명",max:100,ask:1,hint:"이름이 비슷한 다른 회사 제품과 구분할 때 씁니다."},
 {k:"category",t:"임상 분야",max:30,ask:1,options:()=>CATS},
 {k:"input_data",t:"입력 검사",max:100,ask:1,ph:"예: 흉부 X-ray, 뇌 MRI",list:()=>[...new Set(P.map(p=>p.general.input_data).filter(Boolean))].sort()},
 {k:"task",t:"주요 기능",max:1000,area:1,ph:"제조사 자료에 적힌 기능을 그대로 한 문장으로"},
 {k:"source_url",t:"출처 주소",max:500,type:"url",ph:"https://",hint:"위 내용을 확인할 수 있는 공개 페이지 (제조사 제품 페이지 등)"},
 {k:"ledger_no",max:40,hidden:1},
 {k:"disease",t:"대상 질환",max:200},
 {k:"id",t:"maiLink 제품 ID",max:6,hint:"숫자만 입력합니다. 비워 두면 임시 ID를 자동으로 붙이며, 저장 후에는 바꿀 수 없습니다."}
];
/* 목록에서 뺀 제품의 조사 자료가 남아 있는 ID. 새 제품에 쓰면 남의 근거가 붙으므로 막음 (scripts/added_products.py와 같게) */
const AD_RESERVED=/^(714|90\d\d)$/;
const AD={base:[],list:[],hidden:[]};
const adAll=()=>adMerge(AD.base,AD.list);
const adShown=()=>{const h=new Set(AD.hidden.map(x=>x.id));return adAll().filter(p=>!h.has(p.id))};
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
 return {...b,id:e.id,product:e.product,vendor:e.vendor,category:e.category||AD_UNKNOWN,sources:e.source_url?[e.source_url]:[],added:{status:e.status,at:e.at,ledger_no:e.ledger_no||null,auto:e.auto||null},
  general:{...b.general,input_data:e.input_data||null,task:e.task||null,disease:e.disease||null}}}
function adMerge(base,list){
 const m=new Map(list.filter(adValid).map(e=>[e.id,e])),out=[];
 for(const p of base){if(!p.added){out.push(p);m.delete(p.id);continue}
  const e=m.get(p.id);if(e){out.push(adProduct(e,p));m.delete(p.id)}}
 return [...out,...[...m.values()].map(e=>adProduct(e))]}
/* 저장 직후에는 배포가 끝날 때까지 이 브라우저의 저장본을 사용 */
async function adLoad(base){
 AD.base=base;
 const read=async file=>{
  try{const c=JSON.parse(localStorage.getItem(AD_CACHE+file)||"null");if(c&&Date.now()-c.t<AD_TTL&&Array.isArray(c.list))return c.list}catch{}
  try{const r=await fetch(file+"?v="+Date.now(),{cache:"no-store"}),j=r.ok?await r.json():[];return Array.isArray(j)?j:[]}catch{return []}};
 [AD.list,AD.hidden]=await Promise.all([read(AD_FILE),read(AD_HIDE)]);
 return adShown()}
const AD_TODO='<p class="ius">조사 전입니다. 공개 원문을 확인한 뒤 채워집니다.</p>';
const adBanner=p=>adPending(p)?`<div class="note ad-note"><b>조사 전 제품</b> ${p.added.auto?"이름으로 자동 수집한 자료만 있습니다. 이 제품의 자료가 맞는지, 내용이 정확한지는 아직 확인하지 않았습니다.":"기본 정보만 등록되어 있습니다. 허가·급여·임상 근거는 아직 조사하지 않았습니다."}</div>`:"";
const adCard=p=>`<div class="ev"><span class="chip">조사 전</span></div><p class="ius">${auCount(p)?`자동 수집 (검증 전): ${auCount(p)}`:"허가·급여·임상 근거는 아직 조사하지 않았습니다."}</p>`;

function adInput(f,v,edit){
 if(f.hidden)return `<input type="hidden" name="${f.k}" value="${esc(v||"")}">`;
 const a=`id="ad-${f.k}" name="${f.k}" maxlength="${f.max}"${f.req?" required":""}${f.hint?` aria-describedby="adh-${f.k}"`:""}${f.ph?` placeholder="${esc(f.ph)}"`:""}`;
 const c=f.options?`<select id="ad-${f.k}" name="${f.k}"${f.req?" required":""}><option value="">선택하세요</option>${f.options().map(o=>`<option${o===v?" selected":""}>${esc(o)}</option>`).join("")}</select>`
  :f.area?`<textarea ${a} rows="3">${esc(v||"")}</textarea>`
  :`<input ${a} type="${f.type||"text"}" value="${esc(v||"")}" autocomplete="off"${f.k==="id"?' inputmode="numeric" pattern="[1-9][0-9]{0,5}"'+(edit?" readonly":""):""}${f.list?` list="adl-${f.k}"`:""}>${f.list?`<datalist id="adl-${f.k}">${f.list().map(o=>`<option value="${esc(o)}">`).join("")}</datalist>`:""}`;
 return `<div class="ad-f"><label for="ad-${f.k}">${f.t}${f.req?' <em>필수</em>':""}</label>${c}${f.hint?`<small id="adh-${f.k}">${esc(f.hint)}</small>`:""}</div>`}
function adOpen(id,tab="add"){
 let d=document.getElementById("adDlg");
 if(!d){d=document.createElement("dialog");d.id="adDlg";d.setAttribute("aria-labelledby","adTitle");document.body.append(d)}
 const old=id?AD.list.find(e=>e.id===id):null,del=tab==="del";
 const F=t=>AD_FIELDS.filter(f=>(f.req?"req":f.ask?"ask":"more")===t).map(f=>adInput(f,old?.[f.k],!!old)).join("");
 AD.auto=auUnpack(old?.auto);AD.pick=old?.auto?.ledger||null;AD.busy=null;AD.unpicked=false;
 d.innerHTML=`<div class="ad"><div class="ad-h"><h1 id="adTitle">${old?"제품 수정":"제품 관리"}</h1><button type="button" class="btn sm" data-ad-close>닫기</button></div>
 ${old?"":`<div class="ad-tabs"><button type="button" class="btn sm${del?"":" pri"}" data-ad-tab="add" aria-pressed="${!del}">제품 추가</button><button type="button" class="btn sm${del?" pri":""}" data-ad-tab="del" aria-pressed="${del}">수정·삭제·복원</button></div>`}
 ${del?`<p class="ad-err" id="adErr" role="alert"></p>${adManage()}`:`<p>제품명과 제조사를 입력하고 '추가'를 누르면 허가·논문·임상시험 자료를 자동으로 찾습니다. 찾은 자료는 '검증 전'으로 표시됩니다.</p>
 <div class="note"><b>저장하면 공개 사이트에 올라갑니다.</b> 공개된 정보만 입력해 주세요. 환자 정보, 계약 가격, 미공개 연구 자료는 입력하지 마세요.</div>
 <form id="adForm">${old?"":'<ol class="ad-steps"><li>입력</li><li>자동 조회</li><li>제품 확인</li><li>최종 업로드</li></ol>'}
 <div data-s="1 edit">${F("req")}</div><div data-s="2" id="adProg" role="status"></div>
 <div data-s="3 edit">${old?"":'<h2 id="adAskT" tabindex="-1">이 제품이 맞는지 확인해 주세요</h2><div id="adSum"></div>'}<div class="ad-led" id="adLed" aria-live="polite"></div><div class="ad-led" id="adAuto"></div>
 <fieldset id="adAsk"><legend>추가로 필요한 정보</legend><p class="ius">자동으로 확인할 수 없는 항목입니다. 모르면 비워 두세요.</p>${F("ask")}<button type="button" class="btn sm" id="adEn">영문 이름으로 다시 찾기</button></fieldset>
 <details class="kt-fold" id="adMore"${old?" open":""}><summary>선택 정보 (비워 두어도 됩니다)</summary>${F("more")}</details></div>
 <p class="ad-err" id="adErr" role="alert"></p><div class="ad-act"><button type="submit" class="btn pri"></button>${old?'<button type="button" class="btn" data-ad-tab="del">취소</button>':'<button type="button" class="btn" id="adPrev">다시 입력</button>'}</div>
 <p class="ius" data-s="1">아직 저장되지 않습니다. 조회 결과를 확인하고 '최종 업로드'를 눌러야 사이트에 올라갑니다.</p>
 <p class="ius" data-s="3 edit">저장하려면 이 저장소의 Contents 쓰기 권한이 있는 GitHub 토큰이 필요합니다. 처음 한 번만 입력합니다. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">토큰 만들기 ↗</a></p></form>`}</div>`;
 d.querySelectorAll("[data-ad-close]").forEach(b=>b.addEventListener("click",()=>d.close()));
 d.querySelectorAll("[data-ad-tab]").forEach(b=>b.addEventListener("click",()=>adOpen(null,b.dataset.adTab)));
 if(!d.open)d.showModal();d.scrollTop=0;
 if(del){
  d.querySelectorAll("[data-ad-del]").forEach(b=>b.addEventListener("click",()=>adDelete(b.dataset.adDel)));
  d.querySelectorAll("[data-ad-back]").forEach(b=>b.addEventListener("click",()=>adRestore(b.dataset.adBack)));
  d.querySelectorAll("[data-ad-edit]").forEach(b=>b.addEventListener("click",()=>adOpen(b.dataset.adEdit)));
  const q=document.getElementById("adQ");q.addEventListener("input",()=>{const v=q.value.trim().toLowerCase();d.querySelectorAll("[data-ad-row]").forEach(r=>r.hidden=!r.dataset.adRow.includes(v))});q.focus();return}
 const form=document.getElementById("adForm");
 const E=form.elements,run=()=>adRun(form,old?"edit":"3");
 document.getElementById("adEn").addEventListener("click",run);
 AD.key=old?adNameKey(form):"";
 E.task.dataset.led=old?.ledger_no?old.task||"":"";E.input_data.dataset.led="";
 document.getElementById("adPrev")?.addEventListener("click",()=>{AD.busy=null;adStep(form,"1");E.product.focus()});
 adStep(form,old?"edit":"1");
 if(old){adSuggest(form);adAutoBox(form);adAsk(form)}
 form.addEventListener("submit",ev=>{ev.preventDefault();
  if(form.dataset.step!=="1"){adSubmit(form,old);return}
  const v=adValues(form);document.getElementById("adErr").textContent=adError(v)||adClash(v,AD.list);
  if(!document.getElementById("adErr").textContent)run()});
 E.product.focus()}
/* 화면 단계: 1 입력 → 2 자동 조회 → 3 제품 확인 → up 업로드 중 (수정은 edit 한 화면). 저장은 3과 edit에서만 */
function adStep(form,s){
 form.dataset.step=s;
 form.querySelectorAll("[data-s]").forEach(x=>x.hidden=!x.dataset.s.split(" ").includes(s==="up"?"2":s));
 form.querySelectorAll(".ad-steps li").forEach((x,i)=>{if(i===(s==="up"?3:+s-1))x.setAttribute("aria-current","step");else x.removeAttribute("aria-current")});
 const b=form.querySelector("[type=submit]"),p=document.getElementById("adPrev");
 b.hidden=s==="2"||s==="up";b.textContent={1:"추가",3:"최종 업로드",edit:"수정 내용 저장"}[s]||"";
 if(p)p.hidden=s==="1"||s==="up"}
/* 진행 현황. rows: [이름, 상태(run·ok·fail), 설명] */
function adProg(title,rows){
 const n=rows.filter(r=>r[1]!=="run").length;
 document.getElementById("adProg").innerHTML=`<h2>${title}</h2><progress max="${rows.length}" value="${n}" aria-label="진행률"></progress><p class="ius">${rows.length}단계 중 ${n}단계 완료</p><ul class="ad-prog">${rows.map(([t,s,x])=>`<li data-st="${s}"><b>${t}</b><span>${esc(x)}</span></li>`).join("")}</ul>`}
/* 수정·삭제·복원 목록. 추가한 '조사 전' 제품은 완전히 지우고, 나머지는 자료를 둔 채 사이트에서만 내림 */
function adManage(){
 const row=(id,name,vendor,note,btn)=>`<tr data-ad-row="${esc((name+" "+vendor).toLowerCase())}"><td><b>${esc(name)}</b><div class="ius">${esc(vendor)}${note?" · "+note:""}</div></td><td class="ad-btns">${btn}</td></tr>`;
 const hid=AD.hidden.map(h=>[h,adAll().find(p=>p.id===h.id)]).filter(x=>x[1]);
 return `<label class="ad-f" for="adQ">제품 찾기</label><input class="search" id="adQ" type="search" placeholder="제품명, 제조사">
 <h2>사이트에 있는 제품 (${P.length})</h2><div class="tbl"><table><tbody>${[...P].sort((a,b)=>!!b.added-!!a.added||a.product.localeCompare(b.product,"ko")).map(p=>row(p.id,p.product,p.vendor,p.added?`추가한 제품 · ${esc(p.added.status)}`:"",`${p.added?`<button type="button" class="btn sm" data-ad-edit="${p.id}">수정</button> `:""}<button type="button" class="btn sm" data-ad-del="${p.id}">삭제</button>`)).join("")}</tbody></table></div>
 ${hid.length?`<h2>삭제한 제품 (${hid.length})</h2><p class="ius">조사 자료는 보존되어 있으며 언제든 복원할 수 있습니다.</p><div class="tbl"><table><tbody>${hid.map(([h,p])=>row(p.id,p.product,p.vendor,`${esc(String(h.at).slice(0,10))} 삭제`,`<button type="button" class="btn sm" data-ad-back="${p.id}">복원</button>`)).join("")}</tbody></table></div>`:""}`}
function adAsk(form){
 const E=form.elements,p=E.product.value.trim(),v=E.vendor.value.trim();
 const show=(k,on)=>{E[k].closest(".ad-f").hidden=!on&&!E[k].value};
 show("product_en",p&&!auNames(p).length);show("vendor_en",v&&!auVendor(v));
 document.getElementById("adEn").hidden=E.product_en.closest(".ad-f").hidden&&E.vendor_en.closest(".ad-f").hidden}
/* 조회에 쓴 이름. 저장할 때 달라져 있으면 다시 조회하고 확인받음 */
const adNameKey=form=>JSON.stringify(["product","vendor","product_en","vendor_en"].map(k=>form.elements[k].value.trim()));
/* 이름으로 조회한 뒤 next 화면으로. 취소했거나 다시 시작한 조회의 결과는 버림 */
async function adRun(form,next){
 const v=adValues(form),me=AD.busy={},live=()=>AD.busy===me&&form.isConnected;
 document.getElementById("adErr").textContent="";AD.auto=null;
 if(!v.product||!v.vendor){AD.busy=null;return}
 const key=adNameKey(form),head=k=>JSON.stringify(JSON.parse(k||"[]").slice(0,2));
 if(head(key)!==head(AD.key)){adUnpick(form);AD.unpicked=false}
 AD.key=key;
 const rows={ledger:["식약처 디지털의료기기 대장","run","조회 중"],...Object.fromEntries(Object.keys(AU_SRC).map(k=>[k,[AU_SRC[k][0],"run","조회 중"]]))};
 const draw=()=>{if(live())adProg("공개 자료를 찾고 있습니다",Object.values(rows))};
 const done=(k,s,x)=>{rows[k]=[rows[k][0],s,x];draw()};
 adStep(form,"2");draw();
 const [,a]=await Promise.all([
  adSuggest(form,true).then(n=>done("ledger",n<0?"fail":"ok",n<0?"조회하지 못함":n?`후보 ${n}건`:"맞는 품목 없음")),
  auCollect(v,(k,r)=>done(k,r.state==="failed"?"fail":"ok",r.state==="failed"?"조회하지 못함":r.state==="skipped"?"영문 이름이 없어 건너뜀":r.items.length?`후보 ${r.items.length}건`:"맞는 자료 없음"))]);
 if(!live())return;
 AD.busy=null;AD.auto=a;adAutoBox(form);adAsk(form);adStep(form,next);
 document.getElementById("adDlg").scrollTop=0;if(next==="3"){adSum(form);document.getElementById("adAskT").focus()}}
/* 확인 화면 맨 위 요약. 고른 자료가 바뀔 때마다 다시 그림 */
function adSum(form){
 const box=document.getElementById("adSum");if(!box||!AD.auto)return;
 const v=adValues(form),n=k=>{const r=AD.auto[k];return r.state==="failed"?"조회하지 못함":r.state==="skipped"?"조회하지 않음":`${r.items.filter(x=>x.on).length}건 선택`};
 box.innerHTML=kv([["제품명",v.product],["제조사",v.vendor],["식약처 품목",AD.pick?`${AD.pick.name} (${AD.pick.no})`:"선택하지 않음"],["미국 FDA 허가",n("fda")],["논문",n("papers")],["등록 임상시험",n("trials")]])+'<p class="ius">아래에서 이 제품의 자료가 맞는지 확인하고, 아닌 것은 선택을 풀어 주세요. 제품이 다르면 \'다시 입력\'을 눌러 주세요.</p>'}
function adAutoBox(form){
 const box=document.getElementById("adAuto"),a=AD.auto,E=form.elements;
 const again=`<button type="button" class="btn sm" id="adAgain">자동 조회 다시 하기</button>`;
 if(!a)box.innerHTML=again;
 else box.innerHTML=Object.keys(AU_SRC).map(k=>{const r=a[k],on=r.items.filter(x=>x.on).length,ask=r.items.some(x=>!x.on);
  const head=`<b>${{fda:"미국 FDA 허가",papers:"논문",trials:"등록 임상시험"}[k]}</b> <span class="ius">${AU_SRC[k][0]} · ${esc(a.at)} 조회</span>`;
  if(r.state==="failed")return `<section>${head}<p class="ius">조회하지 못했습니다. 이대로 추가하거나 다시 조회할 수 있습니다.</p></section>`;
  if(r.state==="skipped")return `<section>${head}<p class="ius">영문 이름이 없어 조회하지 않았습니다.</p></section>`;
  if(!r.items.length)return `<section>${head}<p class="ius">맞는 자료를 찾지 못했습니다.</p></section>`;
  return `<section>${head}<p class="ius">${on?`${on}건을 골라 두었습니다. `:""}${ask?"선택되지 않은 자료는 이 제품인지 구분할 수 없었습니다. 맞는 것만 골라 주세요.":"다른 제품의 자료가 있으면 선택을 풀어 주세요."}${r.total>r.items.length?` 검색 결과 ${r.total}건 중 확인된 ${r.items.length}건만 보입니다.`:""}</p>
  <div class="ad-pick">${r.items.map((x,i)=>`<label><input type="checkbox" data-au="${k}" value="${i}"${x.on?" checked":""}><span>${esc(x.title)}<small>${esc(x.info)} · <a href="${auUrl(k,x.id)}" target="_blank" rel="noopener">${esc(x.id)} ↗</a>${x.why?` · ${esc(x.why)}`:""}</small></span></label>`).join("")}</div></section>`}).join("")+again;
 box.querySelectorAll("[data-au]").forEach(c=>c.addEventListener("change",()=>{a[c.dataset.au].items[+c.value].on=c.checked;adSum(form)}));
 document.getElementById("adAgain").addEventListener("click",()=>adRun(form,form.dataset.step))}
/* 한글 입력 상태(ㅁ)에서도 같은 자리의 키로 인식. 입력칸·편집 중인 글자·열린 팝업에서는 세지 않음 */
let adK=0,adKT=0;
addEventListener("keydown",e=>{
 const t=e.target;if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||document.querySelector("dialog[open]"))return;
 if(e.code!=="KeyA"){adK=0;return}
 const now=Date.now();adK=now-adKT<1500?adK+1:1;adKT=now;
 if(adK>=5){adK=0;e.preventDefault();if(AD.base.length)adOpen()}});

/* 식약처 대장(저장소 보관본)에서 이름이 맞는 품목을 찾아 보여 줌. 제품명과 제조사가 모두 맞는 품목이 하나뿐일 때만 미리 고르고, 사용목적 원문을 옮김 */
const adNorm=s=>String(s||"").toLowerCase().replace(/주식회사|\(주\)|㈜|\(유\)|유한회사/g,"").replace(/[^0-9a-z가-힣]/g,"");
function adFind(L,product,vendor){
 const i=n=>L.header.indexOf(n),N=i("명칭"),V=i("제조업소명"),p=adNorm(product),v=adNorm(vendor);
 const R=L.rows.map(r=>{const a=adNorm(r[V]);
  return {name:r[N],vendor:r[V],no:r[i("허가/인증/신고번호")].replace(/\s+/g," ").trim(),date:r[i("허가/인증/신고일자")],kind:r[i("구분")],grade:r[i("등급")],use:r[i("사용목적")].replace(/\s+/g," ").trim(),
   s:(p.length>1&&adNorm(r[N]).includes(p)?2:0)+(v.length>1&&a&&(a.includes(v)||v.includes(a))?1:0)}}).filter(x=>x.s).sort((a,b)=>b.s-a.s);
 const named=R.filter(x=>x.s>1);return {named:named.length>0,total:(named.length?named:R).length,items:(named.length?named:R).slice(0,5)}}
function adUnpick(form){form.elements.ledger_no.value="";AD.pick=null;for(const k of ["task","input_data"]){const t=form.elements[k];if(t.dataset.led&&t.value===t.dataset.led)t.value="";t.dataset.led=""}}
/* 사용목적 원문에 적힌 검사 이름만 옮김. 세 가지 이상이면 고르지 않음 */
const adExam=u=>{const L=[[/유방\s*촬영/,"유방촬영"],[/심전도/,"심전도"],[/안저/,"안저 사진"],[/초음파/,"초음파"],[/(^|[^A-Za-z])CT([^A-Za-z]|$)/,"CT"],[/(^|[^A-Za-z])MRI?([^A-Za-z]|$)/,"MRI"],[/X\s*-?\s*ray|X\s*선|엑스레이|엑스선/i,"X-ray"]].filter(x=>x[0].test(u)).map(x=>x[1]);return L.length<3?L.join(", "):""};
function adPick(form,x){const E=form.elements;adUnpick(form);E.ledger_no.value=x.no;AD.pick={name:x.name,vendor:x.vendor,no:x.no,date:x.date,kind:x.kind,grade:x.grade};
 for(const [k,v] of [["task",x.use.slice(0,1000)],["input_data",adExam(x.use)]])if(v&&!E[k].value){E[k].value=v;E[k].dataset.led=v}}
async function adSuggest(form,auto){
 const box=document.getElementById("adLed"),p=form.elements.product.value.trim(),v=form.elements.vendor.value.trim(),no=form.elements.ledger_no;
 if(!p||!v){box.innerHTML="";return 0}
 let L;try{L=await ledger()}catch{LED=null;box.innerHTML='<p class="ius">식약처 대장을 불러오지 못했습니다. 그대로 추가할 수 있습니다.</p>';return -1}
 if(!box.isConnected||p!==form.elements.product.value.trim()||v!==form.elements.vendor.value.trim())return 0;
 const F=adFind(L,p,v),src=`<a href="${AD_LEDGER_URL}" target="_blank" rel="noopener">식약처 디지털의료기기 제조 대장 ↗</a> ('26.12.14 기준)`;
 if(auto&&!no.value&&!AD.unpicked&&F.items.filter(x=>x.s===3).length===1&&F.total===1)adPick(form,F.items[0]);
 if(!F.items.length){box.innerHTML=`<p class="ius">${src}에서 이름이 맞는 품목을 찾지 못했습니다. 허가가 없다는 뜻은 아니며, 그대로 추가할 수 있습니다.</p>`;return 0}
 box.innerHTML=`<b>${F.named?(no.value?"식약처 품목을 찾았습니다. 다른 제품이면 선택을 풀어 주세요.":"이 제품이 맞나요?"):"제품명이 맞는 품목은 없고, 같은 제조사의 품목이 있습니다."}</b> <span class="ius">${src}${F.total>5?` · ${F.total}건 중 5건`:""}. 고르면 사용목적 원문이 '주요 기능'에 채워집니다.</span>
 <ul>${F.items.map((x,i)=>`<li><div><b>${esc(x.name)}</b><div class="ius">${esc(x.vendor)} · ${esc(x.no)} · ${esc(x.date)}</div><div class="ius">${esc(x.use.length>120?x.use.slice(0,120)+"…":x.use)}</div></div><button type="button" class="btn sm${x.no===no.value?" pri":""}" data-led="${i}" aria-pressed="${x.no===no.value}">${x.no===no.value?"선택됨":"선택"}</button></li>`).join("")}</ul>`;
 box.querySelectorAll("[data-led]").forEach(b=>b.addEventListener("click",()=>{
  const x=F.items[+b.dataset.led];if(no.value===x.no){AD.unpicked=true;adUnpick(form)}else adPick(form,x);
  adSuggest(form);adSum(form)}));
 return F.items.length}

const adKey=e=>(e.product+"|"+e.vendor).toLowerCase().replace(/\s+/g,"");
/* 이미 있는 제품이면 그 이유, 아니면 빈 문자열. list는 저장소의 최신 목록 */
function adClash(v,list,old){
 const hid=new Set(AD.hidden.map(h=>h.id));
 const x=[...AD.base.filter(p=>!p.added),...list].find(x=>x.id!==old?.id&&(adKey(x)===adKey(v)||!old&&x.id===v.id));
 if(!x)return "";
 if(hid.has(x.id))return `삭제한 제품 목록에 있습니다 (${x.product}). '수정·삭제·복원'에서 복원해 주세요.`;
 return adKey(x)===adKey(v)?`이미 등록된 제품입니다 (ID ${x.id}).`:`ID ${v.id}은(는) 이미 사용 중입니다.`}
const adValues=form=>{const v={};for(const f of AD_FIELDS){const x=form.elements[f.k].value.replace(/\s+/g," ").trim();if(x)v[f.k]=x}return v};
/* 삭제한 제품의 ID가 다시 쓰이지 않도록 순번 대신 6자리 난수를 사용 */
const adNextId=list=>{const used=new Set([...AD.base,...list].map(x=>x.id));let id;do id=String(900000+Math.floor(Math.random()*100000));while(used.has(id));return id};
async function adSubmit(form,old){
 const err=document.getElementById("adErr"),step=form.dataset.step,v=adValues(form);
 if(AD.busy||!["3","edit"].includes(step))return;
 err.textContent=adError(v)||adClash(v,AD.list,old);if(err.textContent)return;
 if(adNameKey(form)!==AD.key){await adRun(form,step);if(form.dataset.step===step)err.textContent="이름이 바뀌어 다시 찾았습니다. 결과를 확인한 뒤 한 번 더 눌러 주세요.";return}
 const auto=auPack(AD.auto);if(auto){if(AD.pick)auto.ledger=AD.pick;v.auto=auto}
 if(old&&!await edAsk("수정 내용을 저장할까요?",{msg:`${v.product} · ${v.vendor}`,ok:"저장"}))return;
 const up=s=>adProg("사이트에 올리고 있습니다",[["저장소에 저장",s?"ok":"run",s?"완료":"저장 중"],["제품 페이지 연결",s>1?"ok":"run",s>1?"완료":"대기 중"]]);
 AD.busy={};adStep(form,"up");up(0);
 try{let saved;
  await adSave(AD_FILE,list=>{
   const clash=adClash(v,list,old);if(clash)throw clash;
   if(old&&!list.some(e=>e.id===old.id))throw "다른 곳에서 삭제된 제품입니다. 새로고침 후 다시 확인해 주세요.";
   const cur=old&&list.find(e=>e.id===old.id);
   saved={...v,id:old?old.id:v.id||adNextId(list),status:cur?cur.status:AD_PENDING,at:new Date().toISOString()};
   return cur?list.map(e=>e.id===old.id?saved:e):[...list,saved]},`제품 ${old?"수정":"추가"}: ${v.product}`);
  up(2);await new Promise(r=>setTimeout(r,600));document.getElementById("adDlg").close();
  if(location.hash==="#/p/"+saved.id)route();else location.hash="#/p/"+saved.id;
  await edAsk("사이트에 올렸습니다.",{msg:"다른 방문자에게는 1~2분 뒤에 보입니다."})}
 catch(e){err.textContent=typeof e==="string"?e:"저장하지 못했습니다. 인터넷 연결을 확인해 주세요."}
 finally{AD.busy=null;if(form.isConnected&&document.getElementById("adDlg").open)adStep(form,step)}}
async function adManageSave(file,change,message){
 try{await adSave(file,change,message)}catch(x){const e=document.getElementById("adErr");e.textContent=typeof x==="string"?x:"저장하지 못했습니다. 인터넷 연결을 확인해 주세요.";e.scrollIntoView({block:"nearest"});return false}
 const m=location.hash.match(/^#\/p\/(.+)$/);st.pick=st.pick.filter(id=>P.some(p=>p.id===id));
 if(m&&!P.some(p=>p.id===m[1]))location.hash="#/";else route();
 adOpen(null,"del");return true}
async function adDelete(id){
 const p=P.find(x=>x.id===id);if(!p)return;
 const wipe=adPending(p);
 if(!await edAsk(`${p.product}을(를) 삭제할까요?`,{ok:"삭제",msg:wipe?"입력한 정보와 자동으로 모은 자료가 함께 지워지며, 이 화면에서 되돌릴 수 없습니다.":"목록·상세·비교 화면에서 사라집니다. 조사 자료는 보존되며 '삭제한 제품'에서 복원할 수 있습니다."}))return;
 if(wipe)await adManageSave(AD_FILE,list=>{if(list.find(x=>x.id===id)?.status===AD_DONE)throw "그 사이 조사가 끝난 제품입니다. 새로고침 후 다시 확인해 주세요.";return list.filter(x=>x.id!==id)},`제품 삭제: ${p.product}`);
 else await adManageSave(AD_HIDE,list=>[...list.filter(x=>x.id!==id),{id,at:new Date().toISOString()}],`제품 내리기: ${p.product}`)}
async function adRestore(id){
 const p=adAll().find(x=>x.id===id);if(p)await adManageSave(AD_HIDE,list=>list.filter(x=>x.id!==id),`제품 복원: ${p.product}`)}
/* 저장소의 최신 목록을 읽어 change를 적용한 뒤 저장. 그 사이 다른 저장이 있었으면 한 번 다시 시도 */
async function adSave(file,change,message){
 let t=localStorage.getItem(ED_TOK);
 if(!t){t=await edAsk("GitHub 토큰 입력",{input:"password",ok:"저장",msg:`저장소 ${ED_REPO}의 Contents 쓰기 권한이 있는 토큰. 이 브라우저에만 보관되고 사이트에는 올라가지 않습니다.`});if(!t)throw "토큰을 입력하지 않아 저장하지 않았습니다."}
 const api=`https://api.github.com/repos/${ED_REPO}/contents/${file}`,h={Authorization:"Bearer "+t.trim(),Accept:"application/vnd.github+json"};
 const fail=s=>{if([401,403,404].includes(s)){localStorage.removeItem(ED_TOK);return `토큰 권한을 확인해 주세요 (${s}). 다시 저장하면 토큰을 새로 입력할 수 있습니다.`}return `저장하지 못했습니다 (${s}).`};
 for(let i=0;;i++){
  const g=await fetch(api+"?ref=main",{headers:h,cache:"no-store"});if(!g.ok)throw fail(g.status);
  localStorage.setItem(ED_TOK,t.trim());
  const j=await g.json(),cur=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g,"")),c=>c.charCodeAt(0))));
  const next=change(cur),body={message,branch:"main",sha:j.sha,content:btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(next,null,1)+"\n")))};
  const r=await fetch(api,{method:"PUT",headers:h,body:JSON.stringify(body)});
  if((r.status===409||r.status===422)&&!i)continue;
  if(!r.ok)throw fail(r.status);
  localStorage.setItem(AD_CACHE+file,JSON.stringify({t:Date.now(),list:next}));
  AD[file===AD_HIDE?"hidden":"list"]=next;P=adShown();return}}
