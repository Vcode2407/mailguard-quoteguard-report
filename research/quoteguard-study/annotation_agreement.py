import json,sys
from pathlib import Path
from sklearn.metrics import cohen_kappa_score
HERE=Path(__file__).resolve().parent;expected={r['id'] for r in json.loads((HERE/'annotation/review-items.json').read_text(encoding='utf-8'))}
if len(sys.argv)!=3:
 report={'status':'pending','requiredReviewers':2,'requiredItemsEach':len(expected),'completedReviewers':0,'kappa':None,'reason':'No independently completed reviewer files supplied. Constructed labels are not human ground truth.'}
else:
 docs=[json.loads(Path(p).read_text(encoding='utf-8')) for p in sys.argv[1:]];assert docs[0]['reviewer']!=docs[1]['reviewer'],'Reviewers must differ'
 maps=[]
 for d in docs:
  assert all(r['label'] in ['awareness','attack','ambiguous','benign'] for r in d['items']);assert len({r['id'] for r in d['items']})==len(d['items']);maps.append({r['id']:r for r in d['items']})
 shared=sorted(set(maps[0])&set(maps[1])&expected);assert shared,'No shared valid annotations'
 disagree=[{'id':i,'reviewerA':maps[0][i],'reviewerB':maps[1][i]} for i in shared if maps[0][i]['label']!=maps[1][i]['label']]
 report={'status':'complete-pending-adjudication' if set(shared)==expected else 'partial','sharedItems':len(shared),'requiredItemsEach':len(expected),'agreement':1-len(disagree)/len(shared),'kappa':float(cohen_kappa_score([maps[0][i]['label'] for i in shared],[maps[1][i]['label'] for i in shared])),'disagreements':disagree,'caution':'Distinct aliases and self-declaration cannot establish independence; maintain actual review records.'}
(HERE/'results/annotation-status.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='disagreements'},indent=2))
