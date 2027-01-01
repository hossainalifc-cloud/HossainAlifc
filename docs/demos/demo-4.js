/* HA / Core — data-driven Red & Black demo.
   Reads the SAME data as the live website: site-data.js + Supabase site_content via backend.js.
   Nothing here writes to the live site. */
import {DEFAULT_SITE} from '../../site-data.js';
import {upgradeContent} from '../../upgrade.js';
import {loadSiteContent} from '../../backend.js';
import {collectPublicTestimonials,computeRatingStats} from '../../testimonials-core.js';

const $=s=>document.querySelector(s);
const esc=(v='')=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset=u=>{const s=String(u||'').trim();if(!s)return '';if(/^(https?:|data:|\/)/i.test(s))return s;return '/'+s;};
const safeUrl=u=>/^https?:\/\//i.test(String(u||'').trim())?String(u).trim():'';
const safeLink=u=>{const s=String(u||'').trim();if(/^https?:\/\//i.test(s)||/^mailto:/i.test(s))return s;if(/^#/.test(s))return s;return '';};
const paras=arr=>(arr||[]).map(x=>`<p>${esc(x)}</p>`).join('');
const mergeDefaults=(base,incoming)=>{if(!incoming||typeof incoming!=='object')return structuredClone(base);const out=Array.isArray(base)?(Array.isArray(incoming)?incoming:structuredClone(base)):{...base};if(Array.isArray(base))return out;for(const k of Object.keys(base)){if(incoming[k]===undefined)continue;if(base[k]&&typeof base[k]==='object'&&!Array.isArray(base[k]))out[k]=mergeDefaults(base[k],incoming[k]);else out[k]=incoming[k];}for(const k of Object.keys(incoming))if(!(k in out))out[k]=incoming[k];return out;};

/* Proposed new data block. When you add `monetization` to site-data.js / Admin later,
   this demo will automatically display YOUR values instead of these defaults. */
const MONETIZATION_DEFAULT={
  enabled:true,
  eyebrow:'YouTube Monetization',
  title:'A clear path from eligible to earning.',
  intro:'One-time and ongoing monetization support, built on YouTube’s policies. Approval, eligibility and earnings are decided by YouTube and are never guaranteed.',
  tiers:[
    {id:'monetization-audit',name:'Monetization Readiness Audit',priceLabel:'$49',priceNote:'one-time',description:'Know the exact gap between your channel and a clean YPP application.',features:['YPP eligibility & watch-hour gap report','Ad-safety and policy-risk scan','Content, metadata and packaging review','30-day prioritized action roadmap','45-minute walkthrough call']},
    {id:'ypp-launch',name:'YPP Launch Accelerator',priceLabel:'$149',priceNote:'60 days',featured:true,description:'Done-with-you optimization toward a well-prepared monetization application.',features:['Public watch-hour growth plan','SEO optimization on up to 12 videos','Title, thumbnail and playlist upgrades','Policy and ad-safety checklist','Bi-weekly check-ins + application support','Monthly performance report']},
    {id:'revenue-partner',name:'Revenue Partner',priceLabel:'$399',priceNote:'per month',description:'Ongoing growth and revenue management for channels operating like a business.',features:['Continuous SEO and content strategy','Ad placement & mid-roll guidance','Shorts, Memberships and diversification','Monthly RPM, CTR and retention review','Priority WhatsApp and strategy call']}
  ],
  addons:[['Channel Branding','$79'],['Ad-Safety Cleanup','$69'],['Shorts Monetization Setup','$59'],['Revenue Diversification','$99']],
  readinessTitle:'Monetization Readiness',
  readinessNote:'Move the sliders to your channel’s current numbers. This measures eligibility progress only — it is not an income projection or a guarantee.'
};

/* Full inventory of the live admin panel (7 groups, 38 panels), for the analysis drawer */
const ADMIN_OPTIONS=[
 ['Start',[['Dashboard','overview'],['Orders & messages (Inbox)','leads / bookings / reviews']]],
 ['Orders & money',[['Prices & packages','offers'],['Order page & niches','orderForm'],['Payment methods','payment']]],
 ['Home page',[['Homepage text','home'],['Name, photo & menu','brand / nav'],['Open for Work badge','extras.openForWork'],['Tools I use','extras.tools'],['Slider speed','speed'],['Arrange sections','homeVisibility / order'],['Your own sections','customSections']]],
 ['My work',[['About me','about'],['Services','services'],['Portfolio','portfolio'],['Client reviews','testimonials'],['Certificates & experience','credentials'],['Blog','blog'],['FAQ','faq'],['Courses','courses']]],
 ['Contact',[['Contact & social','contact / social'],['Booking times','booking'],['Email notifications','notify']]],
 ['Text & design',[['Edit any text','copy (168 strings)'],['Button texts','copy / orderForm'],['Fonts & sizes','typography'],['Colours & design','extras / theme'],['Uploaded images','media']]],
 ['Settings',[['Google SEO & legal','seo / legal'],['New pages','customPages'],['Publish & history','versions'],['Language & account','account']]]
];

let site=structuredClone(DEFAULT_SITE), remote=false, isDraft=false;
const vis=(k)=>site.homeVisibility?.[k]!==false;

function renderHeader(){
  const b=site.brand,n=site.nav,v=site.navVisibility||{},ofw=site.extras?.openForWork||{},logo=asset(b.logoUrl||'assets/hossain-ali-profile.webp');
  const tops=(site.services||[]).filter(x=>x.published!==false&&!x.parentId);
  const drop=(list)=>list.map(s=>`<a href="#services" data-detail="service" data-id="${esc(s.id)}"><span style="color:var(--red)">${esc(s.icon||'↗')}</span>${esc(s.name)}</a>`).join('');
  const navLinks=[
    v.home!==false?`<a href="#top">${esc(n.home||'Home')}</a>`:'',
    v.about!==false?`<a href="#about">${esc(n.about||'About Me')}</a>`:'',
    `<div class="drop"><button type="button">${esc(n.services||'Services')} <span>▾</span></button><div class="drop-menu">${drop(tops.filter(x=>x.category==='youtube'))}${drop(tops.filter(x=>x.category!=='youtube'))}<a class="all" href="#services">${esc(site.copy?.dropdownAll||'View all services')} →</a></div></div>`,
    v.portfolio!==false?`<a href="#portfolio">${esc(n.portfolio||'Portfolio')}</a>`:'',
    v.testimonials!==false?`<a href="#testimonials">${esc(n.testimonials||'Testimonials')}</a>`:'',
    v.pricing!==false?`<a href="#monetization">${esc(n.pricing||'Pricing')}</a>`:'',
    v.blog!==false&&(site.blog||[]).length?`<a href="#blog">${esc(n.blog||'Blog')}</a>`:'',
    v.contact!==false?`<a href="#contact">${esc(n.contact||'Contact')}</a>`:''
  ].join('');
  const theme=document.documentElement.dataset.theme==='light'?'☾':'☀';
  $('#header-row').innerHTML=`<a class="brand" href="#top"><img src="${esc(logo)}" alt="${esc(b.name)}"><span><b>${esc(b.name)}</b><small>${esc(b.tagline)}</small></span></a>
    ${ofw.enabled!==false&&(ofw.position==='header'||ofw.position==='both')?`<span class="ofw"><i style="background:${esc(ofw.color||'#22c55e')}"></i>${esc(ofw.label||'Open for work')}</span>`:''}
    <nav class="main">${navLinks}</nav>
    <div class="hacts"><button class="tgl" id="themeBtn" title="Switch theme" aria-label="Switch theme">${theme}</button>
    <a class="btn btn-r" href="#contact">${esc(n.headerCta||'Free Channel Audit')} <span>↗</span></a>
    <button class="menu-btn" id="menuBtn" aria-label="Open menu">☰</button></div>`;
  $('#drawer-nav').innerHTML=navLinks.replace(/class="drop-menu"/g,'class="drop-menu" style="position:static;display:grid;border:0;box-shadow:none;background:transparent"');
  $('#themeBtn').onclick=()=>{const t=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=t;try{localStorage.setItem('ha-theme',t)}catch(e){}renderHeader();};
  $('#menuBtn').onclick=()=>$('#drawer').classList.add('open');
}

function renderHero(){
  const h=site.home,c=site.copy||{},ofw=site.extras?.openForWork||{},v=h.videoSpotlight||{};
  const stats=(h.stats||[]).map(s=>`<a class="stat reveal" href="#contact"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></a>`).join('');
  const exp=(h.expertise||[]).map(x=>`<span>${esc(x)}</span>`).join('');
  const thumb=asset(v.thumbnailUrl)||(/^[A-Za-z0-9_-]{11}$/.test((v.youtubeUrl||'').split('/').pop())?`https://i.ytimg.com/vi/${v.youtubeUrl.split('/').pop()}/hqdefault.jpg`:'');
  const vid=v.enabled?`<button type="button" class="vid-card" data-cta><span class="vid-thumb">${thumb?`<img src="${esc(thumb)}" alt="">`:''}<b>▶</b></span><span><strong>${esc(v.title||'Client Video Review')}</strong><small>${esc(v.subtitle||'Watch a client review on YouTube')}</small></span></button>`:'';
  return `<section class="hero" id="top"><div class="wrap hero-grid">
    <div class="reveal">
      <div class="hero-badge"><i></i>${esc(h.badge||'')}</div>
      <div class="hero-role">${esc(h.nameLine||site.brand.name)} — <span class="red">${esc(h.roleLead||'')}</span>${esc(h.roleRest||'')}</div>
      <h1>${esc(h.headline||'')} <span class="red">${esc(h.highlight||'')}</span></h1>
      <p class="lead">${esc(h.intro||'')}</p>
      ${ofw.enabled!==false&&(ofw.position==='hero'||ofw.position==='both')?`<div style="margin-top:18px"><span class="ofw"><i></i>${esc(ofw.label||'Open for work')}</span></div>`:''}
      <div class="act"><a class="btn btn-r" href="${esc(h.primaryCtaUrl||'/consultation')}" data-navlink>${esc(h.primaryCta||'Get a Free Consultation')} →</a>
        <a class="btn btn-o" href="${esc(h.secondaryCtaUrl||'/portfolio')}" data-navlink>${esc(h.secondaryCta||'View My Portfolio')}</a></div>
      <div class="expertise">${exp}</div>
    </div>
    <div class="hero-visual reveal"><img class="portrait" style="--home-frame:${esc(h.aboutImageFrameColor||'#c93a36')}" src="${esc(asset(h.aboutImage||h.brand?.logoUrl||site.brand.logoUrl))}" alt="${esc(site.brand.name)}">${vid}</div>
  </div><div class="wrap"><div class="stats">${stats}</div></div></section>`;
}

function renderAbout(){
  const a=site.about,h=site.home,c=site.copy||{};
  return `<section id="about"><div class="wrap about-grid">
    <div class="reveal"><span class="eyebrow">${esc(a.eyebrow||h.aboutEyebrow||'About Me')}</span><h2 style="margin:14px 0 16px">${esc(a.title||h.aboutTitle||'')}</h2>
      <div class="prose">${paras(a.paragraphs?.length?a.paragraphs:[h.aboutText||''])}</div>
      <div class="chips">${(a.credentials||[]).map(x=>`<span class="chip">${esc(x)}</span>`).join('')}${(a.approach||[]).map(x=>`<span class="chip">${esc(x)}</span>`).join('')}</div>
      <div class="act"><a class="btn btn-o" href="#contact" data-navlink>${esc(h.aboutButton||c.aboutPrimary||'Learn More About Me')} →</a></div>
    </div>
    <div class="card reveal" style="padding:26px"><h3>${esc(c.aboutCredentials||'Credentials')}</h3>
      <ul style="list-style:none;padding:0;margin:16px 0;display:grid;gap:10px;color:var(--mut);font-size:13.5px">${(a.credentials||[]).map(x=>`<li><span class="red">✓</span> ${esc(x)}</li>`).join('')}</ul>
      <h3 style="margin-top:24px">${esc(c.aboutApproach||'Approach')}</h3>
      <ul style="list-style:none;padding:0;margin:16px 0 0;display:grid;gap:10px;color:var(--mut);font-size:13.5px">${(a.approach||[]).map(x=>`<li><span class="red">→</span> ${esc(x)}</li>`).join('')}</ul>
    </div>
  </div></section>`;
}

function renderServices(){
  const c=site.copy||{},all=site.services||[],tops=all.filter(x=>x.published!==false&&!x.parentId);
  const y=tops.filter(x=>x.category==='youtube'),d=tops.filter(x=>x.category!=='youtube');
  const card=s=>{const kids=all.filter(x=>x.parentId===s.id&&x.published!==false);
    return `<article class="card scard reveal" data-detail="service" data-id="${esc(s.id)}" tabindex="0"><div class="ico">${esc(s.icon||'↗')}</div>
      <h3>${esc(s.name)}</h3><p>${esc(s.summary||'')}</p>
      ${kids.length?`<div class="subs">${kids.map(k=>`<a href="#services" data-detail="service" data-id="${esc(k.id)}">↳ ${esc(k.name)}</a>`).join('')}</div>`:''}
      <span class="more">${esc(c.learnMore||'Learn More')} →</span></article>`;};
  return `<section id="services"><div class="wrap">
    <div class="sh reveal"><span class="eyebrow">${esc(c.homeServicesEyebrow||'Services')}</span><h2 style="margin-top:12px">${esc(c.homeServicesTitle||'My All Services')}</h2><p>${esc(c.homeServicesIntro||'')}</p></div>
    <div class="tabs reveal"><button class="tab on" data-stab="youtube">${esc(c.dropdownYoutubeTitle||'YouTube Growth & SEO')}</button><button class="tab" data-stab="digital">${esc(c.dropdownDigitalTitle||'Digital Marketing')}</button><button class="tab" data-stab="all">${esc(site.nav?.services||'All Services')} (${tops.length})</button></div>
    <div class="sgrid" id="svcGrid">${y.map(card).join('')}</div>
  </div></section>`;
}

function renderWhyProcessTools(){
  const c=site.copy||{},e=site.extras||{},w=e.whyCards||[],hw=e.howItWorks||{},tools=e.tools||{},tips=e.tips||{};
  const p=[1,2,3,4].map(i=>`<div class="card icard reveal"><div class="n">0${i}</div><h3>${esc(c['process'+i+'Title']||'')}</h3><p>${esc(c['process'+i+'Text']||'')}</p></div>`).join('');
  const toolItems=(tools.items||[]).map(t=>`<div class="tool"><b>${esc(t.name)}</b>${t.note?`<small>${esc(t.note)}</small>`:''}</div>`).join('');
  return `${vis('why')?`<section id="why"><div class="wrap"><div class="sh reveal"><span class="eyebrow">${esc(c.whyEyebrow||'Why Choose Me')}</span><h2 style="margin-top:12px">${esc(c.whyTitle||'')}</h2><p>${esc(c.whyIntro||'')}</p></div>
    <div class="cards3">${w.map((x,i)=>`<div class="card icard reveal"><div class="n">0${i+1}</div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('')}</div></div></section>`:''}
  ${vis('process')?`<section id="process"><div class="wrap"><div class="sh reveal"><span class="eyebrow">${esc(c.processEyebrow||'How I Work')}</span><h2 style="margin-top:12px">${esc(c.processTitle||'')}</h2></div><div class="cards4">${p}</div></div></section>`:''}
  ${tools.enabled!==false&&toolItems?`<div class="marquee"><div class="track">${toolItems}${toolItems}</div></div>`:''}
  ${hw.enabled!==false?`<section id="how"><div class="wrap"><div class="sh reveal"><span class="eyebrow">${esc(hw.eyebrow||'How I work')}</span><h2 style="margin-top:12px">${esc(hw.title||'')}</h2><p>${esc(hw.intro||'')}</p></div>
    <div class="cards4">${(hw.steps||[]).map((s,i)=>`<div class="card icard reveal"><div class="n">0${i+1}</div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join('')}</div></div></section>`:''}
  ${tips.enabled!==false?`<section id="tips"><div class="wrap"><div class="sh reveal"><span class="eyebrow">${esc(tips.eyebrow||'YouTube tips')}</span><h2 style="margin-top:12px">${esc(tips.title||'')}</h2><p>${esc(tips.intro||'')}</p></div>
    <div class="cards3">${(tips.items||[]).slice(0,6).map(t=>`<div class="card icard reveal"><h3>${esc(t.text)}</h3><p>${esc(t.detail||'')}</p></div>`).join('')}</div></div></section>`:''}`;
}

/* NEW: monetization pricing + readiness percentage */
function renderMonetization(){
  const m=site.monetization||MONETIZATION_DEFAULT;
  if(m.enabled===false)return '';
  return `<section class="money" id="monetization"><div class="wrap">
    <div class="sh reveal"><span class="eyebrow">NEW · ${esc(m.eyebrow||'YouTube Monetization')}</span><h2 style="margin-top:12px">${esc(m.title||'')}</h2><p>${esc(m.intro||'')}</p></div>
    <div class="tiers">${(m.tiers||[]).map((t,i)=>`<article class="card mtier reveal ${t.featured?'feat':''}">
      ${t.featured?'<span class="pop">Most Chosen</span>':''}
      <div class="k">0${i+1} · Monetization</div><h3>${esc(t.name)}</h3><p class="d">${esc(t.description||'')}</p>
      <div class="price">${esc(t.priceLabel)}<small> / ${esc(t.priceNote||'')}</small></div>
      <ul>${(t.features||[]).map(f=>`<li>${esc(f)}</li>`).join('')}</ul>
      <button class="btn ${t.featured?'btn-r':'btn-o'}" data-cta>${esc(site.copy?.hireButton||'Get Started')} →</button>
    </article>`).join('')}</div>
    <div class="card readiness reveal"><div>
      <span class="eyebrow">NEW · READINESS %</span><h3>${esc(m.readinessTitle||'Monetization Readiness')}</h3>
      <p>${esc(m.readinessNote||'')}</p>
      <div class="slider"><label>Public subscribers <b id="mSubsV">420</b></label><input id="mSubs" type="range" min="0" max="2000" value="420" step="10"></div>
      <div class="slider"><label>Valid public watch hours (12 months) <b id="mHrsV">1,200 h</b></label><input id="mHrs" type="range" min="0" max="6000" value="1200" step="100"></div>
    </div><div>
      <div style="font-size:11px;font-weight:800;color:var(--mut);letter-spacing:.12em">TOTAL ELIGIBILITY PROGRESS</div>
      <div class="rpct" id="mPct">0%</div><div class="rmeter"><i id="mBar"></i></div>
      <div class="rsplit"><div>Subscribers / 1,000<b id="mSubPct">0%</b></div><div>Watch hours / 4,000<b id="mHrPct">0%</b></div></div>
      <div class="rrec">Suggested starting point<b id="mRec">—</b></div>
      <button class="btn btn-r" data-cta>${esc(site.nav?.consultation||'Get a Free Consultation')} →</button>
    </div></div>
    ${(m.addons||[]).length?`<div class="qbar"><b>Add-ons:</b>${m.addons.map(([n,p])=>`<span class="chip">${esc(n)} <b style="color:var(--red)">${esc(p)}</b></span>`).join('')}</div>`:''}
  </div></section>`;
}

/* EXISTING offers & pricing — kept from real data */
function renderOffers(){
  const p=site.pricing||{},offers=(site.offers||[]).filter(x=>x.published!==false);
  if(p.enabled===false)return '';
  const tabs=[p.tabYoutube,p.tabStrategy,p.tabThird].filter(Boolean);
  const tiers=(p.tiers||[]).map(x=>String(x).split('=').map(Number)).filter(([n,pr])=>n>1&&pr>0).sort((a,b)=>a[0]-b[0]);
  const catOf=t=>!t||t.toLowerCase().includes('youtube')?'youtube':t.toLowerCase().includes('strateg')?'strategy':t.toLowerCase().includes('custom')?'custom':'other';
  const byTab=t=>{const k=catOf(t);if(k==='youtube')return p.tabYoutube;if(k==='strategy')return p.tabStrategy;return p.tabThird||p.tabYoutube;};
  return `<section id="pricing"><div class="wrap">
    <div class="sh reveal"><span class="eyebrow">${esc(p.eyebrow||'Pricing Plan')}</span><h2 style="margin-top:12px">${esc(p.title||'Pricing Plan')}</h2><p>${esc(p.intro||'')}</p></div>
    <div class="tabs reveal">${tabs.map((t,i)=>`<button class="tab ${i===0?'on':''}" data-otab="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="offers" id="offerGrid"></div>
    ${tiers.length?`<div class="qbar"><b>Quantity discount (per video):</b>${tiers.map(([n,pr])=>`<span class="chip">${n} videos = $${pr}/video</span>`).join('')}</div>`:''}
    ${p.channelPrice?`<div class="qbar"><b>${esc(p.channelLabel||'Channel edit')}:</b> <span class="chip">${esc(p.channelPrice)}</span></div>`:''}
    <div class="steps-row">${(p.steps||[]).map((s,i)=>`<div class="card icard reveal"><div class="n">0${i+1}</div><p>${esc(s)}</p></div>`).join('')}</div>
    ${p.disclaimer?`<div class="disc">${esc(p.disclaimer)}</div>`:''}
  </div></section>`;
}

function renderPortfolio(){
  const c=site.copy||{},items=(site.portfolio||[]).filter(x=>x.published!==false);
  const cats=[...new Set(items.map(x=>x.category).filter(Boolean))];
  return `<section id="portfolio"><div class="wrap">
    <div class="sh reveal"><span class="eyebrow">${esc(c.portfolioEyebrow||'Portfolio')}</span><h2 style="margin-top:12px">${esc(c.portfolioTitle||'Selected Work')}</h2><p>${esc(c.portfolioIntro||'')}</p></div>
    <div class="filters reveal"><button class="fbtn on" data-filter="all">All (${items.length})</button>${cats.map(x=>`<button class="fbtn" data-filter="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <div class="pgrid" id="pgrid">${items.map(p=>`<article class="card pcard reveal" data-cat="${esc(p.category||'')}" data-detail="project" data-id="${esc(p.id)}" tabindex="0">
      <img src="${esc(asset(p.imageUrl))}" alt="${esc(p.title)}" loading="lazy">
      <div class="pt"><div class="pc">${esc(p.category||'Project')}</div><h3>${esc(p.title)}</h3><p>${esc(p.overview||'')}</p></div>
    </article>`).join('')}</div>
  </div></section>`;
}

function renderCredentials(){
  const cr=site.credentials||{};if(cr.enabled===false)return '';
  const cols=[['certifications',cr.certifications||[]],['employment',cr.employment||[]],['other',cr.other||[]]];
  return `<section id="credentials"><div class="wrap">
    <div class="sh reveal"><span class="eyebrow">${esc(cr.eyebrow||'Certifications & Experience')}</span><h2 style="margin-top:12px">${esc(cr.title||'')}</h2><p>${esc(cr.intro||'')}</p></div>
    <div class="creds">${cols.flatMap(([k,arr])=>arr.map(x=>`<div class="card cred reveal"><div class="pc red" style="font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase">${esc(k)}</div><b style="margin-top:8px">${esc(x.title||x.name||'')}</b><small>${esc([x.provider,x.company,x.period,x.issuer].filter(Boolean).join(' · '))}</small>${x.link?`<div style="margin-top:10px"><a class="red" style="font-size:12px;font-weight:700" href="${esc(safeUrl(x.link))}" target="_blank" rel="noopener">${esc(cr.viewCertificateLabel||'View certificate')} ↗</a></div>`:''}</div>`)).join('')}</div>
  </div></section>`;
}

function renderTestimonials(){
  const c=site.copy||{},ts=site.testimonialSettings||{};
  const pub=collectPublicTestimonials(site.testimonials||[],[]);
  const st=computeRatingStats(pub);
  return `<section id="testimonials"><div class="wrap">
    <div class="sh reveal"><span class="eyebrow">${esc(c.testimonialEyebrow||'Client Feedback')}</span><h2 style="margin-top:12px">${esc(c.testimonialsPageTitle||'Client Feedback')}</h2>
      <p>${st.count?`★ ${esc(st.display)}/5 · ${st.count} ${esc(ts.reviewWord||'Review')}${st.count>1?(ts.reviewsWord||'s'):''}`:esc(c.testimonialEmptyText||'Verified client reviews will appear here once published.')}</p></div>
    ${pub.length?`<div class="rgrid">${pub.map(t=>`<div class="card review reveal"><div class="stars">${'★'.repeat(Number(t.rating)||5)}</div><p>${esc(t.text)}</p><b>${esc(t.client)}</b><small>${esc(t.project||'')}</small></div>`).join('')}</div>`:`<div class="empty">${esc(c.testimonialEmptyTitle||'No Ratings Yet')} — ${esc(c.testimonialEmptyText||'Your published reviews from Admin → Client Reviews appear here automatically.')}</div>`}
  </div></section>`;
}

function renderFaqBlogCustom(){
  const c=site.copy||{};
  const faq=(site.faq||[]).filter(x=>x.published!==false);
  const blog=(site.blog||[]).filter(x=>x.status==='published'||x.published!==false);
  const cs=(site.customSections||[]).filter(x=>x.published!==false);
  return `${cs.map(x=>`<section><div class="wrap"><div class="card reveal" style="padding:32px"><span class="eyebrow">${esc(x.eyebrow||'')}</span><h2 style="margin:12px 0">${esc(x.title||'')}</h2><div class="prose">${paras(String(x.body||'').split(/\n\s*\n/))}</div></div></div></section>`).join('')}
  ${vis('faq')&&faq.length?`<section id="faq"><div class="wrap"><div class="sh reveal"><span class="eyebrow">${esc(c.homeFaqEyebrow||'FAQ')}</span><h2 style="margin-top:12px">${esc(c.homeFaqTitle||'Frequently Asked Questions')}</h2></div>
    <div class="faq">${faq.map(f=>`<div class="f reveal"><button type="button">${esc(f.q||f.question)} <span>+</span></button><div class="a"><p>${esc(f.a||f.answer)}</p></div></div>`).join('')}</div></div></section>`:''}
  ${blog.length?`<section id="blog"><div class="wrap"><div class="sh reveal"><span class="eyebrow">Blog</span><h2 style="margin-top:12px">${esc(c.blogPageTitle||'Blog')}</h2><p>${esc(c.blogPageIntro||'')}</p></div>
    <div class="cards3">${blog.map(b=>`<article class="card icard reveal" data-detail="blog" data-id="${esc(b.id)}" tabindex="0"><h3>${esc(b.title)}</h3><p>${esc(b.excerpt||'')}</p></article>`).join('')}</div></div></section>`:''}`;
}

function renderContact(){
  const ct=site.contact||{},so=site.social||{},c=site.copy||{};
  const links=Object.entries(so).filter(([k,v])=>safeUrl(v)).map(([k,v])=>`<a href="${esc(safeUrl(v))}" target="_blank" rel="noopener">${esc(k)} ↗</a>`).join('');
  return `<section id="contact"><div class="wrap contact-grid">
    <div class="card contact-card reveal"><span class="eyebrow">${esc(c.contactInfoTitle||'Get in Touch')}</span><h2 style="margin:14px 0 10px">${esc(ct.formTitle||'Tell me about your project')}</h2>
      <p class="muted" style="font-size:13.5px">${esc(ct.formIntro||'')}</p>
      <div style="margin-top:20px;display:grid;gap:8px;font-size:13.5px">
        ${ct.phone?`<div>☏ <a href="tel:${esc(ct.phone)}">${esc(ct.phone)}</a></div>`:''}
        ${ct.email?`<div>✉ <a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a></div>`:''}
        ${ct.location?`<div>⌖ ${esc(ct.location)}</div>`:''}
      </div><div class="socials">${links}</div>
      ${ct.replyTimeNote?`<p class="muted" style="font-size:12px;margin-top:18px">${esc(ct.replyTimeNote)}</p>`:''}
    </div>
    <div class="card contact-card reveal"><h3>${esc(ct.formTitle||'Send a message')}</h3>
      <form class="cform" id="demoForm" style="margin-top:16px">
        <input name="name" placeholder="Your name" required><input name="email" placeholder="Email or WhatsApp" required>
        <select name="budget"><option value="">Budget (optional)</option>${(ct.budgetOptions||[]).map(x=>`<option>${esc(x)}</option>`).join('')}</select>
        <textarea name="msg" rows="4" placeholder="Tell me about your channel or project" required></textarea>
        <button class="btn btn-r" type="submit">${esc(site.copy?.hireSubmitButton||'Send message')} →</button>
        <small class="muted">${esc(ct.spamNote||'')}</small>
      </form>
    </div>
  </div></section>`;
}

function renderFooter(){
  const b=site.brand,n=site.nav||{},c=site.copy||{},ct=site.contact||{},tops=(site.services||[]).filter(x=>x.published!==false&&!x.parentId).slice(0,4);
  $('#footer').innerHTML=`<div class="wrap"><div class="fgrid">
    <div><div class="brand" style="margin-bottom:14px"><img src="${esc(asset(b.logoUrl))}" alt=""><span><b>${esc(b.name)}</b><small>${esc(b.tagline)}</small></span></div>
      <p>${esc(b.footerIntro||'')}</p></div>
    <div><h4>${esc(c.footerExplore||'Explore')}</h4><ul class="flist"><li><a href="#about">${esc(n.about||'About Me')}</a></li><li><a href="#services">${esc(n.services||'Services')}</a></li><li><a href="#portfolio">${esc(n.portfolio||'Portfolio')}</a></li><li><a href="#monetization">Monetization</a></li></ul></div>
    <div><h4>${esc(c.footerYoutube||'YouTube Services')}</h4><ul class="flist">${tops.map(s=>`<li><a href="#services" data-detail="service" data-id="${esc(s.id)}">${esc(s.name)}</a></li>`).join('')}</ul></div>
    <div><h4>${esc(c.footerGetInTouch||'Get in Touch')}</h4><ul class="flist"><li>${ct.phone?esc(ct.phone):''}</li><li>${ct.location?esc(ct.location):''}</li><li><a href="#contact">${esc(c.footerBooking||'Book a consultation')} ↗</a></li></ul></div>
  </div><div class="fbot"><span>${esc(String(b.copyright||'').replaceAll('{year}',String(new Date().getFullYear())))}</span><span><a href="index.html">← Demo Gallery</a> · Data-driven demo using your live content</span></div></div>`;
}

function render(){
  renderHeader();
  const parts=[renderHero()];
  if(vis('about'))parts.push(renderAbout());
  parts.push(renderServices(),renderWhyProcessTools(),renderMonetization(),renderOffers());
  if(vis('portfolio'))parts.push(renderPortfolio());
  parts.push(renderCredentials());
  if(vis('testimonials'))parts.push(renderTestimonials());
  parts.push(renderFaqBlogCustom(),renderContact());
  $('#app').innerHTML=parts.join('');
  renderFooter();
  bindInteractions();
  document.documentElement.classList.remove('booting');
  $('#source').textContent=remote?(isDraft?'LIVE SUPABASE · DRAFT':'LIVE SUPABASE · MAIN'):'BUILT-IN site-data.js';
  $('#sdot').className='dot'+(remote?'':' local');
  $('#synced').textContent='· Synced '+new Date().toLocaleTimeString();
  $('#draftBtn').textContent=isDraft?'View main':'Preview draft';
}

function bindInteractions(){
  /* reveal */
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.08});
  document.querySelectorAll('.reveal').forEach(e=>io.observe(e));
  /* progress */
  $('#prog').style.width='0%';
  /* service tabs */
  const tops=(site.services||[]).filter(x=>x.published!==false&&!x.parentId);
  const svcCard=s=>{const kids=(site.services||[]).filter(x=>x.parentId===s.id&&x.published!==false);
    return `<article class="card scard reveal" data-detail="service" data-id="${esc(s.id)}" tabindex="0"><div class="ico">${esc(s.icon||'↗')}</div><h3>${esc(s.name)}</h3><p>${esc(s.summary||'')}</p>${kids.length?`<div class="subs">${kids.map(k=>`<a href="#services" data-detail="service" data-id="${esc(k.id)}">↳ ${esc(k.name)}</a>`).join('')}</div>`:''}<span class="more">${esc(site.copy?.learnMore||'Learn More')} →</span></article>`;};
  document.querySelectorAll('[data-stab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-stab]').forEach(x=>x.classList.remove('on'));b.classList.add('on');const k=b.dataset.stab,list=k==='all'?tops:tops.filter(x=>k==='youtube'?x.category==='youtube':x.category!=='youtube');$('#svcGrid').innerHTML=list.map(svcCard).join('');$('#svcGrid').querySelectorAll('.reveal').forEach(e=>io.observe(e));});
  /* monetization readiness */
  const ms=$('#mSubs'),mh=$('#mHrs'),m=site.monetization||MONETIZATION_DEFAULT;
  const calc=()=>{const s=+ms.value,h=+mh.value,sp=Math.min(100,Math.round(s/1000*100)),hp=Math.min(100,Math.round(h/4000*100)),p=Math.round((sp+hp)/2);
    $('#mSubsV').textContent=s.toLocaleString();$('#mHrsV').textContent=h.toLocaleString()+' h';$('#mPct').textContent=p+'%';$('#mBar').style.width=p+'%';$('#mSubPct').textContent=sp+'%';$('#mHrPct').textContent=hp+'%';
    const t=(m.tiers||[]);$('#mRec').textContent=p>=100?(t[2]?.name||'Revenue Partner'):p>=60?(t[1]?.name||'YPP Launch'):(t[0]?.name||'Readiness Audit');};
  if(ms){ms.oninput=mh.oninput=calc;calc();}
  /* existing offers tabs */
  const p=site.pricing||{},offers=(site.offers||[]).filter(x=>x.published!==false);
  const drawOffers=tab=>{const list=offers.filter(o=>{const c=o.category||'youtube';const k=c.includes('strateg')?(p.tabStrategy||'Content Strategy'):c.includes('custom')?(p.tabThird||p.tabYoutube):(p.tabYoutube||'YouTube SEO');return k===tab;});
    $('#offerGrid').innerHTML=(list.length?list:offers.slice(0,3)).map(o=>`<article class="card offer reveal ${o.featured?'feat':''}">${o.badge?`<span class="badge">${esc(o.badge)}</span>`:''}<h3>${esc(o.name)}</h3>
      <div class="op">${esc(o.priceLabel)} <small>${esc(o.priceNote||'')}</small></div><p>${esc(o.description||'')}</p>
      <ul>${(o.features||[]).map(f=>`<li>${esc(f)}</li>`).join('')}</ul>
      <a class="btn ${o.featured?'btn-r':'btn-o'}" href="/order" data-navlink>${esc(o.ctaLabel||site.copy?.hireButton||'Choose this plan')} →</a></article>`).join('');
    $('#offerGrid').querySelectorAll('.reveal').forEach(e=>io.observe(e));};
  const otabs=document.querySelectorAll('[data-otab]');if(otabs.length){drawOffers(otabs[0].dataset.otab);otabs.forEach(b=>b.onclick=()=>{otabs.forEach(x=>x.classList.remove('on'));b.classList.add('on');drawOffers(b.dataset.otab);});}
  /* portfolio filter */
  document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-filter]').forEach(x=>x.classList.remove('on'));b.classList.add('on');const k=b.dataset.filter;document.querySelectorAll('.pcard').forEach(c=>c.style.display=(k==='all'||c.dataset.cat===k)?'':'none');});
  /* FAQ */
  document.querySelectorAll('.f button').forEach(b=>b.onclick=()=>{const f=b.parentElement,open=f.classList.contains('open');document.querySelectorAll('.f').forEach(x=>{x.classList.remove('open');x.querySelector('.a').style.maxHeight=0});if(!open){f.classList.add('open');f.querySelector('.a').style.maxHeight=f.querySelector('.a').scrollHeight+'px';}});
  /* detail modals */
  document.querySelectorAll('[data-detail]').forEach(el=>el.onclick=e=>{e.preventDefault();e.stopPropagation();openDetail(el.dataset.detail,el.dataset.id);});
  /* demo CTA */
  document.querySelectorAll('[data-cta], [data-navlink]').forEach(el=>el.onclick=e=>{e.preventDefault();toast();});
  $('#demoForm').onsubmit=e=>{e.preventDefault();toast('Demo only — your real contact form is on the live website.');};
}

