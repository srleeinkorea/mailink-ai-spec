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
(R/'mfds_docs.js').write_text('/* scripts/build_mfds_docs.py 생성 */\nwindow.KT_MFDS='+json.dumps(O,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print(len(O),sum(len(x['f']) for v in O.values() for x in v.values() if isinstance(x,dict)))
