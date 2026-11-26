"""Collect inert source email for a frozen evaluation; do not visit message links."""
import json,hashlib,re,unicodedata,urllib.request,gzip,mailbox,io,time
from email import policy
from email.parser import BytesParser
from pathlib import Path
from bs4 import BeautifulSoup, Comment, Doctype
from concurrent.futures import ThreadPoolExecutor
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
OUT=ROOT/'data/quoteguard-next-corrected';RAW=ROOT/'data/quoteguard-next/raw';RAW.mkdir(parents=True,exist_ok=True)
def sha(x):return hashlib.sha256(x).hexdigest()
def norm(x):return unicodedata.normalize('NFKC',str(x)).translate(dict.fromkeys(map(ord,'\u200b\u200c\u200d\ufeff')))
def identity(t):return sha(' '.join(norm(t).lower()[:6000].split()).encode())
def group(t):return sha(' '.join(re.findall(r'[a-z][a-z0-9]{1,}',re.sub(r'https?://\S+|[\w.+-]+@[\w.-]+|\d+',' TOKEN ',norm(t).lower()[:6000]))[:160]).encode())
def dump(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2),encoding='utf-8')
def fetch(url,dest,limit=2_000_000):
 if dest.exists():return dest.read_bytes()
 req=urllib.request.Request(url,headers={'User-Agent':'QuoteGuard-academic-local-evaluation/1.0'})
 with urllib.request.urlopen(req,timeout=30) as r:blob=r.read(limit+1)
 if len(blob)>limit:raise ValueError('Source exceeded bounded download size')
 temp=dest.with_suffix(dest.suffix+'.part');temp.write_bytes(blob);temp.replace(dest);return blob
if (OUT/'public.json').exists():raise SystemExit('Frozen dataset exists; no silent recollection')
reserved=set();groups=set()
for folder in ['public-email','expanded-email']:
 for split in ['train','validation','test']:
  for r in json.loads((ROOT/f'data/{folder}/{split}.json').read_text(encoding='utf-8')):
   reserved.add(identity(r['text']));groups.add(group(r['text']))
for r in json.loads((ROOT/'data/quoteguard-study/external.json').read_text(encoding='utf-8')):
 reserved.add(identity(r['text']));groups.add(group(r['text']))
seen=set();seen_groups=set();rows=[];excluded=[];records=[]
def parse(raw,source,label,url):
 msg=BytesParser(policy=policy.default).parsebytes(raw)
 part=msg.get_body(preferencelist=('html','plain'))
 if part is None:return None
 try:body=part.get_content()
 except Exception:return None
 if not isinstance(body,str):return None
 qr=[];links=[]
 if part.get_content_type()=='text/html':
  soup=BeautifulSoup(body,'html.parser')
  for e in soup(['script','style','noscript','iframe','object','embed','input','textarea','select','button','head']):e.decompose()
  for a in soup.find_all('a',href=True):
   href=a.get('href','')
   if href.startswith(('http://','https://')):links.append({'href':href,'text':a.get_text(' ',strip=True)})
  chunks=[];offset=0
  for node in soup.find_all(string=True):
   if isinstance(node,(Comment,Doctype)):continue
   value=norm(str(node)).strip()
   if not value:continue
   start=offset+(1 if chunks else 0);chunks.append(value);offset=start+len(value)
   if node.find_parent('blockquote') or node.find_parent(class_=re.compile(r'(gmail_quote|yahoo_quoted)')):qr.append({'start':start,'end':offset,'kind':'source HTML quote'})
  full='\n'.join(chunks)
 else:
  full=norm(body)
  qr=[{'start':m.start(),'end':m.end(),'kind':'source reply marker'} for m in re.finditer(r'(?m)^[ \t]*>.*(?:\r?\n[ \t]*>.*)*',full)]
  links=[{'href':m.group(0).rstrip(').,;!?'),'text':''} for m in re.finditer(r'https?://[^\s<>"\']+',full)]
 # All offsets exported to JS use UTF-16 units, not Python codepoint counts.
 text=full.encode('utf-16-le')[:12000].decode('utf-16-le',errors='ignore')
 def units(s):return len(s.encode('utf-16-le'))//2
 qr=[{'start':units(full[:r['start']]),'end':units(full[:min(r['end'],len(text))]),'kind':r['kind']} for r in qr if r['start']<len(text)]
 if len(text.strip())<20:return None
 return {'id':sha(raw),'source':source,'label':label,'labelBasis':'Source-level unsolicited/malicious designation; not independent phishing adjudication' if label else 'Announcement-list source proxy; not independent authenticity verification','text':text,'subject':norm(str(msg.get('Subject','')))[:200],'quoteRanges':qr,'links':links,'truncated':len(full)>len(text) or len(links)>12,'sourceMime':part.get_content_type(),'headerDate':str(msg.get('Date','')),'sourceUrl':url,'rawSha256':sha(raw),'normalizedId':identity(text),'cluster':group(text),'hasOriginalHtml':part.get_content_type()=='text/html'}
