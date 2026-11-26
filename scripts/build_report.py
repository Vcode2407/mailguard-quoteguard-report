"""Build the project report from the saved, executed evidence."""
import json
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak, Preformatted

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'submission/B4_Admission_Offer_Checker_Project_Report.pdf'
OUT.parent.mkdir(exist_ok=True)
evaluation = json.loads((ROOT / 'evidence/evaluation.json').read_text())
browser = json.loads((ROOT / 'evidence/browser/browser-check.json').read_text())
unit = json.loads((ROOT / 'evidence/unit-tests.json').read_text())
assert browser['passed'] and unit['failed'] == 0
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='Body', fontName='Helvetica', fontSize=10.2, leading=14.4, spaceAfter=8))
styles.add(ParagraphStyle(name='SmallText', fontName='Helvetica', fontSize=8.4, leading=11.4, spaceAfter=6))
styles.add(ParagraphStyle(name='Section', fontName='Helvetica-Bold', fontSize=15, leading=19, spaceBefore=12, spaceAfter=10))
styles.add(ParagraphStyle(name='Sub', fontName='Helvetica-Bold', fontSize=11, leading=15, spaceBefore=10, spaceAfter=6))
styles.add(ParagraphStyle(name='ReportTitle', fontName='Helvetica-Bold', fontSize=24, leading=29, spaceAfter=12))
styles.add(ParagraphStyle(name='CodeBlock', fontName='Courier', fontSize=8, leading=11, borderColor=colors.HexColor('#cbd1d4'), borderWidth=.5, borderPadding=9, spaceBefore=7, spaceAfter=14))
story = []

def p(text, style='Body'):
    return Paragraph(text, styles[style])

def para(text, style='Body'):
    story.append(p(text, style))

def heading(text):
    para(text, 'Section')

def sub(text):
    para(text, 'Sub')

