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
  tabThird: 'Monetization',
  monetizationReadiness: true,
  monetizationFullPrice: '$800',
  monetizationSubPrice: '$300',
  monetizationHourPrice: '$500',
  monetizationMinPrice: '$149',
  readinessTitle: 'Monetization Readiness',
  readinessNote: 'Move the sliders to your current numbers. We show how much is done, how much is left, and an estimated investment — $300 toward subscribers plus $500 toward watch hours. Final quote after audit; approval is YouTube\u2019s decision.',
  strategyTiers: ['2=38', '5=36', '6=35'],
  steps: ['You send your channel or video link', 'I research keywords, competitors and your current setup', 'I do the optimization and share it with you', 'You get a short report with next steps'],
  channelLabel: 'Channel edit + videos: add channel optimization',
  channelPrice: '$120',
  disclaimer: 'View and subscriber numbers are targets, not guarantees. Results depend on your content, niche and audience. Organic methods only.'
};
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
  /* Monetization tab (third pricing tab). Prices and features are editable in Admin -> Pricing & Offers. */
  offer('monetization-audit', 'Monetization Readiness Audit', {category: 'third', priceLabel: '$49', priceNote: 'one-time', description: 'Know the exact gap between your channel and a clean YPP application.',
    features: ['YPP eligibility and watch-hour gap report', 'Ad-safety and policy-risk review', 'Channel, metadata and packaging review', '30-day prioritized action roadmap', '45-minute walkthrough call']}),
  offer('ypp-launch', 'YPP Launch Accelerator', {category: 'third', priceLabel: '$149', priceNote: 'starting at', description: 'For channels close to eligibility: a focused sprint priced by your remaining gap (use the calculator below).',
    features: ['Subscriber and watch-hour gap plan', 'SEO optimization on up to 12 videos', 'Title, thumbnail and playlist upgrades', 'Policy and ad-safety checklist', 'Bi-weekly check-ins', 'YPP application support']}),
  offer('full-monetization', 'Full Channel Monetization', {category: 'third', priceLabel: '$800', priceNote: 'complete package', badge: 'Complete Package', featured: true, description: 'End-to-end, done-for-you program from your current numbers to a ready YPP application.',
    features: ['Everything in YPP Launch Accelerator', 'Subscriber growth plan (organic)', 'Public watch-hour growth plan', 'Full channel setup and policy cleanup', 'Regular progress reports until application-ready', 'YPP application preparation and support']}),
  offer('revenue-partner', 'Revenue Partner', {category: 'third', priceLabel: '$399', priceNote: 'per month', description: 'After monetization: ongoing growth and revenue management for channels operating like a business.',
    features: ['Continuous SEO and content strategy', 'Ad placement and mid-roll guidance', 'Shorts, Memberships and diversification', 'Monthly RPM, CTR and retention review', 'Priority WhatsApp and strategy call']})
];
/* The tabs of the pricing section. A third one appears once it is given a name in Admin. */
export const pricingTabs = pricing => { const p = {...DEFAULT_PRICING, ...(pricing || {})};
  return [['youtube', p.tabYoutube], ['strategy', p.tabStrategy], ...(String(p.tabThird || '').trim() ? [['third', p.tabThird]] : [])]; };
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

/* Gap-priced estimate for the Monetization tab. The total package is split by budget:
   subscribers $300 + watch hours $500 (= $800 when nothing is done yet). Only the remaining
   gap is charged, at $0.30 per remaining subscriber and $0.125 per remaining hour by default.
   A small remaining gap uses the minimum launch engagement; a channel at both targets uses
   the audit/application-check price. This estimates the service fee only — YPP approval
   always remains YouTube's decision. */
