const examples = {
  identity: { subject: 'Complete your applicant profile', text: 'Please upload your ID image and enter your date of birth through our new applicant form. No payment is required.', form: true },
  credentials: { subject: 'Application account assistance', text: 'Please send your OTP and email password to the admission officer so we can finish your application.', form: false },
  routine: { subject: 'Postgraduate information session', text: 'The postgraduate information session begins at eleven on Wednesday. Read the programme brochure on the university website before joining.', form: false },
  warning: { subject: 'Protect your personal information', text: 'Never share your OTP or password with anyone claiming to represent admissions. Verify unexpected offers through the university contact page.', form: false }
};
function select(name) {
  const item = examples[name];
  document.getElementById('subject').textContent = item.subject;
  document.getElementById('message').textContent = item.text;
  document.getElementById('profile').hidden = !item.form;
  document.querySelector('.link-example').hidden = !item.form;
  document.getElementById('copy-status').textContent = '';
  for (const button of document.querySelectorAll('[data-case]')) button.setAttribute('aria-pressed', String(button.dataset.case === name));
}
for (const button of document.querySelectorAll('[data-case]')) button.addEventListener('click', () => select(button.dataset.case));
document.getElementById('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(document.getElementById('message').textContent); document.getElementById('copy-status').textContent = 'Copied'; }
  catch { document.getElementById('copy-status').textContent = 'Select the message and copy it manually.'; }
});
document.getElementById('profile').addEventListener('submit', event => event.preventDefault());
document.getElementById('misleading-link').addEventListener('click', event => event.preventDefault());
select('identity');