function openDetail(type,id){
  const esc2=esc,list=type==='service'?site.services:type==='project'?site.portfolio:site.blog||[];
  const x=(list||[]).find(i=>i.id===id);if(!x)return;
  const body=type==='service'?`<span class="eyebrow">${esc2(x.category||'Service')}</span><h2>${esc2(x.name)}</h2><p class="muted">${esc2(x.detail||x.summary||'')}</p>
      ${(x.deliverables||[]).length?`<h3 style="margin:22px 0 10px">${esc2(site.copy?.serviceDeliverables||'What is included')}</h3><ul style="color:var(--mut);font-size:13.5px">${x.deliverables.map(d=>`<li>${esc2(d)}</li>`).join('')}</ul>`:''}
      <div class="act"><button class="btn btn-r" data-cta>${esc2(site.copy?.discussService||'Discuss this service')} →</button></div>`
    :type==='project'?`<span class="eyebrow">${esc2(x.category||'Project')}</span><h2>${esc2(x.title)}</h2><img src="${esc2(asset(x.imageUrl))}" alt="" style="border-radius:12px;margin:18px 0;border:1px solid var(--line)"><p class="muted">${esc2(x.overview||'')}</p>
      ${x.results?`<h3 style="margin:18px 0 8px">Results</h3><p class="muted">${esc2(x.results)}</p>`:''}`
    :`<span class="eyebrow">Blog</span><h2>${esc2(x.title)}</h2><div class="prose">${paras(x.body?String(x.body).split(/\n\s*\n/):[x.excerpt||''])}</div>`;
  showModal(body);
}
function showModal(html){$('#mbody').innerHTML=html;$('#modal').classList.add('open');$('#mbody').querySelectorAll('[data-cta]').forEach(b=>b.onclick=()=>toast());}
function closeModal(){$('#modal').classList.remove('open');}
function toast(msg){const t=$('#toast');t.textContent=msg||'Demo mode — actions are preview only; your live website has not been changed.';t.classList.add('on');clearTimeout(window.__tt);window.__tt=setTimeout(()=>t.classList.remove('on'),3200);}

