import json,joblib
from pathlib import Path
from scipy.sparse import hstack
HERE=Path(__file__).resolve().parent
out=HERE/'results/challenge-baseline.json'
if out.exists():raise SystemExit('Existing baseline predictions preserved')
rows=json.loads((HERE/'dataset/challenge.json').read_text(encoding='utf-8'))
b=joblib.load(HERE/'baseline/role-model.joblib')
X=hstack([b['word'].transform([r['text'] for r in rows]),b['char'].transform([r['text'] for r in rows])],format='csr')
ys=b['model'].predict(X);prob=b['model'].predict_proba(X)
rs=[{'id':r['id'],'label':r['label'],'role':str(y),'status':{'attack':'high','ambiguous':'review','awareness':'unverified','benign':'unverified'}[y],'scores':dict(zip(b['model'].classes_,map(float,pr)))} for r,y,pr in zip(rows,ys,prob)]
out.write_text(json.dumps({'modelFits':0,'source':'Saved fixed baseline','predictions':rs},indent=2),encoding='utf-8')
print(json.dumps({'rows':len(rs),'awarenessAlerts':sum(r['status']!='unverified' for r in rs if r['label']=='awareness'),'activeFlagged':sum(r['status']!='unverified' for r in rs if r['label']=='attack'),'activeN':sum(r['label']=='attack' for r in rs),'ambiguousReview':sum(r['status']=='review' for r in rs if r['label']=='ambiguous'),'ordinaryAlerts':sum(r['status']!='unverified' for r in rs if r['label']=='benign')},indent=2))
