import json,hashlib,time,joblib
from pathlib import Path
from scipy.sparse import hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
OUT=HERE/'baseline';OUT.mkdir(exist_ok=True)
if (OUT/'role-model.joblib').exists():raise SystemExit('Saved model exists; do not repeat unchanged fit')
rows=json.loads((ROOT/'research/quoteguard-study/dataset/constructed.json').read_text(encoding='utf-8'))
train=[r for r in rows if r['split']=='development'];test=[r for r in rows if r['split']=='test']
print(json.dumps({'plannedFits':1,'alreadyCompletedFits':0,'paidQuotaUsed':0,'sequential':True}),flush=True)
w=TfidfVectorizer(ngram_range=(1,2),sublinear_tf=True,min_df=2,max_features=10000)
c=TfidfVectorizer(analyzer='char',ngram_range=(3,5),sublinear_tf=True,min_df=2,max_features=15000)
t=time.monotonic();X=hstack([w.fit_transform([r['text'] for r in train]),c.fit_transform([r['text'] for r in train])],format='csr')
m=LogisticRegression(C=1,class_weight='balanced',solver='lbfgs',max_iter=1000,random_state=20261122).fit(X,[r['label'] for r in train])
pred=m.predict(hstack([w.transform([r['text'] for r in test]),c.transform([r['text'] for r in test])],format='csr'))
prior=json.loads((ROOT/'research/quoteguard-paper/results/learned-baseline.json').read_text(encoding='utf-8'))['predictions']['test']
byid={r['id']:r['predictedRole'] for r in prior}
diff=[r['id'] for r,y in zip(test,pred) if byid[r['id']]!=y]
if diff:raise AssertionError('Reconstructed baseline differs: '+str(diff))
joblib.dump({'word':w,'char':c,'model':m},OUT/'role-model.joblib')
report={'trainingRows':len(train),'features':X.shape[1],'newHyperparameterSearch':False,'reproducedSavedPredictions':len(test),'predictionDifferences':len(diff),'fitSeconds':time.monotonic()-t,'iterations':m.n_iter_.tolist(),'converged':int(max(m.n_iter_))<1000,'modelSha256':hashlib.sha256((OUT/'role-model.joblib').read_bytes()).hexdigest(),'reasonForFit':'Previous fixed baseline predictions existed but fitted weights were not saved. Fit once to evaluate that same comparator on new data.'}
(OUT/'fit.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report,indent=2))
