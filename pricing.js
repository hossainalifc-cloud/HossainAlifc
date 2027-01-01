/* Pricing section (home page and Services page). Content: site.offers and site.pricing, edited in Admin -> Pricing & Offers. No imports. */
export const DEFAULT_PRICING = {
  version: 2,
  enabled: true,
  eyebrow: '',
  title: 'Pricing Plan',
  intro: 'One-time payment in US dollars. No subscription.',
  /* "videos=price per video" for custom and single-video orders; 10 videos = $350, the same as the bundle */
  tiers: ['2=38', '5=36', '10=35'],
  /* Content Strategy has its own tab and its own quantity discount */
  tabYoutube: 'YouTube SEO',
  tabStrategy: 'Content Strategy',
  tabThird: '',
  strategyTiers: ['2=38', '5=36', '6=35'],
  steps: ['You send your channel or video link', 'I research keywords, competitors and your current setup', 'I do the optimization and share it with you', 'You get a short report with next steps'],
  /* equal, shorter plan cards; whatever does not fit opens with "See Details" */
  shortCards: true,
  channelLabel: 'Channel edit + videos: add channel optimization',
  channelPrice: '$120',
  disclaimer: 'View and subscriber numbers are targets, not guarantees. Results depend on your content, niche and audience. Organic methods only.'
};
/* Channel monetization calculator. One price for the whole journey; the visitor pays for the part still missing.
   YouTube raises the watch-hour requirement for new applications on newDate, and the calculator follows it by itself. */
export const DEFAULT_MONO = {enabled: true, title: 'Monetization Price Calculator', intro: 'Enter what your channel has now and see your price.',
  tab: 'Monetization', priceSubs: 300, priceHours: 500, minPrice: 120, subs: 1000, hours: 4000,
  points: 'Channel Audit And Growth Plan\nYouTube SEO And Content Strategy\nOrganic Promotion\nProgress Report\nApplication Check And Support', newHours: 8000, newDate: '2027-02-01',
  note: 'Organic growth work only. No bought views, watch hours or subscribers. Results cannot be guaranteed, and YouTube decides approval.'};
export const monoHours = (m, now = new Date()) => Number(m.newHours) > 0 && m.newDate && now >= new Date(m.newDate + 'T00:00:00') ? Number(m.newHours) : Number(m.hours);
export function monoQuote(m, haveSubs, haveHours, packagePrice = 0, now) {
  const reqS = Number(m.subs) || 1000, reqH = monoHours(m, now) || 4000, pS = Number(m.priceSubs) || 0, pH = Number(m.priceHours) || 0;
  const got = (v, req) => Math.min(req, Math.max(0, Math.floor(Number(v) || 0)));
  const subs = got(haveSubs, reqS), hours = got(haveHours, reqH), needSubs = reqS - subs, needHours = reqH - hours;
  /* each part is charged for the share still missing; rounded to $5, never under the minimum */
  const costSubs = pS * needSubs / reqS, costHours = pH * needHours / reqH;
  const regular = Math.min(pS + pH, Math.max(Number(m.minPrice) || 0, Math.round((costSubs + costHours) / 5) * 5));
  /* nobody pays more than the full package costs */
  const price = packagePrice > 0 ? Math.min(regular, packagePrice) : regular;
  const doneSubs = Math.floor(subs / reqS * 100), doneHours = Math.floor(hours / reqH * 100);
  const done = pS + pH ? Math.floor((pS * subs / reqS + pH * hours / reqH) / (pS + pH) * 100) : 0;
  return {reqS, reqH, needSubs, needHours, doneSubs, doneHours, done, costSubs: Math.round(costSubs), costHours: Math.round(costHours), regular, price};
}
const num = n => n.toLocaleString('en-US');
const stage = done => done >= 100 ? 'Requirement Met' : done >= 60 ? 'Almost There' : done >= 25 ? 'Building Up' : 'Getting Started';

