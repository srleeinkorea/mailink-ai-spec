"""논문이 실린 저널의 공개 지표를 모아 journals.js를 만든다.
OpenAlex: 발행처, h-index, DOAJ, JUFO 등급 / NLM Catalog: MEDLINE 현재 색인 여부 / data/journal_wos.json: Web of Science 색인(Clarivate MJL 조회).
사용: python scripts/fetch_journals.py"""
import json,re,time,datetime,urllib.request,urllib.parse
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
def get(url,**q):
    for n in range(4):
        try:
            with urllib.request.urlopen(url+'?'+urllib.parse.urlencode(q),timeout=40) as r:return json.load(r)
        except Exception:
            if n==3:raise
            time.sleep(2*(n+1))
def main():
    d=json.loads((ROOT/'products.json').read_text(encoding='utf-8'));P=d if isinstance(d,list) else d['products']
    venue={}
    for p in P:
        for s in p['evidence']['studies']:
            if s.get('material_type')=='paper' and s.get('doi'):venue.setdefault(re.sub(r'\s+20\d\d$','',s['venue']),s['doi'].lower())
    dois=list(venue.values());src={}
    for i in range(0,len(dois),40):
        for w in get('https://api.openalex.org/works',filter='doi:'+'|'.join(dois[i:i+40]),select='doi,primary_location',per_page=100)['results']:
            s=(w.get('primary_location') or {}).get('source')
            if s:src[w['doi'].replace('https://doi.org/','').lower()]=s['id'].rsplit('/',1)[1]
    ids=sorted(set(src.values()));S={}
    for i in range(0,len(ids),40):
        for s in get('https://api.openalex.org/sources',filter='openalex:'+'|'.join(ids[i:i+40]),per_page=100)['results']:S[s['id'].rsplit('/',1)[1]]=s
    out={}
    for v,doi in sorted(venue.items()):
        s=S.get(src.get(doi))
        if not s or s['type']!='journal':print('skip',v);continue
        med=False
        for issn in s['issn'] or []:
            r=get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi',db='nlmcatalog',term=f'{issn}[ISSN] AND currentlyindexed',retmode='json');time.sleep(.4)
            if int(r['esearchresult']['count'])>0:med=True;break
        j=[int(x[-1]) for x in s['listed_in'] if re.fullmatch(r'jufo-\d',x)]
        out[v]={'p':s['host_organization_name'],'h':s['summary_stats']['h_index'],'doaj':s['is_in_doaj'],'jufo':j[0] if j else None,'med':med,'omed':'medline' in s['listed_in']}
        print(v,out[v])
    for x in out.values():x.pop('omed')
    W=json.loads((ROOT/'data'/'journal_wos.json').read_text(encoding='utf-8'))  # Clarivate MJL 수동 조회 결과
    for v,x in out.items():
        w=W['items'].get(v)
        if w:
            x['wos']=w['wos']
            if w.get('note'):x['wos_note']=w['note']
    (ROOT/'journals.js').write_text('/* scripts/fetch_journals.py 생성 */\nwindow.KT_JOURNALS='+json.dumps({'date':datetime.date.today().isoformat(),'wos_asof':W['asof'],'items':out},ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
if __name__=='__main__':main()
