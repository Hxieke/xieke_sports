"""Adapt Open Exercises Dataset 0.2.0, Laurent Wu (CC BY 4.0). See README."""
from pathlib import Path
import json, re
def load(name):
    return json.loads(Path('.build',name+'.json').read_text(encoding='utf-8'))
source=load('zh-Hans')
en={e['id']:e for e in load('en')['exercises']}
labels=load('taxonomy')['labels']['zh-Hans']
assert source['version']=='0.2.0'
legacy=dict(zip('bodyweight-squat push-up dumbbell-curl plank running forward-lunge dumbbell-shoulder-press glute-bridge jumping-jack dumbbell-bent-over-row crunch dumbbell-deadlift high-knee dumbbell-lateral-raise'.split(),
    'squat push curl plank run lunge press bridge jump row crunch hinge knees raise'.split()))
regions=dict(zip('chest back shoulders arms core legs neck'.split(),'胸部 背部 肩部 手臂 核心 腿部 颈部'.split()))
extra={'barbell-back-squat':'杠铃深蹲 背蹲','dumbbell-bent-over-row':'哑铃划船','forward-lunge':'弓步蹲 箭步蹲',
       'running':'慢跑 长跑 户外跑','dumbbell-shoulder-press':'哑铃推举','barbell-romanian-deadlift':'罗马尼亚硬拉 RDL',
       'barbell-overhead-press':'OHP','barbell-deadlift':'传统硬拉','stationary-bike':'动感单车 骑行','bodyweight-squat':'徒手深蹲',
       'lat-pulldown':'下拉 高位拉背','barbell-bench-press':'杠铃平板卧推','push-up':'伏地挺身','pull-up':'引体 正握引体向上'}
first='bodyweight-squat push-up barbell-bench-press pull-up dumbbell-curl plank barbell-back-squat barbell-deadlift dumbbell-bench-press lat-pulldown running dumbbell-shoulder-press dumbbell-lateral-raise dumbbell-bent-over-row forward-lunge barbell-hip-thrust glute-bridge leg-press dumbbell-deadlift crunch jumping-jack high-knee walking jump-rope'.split()
out=[]
for e in source['exercises']:
    s=e['id']
    assert re.fullmatch('[a-z0-9-]+',s)
    muscles=e['muscles']['primary']
    zones=[regions[k] for k in e['regions']]
    if 'glutes' in muscles: zones.insert(0,'臀部')
    category=labels['categories'][e['category']]
    if category!='力量': zones.insert(0,category)
    gear=[labels['equipment'][k] for k in e['equipment']] or ['徒手']
    gear.sort(key=lambda k:'凳' in k)
    keywords=' '.join([*e['aliases'],*en[s]['aliases'],en[s]['name'],extra.get(s,'')])
    metrics=e['metrics']
    timed='duration' in metrics and 'reps' not in metrics
    out.append(dict(id=legacy.get(s,'oe'+s.replace('-','')),slug=s,name=e['name'],type=zones[0],zones=zones,
        muscles=[labels['muscles'][k] for k in muscles],gear=gear,keywords=keywords,metrics=metrics,
        steps=e['steps'],tips=e['tips'],seconds=0 if not timed else 1200 if s=='running' else 60))
out.sort(key=lambda e:first.index(e['slug']) if e['slug'] in first else len(first)+len(e['name']))
assert len(out)==len(set(e['id'] for e in out))==len(set(e['name'] for e in out))==1157
assert set(legacy.values()).issubset(set(e['id'] for e in out))
Path('web/catalog.js').write_text('// Open Exercises Dataset by Laurent Wu, CC BY 4.0. Attribution in Settings and README.\nconst exercises='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print('catalog:',len(out),'longest ID:',max(len(e['id']) for e in out))
