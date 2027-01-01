const { chromium } = require('playwright');
const fs=require('fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const errors=[];const log=[];
 fs.mkdirSync('qa-output',{recursive:true});
 const p=JSON.parse(fs.readFileSync('products.json','utf8')).products;
 const map={};for(const x of p)for(const s of x.evidence?.studies||[])map[String(x.id)+'|'+(String(s.doi||'').toLowerCase()||'id8:'+(s.knowledge_ids?.study_id||'').slice(6,14))]=s;
 map['768|id8:12008a34']=map['768|10.3390/diagnostics13081430'];
 for(const [w,h] of [[1440,1000],[390,844]]){
  const page=await browser.newPage({viewport:{width:w,height:h}});
  page.on('pageerror',e=>errors.push('pageerror '+e.message));
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.KT_GPT_BRIEFS&&typeof ktGptBrief==='function');
  const keys=await page.evaluate(()=>Object.keys(window.KT_GPT_BRIEFS));
  assert.equal(keys.length,Object.keys(map).filter(k=>keys.includes(k)).length,'Missing product metadata');
  for(const mode of ['light','dark']){
   const audit=await page.evaluate(({map,w,mode})=>{
    document.documentElement.setAttribute('data-theme',mode);
    // Match actual modal's maximum article width and the mobile padding.
    let h=document.querySelector('#gpt-render-qa'); if(!h){h=document.createElement('div');h.id='gpt-render-qa';document.body.append(h)}
    Object.assign(h.style,{position:'fixed',zIndex:'99999',inset:'0',overflowY:'auto',display:'block',background:'var(--bg)',padding:w>700?'24px':'12px'});
    let frame=document.createElement('div');Object.assign(frame.style,{maxWidth:'860px',margin:'auto',width:'100%',minWidth:'0',background:'var(--card)',padding:w>700?'16px':'8px'});h.replaceChildren(frame);
    const issues=[];let rows=0,tips=0,groups=0,scrollTables=0;const data=window.KT_GPT_BRIEFS;
    for(const [key,g] of Object.entries(data)){
      frame.innerHTML=ktGptBrief(map[key],g);
      const a=frame.querySelector('.gpt-brief');if(!a||!a.querySelector('h3')?.innerText.trim())issues.push([key,'render']);
      if(a.scrollWidth>a.clientWidth+2)issues.push([key,'outer overflow',a.scrollWidth,a.clientWidth]);
      const expected=(g.groups||[]).reduce((n,x)=>n+x.rows.length,0);const real=a.querySelectorAll('tbody tr').length;
      if(expected!==real)issues.push([key,'row count',expected,real]);
      rows+=real;
      for(const tab of a.querySelectorAll('table')){const first=tab.querySelector('thead tr').cells.length;for(const tr of tab.querySelectorAll('tbody tr'))if(tr.cells.length!==first)issues.push([key,'column count',tr.cells.length,first]);if(tab.parentElement.scrollWidth>tab.parentElement.clientWidth+1)scrollTables++;}
      for(const t of a.querySelectorAll('abbr'))if(!t.title?.trim())issues.push([key,'missing term tooltip']);
      tips+=a.querySelectorAll('abbr').length;groups+=a.querySelectorAll('.gbi-result').length;
      if(!a.querySelector('a[href^="https://"]'))issues.push([key,'source link']);
      for(const el of a.querySelectorAll('.gbi-fact,.gbi-step,.gbi-result,.gbi-box,.gbi-head'))if(el.scrollWidth>el.clientWidth+2)issues.push([key,'element overflow',el.className,el.scrollWidth,el.clientWidth]);
      for(const el of a.querySelectorAll('h3,h4,h5,td,th')){const style=getComputedStyle(el);if(parseFloat(style.fontSize)<12)issues.push([key,'font too small',el.localName,style.fontSize]);if(el.clientWidth===0)issues.push([key,'hidden content',el.localName])}
      const cell=a.querySelector('thead th');if(cell){const st=getComputedStyle(cell);if(st.color===st.backgroundColor)issues.push([key,'table foreground/background equal'])}
    }
    return {count:Object.keys(data).length,rows,tips,groups,scrollTables,issues};
   },{map,w,mode}); 
   log.push({viewport:w,mode,...audit});console.log(JSON.stringify({viewport:w,mode,...audit}));
   if(audit.issues.length)errors.push(...audit.issues.map(JSON.stringify));
   const samples=keys.filter(k=>/lungcan\.2022\.01\.002|1117\/1\.jmi|radiol\.221894|radiol\.242566|10\.4274\/dir\.2026/.test(k));
   for(const k of samples){
    await page.evaluate(({k,map})=>{let x=document.querySelector('#gpt-render-qa');x.firstChild.innerHTML=ktGptBrief(map[k],window.KT_GPT_BRIEFS[k]);x.scrollTop=0},{k,map});
    await page.screenshot({path:'qa-output/'+w+'-'+mode+'-'+k.replace(/[^a-zA-Z0-9]/g,'-')+'.png'});
   }
  }
  // Check article tabs in an actual modal for the existing pilot and an expanded product.
  await page.evaluate(()=>document.querySelector('#gpt-render-qa')?.remove());
  await page.goto('http://127.0.0.1:8765/#/p/854',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof ktRev==='function');
  for(const mode of ['light','dark']){
  const workflow=await page.evaluate(async ({map,mode})=>{
    document.documentElement.setAttribute('data-theme',mode);
    const p=await fetch('products.json').then(r=>r.json());const F=await ktFigs();const B={works:{}};const issues=[];let count=0;
    const all=[...Object.keys(window.KT_GPT_BRIEFS),'854|10.1016/s2589-7500(23)00153-x'];
    for(const k of all){
      const product=p.products.find(p=>String(p.id)===k.split('|')[0]);const s=map[k];const root=document.createElement('div');root.id='gpt-tabs-qa';root.innerHTML=ktRev(s,product,B,F);document.body.append(root);
      const gpt=root.querySelector('[data-ps-panel=gpt]'),c=root.querySelector('[data-ps-panel=c]');
      if(!gpt||!c){issues.push({key:k,reason:'tab missing'});root.remove();continue}
      const first=!gpt.hidden&&c.hidden;root.querySelector('[data-ps-tab=c]').click();const second=gpt.hidden&&!c.hidden;root.querySelector('[data-ps-tab=gpt]').click();const third=!gpt.hidden&&c.hidden;
      if(!(first&&second&&third))issues.push({key:k,reason:'tab toggle'});
      if(!gpt.textContent.trim()||!c.textContent.trim())issues.push({key:k,reason:'empty panel'});
      count++;root.remove();
    }
    return {pass:!issues.length,count,issues};
  },{map,mode});
  assert.equal(workflow.count,127,'Expected all 127 GPT briefs');
  log.push({viewport:w,mode,tabs:workflow});
  console.log('C↔GPT tabs: '+JSON.stringify({viewport:w,mode,...workflow}));if(!workflow.pass)errors.push(workflow);
  }
  await page.close();
 }
 // Verify the actual deployed site, without intercepting or substituting network responses.
 const vm=require('node:vm');
 const ctx={window:{}};vm.createContext(ctx);
 for(const file of ['other','breast','cxr1','cxr2'])vm.runInContext(fs.readFileSync('gpt-paper-data-'+file+'.js','utf8'),ctx);
 const expected=JSON.parse(JSON.stringify(ctx.window.KT_GPT_BRIEFS));
 const live='https://srleeinkorea.github.io/mailink-ai-spec/';
 const liveKeys=[...Object.keys(expected),'854|10.1016/s2589-7500(23)00153-x'];
 const liveReports=[];
 for(const [w,h] of [[1440,1000],[390,844]]){
  for(const mode of ['light','dark']){
   const page=await browser.newPage({viewport:{width:w,height:h}});
   const issues=[];let passed=0;
   try{
    for(const id of [...new Set(liveKeys.map(k=>k.split('|')[0]))]){
     await page.goto(live+'#/p/'+id,{waitUntil:'domcontentloaded',timeout:30000});
     await page.waitForFunction(()=>window.KT_GPT_BRIEFS&&typeof ktGptBrief==='function'&&document.querySelector('[data-rev]'),{},{timeout:30000});
     const actual=await page.evaluate(()=>window.KT_GPT_BRIEFS);
     assert.deepEqual(actual,expected,'Deployed GPT data differs from checked-out main data');
     await page.evaluate(mode=>document.documentElement.setAttribute('data-theme',mode),mode);
     for(const k of liveKeys.filter(k=>k.startsWith(id+'|'))){
      try{
       const doi=k==='768|id8:12008a34'?'10.3390/diagnostics13081430':k.split('|')[1];
       const rk=await page.evaluate(({id,doi})=>{
        const matches=[...STK.entries()].filter(([key,x])=>String(x.p?.id)===id&&((String(x.s.doi||'').toLowerCase()===doi)||(doi.startsWith('id8:')&&String(x.s.knowledge_ids?.study_id||'').slice(6,14)===doi.slice(4))));
        return matches[0]?.[0]||null;
       },{id,doi});
       if(!rk)throw new Error('Product study key missing');
       // Open the ancestors of the actual study button if its details group is collapsed.
       const count=await page.evaluate(rk=>{const btns=[...document.querySelectorAll('[data-rev]')].filter(x=>x.dataset.rev===rk);for(const b of btns){for(let n=b.parentElement;n;n=n.parentElement){if(n.tagName==='DETAILS')n.open=true;}}return btns.length;},rk);
       if(!count)throw new Error('Study button missing');
       const btn=page.locator('[data-rev='+JSON.stringify(rk)+']:visible').first();
       await btn.click({timeout:4000});
       const modal=page.locator('#revM[open]');
       const gpt=modal.locator('[data-ps-panel=gpt]'),c=modal.locator('[data-ps-panel=c]');
       await gpt.waitFor({state:'visible',timeout:8000});
       if(!(await gpt.innerText()).trim())throw new Error('Empty GPT panel');
       await modal.locator('[data-ps-tab=c]').click();
       await c.waitFor({state:'visible',timeout:4000});
       if(await gpt.isVisible())throw new Error('GPT panel still visible after C switch');
       await modal.locator('[data-ps-tab=gpt]').click();
       await gpt.waitFor({state:'visible',timeout:4000});
       if(await c.isVisible())throw new Error('C panel still visible after GPT switch');
       const overflow=await gpt.evaluate(el=>{const a=el.querySelector('.gpt-brief');return a? a.scrollWidth>a.clientWidth+2:false;});
       if(overflow)throw new Error('GPT brief horizontal overflow');
       passed++;
       await modal.locator('[data-close]').click();
      }catch(e){issues.push({key:k,error:String(e).slice(0,350)});await page.evaluate(()=>document.querySelector('#revM[open]')?.close());}
     }
    }
   }catch(e){issues.push({error:String(e).slice(0,350)});}
   const result={viewport:w,mode,passed,expected:liveKeys.length,issues};liveReports.push(result);
   console.log('LIVE_PUBLIC_QA '+JSON.stringify(result));
   if(issues.length||passed!==liveKeys.length)errors.push({live:result});
   await page.close();
  }
 }
 fs.writeFileSync('qa-output/live-result.json',JSON.stringify(liveReports,null,2));
 await browser.close();fs.writeFileSync('qa-output/result.json',JSON.stringify({log,errors},null,2));if(errors.length){console.error(errors);process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1});
