/* Phones only: chosen home-page sections show just their heading; tap to open. Nothing is removed.
   Which sections fold is set in Admin -> Phone Layout. */
export const FOLD_SECTIONS = {why: 'home-why', process: 'home-process', tips: 'fx-tips', faq: 'home-faq', services: 'home-services', credentials: 'home-credentials'};
export const FOLD_DEFAULTS = {why: true, process: true, tips: true, faq: true, services: false, credentials: false};

export function applyPhoneFold(chosen = {}) {
  const want = {...FOLD_DEFAULTS, ...chosen};
  for (const [key, id] of Object.entries(FOLD_SECTIONS)) {
    const sec = document.getElementById(id), head = sec?.querySelector('.section-head, .fx-head');
    if (!sec || !head) continue;
    sec.classList.toggle('ph-fold', !!want[key]);
    if (!want[key] || head.dataset.fold) continue;
    head.dataset.fold = '1';
    head.tabIndex = 0;
    head.setAttribute('aria-expanded', 'false');
  }
}
const phone = () => matchMedia('(max-width: 600px)').matches;
function toggle(e) {
  const head = e.target.closest?.('.ph-fold [data-fold]');
  if (!head || !phone()) return;
  if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  head.setAttribute('aria-expanded', String(head.closest('.ph-fold').classList.toggle('ph-open')));
}
document.addEventListener('click', toggle);
document.addEventListener('keydown', toggle);