def table(rows, widths, header=True):
    cells = [[p(str(cell), 'SmallText') for cell in row] for row in rows]
    result = Table(cells, colWidths=widths, hAlign='LEFT')
    rules = [('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 7), ('RIGHTPADDING', (0, 0), (-1, -1), 7), ('TOPPADDING', (0, 0), (-1, -1), 7), ('BOTTOMPADDING', (0, 0), (-1, -1), 5), ('LINEBELOW', (0, 0), (-1, -1), .35, colors.HexColor('#ccd1d4'))]
    if header:
        rules.append(('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f0f2f3')))
    result.setStyle(TableStyle(rules))
    story.append(result)
    story.append(Spacer(1, 9))

def shot(name, width):
    from PIL import Image as PILImage
    path = ROOT / 'evidence/browser' / name
    with PILImage.open(path) as image:
        height = width * image.height / image.width
    return Image(str(path), width=width, height=height)

def newpage(title):
    story.append(PageBreak())
    heading(title)

# 1
para('Admission Offer Checker', 'ReportTitle')
para('A local Chrome extension for reviewing admission requests', 'Sub')
table([
    ['Project details', 'Group B4 | M.Tech cybersecurity project'],
    ['Institution', 'SRM University-AP'],
    ['Student', 'Vinay Kumar - AP26122050024'],
    ['Student', 'Triphal Sahu - AP26122050013'],
    ['Student', 'Venkatesh - AP26122050014'],
    ['Faculty', 'Krishna Kumari'],
    ['Version / evaluation date', 'Prototype 1.0.0 / 27 October 2026'],
], [130, 369], header=False)
heading('Abstract')
para('An admission message may look professional while asking for identity documents, dates of birth or account secrets. The absence of a payment request does not settle whether the request is appropriate. This project implements a browser extension that reviews user-selected material, explains the concerns and points to independent university verification.')
para('The prototype combines deterministic URL and request checks with an optional local text classifier. It uses temporary page access and does not collect form values or upload messages. A controlled evaluation uses 160 invented examples split into training, development and challenge sets. Results, including a model false alarm, are reported rather than treated as proof of real-world protection.')
heading('Aim and problem statement')
para('Build a usable, explainable browser helper that identifies reasons to verify an admission request before sharing sensitive information. The specific question is whether a small local classifier reduces the misses of a rules-only baseline on controlled examples, and what false alarms it introduces.')
sub('Delivered scope')
para('A loadable Manifest V3 extension, safe localhost demonstration, training/evaluation code, automated tests, actual execution screenshots and presentation notes. This is an independent student prototype. No university endorsement, live integration, confirmed incident dataset or browser-store release is claimed.')

# 2
newpage('1. Background and threat model')
sub('Real-world motivation')
para('SRM University-AP publishes a warning about fraudulent calls offering admission. Its notice describes SRMJEEE and online counselling for BTech admission [1]. This motivates independent verification of admission claims. It does not establish a breach of university systems, and this project does not label any real email as fraudulent.')
para('The FTC also advises verifying unexpected requests through independently obtained contact details [5]. The prototype follows this approach: it explains concerns but keeps authenticity unconfirmed.')
sub('Related research')
para('PhishLLM (USENIX Security 2024) examines brand/domain relationships and credential-taking intent using an LLM, with search-based validation [7]. It shows why a page\'s meaning and destination both matter. Our prototype uses a much smaller local classifier and curated references; it does not implement that system or reproduce its benchmark.')
para('PHILTER (USENIX Security 2026 conference/prepublication page) reviews phishing-detection research and highlights gaps in privacy, robustness and evaluation on diverse benign pages [8]. This supports reporting false alarms and deployment limits. The current pilot does not solve those broader gaps.')
sub('Attacker and assumptions')
table([
    ['Aspect', 'Scope of this prototype'],
    ['Attacker control', 'A persuasive message, misleading link or webpage requesting personal information.'],
    ['Protected decision', 'Whether to pause and independently verify a request before disclosure.'],
    ['Assumed trustworthy', 'The browser, installed project files and user-controlled device.'],
    ['Not established', 'Sender identity, ownership of an unknown provider, reputation of a live website or safety of a known domain.'],
    ['Excluded capabilities', 'Email authentication, call recording, OCR, redirect crawling, background inbox scanning and blocking all attacks.'],
], [130, 369])
sub('Design choice')
para('An unfamiliar destination can be legitimate. A password field can be a normal sign-in. The tool therefore flags a need for verification instead of automatically accusing a site of fraud. Even a quiet result says that authenticity remains unconfirmed.')

# 3
newpage('2. Architecture and algorithm')
table([
    ['Stage', 'Implementation'],
    ['User action', 'Paste a message, or open the toolbar popup and inspect the current webpage.'],
    ['Evidence collection', 'Selected text and links, parsed page address, visible field categories and form actions.'],
    ['Local analysis', 'URL/request rules plus optional word-count classifier. No remote model call.'],
    ['Decision support', 'Reason severity, evidence/limits and an independent contact link.'],
    ['Optional export', 'Redacted JSON summary containing reason titles and destination count.'],
], [130, 369])
sub('Algorithm')
for n, text in enumerate([
    'Limit inputs to 6,000 text characters, 12 URLs and 50 visible controls. Normalize compatibility characters in text.',
    'Parse HTTP/HTTPS URLs and compare actual hostnames. Check university-like external names, user information before @, selected-link mismatch, shorteners and HTTP.',
    'Identify requests for secrets, identity data, financial information or personal-account payments. Handle common negative warnings and examine field labels without reading values.',
    'Combine requested data with destination context. Unknown providers remain unconfirmed; official-domain membership does not remove sensitive-data concerns.',
    'If enabled, calculate the local classifier score. It can add a review reason but cannot cancel an existing rule warning.',
    'Show the strongest finding, keep authenticity unconfirmed and recommend independent verification. Export only on explicit user action.'
], 1):
    para(f'<b>{n}.</b> {text}')
sub('Core decision logic')
story.append(Preformatted('evidence = collect_selected_material()\nfindings = check_urls_and_requests(evidence)\nif model_enabled and no_strong_rule_finding(findings):\n    findings += optional_local_review_signal(evidence.text)\nshow_reasons_and_independent_verification(findings)', styles['CodeBlock']))
para('This is a concise algorithm outline. Complete executable JavaScript and Python source is included in the accompanying project ZIP.', 'SmallText')

# 4
newpage('3. Implementation and privacy controls')
table([
    ['Component', 'Responsibility'],
    ['manifest.json', 'Manifest V3, popup action, activeTab and scripting only; restrictive content security policy.'],
    ['collector.js', 'Top-level page evidence; classifies visible fields using type/name/label/autocomplete.'],
    ['core/analyzer.js', 'Input limits, URL parsing, request rules, combined output and redacted summary.'],
    ['core/text-model.js', 'Local Naive Bayes inference using generated coefficients in model-data.js.'],
    ['core/sources.js', 'Official domain boundary and dated university references.'],
    ['popup.js / popup.html', 'User controls, safe text rendering, reset, independent contacts and export.'],
    ['train_model.py', 'Offline training and provenance; no Python service is required by the extension.'],
    ['demo-server.mjs', 'Localhost lab; GET/HEAD only and disabled form submissions.'],
], [130, 369])
sub('Least privilege')
para('Chrome\'s activeTab permission provides temporary access after a user action [3]. The extension has no persistent content scripts, background worker, all-sites permission, email API or analytics. The collector runs in the selected page\'s isolated world. It does not continuously monitor browsing.')
sub('Data handling')
para('The collector never reads input values; only field categories are returned. Pasted or deliberately selected text is user-supplied and may itself contain personal data, so the UI asks for descriptions rather than actual secrets. Content is processed locally and not stored. The optional JSON export excludes raw messages, URLs, field values and model scores.')
para('The extension uses textContent for untrusted strings and a policy with connect-src set to none. The local lab prevents form submission in its UI and content policy; the server rejects POST. Browser checks verify no outbound HTTP analysis requests in the tested workflows and no collected canary values.')
sub('Bounded coverage')
para('The initial version does not inspect iframes, shadow DOM, images, email headers or changing content in the background. It does not follow redirects or check live reputation. Legitimate sensitive forms can be flagged. These limits are displayed in the interface and privacy page.')

# 5
newpage('4. Model and measured evaluation')
para('All examples are invented and author-labelled. A positive label means a reason for extra verification, not confirmed fraud. There are 80 training examples, 20 development examples and 60 challenge cases. The training and development sets are balanced; the challenge has 30 review and 30 routine cases.')
para('Python scikit-learn 1.7.2 fits MultinomialNB with alpha=1.0 using normalized English unigrams and bigrams [6]. Training produced 973 features. A development-selected threshold of 0.90 is exported to JavaScript; inference also requires enough matched features. The score is uncalibrated and is not a probability of fraud.')
rows = [['Method', 'TP', 'FP', 'TN', 'FN', 'Precision', 'Recall', 'F1']]
for result in evaluation['outputs']:
    rows.append(['Rules only' if result['mode'] == 'rules-only' else 'Rules + model', result['tp'], result['fp'], result['tn'], result['fn'], f"{100*result['precision']:.1f}%", f"{100*result['recall']:.1f}%", f"{100*result['f1']:.1f}%"])
table(rows, [108, 32, 32, 32, 32, 92, 86, 85])
para('TP = flagged review case; FP = flagged routine case; TN = unflagged routine case; FN = missed review case. Precision = TP/(TP+FP); recall = TP/(TP+FN); F1 is their harmonic mean.', 'SmallText')
sub('Observed benefit and error')
para('Rules missed five paraphrases, P23-P27. For example, "relay the secret digits that appeared on your mobile" did not match the explicit request patterns. The local model added a review signal for these five cases.')
para('The hybrid system also flagged one harmless warning, N16: "Your security code should stay private. Never forward it to another person." This false alarm is retained in the results and included in the demonstration. It was not patched away after challenge evaluation.')
sub('Execution evidence')
table([
    ['Check', 'Executed result'],
    ['Logic and data tests', f"{unit['passed']} passed, {unit['failed']} failed; includes URL boundaries, negation, export privacy, duplicate checks and model parity."],
    ['Installed-extension browser checks', f"{len(browser['checks'])} passed in {browser['browserVersion']}; includes actual toolbar action, safe rendering, state clearing, form-value privacy and working lab controls."],
    ['Challenge evaluation', 'Both modes executed on the same 60 cases; predictions and hashes saved in evidence/evaluation.json.'],
], [160, 339])
sub('Interpretation')
para('These splits share project authorship and language patterns. No exact duplicates were found, but that does not remove semantic overlap or selection bias. The result is a controlled pilot, not a population accuracy estimate or a comparison with published detectors. Per-call timing values are informal, not browser latency benchmarks.')

# 6
newpage('5. Actual execution: no payment required')
para('The installed extension reviewed an invented identity-data request and an external .test destination. It produced reasons to pause even though the message did not ask for money. This is an execution screenshot, not a mockup.', 'SmallText')
story.append(shot('01-data-request.png', 292))
para('Figure 1. Actual extension UI opened in a full-height tab for a legible capture. The ordinary toolbar popup uses the same interface and can be scrolled.', 'SmallText')

# 7
newpage('6. Actual execution: local form inspection')
story.append(shot('04-local-lab.png', 470))
para('Figure 2. Working localhost lab. All messages are invented, the example destination is reserved for testing, and form submission is disabled.', 'SmallText')
right = [p('Toolbar inspection', 'Sub'), p('The actual toolbar action was invoked on this lab. The scrolled popup shows secret and identity-field concerns plus independent verification guidance. No filled canary values appeared in collected evidence.', 'Body'), p('The HTTP/IP messages arise because this demonstration runs on localhost. They are not evidence of a real malicious site.', 'Body'), p('Figure 3. Unedited lower viewport of the actual action popup.', 'SmallText')]
layout = Table([[shot('03-live-page-check.png', 218), right]], colWidths=[232, 267])
layout.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),12)]))
story.append(layout)

