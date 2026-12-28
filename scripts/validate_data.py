"""Run before publishing the generated static data. No network dependency."""
import json
from pathlib import Path
from knowledge import validate
ROOT=Path(__file__).resolve().parent.parent
g=json.loads((ROOT/'data/knowledge_graph.json').read_text(encoding='utf-8'))
validate(g)
print(f"PASS: {len(g['products'])} products, {len(g['studies'])} studies, {len(g['metrics'])} measurements, {len(g['sources'])} source IDs")
print(f"REVIEW: {len(g['warnings'])} warnings; source/product uncertainty remains explicitly labelled")
figs=json.loads((ROOT/'data/figures.json').read_text(encoding='utf-8'))['works']
blocked=[d for d,w in figs.items() if any('europepmc.org' in f['img'] for f in w.get('figs') or [])]
assert not blocked, f"Europe PMC 그림 주소는 외부 사이트에서 표시되지 않음. scripts/figures_s3.py 실행 필요: {blocked}"
