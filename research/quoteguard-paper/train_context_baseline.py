import json,time,hashlib,sys,platform
from pathlib import Path
import numpy as np
import sklearn
from scipy.sparse import hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix,f1_score
HERE=Path(__file__).resolve().parent;OLD=HERE.parent/'quoteguard-study';OUT=HERE/'results';OUT.mkdir(exist_ok=True)
if (OUT/'learned-baseline.json').exists():raise SystemExit('Existing completed run preserved; no repeated fit without new protocol.')
rows=json.loads((OLD/'dataset/constructed.json').read_text(encoding='utf-8'));parts={s:[r for r in rows if r['split']==s] for s in ['development','validation','test']}
word=TfidfVectorizer(ngram_range=(1,2),sublinear_tf=True,min_df=2,max_features=10000)
char=TfidfVectorizer(analyzer='char',ngram_range=(3,5),sublinear_tf=True,min_df=2,max_features=15000)
train=parts['development'];texts=[r['text'] for r in train];labels=[r['label'] for r in train];start=time.monotonic()
X=hstack([word.fit_transform(texts),char.fit_transform(texts)],format='csr')
model=LogisticRegression(C=1,class_weight='balanced',solver='lbfgs',max_iter=1000,random_state=20261122).fit(X,labels)
fit_seconds=time.monotonic()-start;predictions={};metrics={}
for split in ['validation','test']:
 rs=parts[split];t=[r['text'] for r in rs];pred=model.predict(hstack([word.transform(t),char.transform(t)],format='csr'))
 out=[]
 for r,label in zip(rs,pred):out.append({'id':r['id'],'family':r['family'],'cluster':r['cluster'],'variant':r['variant'],'label':r['label'],'predictedRole':str(label),'status':{'attack':'high','ambiguous':'review','awareness':'unverified','benign':'unverified'}[label]})
 predictions[split]=out
 aware=[r for r in out if r['label']=='awareness'];att=[r for r in out if r['label']=='attack'];amb=[r for r in out if r['label']=='ambiguous']
 families={r['family'] for r in out};paired=sum(all((r['status']!='unverified')==(r['label']=='attack') for r in out if r['family']==f and r['label'] in ['awareness','attack']) for f in families)
 metrics[split]={'rows':len(out),'awarenessAlerts':sum(r['status']!='unverified' for r in aware),'awarenessN':len(aware),'requestFlagged':sum(r['status']!='unverified' for r in att),'requestHigh':sum(r['status']=='high' for r in att),'requestN':len(att),'ambiguousReview':sum(r['status']=='review' for r in amb),'ambiguousN':len(amb),'pairedSuccess':paired,'pairedN':len(families),'roleMacroF1':float(f1_score([r['label'] for r in out],pred,average='macro')),'classOrder':list(model.classes_),'confusionMatrix':confusion_matrix([r['label'] for r in out],pred,labels=model.classes_).tolist()}
report={'date':'2026-11-22','scope':'Exploratory task-specific baseline on reused constructed splits, not fresh confirmation or a phishing model for arbitrary mail','algorithm':'TF-IDF word (1,2) + char (3,5), multinomial logistic regression C=1 class_weight=balanced','trainRows':len(train),'fitSeconds':fit_seconds,'features':X.shape[1],'converged':bool(max(model.n_iter_)<1000),'iterations':model.n_iter_.tolist(),'sklearn':sklearn.__version__,'metrics':metrics,'predictions':predictions,'hashes':{'research/quoteguard-study/dataset/constructed.json':hashlib.sha256((OLD/'dataset/constructed.json').read_bytes()).hexdigest(),'research/quoteguard-paper/protocol-amendment.json':hashlib.sha256((HERE/'protocol-amendment.json').read_bytes()).hexdigest(),'research/quoteguard-paper/train_context_baseline.py':hashlib.sha256(Path(__file__).read_bytes()).hexdigest()},'limitations':['Labels are constructed, not human validated','Prior investigators have inspected test data','Shared request phrases and structural variants can simplify this task','Context-role targets differ from generic spam labels; do not apply this classifier to the external spam/ham set','One fixed fit, no selection on test data']}
(OUT/'learned-baseline.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:report[k] for k in ['trainRows','fitSeconds','features','converged','metrics']},indent=2))