export function monetizationEstimate(subs, hours, subBudget = 300, hourBudget = 500, minPrice = 149, auditPrice = 49) {
  const sub = Math.max(0, Number(subs) || 0), hr = Math.max(0, Number(hours) || 0);
  const sBudget = Math.max(0, Number(subBudget) || 0), hBudget = Math.max(0, Number(hourBudget) || 0);
  const min = Math.max(0, Number(minPrice) || 0), audit = Math.max(0, Number(auditPrice) || 0);
  const subProgress = Math.min(sub / 1000, 1), hrProgress = Math.min(hr / 4000, 1);
  const subGap = Math.max(0, 1000 - sub), hrGap = Math.max(0, 4000 - hr);
  const subCost = Math.round(subGap / 1000 * sBudget), hrCost = Math.round(hrGap / 4000 * hBudget);
  const gapTotal = subCost + hrCost, eligible = subGap === 0 && hrGap === 0;
  return {sub, hr, subProgress, hrProgress, totalPct: Math.round((subProgress + hrProgress) / 2 * 100),
    subPct: Math.round(subProgress * 100), hrPct: Math.round(hrProgress * 100),
    subGap, hrGap, subCost, hrCost, gapTotal, eligible, subBudget: sBudget, hourBudget: hBudget, fullTotal: sBudget + hBudget,
    estimated: eligible ? audit : Math.max(gapTotal, min)};
}

/* Monetization Readiness % + price calculator (third pricing tab).
   Admin-controlled via pricing.monetizationReadiness / monetizationFullPrice / monetizationMinPrice and the offers' prices. */
function readinessBlock(p, items) {
  if (p.monetizationReadiness === false) return '';
  const byId = id => (items || []).find(o => o.id === id);
  const audit = byId('monetization-audit') || items?.[0], launch = byId('ypp-launch') || items?.[1], full = byId('full-monetization');
  const fullPrice = amount(full?.priceLabel) ?? amount(p.monetizationFullPrice) ?? 800;
  const subBudget = amount(p.monetizationSubPrice) ?? Math.round(fullPrice * 300 / 800);
  const hourBudget = amount(p.monetizationHourPrice) ?? Math.max(0, fullPrice - subBudget);
  const minPrice = amount(launch?.priceLabel) ?? amount(p.monetizationMinPrice) ?? 149;
  const auditPrice = amount(audit?.priceLabel) ?? 49;
  const est = monetizationEstimate(420, 1200, subBudget, hourBudget, minPrice, auditPrice);
  return `<div class="mr-box" data-mr-root data-mr-full="${est.fullTotal}" data-mr-subbudget="${subBudget}" data-mr-hourbudget="${hourBudget}" data-mr-min="${minPrice}" data-mr-audit="${auditPrice}" data-rec-audit="${esc(audit?.name || 'Monetization Readiness Audit')}" data-rec-launch="${esc(launch?.name || 'YPP Launch Accelerator')}" data-rec-full="${esc(full?.name || 'Full Channel Monetization')}">
    <div class="mr-head"><span class="eyebrow">${esc(p.readinessTitle || 'Monetization Readiness')}</span>
      <h3>${esc(p.readinessTitle || 'Monetization Readiness')}</h3>
      <p>${esc(p.readinessNote || 'Move the sliders to your current channel numbers. This shows eligibility progress only — not an income projection or a guarantee.')}</p>
      <div class="mr-pack"><div><h4>${esc(full?.name || 'Full Channel Monetization')}</h4><p>${money(subBudget)} subscribers + ${money(hourBudget)} watch hours</p></div><strong>${money(est.fullTotal)}</strong></div></div>
    <div class="mr-grid"><div class="mr-inputs">
      <label>Public subscribers <b data-mr-sub-val>420</b><input type="range" min="0" max="2000" step="10" value="420" data-mr-sub aria-label="Public subscribers"></label>
      <label>Valid public watch hours (12 months) <b data-mr-hr-val>1,200 h</b><input type="range" min="0" max="6000" step="100" value="1200" data-mr-hr aria-label="Valid public watch hours"></label>
    </div><div class="mr-output">
      <small>Your channel progress</small><strong class="mr-pct" data-mr-pct aria-live="polite">${est.totalPct}%</strong>
      <div class="mr-bar"><i data-mr-bar style="width:${est.totalPct}%"></i></div>
      <p class="mr-readyline" data-mr-readyline>Your channel is ${est.totalPct}% ready — ${100 - est.totalPct}% work remaining.</p>
      <div class="mr-split">
        <div class="mr-metric"><div class="mr-metric-top"><span>Subscribers / 1,000</span><b data-mr-sub-pct>${est.subPct}% done</b></div>
          <div class="mr-bar mr-bar-sm"><i data-mr-sub-bar style="width:${est.subPct}%"></i></div>
          <small data-mr-gap-sub>${est.subGap.toLocaleString('en-US')} subscribers to go</small></div>
        <div class="mr-metric"><div class="mr-metric-top"><span>Watch hours / 4,000</span><b data-mr-hr-pct>${est.hrPct}% done</b></div>
          <div class="mr-bar mr-bar-sm"><i data-mr-hr-bar style="width:${est.hrPct}%"></i></div>
          <small data-mr-gap-hr>${est.hrGap.toLocaleString('en-US')} hours to go</small></div>
      </div>
      <div class="mr-costs">
        <div class="mr-costrow"><span>Subscribers still needed</span><b data-mr-sub-cost>${money(est.subCost)}</b></div>
        <div class="mr-costrow"><span>Watch hours still needed</span><b data-mr-hr-cost>${money(est.hrCost)}</b></div>
        <div class="mr-costrow mr-costtotal"><span>Estimated investment to monetize</span><strong data-mr-total>${money(est.estimated)}</strong></div>
        <p class="mr-formula" data-mr-formula></p>
        <p class="mr-costnote" data-mr-note></p>
      </div>
      <p class="mr-rec">Suggested starting point <b data-mr-rec>—</b></p>
    </div></div></div>`;
}

