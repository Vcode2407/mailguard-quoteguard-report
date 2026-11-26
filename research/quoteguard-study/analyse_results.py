import json,hashlib
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
HERE=Path(__file__).resolve().parent
report=json.loads((HERE/'results/final.json').read_text());methods=report['methods'];rng=np.random.default_rng(20261120)
def divide(a,b):return float(a/b) if b else None
def stats(rows,m,external=False):
 p=lambda r:r['methods'][m]['status']!='unverified'
 if external:
  pos=[r for r in rows if r['label']==1];neg=[r for r in rows if r['label']==0]
  tp=sum(p(r) for r in pos);fp=sum(p(r) for r in neg)
  return {'rows':len(rows),'tp':tp,'fp':fp,'tn':len(neg)-fp,'fn':len(pos)-tp,'spamRecall':divide(tp,len(pos)),'hamAlertRate':divide(fp,len(neg)),'accuracy':divide(tp+len(neg)-fp,len(rows))}
 aware=[r for r in rows if r['label']=='awareness'];attacks=[r for r in rows if r['label']=='attack'];amb=[r for r in rows if r['label']=='ambiguous'];ben=[r for r in rows if r['label']=='benign']
 families={r['family'] for r in rows};paired=0
 for f in families:
  members=[r for r in rows if r['family']==f];relevant=[r for r in members if r['label'] in ['awareness','attack']]
  paired+=all(p(r)==(r['label']=='attack') for r in relevant)
 times=[r['methods'][m]['latencyMs'] for r in rows]
 return {'rows':len(rows),'awarenessN':len(aware),'awarenessAlerts':sum(p(r) for r in aware),'awarenessAlertRate':divide(sum(p(r) for r in aware),len(aware)),'attackN':len(attacks),'attackFlagged':sum(p(r) for r in attacks),'attackFlagRecall':divide(sum(p(r) for r in attacks),len(attacks)),'attackHighRecall':divide(sum(r['methods'][m]['status']=='high' for r in attacks),len(attacks)),'ambiguousN':len(amb),'ambiguousReviewRate':divide(sum(r['methods'][m]['status']=='review' for r in amb),len(amb)),'ordinaryN':len(ben),'ordinaryAlertRate':divide(sum(p(r) for r in ben),len(ben)),'pairedFamilies':len(families),'pairedFamilySuccess':divide(paired,len(families)),'medianMs':float(np.median(times)),'p95Ms':float(np.percentile(times,95))}
summary={'date':'2026-11-20','labelStatus':'Constructed targets pending independent human annotation; external labels are spam/ham','sets':{}}
for name,rows in report['results'].items():summary['sets'][name]={m:stats(rows,m,name=='external') for m in methods}
# Resample 12 scenario-template clusters, not 960 supposedly independent messages.
rows=report['results']['test'];clusters=sorted({r['cluster'] for r in rows});blocks={c:[r for r in rows if r['cluster']==c] for c in clusters};metrics=['awarenessAlertRate','attackFlagRecall','ambiguousReviewRate','pairedFamilySuccess'];block_values={m:np.array([[stats(blocks[c],m)[k] for k in metrics] for c in clusters]) for m in methods}
indices=rng.integers(0,len(clusters),size=(2000,len(clusters)));draws={m:block_values[m][indices].mean(axis=1) for m in methods}
summary['bootstrap']={'resamples':2000,'seed':20261120,'unit':'scenario template','clusters':len(clusters),'intervals':{m:{k:np.percentile(draws[m][:,i],[2.5,97.5]).tolist() for i,k in enumerate(metrics)} for m in methods},'pairedDifferencesV2MinusBaseline':{m:{k:np.percentile(draws['quoteguard-v2'][:,i]-draws[m][:,i],[2.5,97.5]).tolist() for i,k in enumerate(metrics)} for m in methods if m!='quoteguard-v2'},'interpretation':'Descriptive intervals over authored templates, not uncertainty over all real mail or independently verified labels. Shared constructors can make intervals optimistic.'}
summary['externalQuoteSubset']={m:stats([r for r in report['results']['external'] if r['hasQuote']],m,True) for m in methods}
summary['failures']=[{'id':r['id'],'variant':r['variant'],'label':r['label'],'status':r['methods']['quoteguard-v2']['status'],'findings':r['methods']['quoteguard-v2']['findings']} for r in rows if (r['label']=='awareness' and r['methods']['quoteguard-v2']['status']!='unverified') or (r['label']=='attack' and r['methods']['quoteguard-v2']['status']=='unverified') or (r['label']=='ambiguous' and r['methods']['quoteguard-v2']['status']!='review')]
summary['finalRunSha256']=hashlib.sha256((HERE/'results/final.json').read_bytes()).hexdigest()
(HERE/'results/summary.json').write_text(json.dumps(summary,indent=2))
labels=['Full text','Strip quotes','Reply parser','Model only','QuoteGuard v1','Audit candidate','No role ablation'];x=np.arange(len(methods));fig,ax=plt.subplots(figsize=(9,4.3));ax.bar(x-.18,[100*summary['sets']['test'][m]['awarenessAlertRate'] for m in methods],.36,label='Awareness alerts (lower is better)',color='#546e7a');ax.bar(x+.18,[100*summary['sets']['test'][m]['attackFlagRecall'] for m in methods],.36,label='Attack flag recall (higher is better)',color='#1b5e20');ax.set_xticks(x,labels,rotation=18,ha='right');ax.set_ylabel('Percent of constructed messages');ax.set_ylim(0,108);ax.spines[['top','right']].set_visible(False);ax.legend(loc='upper center',bbox_to_anchor=(.5,1.18),ncol=1,frameon=False);fig.tight_layout();fig.savefig(HERE/'results/comparison.png',dpi=180);plt.close(fig)
print(json.dumps({'constructedTest':summary['sets']['test'],'external':summary['sets']['external']},indent=2))
