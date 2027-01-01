import {pricingTabs, tabOf} from './pricing.js?v=20270405';
/* Settings for each collection that uses the new editor (see admin-collections.js). */

const ICON_CHIPS = ['⌕', '↗', '◈', '◎', '▥', '◉', '◌', '▣', '✳', '✎', '◷', '▦', '♫', '▶', '✦', 'G', 'f'];
const GROUPS = [['youtube', 'YouTube & Growth'], ['digital', 'Digital Marketing']];
const groupName = v => (GROUPS.find(g => g[0] === v) || GROUPS[1])[1];
const POSITIONS = [['beforeServices', 'Before Services'], ['beforeWhy', 'Before Why Choose Me'], ['beforePortfolio', 'Before Portfolio'], ['beforeTestimonials', 'Before Testimonials'], ['beforeFaq', 'Before FAQ'], ['beforeCta', 'Before the final call-to-action']];
const STATUS = [['draft', 'Draft — hidden from visitors'], ['published', 'Published — visible to visitors']];
const plain = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

const pv = {
  img: (esc, url) => url ? `<img class="cl-pv-img" src="${esc(url)}" alt="">` : '',
  paras: (esc, text, n) => String(text || '').split(/\n\s*\n/).filter(x => x.trim()).slice(0, n).map(p => `<p>${esc(plain(p, 220))}</p>`).join('')
};

