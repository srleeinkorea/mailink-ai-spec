"""Regression fixtures for dangerous publication errors, not UI implementation snapshots."""
import copy,json
from pathlib import Path
from knowledge import validate,normalize_measurement
g=json.loads((Path(__file__).resolve().parent.parent/'data/knowledge_graph.json').read_text(encoding='utf-8'))
assert validate(g)
assert normalize_measurement(.805,'percent','ratio')==80.5
assert normalize_measurement(.613,'percent','ratio')==61.3
def rejects(fn):
    try:fn()
    except (AssertionError,ValueError):return
    raise AssertionError('invalid fixture unexpectedly accepted')
rejects(lambda:normalize_measurement('101%','percent'))
rejects(lambda:normalize_measurement('91~120%','percent'))
rejects(lambda:normalize_measurement('1.1','ratio'))
bad=copy.deepcopy(g);mid=next(iter(bad['metrics']));bad['metrics'][mid]['source_id']='does_not_exist';rejects(lambda:validate(bad))
bad=copy.deepcopy(g);bad['products']['293']['name']=None;rejects(lambda:validate(bad))
bad=copy.deepcopy(g);bad['products']['293']['metric_ids'].append(bad['products']['293']['metric_ids'][0]);rejects(lambda:validate(bad))
bad=copy.deepcopy(g);mid=next(i for i in bad['products']['293']['metric_ids'] if bad['metrics'][i]['name']=='AUROC');bad['metrics'][mid]['value']=.99;rejects(lambda:validate(bad))
bad=copy.deepcopy(g);mid=next(i for i in bad['products']['293']['metric_ids'] if bad['metrics'][i]['name']=='AUROC');new=copy.deepcopy(bad['metrics'][mid]);new.update(id=mid+'_invalid',value=.99,reported_value='0.99');bad['metrics'][new['id']]=new;bad['products']['293']['metric_ids']=[new['id'] if i==mid else i for i in bad['products']['293']['metric_ids']];rejects(lambda:validate(bad))
assert any(m['name']=='AUROC (좌)' and m['value']==.967 for m in g['metrics'].values())
assert any(m['name']=='AUROC (우)' and m['value']==.976 for m in g['metrics'].values())
print('PASS: unit conversion, bounds, ID/source integrity and inconsistent normalized/range fixtures')