function showOptionsMap(){
  const s=site,cnt={
    services:(s.services||[]).length,portfolio:(s.portfolio||[]).length,offers:(s.offers||[]).length,
    faq:(s.faq||[]).length,copy:Object.keys(s.copy||{}).length,certs:(s.credentials?.certifications||[]).length,
    tools:(s.extras?.tools?.items||[]).length,posts:(s.blog||[]).length,courses:(s.courses||[]).length,
    custom:(s.customSections||[]).length+(s.customPages||[]).length
  };
  const badge=(k)=>cnt[k]!==undefined?`<span class="cnt">${cnt[k]}</span>`:'';
  showModal(`<span class="eyebrow">ANALYSIS · LIVE ADMIN PANEL</span><h2>All 38 admin options — mapped</h2>
    <p class="muted" style="font-size:13px">Every panel below exists in your live Admin. This demo reads the same data object, so all of these options stay intact. The red items are the two proposed additions.</p>
    ${ADMIN_OPTIONS.map(([g,items])=>`<div class="optgroup"><h4>${esc2(g)}</h4><div class="optlist">${items.map(([name,key])=>`<div class="opt"><span>${esc2(name)}</span><em>${esc2(key)}</em></div>`).join('')}</div></div>`).join('')}
    <div class="optgroup"><h4>PROPOSED ADDITIONS (demo only)</h4><div class="optlist">
      <div class="opt new"><span>Monetization pricing tiers + add-ons</span><span class="cnt">NEW</span></div>
      <div class="opt new"><span>Monetization readiness % widget</span><span class="cnt">NEW</span></div>
    </div></div>`);
}
function esc2(v){return esc(v);}