export function collectionConfigs() {
  const mainServices = s => (s.services || []).filter(x => !x.parentId);

  const services = {
    key: 'services', idPrefix: 'service', single: 'service', a: 'a service', plural: 'Services', empty: 'No services yet.',
    title: 'Services & Sub-services',
    desc: 'Add, edit, hide, reorder and publish your main services and the focused sub-services inside them. Every published item gets its own page on your website.',
    editHint: 'Pick a parent service to make this a sub-service. Leave it empty for a main service.',
    previewLabel: 'Service card on your website', nameKey: 'name', touches: ['portfolio'],
    tabs: [
      {id: 'main', label: 'Main services', test: x => !x.parentId},
      {id: 'sub', label: 'Sub-services', test: x => !!x.parentId,
        filter: {label: 'Show sub-services of', all: 'All main services', test: (x, v) => x.parentId === v,
          options: (s, all) => mainServices(s).map(p => [p.id, p.name, all.filter(c => c.parentId === p.id).length])}}
    ],
    live: x => x.published !== false,
    thumb: x => x.imageUrl,
    badge: x => x.icon && String(x.icon).length <= 2 ? x.icon : undefined,
    subline: (x, s) => x.parentId ? 'Under ' + ((s.services || []).find(p => p.id === x.parentId)?.name || 'a parent service') : [groupName(x.category), (s.services || []).filter(c => c.parentId === x.id).length + ' sub-services', x.featured ? 'on homepage' : ''].filter(Boolean).join(' · '),
    blank: (tab, ui, s) => {
      const parent = tab === 'sub' ? ((s.services || []).find(p => p.id === ui.filter && !p.parentId) || mainServices(s)[0]) : null;
      return {id: '', parentId: parent?.id || '', name: '', category: parent?.category || 'youtube', icon: '✦', imageUrl: '', featured: false, published: true, summary: '', detail: '', deliverables: [], extraDetails: [], relatedPortfolioIds: [], relatedServiceIds: []};
    },
    insertAt: (d, arr) => { if (!d.parentId) return -1; let last = -1; arr.forEach((x, i) => { if (x.parentId === d.parentId) last = i; }); return last >= 0 ? last + 1 : -1; },
    fields: (w, s) => [
      {k: 'name', label: 'Service name', kind: 'text', req: true, max: 120, ph: 'e.g. YouTube Keyword Research'},
      {k: 'id', label: 'Page address (ID)', kind: 'slug', hint: 'Small letters, numbers and dashes. Filled in for you from the name.'},
      {k: 'parentId', label: 'Parent service', kind: 'select', hint: 'Empty = a main service. Choose one to make this a sub-service inside it.', options: (x, site) => [['', 'None — this is a main service'], ...mainServices(site).filter(p => p.id !== x.id).map(p => [p.id, p.name])]},
      {k: 'category', label: 'Group', kind: 'select', hint: 'Sub-services automatically follow their parent’s group.', options: () => GROUPS},
      {k: 'icon', label: 'Icon (a symbol or letter)', kind: 'icon', chips: ICON_CHIPS},
      {k: 'imageUrl', label: 'Service image (optional)', kind: 'image'},
      {k: 'summary', label: 'Short description', kind: 'area', rows: 3, max: 220, soft: true, hint: 'Shown on the service card.'},
      {k: 'detail', label: 'Detailed service description', kind: 'area', rows: 6},
      {k: 'deliverables', label: 'What the client gets — one per line', kind: 'lines', rows: 5},
      {k: 'extraDetails', label: 'Extra paragraphs — one per line', kind: 'lines', rows: 4},
      {k: 'relatedPortfolioIds', label: 'Related portfolio projects', kind: 'multi', options: (x, site) => (site.portfolio || []).filter(p => p.status === 'published').map(p => [p.id, p.title || p.id])},
      {k: 'relatedServiceIds', label: 'Related services', kind: 'multi', options: (x, site) => (site.services || []).filter(p => p.id !== x.id && p.published !== false).map(p => [p.id, (p.parentId ? '↳ ' : '') + p.name])},
      {k: 'featured', label: 'Feature on the homepage (main services only)', kind: 'check', def: false},
      {k: 'published', label: 'Show on the website — untick to hide without deleting', kind: 'check'}
    ],
    validate: (d, {all}) => {
      if (d.parentId) {
        const p = all.find(x => x.id === d.parentId);
        if (!p || p.parentId) return 'Choose a main service as the parent.';
        if (p.id === d.id) return 'A service cannot be its own parent.';
        const kids = all.filter(x => x.parentId === d.id).length;
        if (kids) return `“${d.name}” has ${kids} sub-service${kids > 1 ? 's' : ''}, so it cannot become a sub-service itself. Move or delete those first.`;
      }
      return '';
    },
    afterSave: (d, before, s) => {
      if (d.parentId) { const p = s.services.find(x => x.id === d.parentId); if (p) d.category = p.category; d.featured = false; }
      else s.services.filter(x => x.parentId === d.id).forEach(x => { x.category = d.category; });
    },
    deleteNote: (w, s) => { const n = s.services.filter(x => x.parentId === w.id).length; return n ? `Its ${n} sub-service${n > 1 ? 's' : ''} will move up to become main services.` : ''; },
    onDelete: (w, s) => {
      s.services.forEach(x => { if (x.parentId === w.id) { x.parentId = ''; x.featured = false; } x.relatedServiceIds = (x.relatedServiceIds || []).filter(v => v !== w.id); });
      (s.portfolio || []).forEach(x => { x.relatedServiceIds = (x.relatedServiceIds || []).filter(v => v !== w.id); });
    },
    summary: (s, all, esc) => {
      const main = all.filter(x => !x.parentId), sub = all.filter(x => x.parentId), on = a => a.filter(x => x.published !== false).length;
      const L = s.extras?.servicesLayout || {};
      const cell = (n, t, tot) => `<div><b>${n}<small>/${tot}</small></b><span>${esc(t)}</span></div>`;
      return `<div class="panel-card cre-sum"><div class="cre-sum-title"><h2>What visitors will see</h2><p class="panel-desc">Main services appear as cards under the tabs on your homepage and Services page. Sub-services appear inside each main service’s own page. Tab names and headings are set in <b>Design &amp; Extras → Services layout</b>.</p></div>
        <div class="tmx-counts cl-counts-3">${cell(on(main), 'Main services shown', main.length)}${cell(on(sub), 'Sub-services shown', sub.length)}${cell(all.filter(x => x.featured && !x.parentId && x.published !== false).length, 'Featured on homepage', main.length)}</div>
        <p style="margin:12px 0 0"><button type="button" class="btn secondary" data-panel-jump="extras">Open Services layout &amp; tab names →</button></p>${L.tabs === false ? '<p class="panel-desc" style="margin-top:8px">Note: the Services tabs are switched off, so every group is shown one under the other.</p>' : ''}</div>`;
    },
    preview: (w, s, esc) => {
      const kids = (s.services || []).filter(x => x.parentId === w.id).length;
      return !w.name && !w.summary ? '' : `<div class="cl-pv-card service">${pv.img(esc, w.imageUrl)}<div class="cl-pv-icon">${esc(w.icon || '↗')}</div><span class="cl-pv-kick">${esc(w.category === 'youtube' ? 'YouTube Growth & SEO' : 'Digital Marketing')}</span><h3>${esc(w.name || 'Service name')}</h3><p>${esc(plain(w.summary, 160))}</p>${kids ? `<span class="cl-pv-note">${kids} focused options</span>` : ''}<span class="cl-pv-link">Learn More →</span>${w.parentId ? `<span class="cl-pv-note">Sub-service of ${esc((s.services || []).find(p => p.id === w.parentId)?.name || '…')}</span>` : ''}</div>`;
    }
  };

  const offers = {
    key: 'offers', idPrefix: 'offer', single: 'offer', a: 'an offer', plural: 'Offers', empty: 'No offers yet.', nameKey: 'name',
    title: 'Pricing & Offers', desc: 'Add, edit, delete, hide and reorder your packages. Pick a tab, then a package. Press Publish (top right) to make changes live.',
    tabs: site => pricingTabs(site.pricing).map(([id, label]) => ({id, label, test: x => tabOf(x, site.pricing) === id})),
    summary: (site, all, esc) => `<div class="panel-card cre-sum"><div class="cre-sum-title"><h2>What visitors will see</h2><p class="panel-desc">The tabs of your pricing section, with the number of packages shown in each.</p></div><div class="tmx-counts">${pricingTabs(site.pricing).map(([id, label]) => { const mine = all.filter(x => tabOf(x, site.pricing) === id); return `<div><b>${mine.filter(x => x.published !== false).length}<small>/${mine.length}</small></b><span>${esc(label)}</span></div>`; }).join('')}</div></div>`,
    editHint: 'Type the price exactly as visitors should see it, e.g. $40 or Custom quote.', previewLabel: 'Offer card',
    live: x => x.published !== false, subline: x => [x.priceLabel, x.featured ? 'highlighted' : '', x.published === false ? 'hidden' : ''].filter(Boolean).join(' · '),
    badge: () => '$',
    blank: tab => ({id: '', name: '', badge: '', priceLabel: '', oldPrice: '', priceNote: '', description: '', features: [], target: '', ctaLabel: 'Choose this plan', featured: false, published: true, tiered: false, custom: false, category: tab || 'youtube'}),
    fields: () => [
      {k: 'name', label: 'Offer name', kind: 'text', req: true, max: 80},
      {k: 'category', label: 'Tab', kind: 'select', options: (w, site) => pricingTabs(site.pricing)},
      {k: 'id', label: 'Short ID', kind: 'slug', hint: 'Filled in for you from the name.'},
      {k: 'priceLabel', label: 'Price', kind: 'text', req: true, max: 30},
      {k: 'oldPrice', label: 'Old price, shown crossed out (optional)', kind: 'text', max: 30},
      {k: 'priceNote', label: 'Note beside the price (optional)', kind: 'text', max: 40},
      {k: 'badge', label: 'Small badge (optional)', kind: 'text', max: 30},
      {k: 'description', label: 'Short description', kind: 'area', rows: 3, max: 180, soft: true},
      {k: 'features', label: 'Features — one per line', kind: 'lines', rows: 8},
      {k: 'target', label: 'Possible results note (optional) — say it is not guaranteed', kind: 'area', rows: 3, max: 260},
      {k: 'ctaLabel', label: 'Button text', kind: 'text', max: 40},
      {k: 'featured', label: 'Highlight this card', kind: 'check', def: false},
      {k: 'tiered', label: 'Quantity discount applies (price is per video)', kind: 'check', def: false},
      {k: 'custom', label: 'Show a “how many videos” picker on the card', kind: 'check', def: false},
      {k: 'published', label: 'Show on the website — untick to hide without deleting', kind: 'check'}
    ],
    preview: (w, s, esc) => !w.name ? '' : `<div class="cl-pv-card"><span class="cl-pv-kick">${esc(w.badge || 'Package')}</span><h3>${esc(w.name)}</h3><p><s>${esc(w.oldPrice || '')}</s> <b>${esc(w.priceLabel || '')}</b> ${esc(w.priceNote || '')}</p><p>${esc(w.description || '')}</p><ul>${(w.features || []).map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>`
  };

  const blog = {
    key: 'blog', idPrefix: 'article', single: 'article', a: 'an article', plural: 'Blog posts', empty: 'No posts yet.',
    title: 'Blog Posts', desc: 'Write, hide, reorder and publish articles. Drafts stay hidden from visitors until you publish them.',
    editHint: 'Set Status to “Published” to show the article on your blog.',
    previewLabel: 'Blog card on your website',
    live: x => x.status === 'published', thumb: x => x.featuredImage,
    subline: x => [x.category, x.date, x.status === 'published' ? 'published' : 'draft'].filter(Boolean).join(' · '),
    blank: () => ({id: '', title: '', category: 'YouTube SEO', date: new Date().toISOString().slice(0, 10), status: 'draft', featuredImage: '', seoTitle: '', metaDescription: '', excerpt: '', content: ''}),
    fields: () => [
      {k: 'title', label: 'Post title', kind: 'text', req: true, max: 160},
      {k: 'id', label: 'Page address (ID)', kind: 'slug', hint: 'Small letters, numbers and dashes. Filled in for you from the title.'},
      {k: 'category', label: 'Category', kind: 'text', max: 60},
      {k: 'date', label: 'Publication date', kind: 'date'},
      {k: 'status', label: 'Status', kind: 'select', options: () => STATUS},
      {k: 'featuredImage', label: 'Featured image', kind: 'image'},
      {k: 'seoTitle', label: 'SEO title', kind: 'text', max: 70, soft: true},
      {k: 'metaDescription', label: 'Meta description', kind: 'area', rows: 3, max: 160, soft: true},
      {k: 'excerpt', label: 'Excerpt', kind: 'area', rows: 3, max: 300, soft: true},
      {k: 'content', label: 'Article content — leave a blank line between paragraphs', kind: 'area', rows: 12}
    ],
    preview: (w, s, esc) => !w.title ? '' : `<div class="cl-pv-card">${pv.img(esc, w.featuredImage)}<span class="cl-pv-kick">${esc(w.category || 'Category')} · ${esc(w.date || '')}</span><h3>${esc(w.title)}</h3><p>${esc(plain(w.excerpt || w.content, 180))}</p><span class="cl-pv-link">Read article →</span></div>`
  };

  const faq = {
    key: 'faq', idPrefix: 'faq', single: 'question', a: 'a question', plural: 'FAQ', empty: 'No questions yet.', nameKey: 'q', noSlug: true,
    title: 'Frequently Asked Questions', desc: 'Add, edit, hide and reorder the questions shown on your website. The order here is the order visitors see.',
    editHint: 'Short, clear answers work best.', previewLabel: 'How visitors see it',
    live: x => x.published !== false, subline: x => plain(x.a, 60),
    badge: () => '?', blank: () => ({id: '', q: '', a: '', published: true}),
    fields: () => [
      {k: 'q', label: 'Question', kind: 'area', rows: 2, req: true, max: 300},
      {k: 'a', label: 'Answer', kind: 'area', rows: 7, req: true, max: 3000},
      {k: 'published', label: 'Show on the website — untick to hide without deleting', kind: 'check'}
    ],
    preview: (w, s, esc) => !w.q && !w.a ? '' : `<div class="cl-pv-card faq"><h3>${esc(w.q || 'Question')}</h3><p>${esc(w.a || '')}</p></div>`
  };

  const courses = {
    key: 'courses', idPrefix: 'course', single: 'course', a: 'a course', plural: 'Courses', empty: 'No courses yet.',
    title: 'Courses & Learning', desc: 'Create courses for creators and marketers. A course stays hidden until its status is “Published”.',
    editHint: 'Set Status to “Published” when the course is ready.', previewLabel: 'Course card on your website',
    live: x => x.status === 'published', thumb: x => x.imageUrl,
    subline: x => [x.category === 'digital' ? 'Digital Marketing' : 'YouTube', x.level, x.status === 'published' ? 'published' : 'draft'].filter(Boolean).join(' · '),
    blank: () => ({id: '', title: '', category: 'youtube', format: 'Online', duration: '', level: 'Beginner', priceLabel: '', imageUrl: '', status: 'draft', ctaLabel: 'Enquire about this course', ctaUrl: '/contact', summary: '', content: '', curriculum: []}),
    fields: () => [
      {k: 'title', label: 'Course title', kind: 'text', req: true, max: 140},
      {k: 'id', label: 'Page address (ID)', kind: 'slug', hint: 'Small letters, numbers and dashes. Filled in for you from the title.'},
      {k: 'category', label: 'Course category', kind: 'select', options: () => [['youtube', 'YouTube & Creator Growth'], ['digital', 'Social Media & Digital Marketing']]},
      {k: 'status', label: 'Status', kind: 'select', options: () => STATUS},
      {k: 'format', label: 'Delivery format', kind: 'text', max: 60},
      {k: 'duration', label: 'Duration', kind: 'text', max: 60},
      {k: 'level', label: 'Level', kind: 'text', max: 40},
      {k: 'priceLabel', label: 'Price / label (optional)', kind: 'text', max: 60},
      {k: 'imageUrl', label: 'Cover image', kind: 'image'},
      {k: 'ctaLabel', label: 'Button text', kind: 'text', max: 60},
      {k: 'ctaUrl', label: 'Button link', kind: 'url'},
      {k: 'summary', label: 'Short description', kind: 'area', rows: 3, max: 300, soft: true},
      {k: 'content', label: 'Course overview', kind: 'area', rows: 7},
      {k: 'curriculum', label: 'Curriculum — one module per line', kind: 'lines', rows: 6}
    ],
    preview: (w, s, esc) => !w.title ? '' : `<div class="cl-pv-card">${pv.img(esc, w.imageUrl)}<span class="cl-pv-kick">${esc([w.format, w.duration, w.level].filter(Boolean).join(' · '))}</span><h3>${esc(w.title)}</h3><p>${esc(plain(w.summary, 180))}</p>${w.priceLabel ? `<span class="cl-pv-note">${esc(w.priceLabel)}</span>` : ''}<span class="cl-pv-link">${esc(w.ctaLabel || 'Enquire')} →</span></div>`
  };

  const customSections = {
    key: 'customSections', idPrefix: 'section', single: 'section', a: 'a section', plural: 'Homepage sections', empty: 'No custom sections yet.',
    title: 'Custom Homepage Sections', desc: 'Add extra sections to your homepage without touching any code, and choose where each one appears.',
    editHint: 'Pick a position to place the section on the homepage.', previewLabel: 'How the section looks',
    live: x => x.published !== false, thumb: x => x.imageUrl,
    subline: x => (POSITIONS.find(p => p[0] === (x.position || 'beforeCta')) || ['', ''])[1],
    blank: () => ({id: '', position: 'beforeCta', eyebrow: '', title: '', imageUrl: '', buttonLabel: '', buttonUrl: '', published: true, body: '', items: []}),
    fields: () => [
      {k: 'title', label: 'Section title', kind: 'text', req: true, max: 140},
      {k: 'id', label: 'Section ID', kind: 'slug', hint: 'Small letters, numbers and dashes. Filled in for you from the title.'},
      {k: 'position', label: 'Where it appears', kind: 'select', options: () => POSITIONS},
      {k: 'eyebrow', label: 'Small label above the title', kind: 'text', max: 60},
      {k: 'imageUrl', label: 'Image (optional)', kind: 'image'},
      {k: 'buttonLabel', label: 'Button text (optional)', kind: 'text', max: 60},
      {k: 'buttonUrl', label: 'Button link', kind: 'url'},
      {k: 'body', label: 'Section text — a blank line starts a new paragraph', kind: 'area', rows: 7},
      {k: 'items', label: 'Bullet points — one per line', kind: 'lines', rows: 4},
      {k: 'published', label: 'Show on the website — untick to hide without deleting', kind: 'check'}
    ],
    preview: (w, s, esc) => !w.title ? '' : `<div class="cl-pv-card">${pv.img(esc, w.imageUrl)}<span class="cl-pv-kick">${esc(w.eyebrow || '')}</span><h3>${esc(w.title)}</h3>${pv.paras(esc, w.body, 2)}${(w.items || []).length ? `<ul>${w.items.slice(0, 4).map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${w.buttonLabel ? `<span class="cl-pv-link">${esc(w.buttonLabel)} →</span>` : ''}</div>`
  };

  const customPages = {
    key: 'customPages', idPrefix: 'page', single: 'page', a: 'a page', plural: 'Pages', empty: 'No custom pages yet.',
    title: 'Custom Pages & Navigation', desc: 'Create extra pages and choose whether each one appears in the main menu. A page lives at /pages/your-page-id.',
    editHint: 'Untick “Show on the website” to keep a page private while you write it.', previewLabel: 'Page heading on your website',
    live: x => x.published !== false, thumb: x => x.imageUrl,
    subline: x => '/pages/' + x.id + (x.showInNavigation === false ? '' : ' · in menu'),
    blank: () => ({id: '', title: '', navLabel: '', eyebrow: 'Information', imageUrl: '', showInNavigation: true, published: false, intro: '', content: ''}),
    fields: () => [
      {k: 'title', label: 'Page title', kind: 'text', req: true, max: 140},
      {k: 'id', label: 'Page address (ID)', kind: 'slug', hint: 'The page opens at /pages/ followed by this ID.'},
      {k: 'navLabel', label: 'Menu label', kind: 'text', max: 40, hint: 'Short text for the main menu. Leave empty to use the title.'},
      {k: 'eyebrow', label: 'Small label above the title', kind: 'text', max: 60},
      {k: 'imageUrl', label: 'Featured image (optional)', kind: 'image'},
      {k: 'intro', label: 'Short introduction', kind: 'area', rows: 3, max: 400, soft: true},
      {k: 'content', label: 'Page content — a blank line starts a new paragraph', kind: 'area', rows: 10},
      {k: 'showInNavigation', label: 'Show this page in the main menu', kind: 'check'},
      {k: 'published', label: 'Show on the website — untick to hide without deleting', kind: 'check'}
    ],
    preview: (w, s, esc) => !w.title ? '' : `<div class="cl-pv-card"><span class="cl-pv-kick">${esc(w.eyebrow || '')}</span><h3>${esc(w.title)}</h3><p>${esc(plain(w.intro || w.content, 180))}</p><span class="cl-pv-note">Menu: ${esc(w.navLabel || w.title)} · /pages/${esc(w.id)}</span></div>`
  };

  return {offers, services, blog, faq, courses, customSections, customPages};
}
