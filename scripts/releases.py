from pathlib import Path
import json,hashlib,yaml
ROOT=Path(__file__).resolve().parent.parent

def build():
    data=yaml.safe_load((ROOT/'data/releases.yaml').read_text(encoding='utf-8'))
    previous_path=ROOT/'data/releases.json'
    try:previous=json.loads(previous_path.read_text(encoding='utf-8'))
    except (OSError,ValueError):previous={}
    # Include rendered data and published media. The manifest itself is excluded.
    files=['index.html','kt.js','kt.css','design-system.css','ui.js','updates.js','products.json','data/knowledge_graph.json','data/releases.yaml','scripts/knowledge.py','scripts/releases.py']
    for folder in ('img','reports','mfds','hta','catalogs'):
        files += [f.relative_to(ROOT).as_posix() for f in (ROOT/folder).rglob('*') if f.is_file()]
    h=hashlib.sha256()
    hashes={}
    for name in sorted(files):
        f=ROOT/name
        if f.exists():
            digest=hashlib.sha256(f.read_bytes()).hexdigest();hashes[name]=digest;h.update(name.encode());h.update(digest.encode())
    version=h.hexdigest()[:16]
    changed=[name for name,digest in hashes.items() if previous.get('files') and previous['files'].get(name)!=digest]
    areas=set()
    for name in changed:
        areas.add('제품 화면·AI 결과지 이미지' if name.startswith('img/') else 'AI 결과지 PDF' if name.startswith('reports/') else '공개 허가·평가 문서' if name.startswith(('mfds/','hta/')) else '제품·사양·근거 데이터' if name in ('products.json','data/knowledge_graph.json') else '탐색·상세 화면' if name.endswith(('.js','.css','.html')) else '자료 검증·업데이트 안내')
    if previous.get('version')==version:areas=set(previous.get('changed_areas',[]))
    out={'schema_version':1,'version':version,'date':data['releases'][0]['date'],'releases':data['releases'],'changed_areas':sorted(areas),'files':hashes}
    (ROOT/'data/releases.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf-8')
    return out