export const TEN_TARGET = 'Target for each video: 3,000–3,500 views and 20–50 subscribers (a target, not a guarantee).';
const offer = (id, name, extra) => ({id, name, badge: '', priceLabel: 'Custom quote', oldPrice: '', priceNote: '', description: '', features: [], target: '', ctaLabel: 'Choose this plan', featured: false, published: true, custom: false, tiered: false, category: 'youtube', ...extra});
export const DEFAULT_OFFERS = [
  offer('single-video', 'Single Video Boost', {priceLabel: '$40', priceNote: 'per video', tiered: true, description: 'SEO, thumbnail and organic promotion for one video.',
    features: ['Keyword research', 'SEO title, description and tags', 'One custom thumbnail', 'Playlist, end screen and card suggestions', 'Organic social media promotion', 'Target: 2,500–3,000 views and 20–50 subscribers']}),
  offer('ten-videos', '10 Video Growth Bundle', {priceLabel: '$350', oldPrice: '$400', priceNote: '10 videos', badge: 'Best value', featured: true, description: 'Consistent optimization across ten videos. Save $50.',
    features: ['Everything in Single Video Boost, for 10 videos', 'One keyword plan across your videos', 'Playlist organization', 'Summary report after delivery'], target: TEN_TARGET}),
  offer('channel-audit', 'Channel Audit & Optimization', {priceLabel: '$120', priceNote: 'per channel', description: 'Find what is holding your channel back, then fix the setup.',
    features: ['Full channel audit', 'Competitor and keyword research', 'Channel name, description and keyword optimization', 'Homepage and playlist structure', 'Branding and thumbnail review', 'Written action plan']}),
  offer('custom-order', 'Custom Order', {priceLabel: '$40', priceNote: 'per video', custom: true, tiered: true, description: 'Order as many videos as you want. The more you order, the less each one costs.',
    features: ['Everything in Single Video Boost, for each video', 'Choose any number of videos', 'Discount applied automatically']}),
  offer('strategy-single', 'Single Video Content Strategy', {category: 'strategy', priceLabel: '$40', priceNote: 'per video', tiered: true, description: 'A clear plan for one video before you record it.',
    features: ['Niche, topic and keyword research', 'Outlier-based demand check', 'Competition and saturation check', 'A unique, curiosity-driven video angle', '3 title options for Browse and Suggested traffic', 'Thumbnail concept', 'Opening hook ideas', 'Video outline with talking points', 'Call to action and end screen plan']}),
  offer('strategy-ten', '10 Video Content Plan', {category: 'strategy', priceLabel: '$350', oldPrice: '$400', priceNote: '10 videos', badge: 'Best value', featured: true, description: 'Know what to publish next for ten videos. Save $50.',
    features: ['Everything in Single Video Content Strategy, for 10 videos', 'High-demand, low-competition topic discovery', 'Early trend tracking before topics get crowded', 'Channel audit to avoid repeating topics', 'Priority ranking of all 10 topics', 'Target audience and competitor review', 'Content pillars and series ideas', 'Content calendar with publishing schedule', 'Shorts ideas from your long videos']}),
  offer('strategy-custom', 'Custom Content Strategy', {category: 'strategy', priceLabel: '$40', priceNote: 'per video', custom: true, tiered: true, description: 'Plan as many videos as you want. The more you order, the less each one costs.',
    features: ['Everything in Single Video Content Strategy, for each video', 'Choose any number of videos', 'Discount applied automatically']}),
  offer('mono-full', 'Full Monetization Package', {category: 'monetization', priceLabel: '$750', oldPrice: '$800', priceNote: 'per channel', badge: 'Best value', featured: true, description: 'Subscribers and watch hours together, from audit to application. Save $50.',
    features: ['Channel audit and growth plan', 'YouTube SEO for your videos', 'Content and topic strategy', 'Organic promotion campaigns', 'Progress report on subscribers and watch hours', 'Application check and support']}),
  offer('mono-hours', 'Watch Hours Growth', {category: 'monetization', priceLabel: '$500', priceNote: 'per channel', description: 'For channels that have subscribers but need more watch time.',
    features: ['Retention and watch time review', 'Long video topic plan', 'Titles, thumbnails and playlists', 'Organic promotion of your videos', 'Watch hours progress report']}),
  offer('mono-subs', 'Subscriber Growth', {category: 'monetization', priceLabel: '$300', priceNote: 'per channel', description: 'For channels that have watch time but need more subscribers.',
    features: ['Channel page and branding check', 'Video ideas that bring subscribers', 'End screen and call to action plan', 'Organic social media promotion', 'Subscriber progress report']}),
  offer('mono-check', 'Monetization Readiness Check', {category: 'monetization', priceLabel: '$120', priceNote: 'per channel', description: 'Find out what stands between your channel and approval.',
    features: ['Policy and content review', 'Requirement progress check', 'List of risks to fix', 'Written action plan']})
];
/* The tabs of the pricing section. A third one appears once it is given a name in Admin. */
export const pricingTabs = pricing => { const p = {...DEFAULT_PRICING, ...(pricing || {})};
  return [['youtube', p.tabYoutube], ['strategy', p.tabStrategy], ...(String(p.tabThird || '').trim() ? [['third', p.tabThird]] : []),
    ...(p.mono?.enabled === false ? [] : [['monetization', p.mono?.tab || DEFAULT_MONO.tab]])]; };
