import json, html
from pathlib import Path
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
B = chr(92)
NL = chr(10)
def read(p):
    return json.loads(p.read_text(encoding='utf-8'))
def tex(s):
    mapping = {B:B+'textbackslash{}', '&':B+'&', '%':B+'%', '$':B+'$', '#':B+'#', '_':B+'_', '{':B+'{', '}':B+'}', '~':B+'textasciitilde{}', '^':B+'textasciicircum{}'}
    return ''.join(mapping.get(c,c) for c in s)
d = read(HERE/'manuscript.json')
s = read(HERE.parent/'quoteguard-study/results/summary.json')
lr = read(HERE/'results/learned-baseline.json')
ledger = read(HERE/'results/ledger-audit.json')
assert ledger['verified'] == ledger['rows'] == 1920
assert lr['metrics']['test']['awarenessAlerts'] == 73
names = {'full-visible':'Full visible','strip-quotes':'Strip quotes','reply-parser':'Reply parser','model-only':'Model only','quoteguard-v1':'QG-v1','quoteguard-v2':'QG-v2','no-role-ablation':'No role'}
table = [B+'begin{table*}[t]',B+'centering',B+'caption{Reused constructed test: 240 awareness, 480 active-request, 120 ambiguous and 120 ordinary examples. All entries are percentages. Awareness alerts should decrease; other listed rates should increase. Labels are provisional.}',B+'label{tab:results}',B+'small',B+'begin{tabular}{lrrrrr}',B+'toprule','Method & Awareness alerts & Request flags & Request high only & Ambiguous review & Paired success '+B+B,B+'midrule']
for k,v in s['sets']['test'].items():
    vals=[v['awarenessAlertRate'],v['attackFlagRecall'],v['attackHighRecall'],v['ambiguousReviewRate'],v['pairedFamilySuccess']]
    table.append(names[k]+' & '+' & '.join(f'{100*x:.2f}' for x in vals)+' '+B+B)
v=lr['metrics']['test']
vals=[v['awarenessAlerts']/v['awarenessN'],v['requestFlagged']/v['requestN'],v['requestHigh']/v['requestN'],v['ambiguousReview']/v['ambiguousN'],v['pairedSuccess']/v['pairedN']]
table += ['Learned role (exploratory) & '+' & '.join(f'{100*x:.2f}' for x in vals)+' '+B+B,B+'bottomrule',B+'end{tabular}',B+'end{table*}']
table_text=NL.join(table)
(HERE/'results-table.tex').write_text(table_text,encoding='utf-8')
out=[B+'documentclass[conference]{IEEEtran}',B+'usepackage[T1]{fontenc}',B+'usepackage{lmodern}',B+'usepackage{booktabs,url}',B+'usepackage[hidelinks]{hyperref}',B+'pagestyle{plain}',B+'title{'+tex(d['title'])+'}',B+'author{'+B+'IEEEauthorblockN{'+(' '+B+'quad ').join(tex(a) for a in d['authors'])+'}'+B+'IEEEauthorblockA{'+tex(d['affiliation'])+B+B+tex(d['status']+', '+d['date'])+'}}',B+'begin{document}',B+'maketitle',B+'begin{abstract}',tex(d['abstract']),B+'end{abstract}',B+'begin{IEEEkeywords}',tex(d['keywords']),B+'end{IEEEkeywords}']
plain=[d['title'],', '.join(d['authors']),d['affiliation'],d['status']+' - '+d['date'],'ABSTRACT',d['abstract'],'KEYWORDS: '+d['keywords']]
for section in d['sections']:
    out += [B+'section{'+tex(section['title'])+'}']
    plain += [section['title'].upper()]
    if section['title']=='Results':
        out += [B+'input{results-table.tex}']
    for p in section['paragraphs']:
        out += [tex(p),'']
        plain += [p]
    for sub in section.get('subsections',[]):
        out += [B+'subsection{'+tex(sub['title'])+'}']
        plain += [sub['title']]
        for p in sub['paragraphs']:
            out += [tex(p),'']
            plain += [p]
out += [B+'begin{thebibliography}{10}']
plain += ['REFERENCES']
for i,r in enumerate(d['references'],1):
    out += [B+'bibitem{ref'+str(i)+'} '+B+'href{'+r['url']+'}{'+tex(r['label'])+'}']
    plain += [str(i)+'. '+r['label']+' '+r['url']]
out += [B+'end{thebibliography}',B+'end{document}']
(HERE/'manuscript.tex').write_text(NL.join(out),encoding='utf-8')
(HERE/'manuscript.txt').write_text((NL+NL).join(plain),encoding='utf-8')

m=read(HERE/'novelty-assessment.json')
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name='MemoTitle',fontName='Times-Bold',fontSize=18,leading=21,spaceAfter=10))
styles.add(ParagraphStyle(name='MemoHead',fontName='Times-Bold',fontSize=12,leading=14,spaceBefore=11,spaceAfter=5,keepWithNext=True))
styles.add(ParagraphStyle(name='MemoBody',fontName='Times-Roman',fontSize=10.5,leading=14,spaceAfter=7))
styles.add(ParagraphStyle(name='MemoSmall',fontName='Times-Roman',fontSize=9,leading=11,spaceAfter=5))
styles.add(ParagraphStyle(name='MemoCell',fontName='Times-Roman',fontSize=8.8,leading=11))
def p(t,style='MemoBody'):
    return Paragraph(html.escape(t).replace(NL,'<br/>'),styles[style])
story=[p(m['title'],'MemoTitle'),p(m['date'],'MemoSmall'),p(m['team'],'MemoSmall'),p('Group B4 | SRM University-AP | Faculty: '+m['faculty'],'MemoSmall'),p(m['verdict'])]
for section in m['sections']:
    story.append(p(section['title'],'MemoHead'))
    if 'rows' in section:
        cells=[[p(x,'MemoCell') for x in row] for row in section['rows']]
        t=Table(cells,colWidths=[135,208,160],repeatRows=1,hAlign='LEFT')
        t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LINEABOVE',(0,0),(-1,0),.7,colors.black),('LINEBELOW',(0,0),(-1,0),.7,colors.black),('LINEBELOW',(0,1),(-1,-1),.3,colors.HexColor('#999999')),('LEFTPADDING',(0,0),(-1,-1),4),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6)]))
        story.append(t)
    else:
        story.append(p(section['text']))
story.append(p('Sources for legal and indexing guidance','MemoHead'))
for r in m['sources']:
    story.append(p(r['id']+'. '+r['label'],'MemoSmall'))
    story.append(Paragraph('<link href="'+r['url']+'">'+html.escape(r['url'])+'</link>',styles['MemoSmall']))
story.append(p('Technical sources and patent identifiers are listed in the accompanying manuscript.','MemoSmall'))
def footer(canvas,doc):
    canvas.setFont('Times-Roman',9)
    canvas.drawString(46,26,'QuoteGuard | Private research assessment | 22 November 2026')
    canvas.drawRightString(A4[0]-46,26,str(doc.page))
pdf=HERE/'novelty-assessment.pdf'
SimpleDocTemplate(str(pdf),pagesize=A4,rightMargin=46,leftMargin=46,topMargin=40,bottomMargin=42,title=m['title'],author='Vinay Kumar; Triphal Sahu; Venkatesh').build(story,onFirstPage=footer,onLaterPages=footer)
print(json.dumps({'generated':['manuscript.tex','manuscript.txt','results-table.tex','novelty-assessment.pdf'],'savedResultsReused':True,'newModelRuns':0}))
