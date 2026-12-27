/* Page titles, descriptions and structured data for search engines.
   Used by the site in the browser and by scripts/build.js, so both always say the same thing. No imports. */
export const PAGE_SEO = {
  about: ['About', 'About {name}', 'Meet {name}, a YouTube SEO and digital marketing specialist helping creators and businesses grow organically.'],
  services: ['Services', 'YouTube SEO & Channel Growth Services', 'YouTube SEO, keyword research, channel audits, monetization preparation and digital marketing services for creators and businesses.'],
  portfolio: ['Portfolio', 'YouTube SEO Results & Portfolio', 'Real examples of YouTube SEO, keyword research, channel growth and design work by {name}.'],
  testimonials: ['Testimonials', 'Client Reviews & Testimonials', 'What clients say about working with {name} on YouTube SEO and channel growth.'],
  blog: ['Blog', 'YouTube SEO Tips & Blog', 'Practical YouTube SEO and channel growth tips from {name}.'],
  contact: ['Contact', 'Contact {name}', 'Send {name} a message about YouTube SEO, channel growth or digital marketing.'],
  hire: ['Hire Me', 'Hire a YouTube SEO Specialist', 'Hire {name} for YouTube SEO, channel management and organic growth.'],
  order: ['Order', 'Order your YouTube SEO package', 'Send your YouTube SEO and marketing order to {name}.'],
  consultation: ['Consultation', 'Book a YouTube SEO Consultation', 'Choose a date and time to talk with {name} about your YouTube channel.'],
  privacy: ['Privacy Policy', 'Privacy Policy', 'How this website handles your information.'],
  terms: ['Terms', 'Terms & Conditions', 'Terms for using this website and its services.']
};
const short = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const LISTS = {
  services: c => (c.services || []).filter(x => x.published !== false),
  portfolio: c => (c.portfolio || []).filter(x => x.status === 'published'),
  blog: c => (c.blog || []).filter(x => x.status === 'published')
};
export const itemsFor = (content, section) => LISTS[section]?.(content) || [];

/* {title, description, item, section} for a path like "/services/youtube-seo"; null for the home page or unknown pages. */
export function pageSeo(content, pathname) {
  const [section, id, child] = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  if (!section) return null;
  const name = content.brand?.name || '', fill = t => String(t).replaceAll('{name}', name), tail = t => t.includes(name) ? t : `${t} | ${name}`;
  if (id) {
    const item = itemsFor(content, section).find(x => x.id === (child || id));
    if (!item) return null;
    return {section, item, title: tail(item.seoTitle || item.name || item.title), description: short(item.metaDescription || item.summary || item.excerpt || item.overview || content.seo?.description, 160)};
  }
  const d = PAGE_SEO[section];
  if (!d) return null;
  const own = content.seo?.pages?.[section] || {};
  return {section, title: tail(own.title || fill(d[1])), description: short(own.description || fill(d[2]), 160)};
}

export function structuredData(content, pathname, origin) {
  const name = content.brand?.name || '', home = origin + '/', who = home + '#person';
  const sameAs = Object.values(content.social || {}).filter(x => /^https?:\/\//i.test(x));
  const graph = [
    {'@type': 'WebSite', '@id': home + '#website', url: home, name},
    {'@type': 'Person', '@id': who, name, url: home, jobTitle: `${content.home?.roleLead || 'YouTube SEO'} & Digital Marketing Specialist`, description: content.seo?.description || '', sameAs},
    {'@type': 'ProfessionalService', '@id': home + '#business', name, url: home, image: home + 'assets/hossain-ali-profile.webp', description: content.seo?.description || '', founder: {'@id': who}, areaServed: 'Worldwide', sameAs}
  ];
  const page = pageSeo(content, pathname);
  if (page) {
    const url = origin + pathname, label = PAGE_SEO[page.section]?.[0] || page.section;
    const crumbs = [['Home', home], [label, origin + '/' + page.section]];
    if (page.item) {
      crumbs.push([page.item.name || page.item.title, url]);
      if (page.section === 'services') graph.push({'@type': 'Service', name: page.item.name, description: page.description, url, provider: {'@id': who}});
      if (page.section === 'blog') graph.push({'@type': 'BlogPosting', headline: page.item.title, description: page.description, datePublished: page.item.date, url, author: {'@id': who}});
    }
    graph.push({'@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, item], i) => ({'@type': 'ListItem', position: i + 1, name: n, item}))});
  }
  return {'@context': 'https://schema.org', '@graph': graph};
}
