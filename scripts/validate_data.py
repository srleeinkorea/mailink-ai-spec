"""Run before publishing the generated static data. No network dependency."""
import json
from pathlib import Path
from knowledge import validate
ROOT=Path(__file__).resolve().parent.parent
g=json.loads((ROOT/'data/knowledge_graph.json').read_text(encoding='utf-8'))
validate(g)
print(f"PASS: {len(g['products'])} products, {len(g['studies'])} studies, {len(g['metrics'])} measurements, {len(g['sources'])} source IDs")
print(f"REVIEW: {len(g['warnings'])} warnings; source/product uncertainty remains explicitly labelled")
