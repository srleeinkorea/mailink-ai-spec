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
# 사이트에서 추가한 제품: 잘못된 입력은 빌드를 막고, 입력하지 않은 값은 비워 둔다
import added_products as ap
CATS=['흉부','신경'];ok=dict(id='900001',product='시험 제품',vendor='시험 회사',category='흉부',input_data='흉부 CT',task='시험 기능',source_url='https://example.com/p',status=ap.PENDING,at='2026-12-22T00:00:00.000Z')
ap.check(ok,CATS)
for wrong in [dict(id='9x'),dict(id=900001),dict(id='9005'),dict(id='714'),dict(product=' '),dict(vendor=None),dict(category='없는 분야'),dict(source_url='javascript:alert(1)'),dict(task='가'*1001),dict(ledger_no=1),dict(status='완료'),dict(at=None)]:
    rejects(lambda:ap.check({**ok,**wrong},CATS))
least={k:ok[k] for k in ('id','product','vendor','status','at')};ap.check(least,CATS)  # 제품명·제조사만으로 추가 가능
made=ap.to_product(least)
assert made['category']==ap.UNKNOWN and made['sources']==[] and not any(made['general'].values())
assert made['general']['disease'] is None and not any(made['regulatory'].values()) and not any(made['evidence'].values())
part={'state':'ok','items':[]};auto={'at':'2026-12-22','fda':part,'papers':{'state':'ok','items':[{'id':'42279550','title':'t','info':'i'}]},'trials':part}
ap.check({**ok,'auto':auto},CATS)
for wrong in [{'at':'오늘'},{'papers':None},{'papers':{'state':'ok','items':[{'id':'x/../','title':'t'}]}},{'fda':{'state':'ok','items':[{'id':'K12','title':'t'}]}},{'ledger':{'no':1}},{'기타':1}]:
    rejects(lambda:ap.check({**ok,'auto':{**auto,**wrong}},CATS))
import tempfile
with tempfile.TemporaryDirectory() as d:
    f=Path(d)/'a.json';f.write_text(json.dumps([ok]),encoding='utf-8')
    assert len(ap.load(['1'],CATS,f))==1
    rejects(lambda:ap.load(['900001'],CATS,f))
    f.write_text(json.dumps([ok,ok]),encoding='utf-8');rejects(lambda:ap.load([],CATS,f))
    f.write_text('[{"id":"508","at":"2026-12-22"}]',encoding='utf-8');assert ap.hidden_ids(['508'],f)=={'508'};rejects(lambda:ap.hidden_ids(['1'],f))
print('PASS: added product input checks')
