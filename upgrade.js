import {normalizeTestimonial} from './testimonials-core.js?v=20261215';
import {TEN_TARGET, DEFAULT_OFFERS} from './pricing.js?v=20270129';
import {UPWORK_REVIEWS} from './testimonials-seed.js?v=20261215';

/* Converts content saved by older versions (payments, tools) into the new editable lists.
   Used by both the public site and the admin panel, before defaults are merged in. */
export function upgradeContent(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  const c = structuredClone(raw);
  upgradeTestimonials(c);
  /* The homepage "Certified" panel used to point at /about#credentials (a section that does not exist); send it to the Certifications & Experience section */
  (c.home?.stats || []).forEach(st => { if (st && st.linkUrl === '/about#credentials') st.linkUrl = '/#home-credentials'; });
  /* The first five example packages are replaced by the current ones, unless they were edited */
  const OLD = 'single-video:$40,ten-videos:$350,channel-audit:Custom quote,channel-seo:Custom quote,growth:Custom quote';
  if (Array.isArray(c.offers) && c.offers.map(o => o.id + ':' + o.priceLabel).join() === OLD) delete c.offers;
  if (c.pricing && c.pricing.title === 'YouTube SEO & Marketing Packages') delete c.pricing;
  /* The one-page order form became two steps: untouched old texts and add-ons take the new defaults */
  const of = c.orderForm;
  if (of) {
    if (of.title === 'Almost there — rank your channel') { delete of.title; delete of.intro; }
    if ((of.addons || []).map(a => a.name + ':' + a.priceLabel).join() === 'Extra Thumbnail Design Pack:Price on request,Deep Competitor Audit:Price on request') delete of.addons;
  }
  const ten = (c.offers || []).find(o => o.id === 'ten-videos');
  if (ten && !c.meta?.tenTarget) { ten.target ||= TEN_TARGET; c.meta = {...(c.meta || {}), tenTarget: 1}; }
  if (c.offers) c.offers = c.offers.filter(o => o.category !== 'research'); /* preview-only packages, replaced by Content Strategy */
  /* Content Strategy packages are added once to an already saved list; deleting them later sticks */
  if (c.offers?.length && !c.meta?.strategyOffers) {
    c.offers.push(...DEFAULT_OFFERS.filter(o => o.category === 'strategy' && !c.offers.some(x => x.id === o.id)).map(o => ({...o, features: [...o.features]})));
    c.meta = {...(c.meta || {}), strategyOffers: 1};
  }
  /* Monetization is the third pricing tab. Sites saved before it existed have no tab name
     and no packages; add both once. Clearing the tab name or deleting a package in Admin sticks. */
  if (!c.meta?.monetizationTab) {
    c.pricing = c.pricing || {};
    if (!String(c.pricing.tabThird || '').trim()) c.pricing.tabThird = 'Monetization';
    if (c.pricing.monetizationReadiness === undefined) c.pricing.monetizationReadiness = true;
    c.meta = {...(c.meta || {}), monetizationTab: 1};
  }
  if (c.offers?.length && !c.meta?.monetizationOffers) {
    c.offers.push(...DEFAULT_OFFERS.filter(o => o.category === 'third' && !c.offers.some(x => x.id === o.id)).map(o => ({...o, features: [...o.features]})));
    c.meta = {...(c.meta || {}), monetizationOffers: 1};
  }
  /* $800 Full Channel Monetization joins the tab once; the Launch plan becomes gap-priced
     ("starting at" $149) instead of a fixed 60-day package. Edited packages are left alone. */
  if (!c.meta?.monetizationV2) {
    const launch = (c.offers || []).find(o => o.id === 'ypp-launch');
    if (launch && launch.priceLabel === '$149' && launch.priceNote === '60 days') { launch.priceNote = 'starting at'; launch.featured = false; if (launch.badge === 'Most Chosen') launch.badge = ''; }
    if (c.offers?.length) {
      /* place Full Channel Monetization right before Revenue Partner, whatever order earlier steps left it in */
      let fi = c.offers.findIndex(o => o.id === 'full-monetization');
      const copy = fi >= 0 ? c.offers.splice(fi, 1)[0] : {...DEFAULT_OFFERS.find(o => o.id === 'full-monetization'), features: [...DEFAULT_OFFERS.find(o => o.id === 'full-monetization').features]};
      const at = c.offers.findIndex(o => o.id === 'revenue-partner');
      if (at >= 0) c.offers.splice(at, 0, copy); else c.offers.push(copy);
    }
    c.pricing = c.pricing || {};
    if (c.pricing.monetizationFullPrice === undefined) c.pricing.monetizationFullPrice = '$800';
    if (c.pricing.monetizationMinPrice === undefined) c.pricing.monetizationMinPrice = '$149';
    c.meta = {...(c.meta || {}), monetizationV2: 1};
  }
  /* The $800 total is budgeted as $300 toward subscribers + $500 toward watch hours.
     Sites saved with only a full price keep the same 37.5% / 62.5% split. */
  if (!c.meta?.monetizationV3) {
    c.pricing = c.pricing || {};
    if (c.pricing.monetizationSubPrice === undefined || c.pricing.monetizationHourPrice === undefined) {
      const fullAmt = Number(String(c.pricing.monetizationFullPrice || '$800').replace(/[$,\s]/g, '')) || 800;
      const subAmt = Math.round(fullAmt * 300 / 800) || 300;
      if (c.pricing.monetizationSubPrice === undefined) c.pricing.monetizationSubPrice = '$' + subAmt;
      if (c.pricing.monetizationHourPrice === undefined) c.pricing.monetizationHourPrice = '$' + Math.max(0, fullAmt - subAmt);
    }
    c.meta = {...(c.meta || {}), monetizationV3: 1};
  }
  /* The research points added to the strategy packages; a list you have edited yourself is left alone */
  const OLD_STRATEGY = {'strategy-single': ['Topic and keyword research', 'Title and thumbnail concept', 'Opening hook ideas', 'Video outline with talking points', 'Call to action and end screen plan'],
    'strategy-ten': ['Everything in Single Video Content Strategy, for 10 videos', 'Target audience and competitor review', 'Content pillars and series ideas', 'Content calendar with publishing schedule', 'Shorts ideas from your long videos']};
  (c.offers || []).forEach(o => { if (OLD_STRATEGY[o.id] && JSON.stringify(o.features) === JSON.stringify(OLD_STRATEGY[o.id])) o.features = [...DEFAULT_OFFERS.find(d => d.id === o.id).features]; });
  const e = c.extras;
  if (!e) return c;
  /* v3.0: the Certifications & Experience section appears right after Testimonials on sites that saved an older order */
  if (Array.isArray(e.homeOrder) && !e.homeOrder.includes('home-credentials')) {
    const at = e.homeOrder.indexOf('home-testimonials');
    e.homeOrder.splice(at >= 0 ? at + 1 : e.homeOrder.length, 0, 'home-credentials');
  }
  /* Binance is added once to sites that saved their payment methods earlier; deleting it later sticks. */
  if (Array.isArray(e.payMethods) && !e.binanceAdded) {
    if (!e.payMethods.some(m => /binance/i.test(m.name || ''))) e.payMethods.push({name:'Binance', type:'Crypto (Binance Pay / USDT)', account:'', instructions:'', link:'', logoUrl:'', color:'#f0b90b', enabled:true});
    e.binanceAdded = true;
  }
  /* Pricing section goes right after Services on sites that saved an older order */
  if (Array.isArray(e.homeOrder) && !e.homeOrder.includes('home-pricing')) {
    const at = e.homeOrder.indexOf('home-services');
    e.homeOrder.splice(at >= 0 ? at + 1 : e.homeOrder.length, 0, 'home-pricing');
  }
  if (e.servicesLayout?.youtube?.tabLabel === 'YouTube SEO') e.servicesLayout.youtube.tabLabel = 'YouTube';
  if (!e.payMethods && e.payments?.items) {
    const colors = {bkash:'#e2136e', nagad:'#f7941d', paypal:'#0a74e6', payoneer:'#ff4800'};
    const p = c.payment || {};
    e.payMethods = e.payments.items.map(name => {
      const k = String(name).toLowerCase().replace(/\s/g, '');
      const pay = k === 'payoneer';
      return {name, type:'', account: pay && p.showPayoneerEmail ? p.payoneerEmail || '' : '', instructions:'',
        link: pay && p.enabled ? p.payoneerPaymentUrl || p.checkoutUrl || '' : '', logoUrl:'', color: colors[k] || '#8a8a96', enabled:true};
    });
    e.paySettings = {enabled: e.payments.enabled !== false};
  }
  if (e.tools?.items) e.tools.items = e.tools.items.map(t => typeof t === 'string' ? {name:t, note:TOOL_NOTES[t] || '', iconUrl:''} : t);
  if (e.tips?.items) e.tips.items = e.tips.items.map(t => typeof t === 'string' ? {text:t, detail:TIP_NOTES[t] || ''} : t);
  if (!e.whyCards && c.copy?.why1Title !== undefined) e.whyCards = [1, 2, 3].map(i => ({title:c.copy[`why${i}Title`] || '', text:c.copy[`why${i}Text`] || ''}));
  if (c.copy) [1, 2, 3].forEach(i => { delete c.copy[`why${i}Title`]; delete c.copy[`why${i}Text`]; });
  if (!(e.textRev >= 21)) {
    for (const [path, [before, after]] of Object.entries(TEXT_REV)) {
      const keys = path.split('.'), last = keys.pop(), node = keys.reduce((o, k) => o?.[k], c);
      if (node && JSON.stringify(node[last]) === JSON.stringify(before)) node[last] = after;
    }
    if (e.openForWork?.color === '#3b82f6') e.openForWork.color = '#22c55e';
    e.textRev = 21;
  }
  /* v3.4: the Services heading is now "My All Services" */
  if (!(e.textRev >= 22)) {
    if (c.copy?.homeServicesTitle === 'Services built to grow your channel.') c.copy.homeServicesTitle = 'My All Services';
    e.textRev = 22;
  }
  /* Newer default wording. Only text that is still an earlier default is replaced; anything you wrote stays. */
  if (!(e.textRev >= 23)) {
    const byline = 'YouTube SEO Specialist · Channel Growth Strategist';
    const ledes = ['I help creators and brands get more search traffic, higher click-through rate and longer watch time — through keyword research, optimized titles and thumbnails, and monetization-ready channel strategy. Every step is organic, policy-safe and backed by YouTube Analytics.',
      'I help creators and brands get more search traffic, more clicks and longer watch time with keyword research, strong titles and thumbnails, and a clear channel strategy.'];
    if (e.hero?.byline === byline) e.hero.byline = byline + ' · Content Strategy Specialist';
    if (ledes.includes(e.hero?.lede)) e.hero.lede = 'I help creators and brands get more search traffic, more clicks and longer watch time.\nFrom niche and topic research to content strategy, titles, thumbnails and channel SEO, every video gets a clear plan. All growth is organic and guided by your YouTube Analytics.';
    if (['Simple pricing for YouTube growth', 'Simple Pricing Plans'].includes(c.pricing?.title)) c.pricing.title = 'Pricing Plan';
    e.textRev = 23;
  }
  return c;
}
const TEXT_REV = {
 "extras.hero.byline": [
  "YouTube SEO & Digital Marketing Specialist",
  "YouTube SEO Specialist & Digital Marketer"
 ],
 "extras.hero.title": [
  "Get your videos found.",
  "Your content deserves"
 ],
 "extras.hero.titleAccent": [
  "Grow a channel that lasts.",
  "to be discovered."
 ],
 "extras.hero.lede": [
  "I help creators and businesses rank in search, earn more relevant views and build sustainable growth, using research-led YouTube SEO and organic marketing.",
  "I turn quiet channels into searchable, clickable and watchable ones. With keyword research, sharp packaging and honest analytics, your videos reach the people already looking for them."
 ],
 "extras.hero.points": [
  [
   "Organic methods only",
   "No bots or fake views",
   "Clear reporting"
  ],
  [
   "Search-first YouTube SEO",
   "100% organic, policy-safe growth",
   "Clear reports, no guesswork"
  ]
 ],
 "copy.homeServicesTitle": [
  "Everything your channel needs.",
  "Services built to grow your channel."
 ],
 "copy.homeServicesIntro": [
  "YouTube is my core. Social media services support it.",
  "From keyword research to promotion, every service has one goal: helping the right viewers find you."
 ],
 "copy.whyTitle": [
  "A clear strategy, genuine growth, and transparent communication",
  "Strategy you can see. Growth you can trust."
 ],
 "copy.whyIntro": [
  "YouTube is the primary focus. Every activity is tied to channel goals and relevant audience discovery.",
  "Every decision is backed by research and your own channel data, and explained in plain language."
 ],
 "home.aboutText": [
  "I’m a YouTube SEO & Digital Marketing Specialist focused on helping creators, businesses, and brands grow organically. My core work is YouTube SEO, channel growth, monetization preparation, and result-driven marketing strategies.",
  "I’m a YouTube SEO & Digital Marketing Specialist. I help creators, businesses and brands get found, earn the click and keep viewers watching, through research-led optimization and organic marketing that respects platform policies."
 ],
 "copy.ctaTitle": [
  "Ready to grow your YouTube channel?",
  "Let’s make your next video easier to find."
 ],
 "copy.ctaText": [
  "Tell me about your goals and let’s discuss a practical way forward.",
  "Share your channel link and goals. I’ll suggest a clear, practical next step."
 ]
};
export const TOOL_NOTES = {
  'Photoshop':'Thumbnail design and photo editing', 'Illustrator':'Logos, banners and vector graphics',
  'Canva':'Quick thumbnails and social posts', 'CapCut':'Shorts and short-form video editing',
  'Excel':'Keyword and performance sheets', 'Google Sheets':'Content calendar and shared reports',
  'VidIQ':'Keyword research and SEO scoring', 'TubeBuddy':'Tag research and video optimization',
  'YouTube Studio':'Analytics, CTR and audience retention', 'Google Analytics':'Traffic and referral tracking',
  'Google Trends':'Spotting rising search topics', 'Premiere Pro':'Long-form video editing',
  'After Effects':'Motion graphics and animation'
};

