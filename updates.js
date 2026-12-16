/* A static manifest provides release notifications without a service worker. */
var releaseManifest=null,releaseLoadError=null,releaseReady=false;
function releaseStorage(key,value){try{if(value===undefined)return localStorage.getItem(key);localStorage.setItem(key,value);}catch{}return null;}
function renderUpdateButton(){const b=document.getElementById('updatesBtn');if(!b)return;const unread=releaseManifest&&releaseStorage('mailink-release-read')!==releaseManifest.version;b.disabled=!releaseReady;b.classList.toggle('release-unread',!!unread);b.innerHTML=releaseReady?(unread?'업데이트 확인 <span>새 내용</span>':'업데이트 내역'):'업데이트 확인 중';b.setAttribute('aria-label',unread?'새 업데이트 확인':'업데이트 내역');}
async function loadReleaseManifest(){
 releaseReady=false;renderUpdateButton();try{const r=await fetch('data/releases.json?check='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();if(!d.version||!Array.isArray(d.releases))throw new Error('invalid release manifest');releaseManifest=d;releaseLoadError=null;}catch{releaseLoadError='업데이트 내역을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.';}releaseReady=true;renderUpdateButton();return releaseManifest;
}
function updateDialog(){let d=document.getElementById('updatesDialog');if(!d){d=document.createElement('dialog');d.id='updatesDialog';d.className='ds-dialog';d.setAttribute('aria-labelledby','updatesTitle');d.innerHTML='<div class="dialog-head"><h2 id="updatesTitle">업데이트 내역</h2><button type="button" data-updates-close>닫기</button></div><div class="dialog-body" id="updatesBody"></div><div class="dialog-actions"><button type="button" class="secondary-button" data-updates-later>나중에</button><button type="button" class="primary-button" data-updates-read>확인했습니다</button></div>';document.body.append(d);d.addEventListener('close',()=>document.getElementById('updatesBtn')?.focus());d.querySelector('[data-updates-close]').onclick=()=>d.close();d.querySelector('[data-updates-later]').onclick=()=>d.close();d.querySelector('[data-updates-read]').onclick=()=>{if(releaseManifest)releaseStorage('mailink-release-read',releaseManifest.version);renderUpdateButton();d.close();};}return d;}
async function showUpdates(){
 const d=updateDialog();if(!d.open)d.showModal();d.querySelector('#updatesBody').innerHTML='<p class="loading-state" role="status">업데이트 내역을 불러오는 중입니다.</p>';
 if(!releaseManifest||releaseLoadError)await loadReleaseManifest();
 if(releaseLoadError){d.querySelector('#updatesBody').innerHTML=`<div class="notice-error" role="alert"><p>${esc(releaseLoadError)}</p><button type="button" class="secondary-button" data-updates-retry>다시 시도</button></div>`;d.querySelector('[data-updates-retry]').onclick=()=>showUpdates();return;}
 d.querySelector('#updatesBody').innerHTML=(releaseManifest.changed_areas?.length?`<p class="meta-text">이번 배포 반영: ${releaseManifest.changed_areas.map(esc).join(' · ')}</p>`:'')+releaseManifest.releases.map((r,i)=>`<article class="release-entry"><time class="meta-text" datetime="${esc(r.date)}">${esc(r.date)}</time><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p>${i?'<details><summary>변경 내용 펼치기</summary>':''}<ul>${r.changes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${r.documents?.map(x=>`<p><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)} ↗</a></p>`).join('')||''}${i?'</details>':''}</article>`).join('');
 releaseStorage('mailink-release-notified',releaseManifest.version);d.querySelector('[data-updates-read]').focus();
}
async function initializeUpdates(){
 document.getElementById('updatesBtn')?.addEventListener('click',()=>showUpdates());await loadReleaseManifest();
 // First visit: show the unread button. Returning visit with a new version: notify once.
 const previous=releaseStorage('mailink-release-read');if(releaseManifest&&previous&&previous!==releaseManifest.version&&releaseStorage('mailink-release-notified')!==releaseManifest.version)showUpdates();
 addEventListener('storage',e=>{if(e.key==='mailink-release-read')renderUpdateButton();});
}
document.addEventListener('DOMContentLoaded',initializeUpdates,{once:true});
document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const d=document.getElementById('updatesDialog');if(!d?.open)return;const f=[...d.querySelectorAll('button:not([disabled]),a[href],summary')].filter(x=>x.getClientRects().length);if(!f.length)return;if(!d.contains(document.activeElement)||(!e.shiftKey&&document.activeElement===f.at(-1))){e.preventDefault();f[0].focus();}else if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus();}},true);