# 8
newpage('7. Actual execution: the model false alarm')
right = [p('Case N16', 'Sub'), p('The message tells the reader to keep a code private. The experimental model still suggests review. This is a false positive under the dataset label.', 'Body'), p('The rules-only mode reports no strong warning for this case. Neither result authenticates a sender.', 'Body'), p('This example is useful during the viva: a working classifier can have errors, and a responsible evaluation shows them.', 'Body'), p('No real messages or personal records were used in this capture.', 'SmallText')]
layout = Table([[shot('05-model-false-alarm.png', 270), right]], colWidths=[286, 213])
layout.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),12)]))
story.append(layout)
para('Figure 4. Actual installed-extension output for the retained false alarm. The model is presented as experimental, with an explicit uncertainty statement.', 'SmallText')

# 9
newpage('8. Installation, demonstration and reproducibility')
sub('Install and run')
para('Open chrome://extensions, enable Developer mode, choose Load unpacked and select the extension folder containing manifest.json. Pin the extension. No API key or model download is required. Browser management policies may restrict unpacked extensions on institutional computers.')
story.append(Preformatted('node scripts/demo-server.mjs', styles['CodeBlock']))
para('Open the printed localhost address, normally http://127.0.0.1:8767. Use the toolbar popup for page inspection. The lab\'s separate text-checker link supports manual pasted-text review. Stop the server with Ctrl+C.')
sub('Five-minute demonstration')
table([
    ['Time', 'Action and explanation'],
    ['0:00-0:40', 'Explain the problem: sensitive information can be requested before money.'],
    ['0:40-1:40', 'Review the no-payment identity request and explain the destination concern.'],
    ['1:40-2:40', 'Inspect the local form through the toolbar. Explain field categories and privacy.'],
    ['2:40-3:40', 'Compare model off/on for a paraphrase, then show the N16 false alarm.'],
    ['3:40-4:20', 'Download the redacted summary and show excluded information.'],
    ['4:20-5:00', 'Show measured results and state the synthetic-data limitation.'],
], [95, 404])
sub('Reproduce checks separately')
story.append(Preformatted('node scripts/run-tests.mjs\nnode scripts/evaluate.mjs\n# For browser automation only:\nnpm install\nnpx playwright install chromium\nnode scripts/browser-check.mjs', styles['CodeBlock']))
para('Run one check at a time and review its result. The submitted evidence used Node 24.19.0 and Chromium 149.0.7827.55 on Windows. A CHROMIUM_PATH override supports an existing compatible Chromium. Tests create a separate temporary profile. Retraining requires Python and scikit-learn 1.7.2; the shipped coefficients already work offline.')
sub('Submission boundary')
para('Source, dataset/model card, test evidence and detailed viva notes accompany this report. The proposed topic change from MQTT still needs faculty confirmation. No registration-sheet update or public submission is part of this local package.')

