"""One local adaptation candidate. Public vocabulary and threshold stay fixed."""
import json, hashlib, re, unicodedata
from pathlib import Path
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
ROOT=Path(__file__).resolve().parents[1]
PRIVATE=ROOT/'private/college-mail'
def load(rel):return json.loads((ROOT/rel).read_text(encoding='utf-8'))
def norm(t):return unicodedata.normalize('NFKC',t).replace('\u200b','').replace('\u200c','').replace('\u200d','').replace('\ufeff','').lower()[:6000]
base_source=(ROOT/'extension/core/model-data.js').read_text(encoding='utf-8')
base=json.loads(base_source.split('export const MODEL = ',1)[1].strip().removesuffix(';'))
rows=load('data/public-email/train.json')
samples=load('private/college-mail/reviewed-samples.json')['samples']
train_ids={'college-03','college-04','college-05','college-06'}
local_train=[s for s in samples if s['id'] in train_ids]
local_holdout=[s for s in samples if s['id'] not in train_ids]
assert {s['group'] for s in local_train}.isdisjoint(s['group'] for s in local_holdout)
vocab={w:i for i,w in enumerate(sorted(base['weights']))}
vec=CountVectorizer(token_pattern=r'[a-z][a-z0-9]{1,}',ngram_range=(1,2),lowercase=False,vocabulary=vocab)
texts=[r['text'] for r in rows]+[norm(s['subject']+'\n'+s['text']) for s in local_train]
labels=[r['label'] for r in rows]+[s['label'] for s in local_train]
model=MultinomialNB(alpha=1).fit(vec.transform(texts),labels)
export={'version':'public-email-nb-2.2-local-adaptation','threshold':base['threshold'],'classLogPrior':model.class_log_prior_.tolist(),'weights':{w:model.feature_log_prob_[:,i].tolist() for w,i in vocab.items()}}
(PRIVATE/'candidate-model.json').write_text(json.dumps(export,separators=(',',':'),sort_keys=True),encoding='utf-8')
def counts(rs):
 p=model.predict_proba(vec.transform([norm(r['text']) for r in rs]))[:,1]>=base['threshold']
 return {'tp':sum(bool(x) and r['label']==1 for x,r in zip(p,rs)),'fp':sum(bool(x) and r['label']==0 for x,r in zip(p,rs)),'tn':sum(not x and r['label']==0 for x,r in zip(p,rs)),'fn':sum(not x and r['label']==1 for x,r in zip(p,rs))}
validation=load('data/public-email/validation.json')
local_predictions=[{'id':s['id'],'role':'training' if s['id'] in train_ids else 'held-out','flagged':bool(model.predict_proba(vec.transform([norm(s['subject']+'\n'+s['text'])]))[0,1]>=base['threshold'])} for s in samples]
gold=[{'text':r['text'],'score':float(model.predict_proba(vec.transform([r['text']]))[0,1])} for r in validation[:12]]
report={'trainingRows':len(texts),'publicTrainRows':len(rows),'localTrainRows':len(local_train),'localHeldOutRows':len(local_holdout),'trainIds':sorted(train_ids),'threshold':base['threshold'],'vocabulary':'Fixed public 12000-feature vocabulary; no new private terms','weightPerLocalExample':1,'validationCounts':counts(validation),'localPredictions':local_predictions,'goldenPredictions':gold,'limitations':['Six manually reviewed, redacted benign notices only','Two local held-out notices were already inspected by the baseline; not fresh independent validation','No college phishing labels; public validation cannot establish campus phishing recall','Training warnings passing is not test accuracy'],'sampleSha256':hashlib.sha256((PRIVATE/'reviewed-samples.json').read_bytes()).hexdigest()}
(PRIVATE/'candidate-training.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='goldenPredictions'},indent=2))
