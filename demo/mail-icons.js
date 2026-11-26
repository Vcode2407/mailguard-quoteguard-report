// Local SVG icons keep the mailbox consistent without external assets.
const paths = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  mail: 'M4 5h16v14H4zM4 6l8 6 8-6',
  search: 'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M16 16l5 5',
  close: 'M6 6l12 12M6 18L18 6',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9.5 9a2.5 2.5 0 1 1 4 2c-1.5 1-1.5 1.5-1.5 2M12 17h.01',
  compose: 'M15 5l4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z',
  inbox: 'M4 4h16v16H4zM4 14h5l2 3h2l2-3h5',
  archive: 'M3 3h18v5H3zM5 8v13h14V8M9 12h6',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  check: 'M5 12l4 4L19 6',
  star: 'M12 3l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4L2.8 9.7l6.4-.9z',
  back: 'M20 12H4M10 6l-6 6 6 6',
  previous: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  shield: 'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6',
  reply: 'M9 5l-6 6 6 6M3 11h10c5 0 7 3 7 8',
  download: 'M12 3v12M7 10l5 5 5-5M4 16v5h16v-5'
};
export function icon(name) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');
  svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
  const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[name]||paths.mail);svg.append(path);return svg;
}
export function iconButton(label,name,className='toolbar-action') {
  const button=document.createElement('button');button.type='button';button.className=className+' glyph-button';
  button.setAttribute('aria-label',label);button.title=label;button.append(icon(name));return button;
}
