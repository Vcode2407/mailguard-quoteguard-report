// Presentation only: progress follows actual work, never a simulated percentage.
export const paintReview = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

export function createReviewMotion(host) {
  host.classList.add('review-motion');
  host.setAttribute('role', 'status');
  host.setAttribute('aria-live', 'polite');
  const visual = document.createElement('span');
  visual.className = 'review-orbit';
  visual.setAttribute('aria-hidden', 'true');
  const mark = document.createElement('span'); mark.className = 'review-mark'; visual.append(mark);
  const copy = document.createElement('div'); copy.className = 'review-copy';
  const title = document.createElement('strong');
  const detail = document.createElement('span');
  copy.append(title, detail);
  const track = document.createElement('span'); track.className = 'review-track'; track.setAttribute('aria-hidden', 'true');
  host.replaceChildren(visual, copy, track);
  return {
    start(text = 'Reading the message', hint = 'Only the open message is inspected.') {
      host.hidden = false; host.dataset.phase = 'working'; title.textContent = text; detail.textContent = hint;
    },
    analyze() { title.textContent = 'Analyzing locally'; detail.textContent = 'Checking the captured evidence on this computer.'; },
    finish() { host.dataset.phase = 'complete'; title.textContent = 'Review ready'; detail.textContent = 'Read the verdict and supporting evidence below.'; },
    stop() { host.dataset.phase = 'stopped'; title.textContent = 'Review stopped'; detail.textContent = 'No new verdict. See the error message and try again.'; },
    reset() { host.hidden = true; host.dataset.phase = 'idle'; }
  };
}

export function installClickFeedback(root = document) {
  root.addEventListener('click', event => {
    const button = event.target.closest?.('button');
    if (!button || button.disabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Overlay has no text and cannot alter button labels or capture clicks.
    button.querySelector('.click-wave')?.remove();
    const wave = document.createElement('span'); wave.className = 'click-wave'; wave.setAttribute('aria-hidden', 'true');
    button.append(wave); wave.addEventListener('animationend', () => wave.remove(), {once:true});
    setTimeout(() => wave.remove(), 600);
  });
}
