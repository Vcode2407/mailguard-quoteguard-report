export const SOURCES = Object.freeze({
  checked: '2026-10-27',
  institution: 'SRM University-AP',
  domain: 'srmap.edu.in',
  website: 'https://www.srmap.edu.in/',
  contact: 'https://www.srmap.edu.in/about-us/contact-us/',
  notice: 'SRM AP publicly warns about fraudulent admission calls. Verify any offer using independently obtained university contact details.',
  limitation: 'This source list is a dated reference. Legitimate third-party providers may not appear in it.'
});

export function isUniversityHost(host) {
  const normalized = String(host).toLowerCase().replace(/\.$/, '');
  return normalized === SOURCES.domain || normalized.endsWith(`.${SOURCES.domain}`);
}

export function sourceAgeDays(now = new Date()) {
  return Math.max(0, Math.floor((now.getTime() - Date.parse(`${SOURCES.checked}T00:00:00Z`)) / 86400000));
}
