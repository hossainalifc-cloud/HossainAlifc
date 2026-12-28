/* Admin-controlled typography and section styling.
   Only values you explicitly set are written to CSS, so an untouched site keeps its original look.
   Every element has its own selector list, so changing one never affects another. */

export const TYPO_ELEMENTS = [
  {key:'mainHeading', group:'Headings', label:'Main heading (hero)', sel:['.hx h1'], sample:'Rank higher on YouTube.'},
  {key:'sectionHeading', group:'Headings', label:'Section headings', sel:['.section-head h2', '.fx-head h2', '.about-text h2', '.page-heading h1', '.cta-band h2'], sample:'Selected work.'},
  {key:'servicesHeading', group:'Headings', label:'Services section heading', sel:['#home-services .section-head h2'], sample:'My All Services'},
  {key:'subheading', group:'Headings', label:'Subheadings & card titles', sel:['.svc-head h3', '.why-card h3', '.process-card h3', '.fx-card h3', '.service-card h3'], sample:'SEO-led execution'},
  {key:'paragraph', group:'Body text', label:'Paragraphs', sel:['.about-text p', '.section-head p', '.fx-head p', '.page-content p', '.detail-panel p'], sample:'I help creators and businesses grow organically.'},
  {key:'description', group:'Body text', label:'Descriptions (hero & cards)', sel:['.hx-lede', '.hx-lede p', '.service-card p', '.why-card p', '.process-card p', '.fx-card p', '.pc-row p'], sample:'Research-led channel and video optimization.'},
  {key:'smallLabel', group:'Body text', label:'Small labels', sel:['.eyebrow', '.fx-eyebrow', '.service-card-kicker', '.hx-by'], sample:'YOUTUBE SEO'},
  {key:'button', group:'Buttons', label:'Buttons', sel:['.btn', '.header-cta', '.learn-link'], sample:'Get a Free Consultation'},
  {key:'portfolioTitle', group:'Portfolio', label:'Portfolio titles', sel:['.pc-body h3', '.project-body h3'], sample:'Subscribers 24K to 108K'},
  {key:'testimonialsHeading', group:'Testimonials', label:'Testimonials section heading', sel:['#home-testimonials .section-head h2'], sample:'Testimonials'},
  {key:'testimonialTitle', group:'Testimonials', label:'Testimonial project / service title', sel:['.tm-title'], sample:'YouTube Channel Growth'},
  {key:'clientName', group:'Testimonials', label:'Client names', sel:['.tm-client'], sample:'Client Name'},
  {key:'testimonialText', group:'Testimonials', label:'Testimonial review text', sel:['.tm-text'], sample:'Excellent experience working with Hossain.'},
  {key:'credentialsHeading', group:'Certifications & Experience', label:'Certifications section heading', sel:['#home-credentials .section-head h2'], sample:'Certifications & Experience'},
  {key:'credentialTitle', group:'Certifications & Experience', label:'Certificate / job title on cards', sel:['.cr-title'], sample:'YouTube SEO'},
  {key:'credentialText', group:'Certifications & Experience', label:'Card description text', sel:['.cr-text'], sample:'Validates professional expertise in YouTube SEO.'},
  {key:'toolsHeading', group:'Homepage extras', label:'"Tools I Use" heading', sel:['.fx-tools .fx-tools-title'], sample:'TOOLS I USE'},
  {key:'openForWork', group:'Homepage extras', label:'"Open for Work" badge text', sel:['.name-badge b', '.avail'], sample:'Open for work'}
];

export const DEVICES = [
  {key:'desktop', label:'Desktop', media:''},
  {key:'tablet', label:'Tablet', media:'(max-width:1024px)'},
  {key:'mobile', label:'Mobile', media:'(max-width:640px)'}
];

