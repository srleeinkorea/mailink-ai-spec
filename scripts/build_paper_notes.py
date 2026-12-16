"""data/paper_notes.txt(논문별 의의)를 화면용 paper_notes.js로 변환한다."""
import json
from pathlib import Path
R=Path(__file__).resolve().parent.parent;N={}
for l in (R/'data/paper_notes.txt').read_text(encoding='utf-8').splitlines():
    if l and not l.startswith('#'):
        k,v=l.split('|',1);assert k not in N,k;N[k]=v
(R/'paper_notes.js').write_text('/* scripts/build_paper_notes.py 생성 */\nwindow.KT_NOTES='+json.dumps(N,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print(len(N))
