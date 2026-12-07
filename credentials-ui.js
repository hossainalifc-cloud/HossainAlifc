/* Public "Certifications & Experience" section (v3.0).
   One row of three tabs  ->  Certifications | Employment History | Other Professional Experience.
   Under the tabs, the cards of the chosen tab move automatically right-to-left (same motion as the
   testimonials), pause on hover, and open a full pop-up on click. A certificate title with a link
   goes straight to that certificate. All text comes from site.credentials (editable in the admin). */

const esc = (v = '') => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const clean = v => String(v ?? '').trim();
export const safeHref = (u = '') => { const s = clean(u); return /^https?:\/\//i.test(s) ? s : ''; };

export const CRED_KEYS = ['certifications', 'employment', 'other'];
export const CRED_DEFAULT_LABELS = {certifications: 'Certifications', employment: 'Employment History', other: 'Other Professional Experience'};
export const CRED_DEFAULTS = {speed: 34, readMoreLabel: 'Read more', viewCertificateLabel: 'View certificate', viewAllLabel: 'View all', viewAllBackLabel: 'Back to all'};
/* "View all" button under each tab: the owner can switch each one on or off in Admin */
export const CRED_VIEWALL_DEFAULTS = {certifications: true, employment: true, other: true};

/* Inline icons (currentColor, so they follow the theme) */
const ICON = {
  certifications: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 14.2 7 22l5-3 5 3-1.5-7.8"/><path d="m9.5 9 1.8 1.8L14.5 7.5"/></svg>',
  employment: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 13h18"/></svg>',
  other: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 4.5-9 4.5-9-4.5z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/></svg>'
};
const ARROW = '<span aria-hidden="true">↗</span>';
/* last word + arrow are glued together so the arrow can never wrap onto a line of its own */
const withArrow = t => { const w = clean(t).split(/\s+/), last = w.pop(); return `${w.length ? esc(w.join(' ')) + ' ' : ''}<span class="cr-nw">${esc(last)}<span class="cr-arr" aria-hidden="true">↗</span></span>`; };

/* Settings with defaults filled in. */
export const credCfg = site => {
  const c = site?.credentials || {};
  return {...CRED_DEFAULTS, ...c, tabLabels: {...CRED_DEFAULT_LABELS, ...(c.tabLabels || {})}, viewAll: {...CRED_VIEWALL_DEFAULTS, ...(c.viewAll || {})}};
};
/* Items of one tab that visitors may see. */
export const credItems = (site, key) => (Array.isArray(site?.credentials?.[key]) ? site.credentials[key] : [])
  .filter(x => x && x.enabled !== false && clean(x.title));
export const credVisible = site => site?.credentials?.enabled !== false && CRED_KEYS.some(k => credItems(site, k).length);

/* ------------------------------------------------------------------ cards */
const chip = (label, value) => clean(value) ? `<span class="cr-chip"><b>${esc(label)}</b> ${esc(value)}</span>` : '';

export function cardHtml(key, item, cfg = credCfg(), n = 0) {
  const id = esc(`${key}:${item.id}`), link = safeHref(item.link), more = esc(cfg.readMoreLabel);
  const open = `<button type="button" class="cr-more">${more} <span aria-hidden="true">→</span></button>`;
  if (key === 'certifications') {
    const title = link
      ? `<a class="cr-title-link" href="${esc(link)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(item.title)} — ${esc(cfg.viewCertificateLabel)} (opens in a new tab)">${withArrow(item.title)}</a>`
      : esc(item.title);
    return `<article class="cr-card cr-cert" data-cr="${id}" style="--n:${n}">
      <div class="cr-top"><span class="cr-ico">${ICON.certifications}</span>${clean(item.provider) ? `<span class="cr-prov">${esc(item.provider)}</span>` : ''}</div>
      <h3 class="cr-title">${title}</h3>
      <div class="cr-chips">${chip('Issued', item.issued)}${chip('Expires', item.expires)}${clean(item.verifiedBy) ? `<span class="cr-chip cr-ok">✓ ${esc(item.verifiedBy)}</span>` : ''}</div>
      <p class="cr-text">${esc(item.description)}</p>
      <div class="cr-actions">${open}${link ? `<a class="cr-cert-link" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(cfg.viewCertificateLabel)} ${ARROW}</a>` : ''}</div>
    </article>`;
  }
  return `<article class="cr-card cr-job" data-cr="${id}" style="--n:${n}">
    <div class="cr-top"><span class="cr-ico">${ICON[key] || ICON.other}</span>${clean(item.period) ? `<span class="cr-period">${esc(item.period)}</span>` : ''}</div>
    <h3 class="cr-title">${esc(item.title)}</h3>
    ${clean(item.company) ? `<p class="cr-company">${esc(item.company)}</p>` : ''}
    <p class="cr-text">${esc(item.description)}</p>
    <div class="cr-actions">${open}</div>
  </article>`;
}

