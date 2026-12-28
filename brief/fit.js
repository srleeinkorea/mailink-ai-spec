/* 슬라이드(1280×720)보다 내용이 길면 본문만 조금씩 줄여 하단 각주까지 보이게 함. 휴대폰 화면은 스크롤되므로 제외 */
(()=>{const S=[...document.querySelectorAll('#dk .sl:not(.open)')],wide=matchMedia('(min-width:821px)');
const body=s=>s.matches('.paper')?[...s.querySelectorAll('.pp')]:[...s.children].filter(e=>!e.matches('header,h2,.q,footer,.pg'));
const run=()=>{if(!document.getElementById('dk').open)return;const hid=S.map(s=>s.hidden);S.forEach(s=>s.hidden=true);
S.forEach(s=>{s.hidden=false;const B=body(s);B.forEach(e=>e.style.zoom='');if(wide.matches)for(let z=.98;z>=.8&&s.scrollHeight>s.clientHeight+1;z-=.02)B.forEach(e=>e.style.zoom=z.toFixed(2));s.hidden=true});
S.forEach((s,i)=>s.hidden=hid[i])};
run();document.fonts?.ready.then(run);addEventListener('load',run);document.fonts?.addEventListener?.('loadingdone',run);wide.addEventListener('change',run);
document.getElementById('open').addEventListener('click',()=>requestAnimationFrame(run))})();