export const PROPS = {
  size:    {css:'font-size', unit:'px', min:8, max:96, step:1, label:'Font size'},
  weight:  {css:'font-weight', min:100, max:900, step:100, label:'Font weight'},
  lineHeight: {css:'line-height', min:0.9, max:2.4, step:0.05, label:'Line height'},
  letterSpacing: {css:'letter-spacing', unit:'em', min:-0.1, max:0.4, step:0.005, label:'Letter spacing'},
  align:   {css:'text-align', label:'Text alignment', options:['left', 'center', 'right', 'justify']},
  color:   {css:'color', label:'Text colour'}
};

const num = v => (v === '' || v === null || v === undefined || Number.isNaN(Number(v))) ? null : Number(v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const isColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

function declarations(o = {}) {
  const d = [];
  const size = num(o.size); if (size !== null) d.push(`font-size:${clamp(size, PROPS.size.min, PROPS.size.max)}px`);
  const w = num(o.weight); if (w !== null) d.push(`font-weight:${clamp(Math.round(w / 100) * 100, 100, 900)}`);
  const lh = num(o.lineHeight); if (lh !== null) d.push(`line-height:${clamp(lh, PROPS.lineHeight.min, PROPS.lineHeight.max)}`);
  const ls = num(o.letterSpacing); if (ls !== null) d.push(`letter-spacing:${clamp(ls, PROPS.letterSpacing.min, PROPS.letterSpacing.max)}em`);
  if (PROPS.align.options.includes(o.align)) d.push(`text-align:${o.align}`);
  if (isColor(o.color)) d.push(`color:${o.color}`);
  return d.join(';');
}

/* typography = {elementKey: {desktop:{size,weight,...}, tablet:{...}, mobile:{...}}} */
export function buildTypographyCss(typography = {}) {
  let css = '';
  for (const dev of DEVICES) {
    let block = '';
    for (const el of TYPO_ELEMENTS) {
      const d = declarations(typography?.[el.key]?.[dev.key]);
      if (!d) continue;
      block += el.sel.map(s => `html body ${s}`).join(',') + `{${d.replace(/;/g, ' !important;')} !important}\n`;
    }
    if (block) css += dev.media ? `@media ${dev.media}{\n${block}}\n` : block;
  }
  return css;
}

/* Section spacing / background (per homepage section). */
export const SECTION_STYLE_TARGETS = {
  'about-preview': 'About preview', 'home-services': 'Services', 'home-why': 'Why work with me', 'home-process': 'How I work',
  'home-pricing': 'Pricing packages', 'home-portfolio': 'Portfolio', 'home-testimonials': 'Testimonials', 'home-credentials': 'Certifications & Experience', 'fx-tips': 'YouTube tips', 'home-faq': 'FAQ', 'fx-audit': 'Free audit offer', 'home-cta': 'Final call-to-action'
};
export function buildSectionCss(sectionStyles = {}) {
  let css = '';
  for (const [id, o] of Object.entries(sectionStyles || {})) {
    if (!SECTION_STYLE_TARGETS[id] || !o) continue;
    const d = [];
    const pt = num(o.paddingTop), pb = num(o.paddingBottom);
    if (pt !== null) d.push(`padding-top:${clamp(pt, 0, 240)}px`);
    if (pb !== null) d.push(`padding-bottom:${clamp(pb, 0, 240)}px`);
    if (o.background === 'custom' && isColor(o.backgroundColor)) d.push(`background:${o.backgroundColor}`);
    else if (o.background === 'transparent') d.push('background:transparent');
    if (d.length) css += `html body #${id}{${d.map(x => x + ' !important').join(';')}}\n`;
  }
  return css;
}

export function applyDesignOverrides(site, doc = document) {
  let el = doc.getElementById('ha-design-overrides');
  if (!el) { el = doc.createElement('style'); el.id = 'ha-design-overrides'; doc.head.append(el); }
  el.textContent = buildTypographyCss(site.typography) + buildSectionCss(site.sectionStyles);
}
