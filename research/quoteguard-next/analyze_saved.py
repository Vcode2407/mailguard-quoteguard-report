"""Summarise saved predictions only. No model fitting or inference."""
import json, math, hashlib
from pathlib import Path
from collections import Counter
import numpy as np
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
def read(p):return json.loads(p.read_text(encoding='utf-8'))
final=read(HERE/'results/final.json')
fresh=read(HERE/'results/corrected-public.json')
lr=read(HERE.parent/'quoteguard-paper/results/learned-baseline.json')
rows=final['results']['legacyConstructed']
learned={r['id']:r for r in lr['predictions']['test']}
for r in rows:r['methods']['learned']={'status':learned[r['id']]['status']}
def wilson(k,n):
    z=1.959963984540054
    p=k/n;d=1+z*z/n
    c=(p+z*z/(2*n))/d
    h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
    return [max(0,c-h),min(1,c+h)]
def correct(r,m):
    s=r['methods'][m]['status']
    if r['label']=='attack':return s!='unverified'
    if r['label']=='ambiguous':return s=='review'
    return s=='unverified'
methods=['original','v2','candidate','model','learned']
legacy={}
for m in methods:
    aw=[r for r in rows if r['label']=='awareness']
    at=[r for r in rows if r['label']=='attack']
    am=[r for r in rows if r['label']=='ambiguous']
    families=sorted({r['family'] for r in aw})
    legacy[m]={'awarenessAlerts':sum(not correct(r,m) for r in aw),'awarenessN':len(aw),
      'activeFlagged':sum(correct(r,m) for r in at),'activeHigh':sum(r['methods'][m]['status']=='high' for r in at),'activeN':len(at),
      'ambiguousReview':sum(correct(r,m) for r in am),'ambiguousN':len(am),
      'pairedSuccess':sum(all(correct(r,m) for r in rows if r['family']==f and r['label'] in ['awareness','attack']) for f in families),'pairedN':len(families)}
# Descriptive resampling of authored frames, not a population inference.
frames=sorted({r['cluster'] for r in rows})
rng=np.random.default_rng(20261122)
draws=rng.integers(0,len(frames),(2000,len(frames)))
paired={}
for other in ['original','v2','learned']:
    per=[]
    for f in frames:
        rr=[r for r in rows if r['cluster']==f and r['label']=='awareness']
        per.append(np.mean([int(not correct(r,'candidate'))-int(not correct(r,other)) for r in rr]))
    boot=np.array(per)[draws].mean(axis=1)
    paired[other]={'candidateMinusComparatorAwarenessAlertRate':float(np.mean(per)),
      'descriptiveFrameBootstrap95':np.quantile(boot,[.025,.975]).tolist()}
public={}
for m,s in fresh['summary']['correctedPublic'].items():
    public[m]={k:s[k] for k in ['rows','tp','fn','fp','tn']}
    public[m]['positiveFlagRate']=s['tp']/(s['tp']+s['fn'])
    public[m]['positiveWilson95']=wilson(s['tp'],s['tp']+s['fn'])
    public[m]['negativeAlertWilson95']=wilson(s['fp'],s['fp']+s['tn'])
newrows=fresh['results']['correctedPublic']
report={'date':'2026-11-22','inferenceRuns':0,
 'constructedRegression':legacy,'awarenessPairedComparisons':paired,
 'correctedPublic':public,
 'freshCandidateOriginalStatusDifferences':sum(r['methods']['candidate']['status']!=r['methods']['original']['status'] for r in newrows),
 'freshMessagesWithRecognizedSecretQuotations':sum(bool(r['methods']['candidate']['roles']) for r in newrows),
 'freshMessagesWithOmissions':sum(bool(r['methods']['candidate']['omissions']) for r in newrows),
 'awarenessErrorsByFrame':dict(Counter(r['cluster'] for r in rows if r['label']=='awareness' and not correct(r,'candidate'))),
 'missedActiveIds':[r['id'] for r in rows if r['label']=='attack' and not correct(r,'candidate')],
 'newPublicMissIds':[r['id'] for r in newrows if r['label']==1 and r['methods']['candidate']['status']=='unverified'],
 'sourceHashes':{str(p.relative_to(ROOT)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in [HERE/'results/final.json',HERE/'results/corrected-public.json',HERE.parent/'quoteguard-paper/results/learned-baseline.json']},
 'limits':['Constructed test reused after prior inspection; no independent confirmation.',
 'Public labels are source proxies; spam and phishing are mixed. Classes and sources are confounded.',
 'Twenty routine announcements cannot establish a low population false-alert rate.',
 'One imported reply-marker message; no recognized secret quotations in this cohort. It does not evaluate natural awareness discrimination.',
 'Wilson intervals assume independent Bernoulli observations; residual campaign and source dependence violates that assumption. Intervals are descriptive only.',
 'No independent human labels, no college fresh mailbox, no new installed-toolbar test.']}
(HERE/'results/analysis.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({k:report[k] for k in ['constructedRegression','awarenessPairedComparisons','correctedPublic','freshCandidateOriginalStatusDifferences','freshMessagesWithRecognizedSecretQuotations']},indent=2))
