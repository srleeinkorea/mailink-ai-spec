"""data/mfds_doc_ids.txt를 화면용 mfds_docs.js로 변환한다."""
import json
from pathlib import Path
R=Path(__file__).resolve().parent.parent;O={};cur=None
for l in (R/'data/mfds_doc_ids.txt').read_text(encoding='utf-8').splitlines():
    if not l or l[0]=='#':continue
    if l[0]=='@':
        a,k,no=l[1:].split('|');cur=O.setdefault(a,{}).setdefault(k,{'no':no,'f':{}})
    else:
        c,b,m,s=l.split();assert c in 'podcmfuwes' and len(b)==16 and len(m)==22,l;cur['f'][c]=[b,m,s]
O['9001']={**O['854'],'note':'Lunit INSIGHT MMG와 같은 허가번호로 공개된 문서'}
# 식약처 공개 원본 PDF 사본 (mfds/docs/{제품}_{D|L}_{항목}.pdf). 9001은 854와 같은 허가 문서
LOC={}
for pid,v in O.items():
    src='854' if pid=='9001' else pid
    for k,x in v.items():
        if not isinstance(x,dict):continue
        for c in x['f']:
            fp=R/f'mfds/docs/{src}_{k}_{c}.pdf'
            if fp.exists() and fp.read_bytes()[:4]==b'%PDF':LOC[f'{pid}_{k}_{c}']=f'mfds/docs/{src}_{k}_{c}.pdf'
(R/'mfds_docs.js').write_text('/* scripts/build_mfds_docs.py 생성 */\nwindow.KT_MFDS='+json.dumps(O,ensure_ascii=False,separators=(',',':'))+';\nwindow.KT_MFDS_LOCAL='+json.dumps(LOC,separators=(',',':'))+';\n',encoding='utf-8')
print('local',len(LOC))
print(len(O),sum(len(x['f']) for v in O.values() for x in v.values() if isinstance(x,dict)))
