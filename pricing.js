/* Pricing section (home page and Services page). Content: site.offers and site.pricing, edited in Admin -> Pricing & Offers. No imports. */
export const DEFAULT_PRICING = {
  enabled: true,
  eyebrow: 'Simple pricing',
  title: 'YouTube SEO & Marketing Packages',
  intro: 'Clear USD pricing. Pick the package that fits your channel, or ask for a custom quote.',
  disclaimer: 'Any views, subscribers or ranking figures are estimates, not guarantees. Actual results vary with your content, niche, audience and channel history. Promotion uses organic methods only: no bots and no bought views or subscribers.'
};
const offer = (id, name, extra) => ({id, name, badge: '', priceLabel: 'Custom quote', oldPrice: '', priceNote: '', description: '', features: [], target: '', ctaLabel: 'Request a quote', featured: false, published: true, ...extra});
export const DEFAULT_OFFERS = [
  offer('single-video', 'Single Video SEO & Marketing', {priceLabel: '$40', priceNote: 'per video', description: 'Get one video properly optimized and promoted.', ctaLabel: 'Order for $40',
    features: ['Keyword research', 'Video SEO optimization', 'Title & description optimization', 'Custom thumbnail design', 'Organic promotion', 'Social media sharing'],
    target: 'Target: about 2,500–3,000 views and 20–50 subscribers. These are potential results, not guaranteed. Actual results may vary.'}),
  offer('ten-videos', '10 Videos SEO & Marketing Bundle', {priceLabel: '$350', oldPrice: '$400', priceNote: '10 videos', badge: 'Save $50', featured: true, description: 'The same complete work on ten videos at a lower price.', ctaLabel: 'Order the bundle',
    features: ['Keyword research for 10 videos', 'SEO optimization on all 10', '10 custom thumbnails', 'Titles & descriptions optimized', 'Organic promotion', 'Social media marketing']}),
  offer('channel-audit', 'Full Channel Audit', {description: 'Find out what is holding your channel back.',
    features: ['Channel & content review', 'SEO and keyword gap check', 'Titles, descriptions & thumbnail review', 'Audience retention & click-through review', 'Written report with priority fixes']}),
  offer('channel-seo', 'Channel SEO Optimization', {description: 'Set up your whole channel to be found in search.',
    features: ['Channel keyword research', 'Channel description & keywords', 'Playlist structure', 'Titles & descriptions for key videos', 'Branding recommendations']}),
  offer('growth', 'Complete Channel Growth Package', {badge: 'All-in-one', description: 'SEO, design and marketing handled together.',
    features: ['Full channel audit', 'Channel SEO optimization', 'Keyword research & content plan', 'Custom thumbnail design', 'Title & description optimization', 'Organic promotion', 'Social media marketing']})
];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const visibleOffers = site => (site.offers || []).filter(o => o.published !== false && o.name);

export function pricingSection(site) {
  const p = {...DEFAULT_PRICING, ...(site.pricing || {})}, list = visibleOffers(site);
  if (p.enabled === false || !list.length) return '';
  const card = o => `<article class="pr-card${o.featured ? ' pr-featured' : ''}">
    ${o.badge ? `<span class="pr-badge">${esc(o.badge)}</span>` : ''}
    <h3>${esc(o.name)}</h3>${o.description ? `<p class="pr-desc">${esc(o.description)}</p>` : ''}
    <div class="pr-price">${o.oldPrice ? `<s>${esc(o.oldPrice)}</s> ` : ''}<strong>${esc(o.priceLabel)}</strong>${o.priceNote ? `<small>${esc(o.priceNote)}</small>` : ''}</div>
    <ul>${(o.features || []).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    ${o.target ? `<p class="pr-target">${esc(o.target)}</p>` : ''}
    <a class="btn pr-cta" href="/order?package=${encodeURIComponent(o.id)}">${esc(o.ctaLabel || 'Get started')} →</a>
  </article>`;
  return `<section class="section pr-section" id="home-pricing"><div class="container"><div class="section-head"><span class="eyebrow">${esc(p.eyebrow)}</span><h2>${esc(p.title)}</h2><p>${esc(p.intro)}</p></div><div class="pr-grid">${list.map(card).join('')}</div>${p.disclaimer ? `<p class="pr-note">${esc(p.disclaimer)}</p>` : ''}</div></section>`;
}