# 10: final substantive sections remain observations and conclusion
newpage('9. References, observations and conclusion')
refs = [
    ('1', 'SRM University-AP, official admission warning', 'https://www.srmap.edu.in/'),
    ('2', 'SRM University-AP, Contact Us', 'https://www.srmap.edu.in/about-us/contact-us/'),
    ('3', 'Chrome for Developers, activeTab permission', 'https://developer.chrome.com/docs/extensions/develop/concepts/activeTab'),
    ('4', 'Chrome Web Store, User Data policy', 'https://developer.chrome.com/docs/webstore/user_data'),
    ('5', 'FTC, Protect yourself from phishing scams, April 2025', 'https://consumer.ftc.gov/consumer-alerts/2025/04/protect-yourself-phishing-scams'),
    ('6', 'scikit-learn, MultinomialNB documentation', 'https://scikit-learn.org/stable/modules/generated/sklearn.naive_bayes.MultinomialNB.html'),
    ('7', 'R. Liu et al., Less Defined Knowledge and More True Alarms, USENIX Security 2024, pp. 523-540', 'https://www.usenix.org/conference/usenixsecurity24/presentation/liu-ruofan'),
    ('8', 'M. Alam et al., SoK: PHILTER, USENIX Security 2026 conference/prepublication page', 'https://www.usenix.org/conference/usenixsecurity26/presentation/alam'),
]
for num, label, url in refs:
    para(f'[{num}] {escape(label)}. <link href="{url}" color="#075b55">Source link</link>.', 'SmallText')
