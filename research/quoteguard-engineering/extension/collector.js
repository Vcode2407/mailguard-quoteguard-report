// This function runs in the chosen page's isolated world. Never read input values.
export function collectPageEvidence() {
  const categories = new Set();
  const fieldLimit = 50;
  const linkLimit = 12;
  const textLimit = 6000;
  const visible = element => {
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
  };
  const controls = [...document.querySelectorAll('input, select, textarea')].filter(visible);
  const forms = new Set();
  for (const field of controls.slice(0, fieldLimit)) {
    const label = [...(field.labels || [])].map(item => item.textContent).join(' ').slice(0, 160);
    const hints = `${field.type} ${field.getAttribute('name') || ''} ${field.getAttribute('autocomplete') || ''} ${label}`.slice(0, 320);
    if (/password|passcode|\botp\b|one.time.code|cvv|upi.?pin/i.test(hints)) categories.add('secret');
    if (/aadhaar|aadhar|passport|date.of.birth|\bdob\b|\bbday\b|identity|\bid (?:photo|image|proof|document)/i.test(hints)) categories.add('identity');
    if (/bank|ifsc|account.number|card.number|cc-number/i.test(hints)) categories.add('financial');
    if (field.form) forms.add(field.form);
  }
  const selection = window.getSelection();
  const selected = selection?.toString() || '';
  const links = [];
  if (selection?.rangeCount && selected.trim()) {
    const range = selection.getRangeAt(0);
    for (const anchor of document.querySelectorAll('a[href]')) {
      if (links.length >= linkLimit) break;
      if (visible(anchor) && range.intersectsNode(anchor)) links.push({ href: anchor.href, text: anchor.textContent.slice(0, 160) });
    }
  }
  const iframeCount = document.querySelectorAll('iframe').length;
  return {
    url: location.href,
    text: selected.slice(0, textLimit),
    fields: [...categories],
    formActions: [...forms].slice(0, linkLimit).map(form => form.action || location.href),
    links,
    iframeCount,
    truncated: controls.length > fieldLimit || selected.length > textLimit || forms.size > linkLimit,
    scope: 'Current top-level page: address, visible field categories and selected text only'
  };
}