export function modalBodyHtml(key, item, cfg = credCfg()) {
  const link = safeHref(item.link);
  const para = t => clean(t).split(/\n\s*\n/).map(p => `<p class="cr-m-text">${esc(p)}</p>`).join('');
  if (key === 'certifications') {
    const facts = [['Issued', item.issued], ['Expires', item.expires], ['Credential ID', item.credentialId], ['Verification', item.verifiedBy]].filter(f => clean(f[1]));
    return `<div class="cr-m-top"><span class="cr-ico cr-ico-lg">${ICON.certifications}</span>${clean(item.provider) ? `<span class="cr-prov">${esc(item.provider)}</span>` : ''}</div>
      <h3 class="cr-m-title" id="cr-modal-title">${esc(item.title)}</h3>
      ${facts.length ? `<dl class="cr-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd${k === 'Credential ID' ? ' class="cr-mono"' : ''}>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${para(item.description)}
      ${link ? `<a class="btn btn-blue cr-m-btn" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(cfg.viewCertificateLabel)} ${ARROW}</a>` : ''}`;
  }
  return `<div class="cr-m-top"><span class="cr-ico cr-ico-lg">${ICON[key] || ICON.other}</span>${clean(item.period) ? `<span class="cr-period">${esc(item.period)}</span>` : ''}</div>
    <h3 class="cr-m-title" id="cr-modal-title">${esc(item.title)}</h3>
    ${clean(item.company) ? `<p class="cr-company cr-m-company">${esc(item.company)}</p>` : ''}
    ${para(item.description)}`;
}

/* ------------------------------------------------------------------ section markup */
const viewAllOn = (cfg, k) => cfg.viewAll?.[k] !== false;
const viewAllBtn = (site, k, cfg) => viewAllOn(cfg, k) && credItems(site, k).length
  ? `<div class="cr-viewall-row"><button type="button" class="cr-viewall" data-cr-all="${k}">${esc(cfg.viewAllLabel)} <em>${credItems(site, k).length}</em> <span aria-hidden="true">→</span></button></div>` : '';
let registry = new Map(), lists = new Map();
let uid = 0;

export function credentialsBlock(site) {
  if (!credVisible(site)) return '';
  const cfg = credCfg(site), id = 'cr' + (++uid);
  const tabs = CRED_KEYS.filter(k => credItems(site, k).length);
  tabs.forEach(k => { lists.set(k, {items: credItems(site, k), cfg}); credItems(site, k).forEach(it => registry.set(`${k}:${it.id}`, {key: k, item: it, cfg})); });
  const head = `<div class="section-head cr-head">${clean(cfg.eyebrow) ? `<span class="eyebrow">${esc(cfg.eyebrow)}</span>` : ''}<h2>${esc(cfg.title)}</h2>${clean(cfg.intro) ? `<p>${esc(cfg.intro)}</p>` : ''}</div>`;
  const tabBar = `<div class="cr-tabs" role="tablist" aria-label="${esc(cfg.title)}"><span class="cr-ind" aria-hidden="true"></span>${tabs.map((k, i) => `<button type="button" role="tab" class="cr-tab${i ? '' : ' on'}" id="${id}-tab-${k}" data-tab="${k}" aria-selected="${i ? 'false' : 'true'}" aria-controls="${id}-panel-${k}" tabindex="${i ? '-1' : '0'}"><span class="cr-tab-ico">${ICON[k]}</span><span class="cr-tab-label">${esc(cfg.tabLabels[k])}</span><em>${credItems(site, k).length}</em></button>`).join('')}</div>`;
  const panels = tabs.map((k, i) => {
    const cards = credItems(site, k).map((it, n) => cardHtml(k, it, cfg, n)).join('');
    return `<div class="cr-panel" role="tabpanel" id="${id}-panel-${k}" data-panel="${k}" aria-labelledby="${id}-tab-${k}"${i ? ' hidden' : ''}><div class="cr-marquee" role="region" aria-label="${esc(cfg.tabLabels[k])}"><div class="cr-track"><div class="cr-group" data-cr-group>${cards}</div></div></div>${viewAllBtn(site, k, cfg)}</div>`;
  }).join('');
  return `<section class="section section-soft cr-section" id="home-credentials"><div class="container">${head}<div class="cr-wrap" data-cr-root data-speed="${Number(cfg.speed) || CRED_DEFAULTS.speed}">${tabBar}<div class="cr-panels">${panels}</div></div></div></section>`;
}

/* ------------------------------------------------------------------ behaviour */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const observers = new Set();

function layoutMarquee(panel, root) {
  const marquee = panel.querySelector('.cr-marquee'), track = panel.querySelector('.cr-track'), base = panel.querySelector('[data-cr-group]');
  if (!marquee || !track || !base) return;
  track.querySelectorAll('[data-clone]').forEach(n => n.remove());
  marquee.classList.remove('cr-fit', 'cr-static');
  track.style.animation = ''; track.style.removeProperty('--cr-dur');
  const gw = base.getBoundingClientRect().width, vw = marquee.getBoundingClientRect().width;
  if (!gw || !vw) return;
  const gap = parseFloat(getComputedStyle(base.firstElementChild || base).marginRight) || 0;
  if (gw - gap <= vw - 8) { marquee.classList.add('cr-fit'); track.style.animation = 'none'; return; }   /* few cards: show them still, centred */
  if (reduced()) { marquee.classList.add('cr-static'); track.style.animation = 'none'; return; }
  const k = Math.max(1, Math.ceil(vw / gw));
  const mk = () => { const c = base.cloneNode(true); c.setAttribute('data-clone', ''); c.removeAttribute('data-cr-group'); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('a,button').forEach(b => b.tabIndex = -1); return c; };
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 2 * k - 1; i++) frag.append(mk());
  track.append(frag);
  const speed = Math.min(120, Math.max(10, Number(root.dataset.speed) || CRED_DEFAULTS.speed));   /* px per second */
  track.style.setProperty('--cr-dur', (gw * k / speed).toFixed(1) + 's');
}

export function mountCredentials(scope = document) {
  scope.querySelectorAll('[data-cr-root]').forEach(root => {
    if (root.dataset.mounted) return; root.dataset.mounted = '1';
    const tabs = [...root.querySelectorAll('.cr-tab')], ind = root.querySelector('.cr-ind');
    const panelOf = k => root.querySelector(`.cr-panel[data-panel="${k}"]`);
    const place = () => {
      const on = root.querySelector('.cr-tab.on'); if (!on || !ind) return;
      ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    const activate = (key, focus = false, first = false) => {
      tabs.forEach(t => { const on = t.dataset.tab === key; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus({preventScroll: true}); });
      root.querySelectorAll('.cr-panel').forEach(p => {
        const on = p.dataset.panel === key; p.hidden = !on; p.classList.remove('cr-enter');
        if (on) { layoutMarquee(p, root); if (!first && !reduced()) { void p.offsetWidth; p.classList.add('cr-enter'); } }
      });
      root.dataset.active = key; place();
    };
    tabs.forEach(t => t.addEventListener('click', () => { if (t.dataset.tab !== root.dataset.active) activate(t.dataset.tab); }));
    root.querySelector('.cr-tabs')?.addEventListener('keydown', e => {
      const i = tabs.findIndex(t => t.classList.contains('on')); let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length; else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tabs.length - 1;
      if (j >= 0) { e.preventDefault(); activate(tabs[j].dataset.tab, true); }
    });
    activate(tabs[0]?.dataset.tab, false, true);
    requestAnimationFrame(place); if (document.fonts?.ready) document.fonts.ready.then(() => { place(); const p = panelOf(root.dataset.active); if (p) layoutMarquee(p, root); });
    let raf = 0, lastW = root.getBoundingClientRect().width;
    const ro = new ResizeObserver(() => { const w = root.getBoundingClientRect().width; if (!w || Math.abs(w - lastW) < 2) return; lastW = w; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const p = panelOf(root.dataset.active); if (p) layoutMarquee(p, root); place(); }); });
    ro.observe(root); observers.add(ro);
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(([e]) => root.classList.toggle('cr-offscreen', !e.isIntersecting), {rootMargin: '80px'}); io.observe(root); observers.add(io); }
  });
}
export function unmountCredentials() { observers.forEach(o => o.disconnect()); observers.clear(); closeModal(true); registry = new Map(); lists = new Map(); }

/* ------------------------------------------------------------------ pop-up */
let modal = null, lastFocus = null, closeTimer = 0;
function ensureModal() {
  if (modal) return modal;
  modal = document.createElement('div'); modal.className = 'cr-modal'; modal.hidden = true;
  modal.innerHTML = '<div class="cr-backdrop" data-cr-close></div><div class="cr-panelbox" role="dialog" aria-modal="true" aria-labelledby="cr-modal-title" tabindex="-1"><button type="button" class="cr-close" data-cr-close aria-label="Close">×</button><div class="cr-modal-body"></div></div>';
  document.body.append(modal);
  modal.addEventListener('click', e => { if (e.target.closest('[data-cr-close]')) closeModal(); });
  return modal;
}
function showModal(html, trigger, wide = false) {
  const m = ensureModal(), box = m.querySelector('.cr-panelbox');
  clearTimeout(closeTimer);
  m.querySelector('.cr-modal-body').innerHTML = html;
  m.classList.toggle('cr-all', wide);
  if (m.hidden) {
    lastFocus = trigger || document.activeElement;
    m.hidden = false; document.documentElement.classList.add('cr-lock');
    document.querySelectorAll('[data-cr-root]').forEach(x => x.classList.add('cr-paused'));
    requestAnimationFrame(() => { m.classList.add('open'); box.focus({preventScroll: true}); });
    document.addEventListener('keydown', onKey, true);
  } else { box.scrollTop = 0; m.querySelector('.cr-modal-body').scrollTop = 0; box.focus({preventScroll: true}); }
}
export function openModal(ref, trigger, fromAll = '') {
  const r = registry.get(ref); if (!r) return;
  const back = fromAll ? `<button type="button" class="cr-back" data-cr-back="${esc(fromAll)}">← ${esc(r.cfg.viewAllBackLabel)}</button>` : '';
  showModal(back + modalBodyHtml(r.key, r.item, r.cfg), trigger, false);
}
/* "View all": every item of one tab as a grid in a large pop-up */
export function openAll(key, trigger) {
  const l = lists.get(key); if (!l) return;
  const cfg = l.cfg, cards = l.items.map((it, n) => cardHtml(key, it, cfg, n)).join('');
  showModal(`<div class="cr-all-head"><h3 class="cr-m-title" id="cr-modal-title">${esc(cfg.tabLabels[key])} <em>${l.items.length}</em></h3></div><div class="cr-all-grid" data-cr-all-grid="${esc(key)}">${cards}</div>`, trigger, true);
}
export function closeModal(immediate = false) {
  if (!modal || modal.hidden) return;
  document.removeEventListener('keydown', onKey, true);
  modal.classList.remove('open'); document.documentElement.classList.remove('cr-lock');
  document.querySelectorAll('[data-cr-root]').forEach(x => x.classList.remove('cr-paused'));
  const done = () => { modal.hidden = true; if (lastFocus?.isConnected) lastFocus.focus({preventScroll: true}); lastFocus = null; };
  if (immediate || reduced()) done(); else closeTimer = setTimeout(done, 240);
}
function onKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
  if (e.key !== 'Tab') return;
  const f = [...modal.querySelectorAll('button,[href]')].filter(x => !x.disabled && x.offsetParent !== null), box = modal.querySelector('.cr-panelbox');
  if (!f.length) { e.preventDefault(); box.focus(); return; }
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* One delegated listener for the whole page. A link inside a card (certificate title / View certificate)
   is left alone so it opens the certificate; anywhere else on the card opens the pop-up. */
document.addEventListener('click', e => {
  const all = e.target.closest('[data-cr-all]');
  if (all) { openAll(all.dataset.crAll, all); return; }
  const back = e.target.closest('[data-cr-back]');
  if (back) { openAll(back.dataset.crBack, back); return; }
  if (e.target.closest('a')) return;
  const card = e.target.closest('.cr-card');
  if (!card?.dataset.cr) return;
  const grid = card.closest('[data-cr-all-grid]');
  openModal(card.dataset.cr, card.querySelector('.cr-more') || card, grid ? grid.dataset.crAllGrid : '');
});
addEventListener('popstate', () => closeModal(true));
