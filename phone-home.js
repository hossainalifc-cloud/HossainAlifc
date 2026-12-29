/* Phone only: app style home screens. Admin → নাম, ছবি ও মেনু → "Phone home style". */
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

export const PHONE_HOMES = ['1', '2', '3', '4', '5', '6', '7', '8'];

export function phoneHome(s, {reviews, cover}) {
  const v = String(s.phone?.home || ''), main = document.getElementById('app-main');
  const on = PHONE_HOMES.includes(v) && s.phone?.tabs !== false;
  document.body.classList.toggle('ph-app', on);
  if (!on || !main) return;
  const n = s.nav, hero = s.extras?.hero || {}, photo = s.brand.logoUrl || 'assets/hossain-ali-profile.webp';
  const title = esc(hero.title || ''), accent = esc(hero.titleAccent || ''), intro = esc(String(hero.lede || '').split('\n')[0]);
  const roles = String(hero.byline || s.brand.tagline || '').split('·').map(x => x.trim()).filter(Boolean);
  const stats = (s.home.stats || []).slice(0, 3);
  const work = s.portfolio.filter(p => p.status === 'published' && cover(p)).sort((a, b) => (b.featured === true) - (a.featured === true));
  const growth = work.filter(p => p.category === 'Channel Growth'), top = [...new Set([...work.slice(0, 2), ...growth, ...work])];
  const services = s.services.filter(x => x.published !== false && !x.parentId);
  const nav = [['work', '/portfolio', s.phone?.workLabel || 'Work'], ['services', '/services', n.services], ['pricing', '/pricing', n.pricing || 'Pricing'], ['reviews', '/testimonials', 'Reviews'], ['about', '/about', 'About'], ['contact', '/contact', n.contact]];
  const vis = s.navVisibility || {};
  const links = nav.filter(([k]) => vis[{work: 'portfolio', reviews: 'testimonials'}[k] || k] !== false && !(k === 'pricing' && s.pricing?.enabled === false));

  const h1 = `<h1>${title} <em>${accent}</em></h1>`;
  const cta = `<div class="pa-cta"><a class="pa-btn" href="/consultation">${esc(n.consultation || 'Free Consultation')}</a><a class="pa-btn line" href="/hire">${esc(n.hire || 'Hire Me')}</a></div>`;
  const statRow = `<div class="pa-stats">${stats.map(x => `<div><b>${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join('')}</div>`;
  const head = (t, href, more = 'See All') => `<div class="pa-head"><h2>${esc(t)}</h2>${href ? `<a href="${href}">${esc(more)}</a>` : ''}</div>`;
  const caseCard = p => `<a class="pa-case" href="/portfolio/${encodeURIComponent(p.id)}"><img src="${esc(cover(p))}" alt="" loading="lazy"><span>${esc(p.title)}</span></a>`;
  const swipe = (count = 6) => head(s.phone?.resultsTitle || 'Top Results', '/portfolio') + `<div class="pa-swipe">${top.slice(0, count).map(caseCard).join('')}</div>`;
  const grid = (cls = '') => `<div class="pa-grid ${cls}">${links.map(([k, href, label]) => `<a href="${href}"><i>${icon(k)}</i><span>${esc(label)}</span></a>`).join('')}</div>`;
  const rows = () => `<div class="pa-rows">${links.map(([k, href, label]) => `<a href="${href}"><i>${icon(k)}</i><span>${esc(label)}</span><b>›</b></a>`).join('')}</div>`;
  const revs = (count = 4) => reviews.length ? head('Client Reviews', '/testimonials') + `<div class="pa-swipe small">${reviews.slice(0, count).map(r => `<a class="pa-rev" href="/testimonials"><u>★★★★★</u><b>${esc(r.project)}</b><span>${esc(r.text)}</span></a>`).join('')}</div>` : '';
  const svcList = head(n.services, '/services') + `<div class="pa-rows">${services.slice(0, 4).map((x, i) => `<a href="/services/${encodeURIComponent(x.id)}"><i class="num">${i + 1}</i><span>${esc(x.name)}</span><b>›</b></a>`).join('')}</div>`;
  const who = `<div class="pa-who"><img src="${esc(photo)}" alt=""><div><b>${esc(s.brand.name)}</b><small>${esc(s.brand.tagline || roles[0] || '')}</small></div></div>`;

  const V = {
    /* 1: the current hero, tidied, then an icon menu */
    1: () => `<div class="pa-glow pa-center"><small class="pa-kicker">${roles.map(esc).join(' · ')}</small>${h1}<p>${intro}</p>${cta}</div>${grid()}${statRow}${swipe()}${revs()}`,
    /* 2: profile */
    2: () => `<div class="pa-profile"><img src="${esc(photo)}" alt="${esc(s.brand.name)}"><h1>${esc(s.brand.name)}</h1><small>${esc(roles[0] || '')}</small><div class="pa-tags">${roles.slice(1).map(r => `<span>${esc(r)}</span>`).join('')}</div></div>${statRow}${cta}${grid()}${swipe()}${revs()}`,
    /* 3: app launcher */
    3: () => `<div class="pa-banner">${who}<h1><em>${accent}</em></h1><a class="pa-btn" href="/consultation">${esc(n.consultation || 'Free Consultation')}</a></div>${grid('icons')}${swipe()}${svcList}`,
    /* 4: cover photo with a sheet */
    4: () => `<div class="pa-cover"><img src="${esc(photo)}" alt="${esc(s.brand.name)}"><div><small>${esc(s.brand.name)} · ${esc(roles[0] || '')}</small>${h1}</div></div><div class="pa-sheet">${cta}${rows()}${statRow}${swipe()}</div>`,
    /* 5: bento tiles */
    5: () => `<div class="pa-bento"><div class="t wide red">${who}${h1}</div>${top[0] ? `<a class="t tall" href="/portfolio"><img src="${esc(cover(top[0]))}" alt=""><b>${esc(s.phone?.workLabel || 'Work')} →</b></a>` : ''}<a class="t" href="/services"><i>${icon('services')}</i><b>${esc(n.services)}</b><small>${services.length} Options</small></a><a class="t" href="/pricing"><i>${icon('pricing')}</i><b>${esc(n.pricing || 'Pricing')}</b><small>Plans</small></a>${stats.slice(0, 2).map(x => `<div class="t num"><b>${esc(x.value)}</b><small>${esc(x.label)}</small></div>`).join('')}<a class="t" href="/testimonials"><i>${icon('reviews')}</i><b>Reviews</b><small>★ 5.0</small></a><a class="t" href="/about"><i>${icon('about')}</i><b>About</b><small>Who I Am</small></a><a class="t wide red" href="/consultation"><b>${esc(n.consultation || 'Free Consultation')} →</b></a></div>`,
    /* 6: feed with stories */
    6: () => `<div class="pa-stories">${links.map(([k, href, label]) => `<a href="${href}"><i>${icon(k)}</i><span>${esc(label)}</span></a>`).join('')}</div><div class="pa-intro">${h1}${cta}</div>${top.slice(0, 5).map(p => `<article class="pa-post">${who}<a href="/portfolio/${encodeURIComponent(p.id)}"><img src="${esc(cover(p))}" alt="" loading="lazy"><h3>${esc(p.title)}</h3></a><div><a href="/portfolio/${encodeURIComponent(p.id)}">View Details</a><a href="/pricing">Get This Result</a></div></article>`).join('')}${revs()}`,
    /* 7: proof first */
    7: () => `<div class="pa-glow"><small class="pa-kicker">${esc(roles[0] || '')}</small>${h1}</div>${top[0] ? `<a class="pa-hero-case" href="/portfolio/${encodeURIComponent(top[0].id)}"><img src="${esc(cover(top[0]))}" alt=""><b>${esc(top[0].title)}</b></a>` : ''}${statRow}${cta}<div class="pa-2">${top.slice(1, 5).map(caseCard).join('')}</div><a class="pa-btn line" href="/portfolio">See All Work →</a>${revs()}${grid()}`,
    /* 8: choose what you need */
    8: () => `<div class="pa-glow">${who}<h1>What Does Your <em>Channel Need?</em></h1></div><div class="pa-need">${[['More Views', 'Video SEO and optimization', '/services#svc-youtube'], ['Channel Growth', 'A clear strategy to grow', '/services#svc-youtube'], ['Video Ideas', 'Niche and topic research', '/pricing'], ['Monetization', 'Get ready for the Partner Program', '/services#svc-youtube'], ['Run Ads', 'Paid advertisement management', '/services#svc-ads'], ['Edit Videos', 'Basic video editing', '/services#svc-editing']].map(([t, d, href]) => `<a href="${href}"><b>${t}</b><small>${d}</small><i>→</i></a>`).join('')}</div>${cta}${swipe()}${revs()}${rows()}`
  };
  main.insertAdjacentHTML('afterbegin', `<div class="ph-only pa pa${v}">${V[v]()}</div>`);
}
