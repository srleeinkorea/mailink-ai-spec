"""Generate ID-linked presentation data and fail a build on unsafe data shapes."""
from pathlib import Path
import hashlib,json,re

import yaml

ROOT=Path(__file__).resolve().parent.parent

def uid(kind,*parts):
    return kind+'_'+hashlib.sha256('|'.join(str(p) for p in parts).encode()).hexdigest()[:16]

def normalize_measurement(value,unit,raw_unit=None):
    """Only explicit ratio-to-percent conversion is allowed; never guess a unit."""
    s=str(value).strip().replace(',','')
    if s.endswith('%'):s=s[:-1];raw_unit=raw_unit or 'percent'
    if re.fullmatch(r'\d+(?:\.\d+)?[~–]\d+(?:\.\d+)?',s):
        for endpoint in re.split('[~–]',s):normalize_measurement(endpoint,unit,raw_unit)
        return None
    if not re.fullmatch(r'\d+(?:\.\d+)?',s):return None
    n=float(s)
    if raw_unit=='ratio' and unit=='percent':n*=100
    if unit=='percent' and not 0<=n<=100:raise ValueError(f'percentage outside 0..100: {value}')
    if unit=='ratio' and not 0<=n<=1:raise ValueError(f'ratio outside 0..1: {value}')
    return n

def canonical(url):
    s=str(url or '').strip().split('#')[0]
    s=re.sub(r'^https?://(?:dx\.)?doi.org/','doi:',s,flags=re.I)
    return s.lower() if s.startswith('doi:') else s

def build(products):
    G={'schema_version':1,'reviewed_at':'2026-12-16','products':{},'studies':{},'study_links':{},'metrics':{},'regulations':{},'sources':{},'warnings':[]}
    def source(url,label):
        if str(url or '').startswith('hta/'):
            label='한국보건의료연구원 공개 평가보고서 · 제출 임상자료 요약'
        elif str(url or '').startswith('mfds/'):
            label='식약처 허가사항 공개본'
        key=canonical(url) or 'unavailable:'+str(label);sid=uid('src',key)
        G['sources'].setdefault(sid,{'id':sid,'url':url,'label':label or '출처 확인 필요','availability':'linked' if url else 'needs_review'})
        return sid
    def metric(pid,label,value,ref,version,primary=False,research_version=None):
        unit='percent' if '%' in str(value) or label in ('민감도','특이도','정확도','병변 민감도') else 'ratio' if 'AUROC' in label or 'AULROC' in label or label=='ICC' else 'as_reported'
        n=normalize_measurement(value,unit)
        sid=source(ref.get('url'),ref.get('src') or ref.get('source'))
        condition=ref.get('t') or ref.get('target') or '연구 조건 확인 필요'
        mid=uid('metric',pid,label,n if n is not None else value,unit,sid,condition)
        uncertainty=not ref.get('url') or bool(re.search(r'제조사|보도|제품명 미기재|미확인|미기재|확인 필요',str(ref.get('src') or '')))
        G['metrics'].setdefault(mid,{'id':mid,'product_id':pid,'name':label,'value':n,'reported_value':str(value),'unit':unit,'sample':condition,'condition':condition,'product_version':research_version or '연구 사용 버전 확인 필요','integrated_version':version or '연동 버전 확인 필요','source_id':sid,'primary':primary,'status':'needs_review' if uncertainty else 'reported','uncertainty':'원문·제품 대응 확인 필요' if uncertainty else None})
        G['metrics'][mid]['source_locator']=ref.get('url')
        return mid
    for p in products:
        pid=str(p['id'])
        if pid in G['products']:raise ValueError('duplicate product ID '+pid)
        if not p.get('product') or not p.get('vendor'):raise ValueError('missing product identity '+pid)
        e=p.get('evidence') or {};t=p.get('technical') or {};r=p.get('regulatory') or {}
        node={'id':pid,'name':p['product'],'vendor':p['vendor'],'study_link_ids':[],'metric_ids':[],'range_metric_ids':[],'regulation_ids':[],'source_ids':[]}
        G['products'][pid]=node
        for s in e.get('studies',[]):
            key='doi:'+s['doi'].lower() if s.get('doi') else canonical(s.get('url'))+'|'+s.get('title','')
            study_id=uid('study',key);sid=source(s.get('url'),s.get('venue'))
            G['studies'].setdefault(study_id,{'id':study_id,'title':s.get('title'),'year':s.get('year'),'venue':s.get('venue'),'doi':s.get('doi'),'source_id':sid,'material_type':s.get('material_type','unverified')})
            rel=uid('study_link',pid,study_id)
            if rel in G['study_links']:
                G['warnings'].append({'product_id':pid,'issue':'duplicate study reference deduplicated','study_id':study_id});continue
            G['study_links'][rel]={'id':rel,'product_id':pid,'study_id':study_id,'result':s.get('result'),'sample':s.get('n') or s.get('subj') or '대상 확인 필요','condition':s.get('design'),'version':s.get('version'),'limitations':s.get('expert'),'conflicts':s.get('coi'),'source_id':sid}
            node['study_link_ids'].append(rel);node['source_ids'].append(sid)
            s['knowledge_ids']={'study_id':study_id,'link_id':rel,'source_id':sid}
        f=t.get('perf') or {}
        for tile in f.get('tiles',[]):
            ref=(f.get('refs') or [])[tile.get('r',1)-1]
            matches=[s for s in e.get('studies',[]) if s.get('url')==ref.get('url')]
            if not matches:
                matches=[s for s in e.get('studies',[]) if ref.get('url') and (canonical(s.get('url'))==canonical(ref['url']) or (s.get('doi') and canonical('https://doi.org/'+s['doi'])==canonical(ref['url'])))]
            research_version=(matches[0].get('version_detail') or matches[0].get('version')) if len(matches)==1 else None
            mid=metric(pid,tile['k'],tile['v'],ref,e.get('current_version'),True,research_version)
            node['metric_ids'].append(mid)
        for rec in e.get('range_data',{}).get('records',[]):
            for value in rec.get('values',[]):
                ref={'url':rec.get('url'),'src':rec.get('source'),'t':rec.get('target')}
                mid=metric(pid,rec['metric'],str(value)+('%' if rec['metric']!='AUROC' else ''),ref,None)
                node['range_metric_ids'].append(mid)
        for x in r.get('mfds_lookup') or []:
            rid=uid('reg','MFDS',x.get('no'),x.get('model'));sid=source('https://emedi.mfds.go.kr/brd/MNU30115','식약처 공식 대장·제품 조회')
            G['regulations'].setdefault(rid,{'id':rid,'authority':'MFDS','number':x.get('no'),'model':x.get('model'),'grade':x.get('grade'),'source_id':sid,'status':'reported'})
            node['regulation_ids'].append(rid)
        for authority in ['ce','fda']:
            for x in r.get('official_registry',{}).get(authority,{}).get('records',[]):
                rid=uid('reg',authority,x.get('number'),x.get('device') or x.get('holder'));sid=source(x.get('url'),authority.upper()+' 공식 DB')
                G['regulations'].setdefault(rid,{'id':rid,'authority':authority.upper(),'number':x.get('number'),'product_match':x.get('product_match'),'relation':x.get('relation'),'source_id':sid,'status':'reported'})
                node['regulation_ids'].append(rid)
        def additional_sources(item):
            if isinstance(item,dict):
                for key in ('url','source_url','document_url','vendor_url','registry_url','query_url','review_url'):
                    url=item.get(key)
                    if isinstance(url,str) and url.startswith(('https://','http://','hta/','mfds/')):
                        node['source_ids'].append(source(url,item.get('src') or item.get('source') or item.get('title') or p['vendor']+' 공개 자료'))
                for value in item.values():additional_sources(value)
            elif isinstance(item,list):
                for value in item:additional_sources(value)
        additional_sources(p)
        node['source_ids']=sorted(set(node['source_ids']+[G['metrics'][m]['source_id'] for m in node['metric_ids']+node['range_metric_ids']]))
        p['knowledge_ids']={'product_id':pid,**{k:v for k,v in node.items() if k.endswith('_ids')}}
        for m in node['metric_ids']:
            if G['metrics'][m]['status']=='needs_review':G['warnings'].append({'product_id':pid,'issue':'metric source/product linkage requires review','metric_id':m})
    validate(G)
    (ROOT/'data/knowledge_graph.json').write_text(json.dumps(G,ensure_ascii=False,indent=1),encoding='utf-8')
    return G

