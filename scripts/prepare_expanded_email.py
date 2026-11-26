"""Fetch data only; never execute dataset code, URLs, HTML, or attachments."""
import csv, hashlib, json, re, unicodedata, urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'data/expanded-email'; OUT.mkdir(parents=True,exist_ok=True)
URL='https://zenodo.org/api/records/8339691/files/CEAS_08.csv/content'
MD5='1f0d59191eec892a709995d48cd8decb'
raw=OUT/'CEAS_08.csv'
if not raw.exists():
    urllib.request.urlretrieve(URL,raw.with_suffix('.part'))
    assert hashlib.md5(raw.with_suffix('.part').read_bytes()).hexdigest()==MD5
    raw.with_suffix('.part').replace(raw)
assert hashlib.md5(raw.read_bytes()).hexdigest()==MD5
csv.field_size_limit(50_000_000)
def norm(t):
    return unicodedata.normalize('NFKC',str(t or '')).translate(dict.fromkeys(map(ord,'\u200b\u200c\u200d\ufeff'))).lower()[:6000]
def group(t):
    t=re.sub(r'https?://\S+|[\w.+-]+@[\w.-]+|\d+',' TOKEN ',t)
    return hashlib.sha256(' '.join(re.findall(r'[a-z][a-z0-9]{1,}',t)[:160]).encode()).hexdigest()
def identity(t):return hashlib.sha256(' '.join(t.split()).encode()).hexdigest()
old={n:json.loads((ROOT/f'data/public-email/{n}.json').read_text(encoding='utf-8')) for n in ['train','validation','test']}
reserved_ids={r['id'] for rows in old.values() for r in rows}
reserved_groups={r['group'] for rows in old.values() for r in rows}
seen={}; conflicts=set(); total=invalid=overlap=0
with raw.open(encoding='utf-8-sig',newline='') as f:
    reader=csv.DictReader(f); columns=reader.fieldnames
    assert 'body' in columns and 'label' in columns,columns
    for row in reader:
        total+=1;t=norm(row['body']);label=str(row['label']).strip()
        if len(t.strip())<20 or label not in ['0','1']:invalid+=1;continue
        key=identity(t);g=group(t)
        if key in reserved_ids or g in reserved_groups:overlap+=1;continue
        y=int(label)
        if key in seen and seen[key]['label']!=y:conflicts.add(key)
        seen[key]={'id':key,'text':t,'label':y,'group':g,'source':'CEAS_08'}
rows=[r for k,r in seen.items() if k not in conflicts]
# Deterministic group split is frozen before fitting; test text never used for tuning.
parts={'train':[],'validation':[],'test':[]}
for r in rows:
    bucket=int(hashlib.sha256(('mailguard-v3:'+r['group']).encode()).hexdigest()[:8],16)%100
    split='train' if bucket<70 else 'validation' if bucket<85 else 'test'
    parts[split].append(r)
for n,rs in parts.items():(OUT/(n+'.json')).write_text(json.dumps(rs),encoding='utf-8')
sets=[{r['group'] for r in parts[n]} for n in parts]
assert not(sets[0]&sets[1] or sets[0]&sets[2] or sets[1]&sets[2])
report={'source':URL,'record':'https://zenodo.org/records/8339691','license':'CC-BY-4.0 (Zenodo record metadata)','md5':MD5,'sha256':hashlib.sha256(raw.read_bytes()).hexdigest(),'sourceRows':total,'invalidRows':invalid,'excludedExistingIdsOrGroups':overlap,'conflictingDuplicates':len(conflicts),'newUniqueRows':len(rows),'newSplitCounts':{n:{'total':len(rs),'positive':sum(r['label'] for r in rs)} for n,rs in parts.items()},'oldSplitCounts':{n:len(rs) for n,rs in old.items()},'splitHashes':{n:hashlib.sha256((OUT/(n+'.json')).read_bytes()).hexdigest() for n in parts},'limitations':['Historical curated mixed spam/phishing labels, not modern campus ground truth','Exact normalized IDs and first-160-token template groups prevent known overlap, but do not prove absence of all semantic near-duplicates','Raw CSV and splits stay local and are not redistributed','Private college samples are not training inputs']}
(ROOT/'evidence/expanded-data-preparation.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report,indent=2))
