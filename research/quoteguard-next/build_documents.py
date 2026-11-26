"""Build documents from saved results; does not run the detector."""
import json,html
from pathlib import Path
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle,PageBreak,Flowable
from reportlab.lib.styles import getSampleStyleSheet,ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.utils import ImageReader
HERE=Path(__file__).resolve().parent
PAPER=HERE/'paper'
def read(p):return json.loads(p.read_text(encoding='utf-8'))
d=read(PAPER/'manuscript.json');a=read(HERE/'results/analysis.json')
B=chr(92);NL=chr(10)
def tex(s):
    trans={B:B+'textbackslash{}','&':B+'&','%':B+'%','$':B+'$','#':B+'#','_':B+'_','{':B+'{','}':B+'}','~':B+'textasciitilde{}','^':B+'textasciicircum{}'}
    return ''.join(trans.get(c,c) for c in s)
labels={'original':'Original (QG-v1)','v2':'Earlier QG-v2','candidate':'Guarded QG-v3','model':'Generic model only','learned':'Learned role baseline'}
t=[B+'begin{table*}[t]',B+'centering',B+'caption{Reused constructed regression; counts, not independent natural-email estimates. Awareness alerts should decrease; other listed quantities should increase.}',B+'small',B+'begin{tabular}{lrrrrr}',B+'toprule','Method & Awareness /240 & Flags /480 & High /480 & Review /120 & Paired /120 '+B+B,B+'midrule']
for k,r in a['constructedRegression'].items():
    t.append(labels[k]+' & '+' & '.join(str(r[z]) for z in ['awarenessAlerts','activeFlagged','activeHigh','ambiguousReview','pairedSuccess'])+' '+B+B)
t += [B+'bottomrule',B+'end{tabular}',B+'end{table*}']
t += [B+'begin{table}[t]',B+'centering',B+'caption{Corrected new-source email probe. Positive means source-labelled suspicious/unsolicited, not confirmed phishing.}',B+'small',B+'begin{tabular}{lrrr}',B+'toprule','Method & Flags /160 & Misses /160 & Alerts /20 '+B+B,B+'midrule']
for k in ['original','candidate','model']:
    r=a['correctedPublic'][k]
    t.append({'original':'Original','candidate':'QG-v3','model':'Model only'}[k]+' & '+str(r['tp'])+' & '+str(r['fn'])+' & '+str(r['fp'])+' '+B+B)
t += [B+'bottomrule',B+'end{tabular}',B+'end{table}']
(PAPER/'results-table.tex').write_text(NL.join(t),encoding='utf-8')
out=[B+'documentclass[conference]{IEEEtran}',B+'usepackage[T1]{fontenc}',B+'usepackage{lmodern}',B+'usepackage{booktabs,url}',B+'usepackage[hidelinks]{hyperref}',B+'pagestyle{plain}',B+'title{'+tex(d['title'])+'}',B+'author{'+B+'IEEEauthorblockN{'+(' '+B+'quad ').join(tex(x) for x in d['authors'])+'}'+B+'IEEEauthorblockA{'+tex(d['affiliation'])+B+B+tex(d['status']+' | '+d['date'])+'}}',B+'begin{document}',B+'maketitle',B+'begin{abstract}',tex(d['abstract']),B+'end{abstract}',B+'begin{IEEEkeywords}',tex(d['keywords']),B+'end{IEEEkeywords}']
plain=[d['title'],', '.join(d['authors']),d['affiliation'],d['status']+' | '+d['date'],'ABSTRACT',d['abstract']]
for s in d['sections']:
    out.append(B+'section{'+tex(s['title'])+'}');plain.append(s['title'].upper())
    if s['title']=='Results and failure analysis':out.append(B+'input{results-table.tex}')
    for p in s['paragraphs']:out += [tex(p),''];plain.append(p)
    for sub in s.get('subsections',[]):
        out.append(B+'subsection{'+tex(sub['title'])+'}');plain.append(sub['title'])
        for p in sub['paragraphs']:out += [tex(p),''];plain.append(p)
out.append(B+'begin{thebibliography}{12}');plain.append('REFERENCES')
for i,r in enumerate(d['references'],1):
    out.append(B+'bibitem{ref'+str(i)+'} '+B+'href{'+r['url']+'}{'+tex(r['label'])+'}')
    plain.append(str(i)+'. '+r['label']+' '+r['url'])
out += [B+'end{thebibliography}',B+'end{document}']
(PAPER/'manuscript.tex').write_text(NL.join(out),encoding='utf-8')
(PAPER/'manuscript.txt').write_text((NL+NL).join(plain),encoding='utf-8')

styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name='Title2',fontName='Times-Bold',fontSize=18,leading=21,spaceAfter=8))
styles.add(ParagraphStyle(name='Head2',fontName='Times-Bold',fontSize=12,leading=14,spaceBefore=10,spaceAfter=5,keepWithNext=True))
styles.add(ParagraphStyle(name='Body2',fontName='Times-Roman',fontSize=10.5,leading=13.5,spaceAfter=6))
styles.add(ParagraphStyle(name='Small2',fontName='Times-Roman',fontSize=9,leading=11,spaceAfter=5))
def p(s,style='Body2'):return Paragraph(html.escape(s),styles[style])
story=[p('QuoteGuard: verification and release review','Title2'),
 p('Vinay Kumar - AP26122050024 | Triphal Sahu - AP26122050013 | Venkatesh - AP26122050014','Small2'),
 p('SRM University-AP | Group B4 | Faculty: Krishna Kumari | 22 November 2026','Small2'),
 p('Decision: retain as a research candidate. The new guard is implemented and tested, but the evidence does not justify replacing the installed extension or claiming the best detection accuracy.'),
 p('What changed','Head2'),
 p('QuoteGuard now limits exclusions to local context, keeps recognised independent requests, records every retained/omitted interval, and exposes the explanation in the popup. Ambiguous quotations require review. The original production files remain unchanged.'),
 p('Measured comparison','Head2')]
cells=[[p(x,'Small2') for x in row] for row in [
 ['Test','Original','New candidate','Interpretation'],
 ['Awareness alerts, reused challenge','236 / 240','100 / 240','Better than production; learned baseline: 73 / 240.'],
 ['Active requests flagged, reused challenge','477 / 480','479 / 480','One direct request still missed.'],
 ['Corrected public positive-source flags','139 / 160','139 / 160','Identical decisions; 21 missed.'],
 ['Corrected public announcement alerts','0 / 20','0 / 20','Small benign sample; no proof of zero real-world false alerts.'],
 ['Historical ham alerts','13 / 522','17 / 522','Regression: four additional alerts.']]]
tab=Table(cells,colWidths=[163,70,78,192],repeatRows=1)
tab.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LINEABOVE',(0,0),(-1,0),.7,colors.black),('LINEBELOW',(0,0),(-1,0),.7,colors.black),('LINEBELOW',(0,1),(-1,-1),.3,colors.grey),('LEFTPADDING',(0,0),(-1,-1),4),('RIGHTPADDING',(0,0),(-1,-1),4),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5)]))
story += [tab,p('Verification and corrections','Head2'),
 p('The final Chrome session passed 14 core assertions and four DOM-collector cases. Four actual popup scenarios produced the expected results: awareness = no warning, endorsed quotation = suspicious, ambiguous history = needs review, and mixed warning/request = suspicious. This was the actual popup served locally, not an installed-toolbar or live Gmail test.'),
 p('A Node safety check exposed a suffix-endorsement regression; it was fixed before the final browser check. A later import audit found a reply-marker offset bug and HTML-comment contamination. The corrected public run reused the same source selection and unchanged detector. Both original and corrected results are preserved.'),
 p('What is still required','Head2'),
 p('Fresh college-mail testing is pending mailbox access. Six older college samples were reused during development and must not be called fresh evidence. The public probe has no recognised secret quotations, so independent labels on natural awareness and quoted-phishing messages are still needed. Novelty, patentability and publication acceptance are not established.'),
 p('Evidence: frozen source hashes, raw prediction records, correction notes, saved comparison scripts and four full original screenshots are included in the package. Raw private and public email bodies are excluded.','Small2'),
 PageBreak(),p('Visible Chrome popup results','Title2'),
 p('Authored examples in the real candidate popup, served locally in paste mode. Sender policy was disabled for this wording comparison. No email was sent.','Small2')]
class ScreenshotExcerpt(Flowable):
    def __init__(self,f,w=244,h=610):
        Flowable.__init__(self);self.f=str(f);self.width=w;self.height=h
    def draw(self):
        c=self.canv;im=ImageReader(self.f);iw,ih=im.getSize();scale=self.width/420
        c.saveState();clip=c.beginPath();clip.rect(0,0,self.width,self.height);c.clipPath(clip,stroke=0)
        c.drawImage(im,0,self.height-ih*scale,width=iw*scale,height=ih*scale)
        c.restoreState()
imagecells=[[p('Awareness: no warning found','Head2'),p('Endorsed quote: suspicious email','Head2')],
 [ScreenshotExcerpt(HERE/'screenshots/awareness-popup.jpg'),ScreenshotExcerpt(HERE/'screenshots/phishing-popup.jpg')]]
table=Table(imagecells,colWidths=[251.5,251.5])
table.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),3)]))
story += [table,p('Original screenshots are unchanged. The document shows their upper sections and clips the unused white margin for readability. Full screenshots also include the request audit, next steps and local assistant.','Small2')]
def foot(c,doc):
    c.setFont('Times-Roman',9);c.drawString(46,25,'QuoteGuard 3.1.0 research candidate | Local evidence review');c.drawRightString(A4[0]-46,25,str(doc.page))
SimpleDocTemplate(str(HERE/'verification-report.pdf'),pagesize=A4,leftMargin=46,rightMargin=46,topMargin=38,bottomMargin=40,title='QuoteGuard verification and release review',author='Vinay Kumar; Triphal Sahu; Venkatesh').build(story,onFirstPage=foot,onLaterPages=foot)
print(json.dumps({'written':['paper/manuscript.tex','paper/manuscript.txt','paper/results-table.tex','verification-report.pdf'],'modelRuns':0}))
