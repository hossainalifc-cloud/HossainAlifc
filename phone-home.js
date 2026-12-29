/* Phone only: the app style home screen. Admin → নাম, ছবি ও মেনু → "Phone home style". */
const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[m]));
const P = {
  work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',
  services: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  pricing: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.6 2.5 2 2.500.8 2.500 2-1.100 2-2.500 2c-1.100 0-2.100-.6-2.500-1.500M12 6.500v11"/>',
  reviews: '<path d="m12 4 2.400 5 5.400.700-4 3.700 1.100 5.400L12 16.100l-4.900 2.700 1.100-5.400-4-3.700 5.400-.700z"/>',
  about: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c.8-4 3.600-5.500 7-5.500s6.200 1.500 7 5.500"/>',
  contact: '<path d="M4 5h16v11H9l-5 4z"/>',
  book: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  hire: '<path d="M5 12h14M13 6l6 6-6 6"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;

export function phoneHome(s, {reviews, cover, video, testimonials, tools}) {
  const main = document.getElementById('app-main');
  const on = s.phone?.home !== 'classic' && s.phone?.tabs !== false;
  document.body.classList.toggle('ph-app', on);
  if (!on || !main) return;
  const n = s.nav, cfg = s.phone || {}, hero = s.extras?.hero || {};
  const roles = String(hero.byline || s.brand.tagline || '').split('·').map(x => x.trim()).filter(Boolean);
  const stats = (s.home.stats || []).slice(0, 3);
  const work = s.portfolio.filter(p => p.status === 'published' && cover(p)).sort((a, b) => (b.featured === true) - (a.featured === true));
  const growth = work.filter(p => p.category === 'Channel Growth'), top = [...new Set([...work.slice(0, 2), ...growth, ...work])];
  const count = String(cfg.resultsCount) === '4' ? 4 : 6;
  const vis = s.navVisibility || {};
  const links = [['work', '/portfolio', cfg.workLabel || 'Work'], ['services', '/services', n.services], ['pricing', '/pricing', n.pricing || 'Pricing'], ['reviews', '/testimonials', 'Reviews'], ['about', '/about', 'About'], ['contact', '/contact', n.contact]]
    .filter(([k]) => vis[{work: 'portfolio', reviews: 'testimonials'}[k] || k] !== false && !(k === 'pricing' && s.pricing?.enabled === false));
  const head = (t, href) => `<div class="pa-head"><h2>${esc(t)}</h2>${href ? `<a href="${href}">See All</a>` : ''}</div>`;

  const parts = [
    `<div class="pa-glow pa-center"><small class="pa-kicker">${roles.map(esc).join(' · ')}</small><h1>${esc(hero.title || '')} <em>${esc(hero.titleAccent || '')}</em></h1><p>${esc(String(hero.lede || '').split('\n')[0])}</p><div class="pa-cta"><a class="pa-btn" href="/consultation">${esc(n.consultation || 'Free Consultation')}</a><a class="pa-btn line" href="/hire">${esc(n.hire || 'Hire Me')}</a></div></div>`,
    `<div class="pa-grid">${links.map(([k, href, label]) => `<a href="${href}"><i>${icon(k)}</i><span>${esc(label)}</span></a>`).join('')}</div>`,
    `<div class="pa-stats">${stats.map(x => `<div><b>${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join('')}</div>`,
    video ? `<div class="pa-video"><div class="pa-mark"><i>▶</i>${esc(cfg.videoLabel || 'Video Review')}</div>${video}</div>` : '',
    top.length ? head(cfg.resultsTitle || 'Top Results', '/portfolio') + `<div class="pa-results n${count}">${top.slice(0, count).map(p => `<a href="/portfolio/${encodeURIComponent(p.id)}" aria-label="${esc(p.title)}"><img src="${esc(cover(p))}" alt="" loading="lazy"><span>${esc(p.title)}</span></a>`).join('')}</div>` : '',
    reviews.length ? `<div class="pa-reviews">${testimonials(() => head('Client Reviews', '/testimonials'))}</div>` : ''
  ];
  main.insertAdjacentHTML('afterbegin', `<div class="ph-only pa">${parts.join('')}</div>`);
  const pa = main.querySelector('.pa');
  pa.querySelector('.hero-video-thumb img')?.addEventListener('error', e => e.target.remove());
  /* free audit: the same card and form as on computers, edited from the same admin page */
  const audit = document.querySelector('#fx-audit .audit-card');
  if (audit) { const copy = audit.cloneNode(true); copy.querySelectorAll('[id]:not(form)').forEach(el => el.removeAttribute('id')); copy.querySelector('form')?.removeAttribute('id'); copy.querySelector('form')?.classList.add('audit-form'); const box = document.createElement('div'); box.className = 'pa-audit'; box.append(copy); pa.append(box); }
  if (tools) pa.insertAdjacentHTML('beforeend', `<div class="pa-tools">${tools.replace('id="fx-tools"', '')}</div>`);
}