def expected_ids():
    base=yaml.safe_load((ROOT/'data/products.yaml').read_text(encoding='utf-8'))['products']
    added=json.loads((ROOT/'data/added_products.json').read_text(encoding='utf-8'))
    return {str(p['id']) for p in [*base,*added]}

def validate(G):
    # 빌드 중 제품이 빠지거나 겹치지 않았는지 원본 목록과 대조한다 (products.yaml + 사이트에서 추가한 제품)
    assert set(G['products'])==expected_ids(),'product list does not match source data'
    for kind in ['products','studies','study_links','metrics','regulations','sources']:
        for key,x in G[kind].items():assert key==x['id'],f'inconsistent {kind} ID'
    for p in G['products'].values():assert p.get('name') and p.get('vendor'),'missing product identity'
    for x in G['study_links'].values():
        assert x['product_id'] in G['products'] and x['study_id'] in G['studies'] and x['source_id'] in G['sources'],'unresolved study link'
    for x in G['metrics'].values():
        assert x['source_id'] in G['sources'] and x['product_id'] in G['products'],'unresolved metric source'
        if x.get('source_locator'):assert canonical(x['source_locator'])==canonical(G['sources'][x['source_id']]['url']),'metric document locator mismatch'
        if x['value'] is not None:
            normalize_measurement(x['value'],x['unit'])
            reported=normalize_measurement(x['reported_value'],x['unit'])
            if reported is not None:assert abs(reported-x['value'])<1e-9,'reported/normalized measurement mismatch'
        assert x['sample'] and x['condition'] and x['product_version'],'missing metric context'
    for x in G['regulations'].values():assert x['source_id'] in G['sources'],'unresolved regulatory source'
    for x in G['sources'].values():
        path=str(x.get('url') or '').split('#')[0]
        if re.match(r'^(mfds|hta|reports|catalog)/',path):assert (ROOT/path).is_file(),'missing local source '+path
    for p in G['products'].values():
        for key,target in [('metric_ids','metrics'),('range_metric_ids','metrics'),('regulation_ids','regulations'),('study_link_ids','study_links')]:
            assert len(p[key])==len(set(p[key])),f'duplicate {key} on {p["id"]}'
            assert all(i in G[target] for i in p[key]),f'unresolved {key}'
        for mid in p['metric_ids']:
            m=G['metrics'][mid];base=re.sub(r' \((좌|우)\)$','',m['name'])
            peers=[G['metrics'][i]['value'] for i in p['range_metric_ids'] if G['metrics'][i]['name']==base and G['metrics'][i]['value'] is not None]
            if peers and m['value'] is not None:assert min(peers)-1e-7<=m['value']<=max(peers)+1e-7,f'representative/range mismatch {p["id"]} {base}'
    return True
