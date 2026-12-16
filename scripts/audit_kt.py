"""Validate source provenance, units, ranges and linked assets for every product."""
import json,re,hashlib,concurrent.futures
from pathlib import Path
from urllib.parse import urlsplit,unquote
import pymupdf
import requests

R=Path(__file__).resolve().parent.parent
P=json.loads((R/'products.json').read_text(encoding='utf-8'))['products']
urls=set();files=set();issues=[];metrics=[]
def visit(x):
    if isinstance(x,dict):
        for k,v in x.items():
            if k in ('url','document_url','source_url','registry_url','query_url','review_url','gudid_url','vendor_url','pdf','file','catalog') and isinstance(v,str):
                if v.startswith(('http://','https://')):urls.add(v.split('#')[0])
                elif re.match(r'^(mfds|hta|reports|catalog|img)/',v):
                    local=v.split('#')[0]
                    if k=='file' and re.search(r'\.(jpg|png|webp)$',local,re.I) and not local.startswith('img/'):
                        local='img/'+local
                    files.add(local)
            visit(v)
    elif isinstance(x,list):
        for v in x:visit(v)
for p in P:
    visit(p);e=p['evidence'];m=e.get('metrics',{})
    for key in ['sens','spec']:
        if m.get(key) is not None and not 0<=float(m[key])<=100:issues.append([p['id'],key,m[key]])
    for rec in e.get('range_data',{}).get('records',[]):
        assert rec.get('source') and rec.get('target'),rec
        for v in rec['values']:assert 0<=v<= (1 if rec['metric']=='AUROC' else 100),rec
    for s in e.get('studies',[]):assert s.get('material_type') and s.get('design_type'),s['title']
    for d in e.get('clinical_documents',[]):
        f=R/d['file'];assert f.exists(),f
        assert 1<=d['page']<=len(pymupdf.open(f)),d
        assert d['full_report_available'] is False,d
    reports=e.get('reports') or p.get('analysis_reports',{}).get('reports',[])
    for q in reports:
        f=R/q['pdf'];assert len(pymupdf.open(f))==len(q['pages']),f
    metrics.append(dict(id=p['id'],product=p['product'],metrics=m,pending=p['verification_needed']))
missing=[f for f in files if not (R/f).is_file()]
# Gallery filenames are relative to img/ rather than the site root.
for p in P:
    image=p.get('image') or {}
    for x in image.get('gallery') or ([image] if image.get('file') else []):
        if x.get('file') and not (R/'img'/x['file']).is_file():missing.append('img/'+x['file'])
    for report in p.get('analysis_reports',{}).get('reports',[]):
        for page in report['pages']:
            if not (R/'img'/page['file']).is_file():missing.append('img/'+page['file'])
def check(url):
    try:
        q=requests.head(url,allow_redirects=True,timeout=(6,10),headers={'User-Agent':'Mozilla/5.0 (compatible; EvidenceLinkAudit/1.0)'})
        if q.status_code in (405,501):
            q=requests.get(url,allow_redirects=True,timeout=(6,10),stream=True,headers={'User-Agent':'Mozilla/5.0'})
        q.close();status=q.status_code
        return dict(url=url,status=status,final_url=q.url,result='not_found' if status in (404,410) else 'access_restricted' if status in (401,403,429) else 'ok' if status<400 else 'check_required')
    except Exception as ex:return dict(url=url,result='check_required',error=type(ex).__name__)
out=dict(products=len(P),unit_errors=issues,missing_local_assets=sorted(set(missing)),local_assets=len(files),product_checks=metrics)
if '--network' in __import__('sys').argv:
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:out['links']=list(pool.map(check,sorted(urls)))
    print('External links',len(urls),'not found',sum(x.get('result')=='not_found' for x in out['links']),'restricted/uncertain',sum(x.get('result') in ('access_restricted','check_required') for x in out['links']))
(R/'data/kt_verification.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf-8')
print('Products',len(P),'unit errors',len(issues),'missing local assets',len(set(missing)))
assert not issues and not missing