def add(row):
 if row is None:return
 why='prior-overlap' if row['normalizedId'] in reserved or row['cluster'] in groups else 'within-cohort-duplicate' if row['normalizedId'] in seen or row['cluster'] in seen_groups else None
 if why:excluded.append({'id':row['id'],'source':row['source'],'reason':why});return
 seen.add(row['normalizedId']);seen_groups.add(row['cluster']);rows.append(row)
ref=json.loads(fetch('https://api.github.com/repos/rf-peixoto/phishing_pot/git/ref/heads/main',RAW/'phishing-pot-ref.json'))
commit=ref['object']['sha']
tree=json.loads(fetch('https://api.github.com/repos/rf-peixoto/phishing_pot/git/trees/'+commit+'?recursive=1',RAW/'phishing-pot-tree.json',8_000_000))
entries=[x for x in tree['tree'] if re.fullmatch(r'email/sample-\d+\.eml',x['path']) and x.get('size',0)<=1_000_000]
entries.sort(key=lambda x:int(re.search(r'sample-(\d+)',x['path'])[1]),reverse=True)
selected=entries[:300]
def retrieve(e):
 url='https://raw.githubusercontent.com/rf-peixoto/phishing_pot/'+commit+'/'+e['path']
 try:
  blob=fetch(url,RAW/Path(e['path']).name)
  assert hashlib.sha1(b'blob '+str(len(blob)).encode()+bytes([0])+blob).hexdigest()==e['sha']
  return e,url,blob,None
 except Exception as err:return e,url,None,type(err).__name__
# Independent downloads only; parsing, deduplication and all model checks stay sequential.
with ThreadPoolExecutor(max_workers=4) as pool:
 for i,(e,url,blob,error) in enumerate(pool.map(retrieve,selected)):
  if error:excluded.append({'path':e['path'],'reason':'fetch-or-parse-error','error':error})
  else:
   add(parse(blob,'phishing-pot',1,url));records.append({'url':url,'sha256':sha(blob),'bytes':len(blob)})
  if (i+1)%50==0:print('Collected '+str(i+1)+' source messages',flush=True)
url='https://mail.python.org/archives/list/python-announce-list@python.org/export/python-announce-list@python.org-2026-10-01-2026-11-23.mbox.gz?start=2026-10-01&end=2026-11-23'
try:
 blob=fetch(url,RAW/'python-announcements.mbox.gz')
 content=gzip.decompress(blob) if blob[:2]==b'\x1f\x8b' else blob
 if content.lstrip().startswith(b'<!DOCTYPE') or content.lstrip().startswith(b'<html'):raise ValueError('Expected an mbox, received HTML')
 dest=RAW/'python-announcements.mbox';dest.write_bytes(content)
 for message_index,msg in enumerate(mailbox.mbox(dest)):
  try:add(parse(msg.as_bytes(),'python-announcements',0,url))
  except Exception as err:excluded.append({'source':'python-announcements','messageIndex':message_index,'reason':'parse-error','error':repr(err)})
 records.append({'url':url,'sha256':sha(blob),'bytes':len(blob)})
except Exception as err:excluded.append({'source':'python-announcements','reason':'fetch-or-parse-error','error':repr(err)})
dump(OUT/'public.json',rows)
index=[{k:v for k,v in r.items() if k not in ['text','subject','links','quoteRanges']} for r in rows]
dump(HERE/'dataset/corrected-public-index.json',index)
manifest={'date':'2026-11-22','phishingPotCommit':commit,'selectedPhishingPotFiles':len(selected),'counts':{s:sum(r['source']==s for r in rows) for s in ['phishing-pot','python-announcements']},'originalHtmlRows':sum(r['hasOriginalHtml'] for r in rows),'quotationRows':sum(bool(r['quoteRanges']) for r in rows),'publicSha256':sha((OUT/'public.json').read_bytes()),'records':records,'excluded':excluded,'labels':'Source-provided/proxy labels, not independently adjudicated phishing and benign ground truth','limits':['Source and class are confounded','Inline HTML parsed to inert text; not faithful rendering of original CSS','URLs and attachments never opened','Long messages and links are bounded with partial-review flag','No private mail or raw source bodies redistributed'],'license':{'phishing-pot':'CC BY-NC 4.0; academic non-commercial evaluation only; credit rf-peixoto and https://www.linkedin.com/in/rf-peixoto','python-announcements':'Publicly archived messages; original authors retain rights; retrieval metadata and aggregates only'}}
manifest['correction']='Fixed reply-marker end() offset and excluded Comment/Doctype nodes; same cached pinned source selection and frozen classifier; per-message failures retained.'
dump(HERE/'dataset/corrected-manifest.json',manifest)
print(json.dumps({k:manifest[k] for k in ['phishingPotCommit','counts','originalHtmlRows','quotationRows','publicSha256']}),flush=True)
