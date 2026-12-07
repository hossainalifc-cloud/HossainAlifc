/* Public Testimonials: rating summary, right-to-left marquee, full-review modal, View All / Show Less.
   Card information order is always: Project / Service title -> Client name -> Review. */
import {computeRatingStats} from './testimonials-core.js?v=20261215';

const esc = (v = '') => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const safeImg = (u = '') => { const s = String(u || '').trim(); return /^https?:\/\//i.test(s) || /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(s) || /^(?![a-z][a-z0-9+.-]*:)[^\s]+$/i.test(s) ? s : ''; };

export const TM_DEFAULTS = {
  viewAllLabel: 'View All Reviews', showLessLabel: 'Show Less', noRatingsLabel: 'No Ratings Yet',
  reviewWord: 'Review', reviewsWord: 'Reviews', basedOn: 'Based on', closeLabel: 'Close review',
  speed: 38, showDistribution: true
};
const cfg = site => ({...TM_DEFAULTS, ...(site.testimonialSettings || {})});

export const stars = (rating, cls = '') => Number.isInteger(rating)
  ? `<span class="tm-stars ${cls}" role="img" aria-label="${rating} out of 5 stars">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= rating ? 'on' : ''}">★</i>`).join('')}</span>` : '';

export function ratingSummaryHtml(stats, s = TM_DEFAULTS) {
  if (!stats.count) return `<div class="tm-rating tm-rating-empty"><span>${esc(s.noRatingsLabel)}</span></div>`;
  const word = stats.count === 1 ? s.reviewWord : s.reviewsWord;
  return `<div class="tm-rating" role="group" aria-label="Rated ${esc(stats.display)} out of 5, ${esc(s.basedOn)} ${stats.count} ${esc(word)}"><span class="tm-rating-main"><b class="tm-star" aria-hidden="true">★</b> ${esc(stats.display)}/5</span><span class="tm-sep" aria-hidden="true">|</span><span class="tm-rating-count">${esc(s.basedOn)} ${stats.count} ${esc(word)}</span></div>`;
}
function distributionHtml(stats) {
  const max = Math.max(1, ...Object.values(stats.distribution));
  return `<div class="tm-dist" aria-label="Rating distribution">${[5, 4, 3, 2, 1].map(n => `<div class="tm-dist-row"><span>${n} ★</span><i><b style="width:${(stats.distribution[n] / max) * 100}%"></b></i><em>${stats.distribution[n]}</em></div>`).join('')}</div>`;
}
export const avatar = t => { const u = safeImg(t.avatarUrl); return u ? `<img class="tm-avatar" src="${esc(u)}" alt="" loading="lazy" decoding="async" width="34" height="34">` : ''; };

export const cardHtml = t => `<article class="tm-card${t.isSample ? ' is-sample' : ''}" data-tm="${esc(t.id)}"><h3 class="tm-title"><button type="button" class="tm-open" tabindex="0" aria-haspopup="dialog">${esc(t.project || 'Client project')}</button></h3><p class="tm-client">${esc(t.client)}</p><p class="tm-text">${esc(t.text)}</p>${stars(t.rating, 'tm-stars-card')}</article>`;
const metaLine = t => { const m = [t.source, t.date].filter(Boolean).map(esc).join(' · '); return m ? `<p class="tm-meta">${m}</p>` : ''; };
export const modalBodyHtml = t => `<h3 class="tm-title tm-modal-title" id="tm-modal-title">${esc(t.project || 'Client project')}</h3><p class="tm-client">${avatar(t)}<span>${esc(t.client)}</span></p>${metaLine(t)}<p class="tm-text tm-modal-text">${esc(t.text)}</p>${Number.isInteger(t.rating) ? `<div class="tm-rate-big">${stars(t.rating, 'tm-stars-lg')}<span class="tm-rate-num"><b>${t.rating}.0</b>/5</span></div>` : ''}`;
export const fullHtml = t => `<article class="tm-full${t.isSample ? ' is-sample' : ''}" data-tm="${esc(t.id)}"><h3 class="tm-title">${esc(t.project || 'Client project')}</h3><p class="tm-client">${avatar(t)}<span>${esc(t.client)}</span></p>${metaLine(t)}<p class="tm-text">${esc(t.text)}</p>${stars(t.rating)}</article>`;

let registry = new Map();
let uid = 0;

/* HTML for the heading summary + marquee + button + expandable list. `head` is the section heading markup. */
export function testimonialsBlock(site, list, previewDraft, head, emptyHtml) {
  const o = {includeSamples: previewDraft === true};
  const s = cfg(site), stats = computeRatingStats(list, o), id = 'tm' + (++uid);
  list.forEach(t => registry.set(t.id, t));
  if (!list.length) return `${head(ratingSummaryHtml(stats, s))}${emptyHtml}`;
  const note = previewDraft && list.some(t => t.isSample) ? `<p class="tm-sample-note" role="note">Draft preview only — the cards marked SAMPLE are fictional placeholders. Visitors do not see them and they are not counted in the public rating on the live site.</p>` : '';
  return `${head(ratingSummaryHtml(stats, s))}
  ${note}<div class="tm-wrap" data-tm-root data-speed="${Number(s.speed) || TM_DEFAULTS.speed}">
    <div class="tm-marquee" aria-label="Client testimonials" role="region"><div class="tm-track"><div class="tm-group" data-tm-group>${list.map(cardHtml).join('')}</div></div></div>
    <div class="tm-more"><button type="button" class="btn btn-outline tm-viewall" data-label-more="${esc(s.viewAllLabel)}" data-label-less="${esc(s.showLessLabel)}" aria-expanded="false" aria-controls="${id}-all">${esc(s.viewAllLabel)}</button></div>
    <div class="tm-all" id="${id}-all" inert><div class="tm-all-clip"><div class="tm-all-inner">${s.showDistribution !== false && stats.count ? distributionHtml(stats) : ''}<div class="tm-grid" data-tm-grid>${list.map(fullHtml).join('')}</div><div class="tm-more tm-more-end"><button type="button" class="btn btn-outline tm-showless">${esc(s.showLessLabel)}</button></div></div></div></div>
  </div>`;
}

/* ------------------------------------------------------------------ marquee */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const observers = new Set();
function layoutMarquee(root) {
  const marquee = root.querySelector('.tm-marquee'), track = root.querySelector('.tm-track'), base = root.querySelector('[data-tm-group]');
  if (!marquee || !track || !base) return;
  track.querySelectorAll('[data-clone]').forEach(n => n.remove());
  if (reduced()) { marquee.classList.add('tm-static'); track.style.animation = 'none'; return; }
  marquee.classList.remove('tm-static'); track.style.animation = '';
  const gw = base.getBoundingClientRect().width, vw = marquee.getBoundingClientRect().width;
  if (!gw || !vw) return;
  const k = Math.max(1, Math.ceil(vw / gw));             /* copies of the group so one "half" always fills the row */
  const mk = () => { const c = base.cloneNode(true); c.setAttribute('data-clone', ''); c.removeAttribute('data-tm-group'); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('button').forEach(b => b.tabIndex = -1); return c; };
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 2 * k - 1; i++) frag.append(mk());
  track.append(frag);
  const speed = Math.min(120, Math.max(10, Number(root.dataset.speed) || TM_DEFAULTS.speed));  /* pixels per second */
  track.style.setProperty('--tm-dur', (gw * k / speed).toFixed(1) + 's');
}
export function mountTestimonials(scope = document) {
  scope.querySelectorAll('[data-tm-root]').forEach(root => {
    if (root.dataset.mounted) return; root.dataset.mounted = '1';
    layoutMarquee(root);
    let raf = 0, lastW = root.querySelector('.tm-marquee').getBoundingClientRect().width;
    const ro = new ResizeObserver(() => { const w = root.querySelector('.tm-marquee')?.getBoundingClientRect().width; if (!w || Math.abs(w - lastW) < 2) return; lastW = w; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => layoutMarquee(root)); });
    ro.observe(root); observers.add(ro);
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(([e]) => root.classList.toggle('tm-offscreen', !e.isIntersecting), {rootMargin: '80px'}); io.observe(root); observers.add(io); }
  });
}
export function unmountTestimonials() { observers.forEach(o => o.disconnect()); observers.clear(); closeModal(true); registry = new Map(); }

/* ------------------------------------------------------------ View all / less */
function toggleAll(root, open) {
  const panel = root.querySelector('.tm-all'), btn = root.querySelector('.tm-viewall');
  open = open ?? btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', String(open));
  btn.textContent = open ? btn.dataset.labelLess : btn.dataset.labelMore;
  panel.classList.toggle('open', open);
  if (open) panel.removeAttribute('inert'); else panel.setAttribute('inert', '');
  root.classList.toggle('tm-expanded', open);
  if (open) setTimeout(() => panel.scrollIntoView({behavior: reduced() ? 'auto' : 'smooth', block: 'nearest'}), 120);
  else { const sec = root.closest('section') || root; sec.scrollIntoView({behavior: reduced() ? 'auto' : 'smooth', block: 'start'}); btn.focus({preventScroll: true}); }
}

/* -------------------------------------------------------------------- modal */
let modal = null, lastFocus = null, closeTimer = 0;
function ensureModal() {
  if (modal) return modal;
  modal = document.createElement('div'); modal.className = 'tm-modal'; modal.hidden = true;
  modal.innerHTML = `<div class="tm-backdrop" data-tm-close></div><div class="tm-panel" role="dialog" aria-modal="true" aria-labelledby="tm-modal-title" tabindex="-1"><button type="button" class="tm-close" data-tm-close aria-label="Close review">×</button><div class="tm-modal-body"></div></div>`;
  document.body.append(modal);
  modal.addEventListener('click', e => { if (e.target.closest('[data-tm-close]')) closeModal(); });
  return modal;
}
export function openModal(id, trigger) {
  const t = registry.get(id); if (!t) return;
  const m = ensureModal(), panel = m.querySelector('.tm-panel');
  clearTimeout(closeTimer);
  m.querySelector('.tm-close').setAttribute('aria-label', 'Close review');
  m.querySelector('.tm-modal-body').innerHTML = modalBodyHtml(t);
  lastFocus = trigger || document.activeElement;
  m.hidden = false; document.documentElement.classList.add('tm-lock');
  document.querySelectorAll('[data-tm-root]').forEach(r => r.classList.add('tm-paused'));
  requestAnimationFrame(() => { m.classList.add('open'); panel.focus({preventScroll: true}); });
  document.addEventListener('keydown', onKey, true);
}
export function closeModal(immediate = false) {
  if (!modal || modal.hidden) return;
  document.removeEventListener('keydown', onKey, true);
  modal.classList.remove('open');
  document.documentElement.classList.remove('tm-lock');
  document.querySelectorAll('[data-tm-root]').forEach(r => r.classList.remove('tm-paused'));
  const done = () => { modal.hidden = true; if (lastFocus?.isConnected) lastFocus.focus({preventScroll: true}); lastFocus = null; };
  if (immediate || reduced()) done(); else closeTimer = setTimeout(done, 240);
}
function onKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
  if (e.key !== 'Tab') return;
  const f = [...modal.querySelectorAll('button,[href],[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
  const panel = modal.querySelector('.tm-panel');
  if (!f.length) { e.preventDefault(); panel.focus(); return; }
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* One delegated listener for the whole page (works across SPA re-renders). */
document.addEventListener('click', e => {
  const root = e.target.closest('[data-tm-root]');
  if (root && (e.target.closest('.tm-viewall') || e.target.closest('.tm-showless'))) { toggleAll(root, e.target.closest('.tm-showless') ? false : undefined); return; }
  const card = e.target.closest('.tm-card');
  if (card && card.dataset.tm) openModal(card.dataset.tm, card.querySelector('.tm-open') || card);
});
addEventListener('popstate', () => closeModal(true));