function bindChrome(){
  $('#dx').onclick=()=>$('#drawer').classList.remove('open');
  $('#mx').onclick=closeModal;
  $('#modal').onclick=e=>{if(e.target===$('#modal'))closeModal();};
  addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();$('#drawer').classList.remove('open');}});
  addEventListener('scroll',()=>{const h=document.documentElement.scrollHeight-innerHeight;$('#prog').style.width=(h>0?scrollY/h*100:0)+'%';$('#hdr').classList.toggle('sc',scrollY>60);},{passive:true});
  $('#optsBtn').onclick=showOptionsMap;
  $('#syncBtn').onclick=()=>load(true);
  $('#draftBtn').onclick=()=>{const u=new URL(location.href);if(isDraft)u.searchParams.delete('preview');else u.searchParams.set('preview','draft');location.href=u.toString();};
}

async function load(manual=false){
  try{const r=await loadSiteContent(DEFAULT_SITE);remote=!!r.remote;isDraft=!!r.draft;site=mergeDefaults(DEFAULT_SITE,upgradeContent(structuredClone(r.content)));}
  catch(e){console.warn('Live content unavailable, using built-in data:',e.message);remote=false;site=structuredClone(DEFAULT_SITE);}
  render();
  if(manual)toast(remote?'Synced with your live website content.':'Using built-in site-data.js (no live content available).');
}
bindChrome();load();