const TIP_NOTES = {"Put your main keyword in the first words of the title.": "Search and viewers both read the start of a title first.", "Design thumbnails that stay clear at a tiny size.": "Shrink it to phone size. If you cannot read it at a glance, simplify.", "Hook viewers in the first 5 seconds.": "Show the promise of the video before any long intro.", "Use a few relevant tags and focus more on title and thumbnail.": "Tags are a minor signal. Your title and thumbnail do the heavy lifting.", "Write the first two lines of your description for people and search.": "Say what the video covers in plain words, with your main phrase once.", "Check audience retention and fix the drop-off points.": "Find where viewers leave and tighten that part in the next video.", "Upload on a schedule your audience can rely on.": "A steady rhythm you can keep beats a burst you cannot.", "Study competitors' top videos, then make yours better.": "Note the topic, hook and thumbnail, then add something they missed.", "Use playlists to keep viewers watching your channel.": "Order videos so the next one is the natural thing to watch.", "Test new titles and thumbnails on videos that underperform.": "Change one thing at a time so you know what made the difference.", "Add end screens and cards to send viewers to your next video.": "Point to one closely related video, not a random one.", "Reply to early comments to build community and engagement.": "Early conversations show new viewers that someone is there."};

/* Testimonials: normalise old records (status approved -> published, ids) and add the 20 sample drafts exactly once.
   The marker meta.testimonialSamplesSeeded stops them coming back after you delete or replace them. */
function upgradeTestimonials(c) {
  const list = (Array.isArray(c.testimonials) ? c.testimonials : []).map(normalizeTestimonial);
  const seen = new Set();
  /* The 20 fictional sample reviews are gone for good: any record still flagged as a sample is dropped. */
  c.testimonials = list.filter(t => t.isSample !== true && !seen.has(t.id) && seen.add(t.id));
  /* The owner's genuine Upwork reviews are added exactly once; after that they are ordinary, editable records. */
  if (!c.meta?.upworkReviewsSeeded) {
    c.testimonials = [...UPWORK_REVIEWS.filter(r => !seen.has(r.id)).map(r => normalizeTestimonial(structuredClone(r))), ...c.testimonials];
    c.meta = {...(c.meta || {}), upworkReviewsSeeded: 1, testimonialSamplesSeeded: 1};
  }
}