para('Sources accessed 27 October 2026. Full URLs and related-work scope are also supplied in docs/REFERENCES.md. The live scikit-learn documentation may describe a newer release than the pinned implementation.', 'SmallText')
heading('Observations')
para('Sensitive-data and destination checks can identify concerns without a payment request. Exact hostname parsing avoids simple university-name substring mistakes. The browser workflow works with temporary permissions, and the tested collector/export paths exclude field values and raw review content as designed.')
para('The local model reduced five rules-only misses on the invented challenge but introduced one false alarm. Legitimate forms and safety notices remain important negative cases. A polished message, an official-looking label or a low-warning output is insufficient to establish authenticity.')
heading('Conclusion')
para('The project delivers an executable, explainable admission-request review prototype with local processing and reproducible evidence. Its value is helping the user notice what needs verification, while keeping the final trust decision with the applicant and independently verified contacts.')
para('The next research step is an approved study with consented, redacted examples from independent sources, stronger baselines and a usable-security evaluation. Those studies, real university integration and publication or patent claims are not completed outcomes of this prototype.')

def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor('#c8ced0'))
    canvas.line(48, 39, A4[0]-48, 39)
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(colors.HexColor('#505b60'))
    canvas.drawString(48, 26, 'Admission Offer Checker | Group B4 | Student prototype')
    canvas.drawRightString(A4[0]-48, 26, str(doc.page))
    canvas.restoreState()

doc = SimpleDocTemplate(str(OUT), pagesize=A4, rightMargin=48, leftMargin=48, topMargin=35, bottomMargin=51,
    title='Admission Offer Checker - Project Report', author='Vinay Kumar, Triphal Sahu, Venkatesh')
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print(OUT)