export function pricingSection(site) {
  const p = {...DEFAULT_PRICING, ...(site.pricing || {})}, list = visibleOffers(site);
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
    <ul>${(o.features || []).slice(0, 5).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    ${(o.features || []).length > 5 ? `<div class="pr-more-list"><ul>${o.features.slice(5).map(f => `<li>${esc(f)}</li>`).join('')}</ul></div><button type="button" class="pr-more-btn" data-pr-more aria-expanded="false">See Details</button>` : ''}
    ${o.target ? `<p class="pr-target">${esc(o.target)}</p>` : ''}
    <a class="btn pr-cta" href="/order?package=${encodeURIComponent(o.id)}${o.custom ? '&qty=2' : ''}">${esc(o.ctaLabel || 'Choose this plan')}</a>
  </article>`;
  const steps = (p.steps || []).filter(Boolean);
  /* two tabs, the same control as "All Services"; with only one kind of package there are no tabs */
  const groups = pricingTabs(p).map(([id, name]) => [id, name, list.filter(o => tabOf(o, p) === id)]).filter(g => g[2].length);
  const grid = items => `<div class="pr-grid">${items.map(card).join('')}</div>`;
  /* The monetization price calculator sits under every tab (SEO, Content Strategy, Monetization),
     always priced from the monetization packages in the full offers list. */
  const panelExtra = () => readinessBlock(p, list);
  const plans = groups.length < 2 ? grid(list) + panelExtra(groups[0]?.[0], groups[0]?.[2] || list) : `<div class="svc-wrap pr-tabbed" data-svc-root><div class="cr-tabs svc-tabs" role="tablist" aria-label="Packages"><span class="cr-ind" aria-hidden="true"></span>${groups.map(([k, name, items]) => `<button type="button" class="cr-tab" role="tab" data-svc-tab="${k}"><span class="cr-tab-label">${esc(name)}</span><em>${items.length}</em></button>`).join('')}</div><div class="svc-panels">${groups.map(([k, , items]) => `<div class="svc-panel" role="tabpanel" data-svc-panel="${k}">${grid(items)}${panelExtra(k, items)}</div>`).join('')}</div></div>`;
  return `<section class="section pr-section" id="home-pricing"><div class="container"><div class="section-head">${p.eyebrow ? `<span class="eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2>${esc(p.title)}</h2><p>${esc(p.intro)}</p></div>${plans}${steps.length ? `<ol class="pr-steps">${steps.map((t, i) => `<li style="--i:${i}"><b>${i + 1}</b><span>${esc(t)}</span></li>`).join('')}</ol>` : ''}${p.disclaimer ? `<p class="pr-note">${esc(p.disclaimer)}</p>` : ''}</div></section>`;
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
  /* "See Details" reveals the rest of a long feature list; the card grows only while open */
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-pr-more]'); if (!b) return; const card = b.closest('.pr-card'), open = card?.classList.toggle('pr-open'); b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'See Less' : 'See Details'; });
  document.addEventListener('input', e => { const box = e.target.closest?.('.pr-picker'); if (box && e.target.type === 'number') redraw(box, e.target.value); });
  document.addEventListener('change', e => { const box = e.target.closest?.('.pr-picker'); if (!box) return; const input = box.querySelector('input[type=number]'); input.value = redraw(box, input.value); });
  /* Monetization Readiness % sliders: eligibility progress only, not an income projection */
  const mrDraw = root => { if (!root) return;
    const sub = Number(root.querySelector('[data-mr-sub]')?.value || 0), hr = Number(root.querySelector('[data-mr-hr]')?.value || 0);
    const sBudget = Number(root.dataset.mrSubbudget || 300), hBudget = Number(root.dataset.mrHourbudget || 500);
    const min = Number(root.dataset.mrMin || 149), audit = Number(root.dataset.mrAudit || 49);
    const e = monetizationEstimate(sub, hr, sBudget, hBudget, min, audit);
    const set = (sel, v) => { const el = root.querySelector(sel); if (el) el.textContent = v; };
    const width = (sel, v) => { const el = root.querySelector(sel); if (el) el.style.width = v; };
    set('[data-mr-sub-val]', sub.toLocaleString('en-US'));
    set('[data-mr-hr-val]', hr.toLocaleString('en-US') + ' h');
    set('[data-mr-pct]', e.totalPct + '%');
    set('[data-mr-readyline]', e.eligible ? 'Both targets reached — your channel is ready to apply.' : `Your channel is ${e.totalPct}% ready — ${100 - e.totalPct}% work remaining.`);
    set('[data-mr-sub-pct]', e.subPct + '% done');
    set('[data-mr-hr-pct]', e.hrPct + '% done');
    width('[data-mr-bar]', e.totalPct + '%');
    width('[data-mr-sub-bar]', e.subPct + '%');
    width('[data-mr-hr-bar]', e.hrPct + '%');
    set('[data-mr-gap-sub]', e.subGap ? `${e.subGap.toLocaleString('en-US')} subscribers to go` : 'Subscriber target reached');
    set('[data-mr-gap-hr]', e.hrGap ? `${e.hrGap.toLocaleString('en-US')} hours to go` : 'Watch-hours target reached');
    set('[data-mr-sub-cost]', money(e.subCost));
    set('[data-mr-hr-cost]', money(e.hrCost));
    set('[data-mr-total]', money(e.estimated));
    const rate = n => { let s = n.toFixed(3); if (s.endsWith('0')) s = s.slice(0, -1); return s; };
    set('[data-mr-formula]', e.eligible ? 'No gap work needed — both numeric targets are reached.'
      : `$${rate(sBudget / 1000)} × ${e.subGap.toLocaleString('en-US')} subscribers  +  $${rate(hBudget / 4000)} × ${e.hrGap.toLocaleString('en-US')} hours`);
    const fullName = root.dataset.recFull || 'Full Channel Monetization', launchName = root.dataset.recLaunch || 'YPP Launch Accelerator', auditName = root.dataset.recAudit || 'Monetization Readiness Audit';
    set('[data-mr-note]', e.eligible
      ? `Numeric targets met. Final YPP approval is YouTube\u2019s decision — start with the ${money(audit)} application readiness check.`
      : e.gapTotal < min
        ? `Your remaining gap is small, so the minimum ${launchName} engagement of ${money(min)} applies. Final quote confirmed after your audit.`
        : `Based on ${money(sBudget)} for subscribers + ${money(hBudget)} for watch hours (${money(e.fullTotal)} ${fullName} in total). Final quote confirmed after your audit — organic work only, no approval guarantee.`);
    set('[data-mr-rec]', e.eligible ? `${auditName} — ${money(audit)}` : e.totalPct >= 75 ? `${launchName} — ${money(e.estimated)}` : `${fullName} — ${money(e.estimated)}`);
  };
  document.addEventListener('input', e => { if (e.target.matches?.('[data-mr-sub],[data-mr-hr]')) mrDraw(e.target.closest('[data-mr-root]')); });
  const seen = 'IntersectionObserver' in window && new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('go'); seen.unobserve(x.target); } }), {threshold: .3});
  const watch = () => { document.querySelectorAll('.pr-steps:not([data-w])').forEach(el => { el.dataset.w = '1'; if (seen) { el.classList.add('wait'); seen.observe(el); } });
    document.querySelectorAll('[data-mr-root]:not([data-mr-w])').forEach(el => { el.dataset.mrW = '1'; mrDraw(el); }); };
  new MutationObserver(watch).observe(document.documentElement, {childList: true, subtree: true});
}