export const tabOf = (o, pricing) => pricingTabs(pricing).some(([id]) => id === o.category) ? o.category : 'youtube';
export const tiersFor = (pricing, o) => { const p = {...DEFAULT_PRICING, ...(pricing || {})}; return o?.category === 'strategy' ? p.strategyTiers : p.tiers; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const visibleOffers = site => (site.offers || []).filter(o => o.published !== false && o.name);

/* "$350" -> 350; anything that is not a plain amount ("Custom quote") -> null */
export const amount = label => { const m = /^\s*\$\s*([\d,]+(?:\.\d{1,2})?)\s*$/.exec(String(label || '')); return m ? Number(m[1].replace(/,/g, '')) : null; };
export const money = n => '$' + n.toLocaleString('en-US', {maximumFractionDigits: 2});
export const tierList = tiers => (tiers || []).map(t => String(t).split('=').map(x => Number(String(x).replace(/[$\s]/g, '')))).filter(([n, p]) => n > 1 && p > 0).sort((a, b) => a[0] - b[0]);
/* price of one video when ordering qty of them */
export const unitPrice = (base, qty, tiers) => tierList(tiers).reduce((u, [n, p]) => qty >= n ? Math.min(u, p) : u, base);
export const clampQty = n => Math.min(200, Math.max(1, Math.round(Number(n)) || 1));
const tierText = tiers => tierList(tiers).map(([n, p]) => `${n}+ videos: ${money(p)} each`).join(' · ');
export function quoteFor(base, qty, tiers) { const unit = unitPrice(base, qty, tiers); return {unit, total: unit * qty, save: (base - unit) * qty}; }

export function monoSection(site) {
  const p = {...DEFAULT_PRICING, ...(site.pricing || {})}, m = {...DEFAULT_MONO, ...(p.mono || {})};
  if (p.enabled === false || m.enabled === false) return '';
  const pack = amount(visibleOffers(site).find(o => o.id === 'mono-full')?.priceLabel) || 0;
  const q = monoQuote(m, 0, 0, pack), soon = Number(m.newHours) > 0 && q.reqH !== Number(m.newHours) && m.newDate;
  const when = soon ? new Date(m.newDate + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : '';
  const field = (key, label, max, k) => `<div class="mo-field mo-f-${key}"><div class="mo-top"><label for="mo-${key}">${label}</label><input id="mo-${key}" type="number" min="0" max="10000000" value="0" inputmode="numeric" data-mo="${key}"></div>
    <input type="range" min="0" max="${max}" step="${key === 'subs' ? 10 : 50}" value="0" data-mo-range="${key}" aria-label="${label}" style="--fill:0%">
    <div class="mo-sub"><span><em data-mo-pct="${key}">0%</em> done · <em data-mo-left="${key}">100%</em> left</span><span><em data-mo-need="${key}">${num(k)}</em> to go · <b data-mo-cost="${key}">${money(key === 'subs' ? q.costSubs : q.costHours)}</b></span></div></div>`;
  const wa = /^https:\/\/wa\.me\//.test(site.contact?.whatsapp || '') ? site.contact.whatsapp : '';
  return `<div class="mo" id="monetization" data-mo-cfg="${esc(JSON.stringify(m))}" data-pack="${pack}" data-wa="${esc(wa)}"><div class="mo-in">
    <div class="mo-head"><div class="mo-ring" data-mo-gauge style="--p:0"><svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="mo-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dfa4"/><stop offset="1" style="stop-color:var(--mo-a)"/></linearGradient></defs><circle cx="40" cy="40" r="34" pathLength="100"/><circle class="mo-arc" cx="40" cy="40" r="34" pathLength="100" stroke="url(#mo-g)"/></svg><b data-mo-pct="done">0%</b></div>
      <div><h3>${esc(m.title)}</h3><p>${esc(m.intro)}</p><span class="mo-stage" data-mo-stage>${stage(0)}</span></div></div>
    <div class="mo-chips" role="group" aria-label="Quick examples">${[['Just Started', 0], ['Halfway', 50], ['Almost There', 90]].map(([name, at], i) => `<button type="button" data-mo-set="${at}"${i ? '' : ' class="on"'}>${name}</button>`).join('')}</div>
    ${field('subs', 'Subscribers', q.reqS, q.needSubs)}
    ${field('hours', 'Watch Hours', q.reqH, q.needHours)}
    <div class="mo-plaque" aria-live="polite"><div><small>Your Price</small><span class="mo-best" data-mo-best${q.regular > q.price ? '' : ' hidden'}>Full Package Price</span></div>
      <strong data-mo-price><s data-mo-regular${q.regular > q.price ? '' : ' hidden'}>${money(q.regular)}</s> <span>${money(q.price)}</span></strong></div>
    <p class="mo-ready" data-mo-ready hidden>Your numbers already meet the requirement. This price covers a channel check and application support.</p>
    <div class="mo-acts"><button type="button" class="mo-go" data-mo-open>Send Request</button>${wa ? `<a class="mo-wa" target="_blank" rel="noopener" href="${esc(wa)}" data-mo-wa>WhatsApp</a>` : ''}</div>
    <form class="mo-form" hidden><input name="name" required maxlength="100" placeholder="Your Name" aria-label="Your Name"><input name="email" type="email" required maxlength="254" placeholder="Email Address" aria-label="Email Address"><input name="phone" maxlength="30" placeholder="WhatsApp Number" aria-label="WhatsApp Number"><input name="channel" required maxlength="200" placeholder="Channel Link" aria-label="Channel Link"><button type="submit" class="mo-go">Send Request</button><p role="status"></p></form>
    ${String(m.points || '').trim() ? `<details class="mo-inc"${globalThis.matchMedia?.('(max-width:600px)').matches ? '' : ' open'}><summary>What Is Included</summary><ul>${String(m.points).split('\n').map(x => x.trim()).filter(Boolean).slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
    <p class="mo-rule">Needed: ${num(q.reqS)} subscribers and ${num(q.reqH)} watch hours (last 12 months).${soon ? ` From ${when}: ${num(Number(m.newHours))} watch hours.` : ''}</p>
    <p class="mo-note">${esc(m.note)}</p></div></div>`;
}
if (typeof document !== 'undefined') {
  const read = box => { const m = JSON.parse(box.dataset.moCfg), have = k => box.querySelector(`[data-mo="${k}"]`).value; return {subs: have('subs'), hours: have('hours'), ...monoQuote(m, have('subs'), have('hours'), Number(box.dataset.pack))}; };
  const summary = q => `Channel monetization\nSubscribers now: ${Number(q.subs) || 0} (${q.doneSubs}% done)\nWatch hours now: ${Number(q.hours) || 0} (${q.doneHours}% done)\nTo go: ${q.needSubs} subscribers, ${q.needHours} watch hours\nPrice shown: ${money(q.price)}`;
  /* numbers roll to their new value, so a change can be felt */
  const roll = (el, to, fmt) => {
    const from = Number(el.dataset.v ?? el.textContent.replace(/[^\d.]/g, '')) || 0; el.dataset.v = to;
    cancelAnimationFrame(el.raf);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 450), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = fmt(v); if (k < 1) el.raf = requestAnimationFrame(step); };
    el.raf = requestAnimationFrame(step);
  };
  const refresh = box => {
    const q = read(box), put = (sel, v) => { box.querySelector(sel).textContent = v; };
    for (const [k, done, need, cost, have, req] of [['subs', q.doneSubs, q.needSubs, q.costSubs, q.subs, q.reqS], ['hours', q.doneHours, q.needHours, q.costHours, q.hours, q.reqH]]) {
      put(`[data-mo-pct="${k}"]`, done + '%'); put(`[data-mo-left="${k}"]`, 100 - done + '%'); put(`[data-mo-need="${k}"]`, num(need)); put(`[data-mo-cost="${k}"]`, money(cost));
      box.querySelector(`[data-mo-range="${k}"]`).style.setProperty('--fill', Math.min(100, (Number(have) || 0) / req * 100) + '%');
    }
    box.querySelector('[data-mo-gauge]').style.setProperty('--p', q.done);
    put('[data-mo-stage]', stage(q.done));
    roll(box.querySelector('[data-mo-pct="done"]'), q.done, v => v + '%');
    roll(box.querySelector('[data-mo-price] span'), q.price, money);
    put('[data-mo-regular]', money(q.regular));
    box.querySelector('[data-mo-regular]').hidden = box.querySelector('[data-mo-best]').hidden = !(q.regular > q.price);
    box.querySelector('[data-mo-ready]').hidden = q.needSubs + q.needHours > 0;
  };
  document.addEventListener('input', e => {
    const box = e.target.closest?.('.mo'), key = e.target.dataset?.mo || e.target.dataset?.moRange; if (!box || !key) return;
    box.querySelector(e.target.dataset.mo ? `[data-mo-range="${key}"]` : `[data-mo="${key}"]`).value = e.target.value;
    box.querySelectorAll('[data-mo-set]').forEach(b => b.classList.remove('on'));
    refresh(box);
  });
  document.addEventListener('click', e => {
    const chip = e.target.closest?.('[data-mo-set]'); if (!chip) return;
    const box = chip.closest('.mo'), m = JSON.parse(box.dataset.moCfg), at = Number(chip.dataset.moSet) / 100;
    for (const [k, req] of [['subs', Number(m.subs)], ['hours', monoHours(m)]]) box.querySelectorAll(`[data-mo="${k}"],[data-mo-range="${k}"]`).forEach(i => i.value = Math.round(req * at));
    box.querySelectorAll('[data-mo-set]').forEach(b => b.classList.toggle('on', b === chip));
    navigator.vibrate?.(12); refresh(box);
  });
  document.addEventListener('click', e => { if (e.target.closest?.('[data-mo-jump]')) document.getElementById('monetization')?.scrollIntoView({behavior: 'smooth', block: 'start'}); });
  document.addEventListener('click', e => {
    const box = e.target.closest?.('.mo'); if (!box) return;
    if (e.target.closest('[data-mo-open]')) { const f = box.querySelector('.mo-form'); f.hidden = false; f.querySelector('input').focus(); }
    const wa = e.target.closest('[data-mo-wa]');
    if (wa) wa.href = box.dataset.wa + (box.dataset.wa.includes('?') ? '&' : '?') + 'text=' + encodeURIComponent('Hello, I want channel monetization help.\n' + summary(read(box)));
  });
  document.addEventListener('submit', async e => {
    const form = e.target.closest?.('.mo-form'); if (!form) return; e.preventDefault();
    const box = form.closest('.mo'), d = new FormData(form), q = read(box), msg = form.querySelector('p'), btn = form.querySelector('button');
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const {submitLead} = await import('./backend.js?v=20261215');
      await submitLead({name: d.get('name'), email: d.get('email'), service: 'Channel Monetization', budget: money(q.price), details: `[MONETIZATION REQUEST]\n${summary(q)}\nChannel: ${d.get('channel')}\nWhatsApp: ${d.get('phone') || '-'}`});
      msg.textContent = 'Thank you. Your request has been sent.'; form.querySelectorAll('input').forEach(i => i.value = '');
    } catch (err) { msg.textContent = 'Could not send. Please try again or use WhatsApp.'; }
    btn.disabled = false;
  });
}

export function pricingSection(site) {
  const p = {...DEFAULT_PRICING, ...(site.pricing || {})}, list = visibleOffers(site).filter(o => o.category !== 'monetization' || p.mono?.enabled !== false);
  if (p.enabled === false || !list.length) return '';
  const picker = o => { const base = amount(o.priceLabel); if (!o.custom || base === null) return '';
    const tiers = tiersFor(p, o), q = quoteFor(base, 2, tiers);
    return `<div class="pr-picker" data-base="${base}" data-tiers="${esc(JSON.stringify(tiers))}">
      <span>How many videos?</span><div class="pr-stepper"><button type="button" data-pr-step="-1" aria-label="Fewer">−</button><input type="number" min="1" max="200" value="2" inputmode="numeric" aria-label="Number of videos"><button type="button" data-pr-step="1" aria-label="More">+</button></div>
      <p class="pr-total" aria-live="polite">Total <b>${money(q.total)}</b> <small>${money(q.unit)} each${q.save ? ` · you save ${money(q.save)}` : ''}</small></p>
      <small class="pr-tiers">${esc(tierText(tiers))}</small>${o.category !== 'strategy' && amount(p.channelPrice) !== null ? `<label class="pr-channel"><input type="checkbox" data-pr-channel data-price="${amount(p.channelPrice)}"><span>${esc(p.channelLabel)} <b>+${esc(p.channelPrice)}</b></span></label>` : ''}</div>`; };
  const card = o => `<article class="pr-card${o.featured ? ' pr-featured' : ''}">
    ${o.badge ? `<span class="pr-badge">${esc(o.badge)}</span>` : ''}
    <h3>${esc(o.name)}</h3>${o.description ? `<p class="pr-desc">${esc(o.description)}</p>` : ''}
    <div class="pr-price">${o.oldPrice ? `<s>${esc(o.oldPrice)}</s> ` : ''}<strong>${esc(o.priceLabel)}</strong>${o.priceNote ? `<small>${esc(o.priceNote)}</small>` : ''}</div>
    ${picker(o)}
    <div class="pr-body"><ul>${(o.features || []).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    ${o.target ? `<p class="pr-target">${esc(o.target)}</p>` : ''}</div>
    ${p.shortCards === false ? '' : '<button type="button" class="pr-more" aria-expanded="false" hidden>See Details</button>'}
    <a class="btn pr-cta" href="/order?package=${encodeURIComponent(o.id)}${o.custom ? '&qty=2' : ''}">${esc(o.ctaLabel || 'Choose this plan')}</a>
  </article>`;
  const steps = (p.steps || []).filter(Boolean);
  /* two tabs, the same control as "All Services"; with only one kind of package there are no tabs */
  const groups = pricingTabs(p).map(([id, name]) => [id, name, list.filter(o => tabOf(o, p) === id)]).filter(g => g[2].length);
  const grid = items => `<div class="pr-grid">${items.map(card).join('')}</div>`;
  const plans = groups.length < 2 ? grid(list) : `<div class="svc-wrap pr-tabbed" data-svc-root><div class="cr-tabs svc-tabs" role="tablist" aria-label="Packages"><span class="cr-ind" aria-hidden="true"></span>${groups.map(([k, name, items]) => `<button type="button" class="cr-tab" role="tab" data-svc-tab="${k}"><span class="cr-tab-label">${esc(name)}</span><em>${items.length}</em></button>`).join('')}</div><div class="svc-panels">${groups.map(([k, , items]) => `<div class="svc-panel" role="tabpanel" data-svc-panel="${k}">${k === 'monetization' && p.mono?.enabled !== false ? '<button type="button" class="mo-jump" data-mo-jump>Calculate Your Own Price ↓</button>' : ''}${grid(items)}</div>`).join('')}</div></div>`;
  return `<section class="section pr-section${p.shortCards === false ? '' : ' pr-short'}" id="home-pricing"><div class="container"><div class="section-head">${p.eyebrow ? `<span class="eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2>${esc(p.title)}</h2><p>${esc(p.intro)}</p></div>${plans}${monoSection(site)}${steps.length ? `<ol class="pr-steps">${steps.map((t, i) => `<li style="--i:${i}"><b>${i + 1}</b><span>${esc(t)}</span></li>`).join('')}</ol>` : ''}${p.disclaimer ? `<p class="pr-note">${esc(p.disclaimer)}</p>` : ''}</div></section>`;
}

/* The quantity picker on the custom card, and the steps appearing one after another. */
if (typeof document !== 'undefined') {
  const redraw = (box, qty) => {
    const n = clampQty(qty), q = quoteFor(Number(box.dataset.base), n, JSON.parse(box.dataset.tiers));
    const ch = box.querySelector('[data-pr-channel]'), extra = ch?.checked ? Number(ch.dataset.price) : 0;
    box.querySelector('.pr-total').innerHTML = `Total <b>${money(q.total + extra)}</b> <small>${money(q.unit)} per video${extra ? ` + ${money(extra)} channel` : ''}${q.save ? ` · you save ${money(q.save)}` : ''}</small>`;
    const link = box.closest('.pr-card').querySelector('.pr-cta');
    link.setAttribute('href', link.getAttribute('href').replace(/qty=\d+/, 'qty=' + n).replace('&channel=1', '') + (extra ? '&channel=1' : ''));
    return n;
  };
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const c = e.target.closest?.('.pr-card'); if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px');
  }, {passive: true});
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-pr-step]'); if (!b) return; const box = b.closest('.pr-picker'), input = box.querySelector('input[type=number]'); input.value = redraw(box, Number(input.value) + Number(b.dataset.prStep)); });
  document.addEventListener('input', e => { const box = e.target.closest?.('.pr-picker'); if (box && e.target.type === 'number') redraw(box, e.target.value); });
  document.addEventListener('change', e => { const box = e.target.closest?.('.pr-picker'); if (!box) return; const input = box.querySelector('input[type=number]'); input.value = redraw(box, input.value); });
  /* "See Details" appears only on a card that really has something tucked away */
  const check = card => {
    const more = card.querySelector('.pr-more'), body = card.querySelector('.pr-body'); if (!more || !body.offsetParent) return;
    const open = card.classList.contains('pr-open'), cut = !open && body.scrollHeight > body.clientHeight + 2;
    body.classList.toggle('cut', cut);
    more.hidden = !(open || cut || card.querySelector('.pr-picker'));
  };
  const sizes = 'ResizeObserver' in window && new ResizeObserver(list => list.forEach(x => check(x.target.closest('.pr-card'))));
  const fit = () => document.querySelectorAll('.pr-short .pr-body:not([data-w])').forEach(el => { el.dataset.w = '1'; if (sizes) sizes.observe(el); });
  new MutationObserver(fit).observe(document.documentElement, {childList: true, subtree: true});
  document.addEventListener('click', e => {
    const more = e.target.closest?.('.pr-more'); if (!more) return;
    const card = more.closest('.pr-card'), open = card.classList.toggle('pr-open');
    more.textContent = open ? 'Hide Details' : 'See Details'; more.setAttribute('aria-expanded', String(open)); check(card);
  });
  const seen = 'IntersectionObserver' in window && new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('go'); seen.unobserve(x.target); } }), {threshold: .3});
  const watch = () => document.querySelectorAll('.pr-steps:not([data-w])').forEach(el => { el.dataset.w = '1'; if (seen) { el.classList.add('wait'); seen.observe(el); } });
  new MutationObserver(watch).observe(document.documentElement, {childList: true, subtree: true});
}
