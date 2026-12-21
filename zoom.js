/* 이미지 확대 창 공통: 스크롤 올리면 확대, 내리면 축소 · 드래그 이동 · 두 손가락 확대 (사이트·Evidence Brief 공용)
   imgZoom(stage, img, {dbl, hold, onchange}) → {reset, to, scale} */
function imgZoom(stage,img,o={}){
  const MAX=8,touch=matchMedia('(pointer:coarse)').matches,P=new Map();let s=1,x=0,y=0,moved=false,pinch=0;
  if(getComputedStyle(stage).position==='static')stage.style.position='relative';
  Object.assign(stage.style,{overflow:'hidden',touchAction:'none'});Object.assign(img.style,{transformOrigin:'0 0',userSelect:'none'});img.draggable=false;
  const tip=document.createElement('span');tip.setAttribute('data-zoom-tip','');tip.style.cssText='position:absolute;right:12px;bottom:12px;z-index:2;padding:5px 10px;border-radius:999px;background:rgba(10,14,20,.78);color:#fff;font-size:12px;line-height:1.4;pointer-events:none';stage.append(tip);
  const draw=()=>{img.style.transform=s===1?'':`translate(${x}px,${y}px) scale(${s})`;img.style.cursor=s>1?'grab':'';
    tip.textContent=s>1?`${Math.round(s*100)}% · 드래그로 이동`:touch?'두 손가락으로 확대·축소':'스크롤로 확대·축소';o.onchange?.(s)};
  const lim=(v,b,w,W)=>w<=W?(W-w)/2-b:Math.min(-b,Math.max(W-w-b,v));
  const to=(n,cx,cy)=>{n=Math.min(MAX,Math.max(1,n));const r=img.getBoundingClientRect(),q=stage.getBoundingClientRect();if(!r.width)return;
    cx??=q.left+q.width/2;cy??=q.top+q.height/2;const bl=r.left-x,bt=r.top-y,bw=r.width/s,bh=r.height/s,k=n/s;
    x=cx-(cx-r.left)*k-bl;y=cy-(cy-r.top)*k-bt;s=n<1.01?1:n;
    if(s===1)x=y=0;else{x=lim(x,bl-q.left,bw*s,q.width);y=lim(y,bt-q.top,bh*s,q.height)}draw()};
  const reset=()=>{s=1;x=y=0;P.clear();draw()};
  stage.addEventListener('wheel',e=>{if(e.target.closest('[data-nozoom]'))return;e.preventDefault();
    const d=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);if(d)to(s*Math.exp(-Math.max(-120,Math.min(120,d))*(e.ctrlKey?.01:.002)),e.clientX,e.clientY)},{passive:false});
  const mid=()=>{const [a,b]=[...P.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
  stage.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('button,a,[data-nozoom]'))return;if(!P.size)moved=false;P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(P.size===2)pinch=mid().d});
  addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(P.size===1){if(s===1||(!moved&&Math.hypot(dx,dy)<4))return;moved=true;x+=dx;y+=dy;p.x=e.clientX;p.y=e.clientY;to(s);img.style.cursor='grabbing'}
    else if(P.size===2){moved=true;p.x=e.clientX;p.y=e.clientY;const m=mid();if(pinch)to(s*m.d/pinch,m.x,m.y);pinch=m.d}});
  const up=e=>{if(P.delete(e.pointerId)&&s>1)img.style.cursor='grab'};addEventListener('pointerup',up);addEventListener('pointercancel',up);
  stage.addEventListener('click',e=>{if(moved||(o.hold&&s>1&&e.target===img)){moved=false;e.stopPropagation();e.preventDefault()}},true);
  if(o.dbl)img.addEventListener('dblclick',e=>s>1?reset():to(2.5,e.clientX,e.clientY));
  img.addEventListener('load',reset);addEventListener('resize',reset);draw();
  return{reset,to,get scale(){return s}};
}
/* Evidence Brief 확대 창 */
(()=>{const Z=document.querySelector('dialog .zoom');if(!Z)return;const p=Z.querySelector('p');
  p.setAttribute('data-nozoom','');p.style.cssText='position:relative;z-index:1;max-width:min(1100px,94vw);max-height:9vh;overflow:auto;padding:4px 10px;background:#05070ad9;border-radius:6px';
  imgZoom(Z,Z.querySelector('img'),{hold:true,onchange:s=>{p.style.visibility=s>1?'hidden':''}})})();
