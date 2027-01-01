import {pricingSection} from './pricing.js?v=20270409';
import {orderPage,bindOrderPage} from './order.js?v=20270408';
import {pageSeo,structuredData} from './seo-pages.js?v=20270101';
import './carousel-drag.js?v=20261228';
import {mountRing,tintFor} from './ring3d.js?v=20270309';
import {mountAiChat} from './chat.js?v=20270402';
import {phoneHome} from './phone-home.js?v=20270309';
import {DEFAULT_SITE} from './site-data.js?v=20270408';
import {mountChrome,homeExtras,toolsSection,speedTools,heroSection,popPhoto,paymentsSection,bindPayments,statCards,countUp,markFilter,projectCard as fxProjectCard,portfolioHead,enhanceForm,applyTheme,serviceSections,mountServiceTabs,portfolioGrid,refreshGrid,resetGridFilter, phoneCategories, phoneBar, phonePriceMore} from './extras.js?v=20270404';
import {upgradeContent} from './upgrade.js?v=20270408';
let previewDraft=false;
import {testimonialsBlock,mountTestimonials,unmountTestimonials} from './testimonials-ui.js?v=20261215';
import {collectPublicTestimonials} from './testimonials-core.js?v=20261215';
import {credentialsBlock,mountCredentials,unmountCredentials} from './credentials-ui.js?v=20261215';
import {applyDesignOverrides} from './typography.js?v=20270114';
import {loadSiteContent, getSupabase, submitLead, submitBooking, submitReview, getConfirmedSlots, localApprovedReviews} from './backend.js?v=20261215';

const $ = (s,root=document)=>root.querySelector(s);
const app = $('#app-main');
let site = structuredClone(DEFAULT_SITE);
let remoteContent = false;
let remoteReviews = [];
let bookingState = {month:new Date().getMonth(), year:new Date().getFullYear(), date:'', time:'', confirmed:[]};
let revealObserver = null;

function mergeDefaults(base, incoming){
  if(!incoming || typeof incoming!=='object') return structuredClone(base);
  const out=Array.isArray(base)?(Array.isArray(incoming)?incoming:structuredClone(base)): {...base};
  if(Array.isArray(base)) return out;
  for(const key of Object.keys(base)){
    if(incoming[key]===undefined) continue;
    if(base[key] && typeof base[key]==='object' && !Array.isArray(base[key])) out[key]=mergeDefaults(base[key],incoming[key]);
    else out[key]=incoming[key];
  }
  for(const key of Object.keys(incoming)) if(!(key in out)) out[key]=incoming[key];
  return out;
}
function esc(v=''){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function safeUrl(url=''){const s=String(url||'').trim();return /^https?:\/\//i.test(s)?s:'';}
function safePaymentUrl(url=''){const s=String(url||'').trim();return /^https:\/\//i.test(s)?s:'';}
function safeLink(url=''){const s=String(url||'').trim();if(/^https?:\/\//i.test(s)||/^mailto:/i.test(s))return s;if(/^\/(?!\/)/.test(s)||/^#[A-Za-z0-9_-]+$/.test(s))return s;return '';}
function linkAttrs(url=''){const href=safeLink(url);if(!href)return '';return `href="${esc(href)}"${/^https?:\/\//i.test(href)?' target="_blank" rel="noopener noreferrer"':''}`;}
function ensureLegacyLinks(){const defaults=DEFAULT_SITE.home.stats||[];(site.home?.stats||[]).forEach((item,i)=>{if(!Object.prototype.hasOwnProperty.call(item,'linkUrl'))item.linkUrl=defaults[i]?.linkUrl||'';});}
function paragraphs(arr){return (arr||[]).map(x=>`<p>${esc(x)}</p>`).join('');}
function notify(msg,error=false){const box=document.createElement('div');box.className='toast'+(error?' error':'');box.textContent=msg;$('#toast-region').append(box);setTimeout(()=>box.remove(),3800);}
function iconFor(s){return esc(s||'↗');}
function serviceHref(s){if(s.parentId){const p=site.services.find(x=>x.id===s.parentId);return `/services/${encodeURIComponent(p?.id||s.parentId)}/${encodeURIComponent(s.id)}`;}return `/services/${encodeURIComponent(s.id)}`;}
function serviceChildren(parentId){return site.services.filter(x=>x.parentId===parentId&&x.published!==false);}
function serviceCard(s){const children=serviceChildren(s.id);return `<a class="service-card service-card-link" href="${esc(serviceHref(s))}" aria-label="${esc((site.copy?.learnMore||'Learn More')+': '+s.name)}"><div class="service-icon">${iconFor(s.icon)}</div><span class="service-card-kicker">${s.category==='youtube'?'YouTube Growth & SEO':'Digital Marketing'}</span><h3>${esc(s.name)}</h3><p>${esc(s.summary)}</p>${children.length?`<span class="service-options-count">${children.length} focused options</span>`:''}<span class="learn-link">${esc(site.copy?.learnMore||'Learn More')} <span>→</span></span></a>`;}
function renderCustomSections(position){return (site.customSections||[]).filter(x=>x.published!==false&&(x.position||'beforeCta')===position).map(x=>`<section class="section custom-content-section" id="${esc(x.id)}"><div class="container"><div class="custom-section-card ${x.imageUrl?'has-image':''}">${x.imageUrl?`<img src="${esc(x.imageUrl)}" alt="${esc(x.title||'') }">`:''}<div><span class="eyebrow">${esc(x.eyebrow||'')}</span><h2>${esc(x.title||'')}</h2>${paragraphs(String(x.body||'').split(/\n\s*\n/))}${(x.items||[]).length?`<ul class="detail-list">${x.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`:''}${x.buttonLabel&&safeLink(x.buttonUrl)?`<a class="btn btn-blue" ${linkAttrs(x.buttonUrl)}>${esc(x.buttonLabel)} →</a>`:''}</div></div></div></section>`).join('');}
function renderCustomNav(){const visibility=site.navVisibility||{};const pageLinks=(site.customPages||[]).filter(p=>visibility.customPages!==false&&p.published!==false&&p.showInNavigation!==false).map(p=>`<a href="/pages/${encodeURIComponent(p.id)}" data-custom-page="${esc(p.id)}">${esc(p.navLabel||p.title)}</a>`).join('');const courseLink=visibility.courses!==false&&(site.courses||[]).some(x=>x.status==='published')?`<a href="/courses" data-nav="courses">${esc(site.copy?.coursesNavLabel||'Courses')}</a>`:'';const nav=$('#custom-nav-links');if(nav)nav.innerHTML=courseLink+pageLinks;const footer=$('#footer-custom-links');if(footer)footer.innerHTML=[courseLink?`<a href="/courses">Courses</a>`:'',(site.customPages||[]).filter(p=>visibility.customPages!==false&&p.published!==false&&p.showInNavigation!==false).map(p=>`<a href="/pages/${encodeURIComponent(p.id)}">${esc(p.navLabel||p.title)}</a>`).join('')].join('');}

function noItems(title,copy){return `<div class="empty-state"><strong>${esc(title)}</strong>${esc(copy)}</div>`;}
function socialItems(mode='button'){
  const names={facebook:'Facebook',instagram:'Instagram',linkedin:'LinkedIn',discord:'Discord',x:'X',pinterest:'Pinterest',youtube:'YouTube',whatsapp:'WhatsApp'};
  const short={facebook:'f',instagram:'◎',linkedin:'in',discord:'◖◗',x:'𝕏',pinterest:'p',youtube:'▶',whatsapp:'☏'};
  const order=[...(site.extras?.socialOrder||[]),'whatsapp','linkedin','facebook','discord','instagram','x','pinterest','youtube'];const rank=k=>{const i=order.indexOf(k);return i<0?99:i;};return Object.entries(site.social||{}).filter(([k,v])=>safeUrl(v)).sort((a,b)=>rank(a[0])-rank(b[0])).map(([k,v])=> mode==='button'?`<a class="social-btn" target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(v))}"><b>${short[k]||'↗'}</b>${names[k]||k}</a>`:`<a class="social-icon" title="${names[k]||k}" target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(v))}">${short[k]||'↗'}</a>`).join('');
}
function setBrand(){
  const mark=site.brand.logoUrl||'assets/hossain-ali-profile.webp';$('#favicon').href=mark;
  $('#brand-mark').src=mark;$('#brand-mark').alt=esc(site.brand.name+' logo or profile image');$('#brand-mark').dataset.fit=site.brand.logoFit||'contain';
  $('#brand-name').textContent=site.brand.name;$('#brand-tagline').textContent=site.brand.tagline;
  document.querySelectorAll('.footer-brand .brand-mark').forEach(x=>{x.src=mark;x.alt=esc(site.brand.name+' logo or profile image');x.dataset.fit=site.brand.logoFit||'contain';});
  document.querySelectorAll('.footer-brand-name').forEach(x=>x.textContent=site.brand.name);
  document.querySelectorAll('.footer-brand-tagline').forEach(x=>x.textContent=site.brand.tagline);
  $('#footer-intro').textContent=site.brand.footerIntro;
  $('#copyright-text').textContent=(site.brand.copyright||'').replaceAll('{year}',String(new Date().getFullYear()));
  $('#header-cta-label').textContent=site.nav.headerCta||'Free Channel Audit';
  {const cta=document.querySelector('.header-cta');if(cta){const hc=site.extras?.headerCta||{};const auditOn=site.extras?.audit?.enabled!==false;let href='/#fx-audit';if(hc.target==='consultation'||(hc.target!=='custom'&&!auditOn))href='/consultation';else if(hc.target==='custom'&&safeLink(hc.url))href=safeLink(hc.url);cta.setAttribute('href',href);if(/^https?:\/\//i.test(href)){cta.target='_blank';cta.rel='noopener noreferrer';}else{cta.removeAttribute('target');cta.removeAttribute('rel');}}}
  const navVisibility=site.navVisibility||{};document.querySelectorAll('[data-nav]').forEach(a=>{const k=a.dataset.nav;if(site.nav[k])a.textContent=site.nav[k];if(Object.prototype.hasOwnProperty.call(navVisibility,k))a.hidden=navVisibility[k]===false;});const servicesNav=$('#services-dropdown');if(servicesNav)servicesNav.hidden=navVisibility.services===false;
  for(const [id,key] of [['footer-nav-about','about'],['footer-nav-services','services'],['footer-nav-portfolio','portfolio'],['footer-nav-blog','blog']]){const el=document.getElementById(id);if(el&&site.nav[key])el.textContent=site.nav[key];}
  const privacyLink=$('#footer-privacy');if(privacyLink)privacyLink.textContent=site.copy?.privacyTitle||'Privacy Policy';const termsLink=$('#footer-terms');if(termsLink)termsLink.textContent=site.copy?.termsTitle||'Terms & Conditions';
  const fheads=document.querySelectorAll('.footer-main h3');if(fheads[0])fheads[0].textContent=site.copy?.footerExplore||'Explore';if(fheads[1])fheads[1].textContent=site.copy?.footerYoutube||'YouTube Services';if(fheads[2])fheads[2].textContent=site.copy?.footerGetInTouch||'Get in Touch';
  const fb=$('.footer-book');if(fb)fb.innerHTML=esc(site.copy?.footerBooking||'Book a consultation')+' <span>↗</span>';
  const footerHire=$('#footer-hire');if(footerHire)footerHire.textContent=site.copy?.hireButton||site.nav.hire||'Hire Me';
  renderCustomNav();
  const footerSocial=$('#footer-socials');footerSocial.innerHTML=socialItems('icon');
  $('#footer-contact').innerHTML=[site.contact.email?`<a href="mailto:${esc(site.contact.email)}">✉ ${esc(site.contact.email)}</a>`:'',site.contact.whatsapp?`<a target="_blank" rel="noopener" href="${esc(safeUrl(site.contact.whatsapp))}">☏ WhatsApp</a>`:'',site.contact.location?`<span>⌖ ${esc(site.contact.location)}</span>`:''].filter(Boolean).join('');
  $('#footer-service-links').innerHTML=site.services.filter(x=>x.published!==false&&!x.parentId&&x.category==='youtube').slice(0,4).map(x=>`<a href="/services/${encodeURIComponent(x.id)}">${esc(x.name)}</a>`).join('');
  
}
function renderDropdown(){
  // The navigation intentionally shows only the main service categories.
  // Sub-services are revealed on the selected main service detail page.
  const visible=site.services.filter(x=>x.published!==false&&!x.parentId);
  const youtube=visible.filter(x=>x.category==='youtube');
  const digital=visible.filter(x=>x.category!=='youtube');
  const groups=items=>items.map(s=>`<a class="drop-parent-link" href="${esc(serviceHref(s))}"><span class="drop-icon">${iconFor(s.icon)}</span><span>${esc(s.name)}</span><span class="drop-chevron">↗</span></a>`).join('');
  $('#services-menu').innerHTML=`<div class="drop-heading">${esc(site.copy?.dropdownYoutubeTitle||'YouTube Growth & SEO')}</div><div class="dropdown-grid nested-dropdown-grid">${groups(youtube)}</div><div class="drop-heading">${esc(site.copy?.dropdownDigitalTitle||'Digital Marketing')}</div><div class="dropdown-grid nested-dropdown-grid">${groups(digital)}</div><a href="/services" class="dropdown-all-link">${esc(site.copy?.dropdownAll||'View all services')} →</a>`;
}
function youtubeVideoId(input=''){
  try{const u=new URL(String(input).trim());let id='';if(u.hostname==='youtu.be'||u.hostname.endsWith('.youtu.be'))id=u.pathname.split('/').filter(Boolean)[0]||'';else if(u.hostname.includes('youtube.com')){id=u.searchParams.get('v')||'';if(!id){const parts=u.pathname.split('/').filter(Boolean);const key=parts.findIndex(x=>['embed','shorts','live','v'].includes(x));if(key>=0)id=parts[key+1]||'';}}return /^[A-Za-z0-9_-]{11}$/.test(id)?id:'';}catch{return '';}
}
function heroVideoSpotlight(){const v=site.home?.videoSpotlight||{};const id=youtubeVideoId(v.youtubeUrl);if(v.enabled!==true||!id)return '';const thumb=safeUrl(v.thumbnailUrl)||`https://i.ytimg.com/vi/${id}/hqdefault.jpg`;const color=/^#[0-9a-f]{6}$/i.test(v.backgroundColor||'')?v.backgroundColor:'#0a3c70';return `<button class="hero-video-card" type="button" data-youtube-play="${id}" data-video-title="${esc(v.title||'Client Video Review')}" style="--spotlight-bg:${color}" aria-label="Play ${esc(v.title||'Client Video Review')}"><span class="hero-video-thumb"><img src="${esc(thumb)}" alt="${esc(v.title||'Client video review')} thumbnail" loading="lazy"><span class="hero-video-play">▶</span><span class="hero-video-duration">WATCH VIDEO</span></span><span class="hero-video-info"><span class="hero-video-kicker">${esc(v.subtitle||'Client review on YouTube')}</span><strong>${esc(v.title||'Client Video Review')}</strong><small>Play on this website <span>↗</span></small></span></button>`;}
function openYouTubeModal(id,title='Client Video Review'){
  if(!/^[A-Za-z0-9_-]{11}$/.test(id))return;
  document.querySelector('.video-modal-backdrop')?.remove();
  const modal=document.createElement('div');modal.className='video-modal-backdrop';modal.innerHTML=`<section class="video-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="video-modal-head"><strong>${esc(title)}</strong><button type="button" class="video-modal-close" aria-label="Close video">×</button></div><div class="video-modal-frame"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${esc(title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div></section>`;
  const close=()=>{modal.remove();document.body.classList.remove('video-modal-open');document.removeEventListener('keydown',onKey);};
  const onKey=e=>{if(e.key==='Escape')close();};
  modal.addEventListener('click',e=>{if(e.target===modal||e.target.closest('.video-modal-close'))close();});
  document.addEventListener('keydown',onKey);document.body.classList.add('video-modal-open');document.body.append(modal);modal.querySelector('.video-modal-close')?.focus();
}
function navState(route){document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===route));}
const SITE_ORIGIN=new URL(document.querySelector('link[rel="canonical"]')?.getAttribute('href')||'/',location.origin).origin;
function pageHero(crumb,title,desc=''){
  document.title=`${title} | ${site.brand.name}`;
  const description=String(desc||site.seo?.description||'').slice(0,160);
  const md=document.querySelector('meta[name="description"]');if(md)md.content=description;
  const canonical=document.querySelector('link[rel="canonical"]');if(canonical)canonical.href=SITE_ORIGIN+window.location.pathname;
  const ogTitle=document.querySelector('meta[property="og:title"]');if(ogTitle)ogTitle.content=document.title;
  const ogDesc=document.querySelector('meta[property="og:description"]');if(ogDesc)ogDesc.content=description;
  const ogUrl=document.querySelector('meta[property="og:url"]');if(ogUrl)ogUrl.content=SITE_ORIGIN+window.location.pathname;
  return `<section class="page-hero"><div class="container"><div class="page-heading"><div class="breadcrumb"><a href="/">${esc(site.nav.home||site.copy?.breadcrumbHome||'Home')}</a> / ${esc(crumb)}</div><span class="eyebrow">${esc(crumb)}</span><h1>${esc(title)}</h1>${desc?`<p>${esc(desc)}</p>`:''}</div></div></section>`;
}
function ctaBlock(title=site.copy?.ctaTitle||'Ready to grow your YouTube channel?',desc=site.copy?.ctaText||'Tell me about your goals and let’s discuss a practical way forward.'){return `<div class="container"><div class="cta-band"><div><h2>${esc(title)}</h2><p>${esc(desc)}</p></div><div class="cta-actions"><a class="btn" href="/consultation">${esc(site.nav.consultation)} →</a><a class="btn btn-hire" href="/hire">${esc(site.copy?.hireButton||site.nav.hire||'Hire Me')} →</a></div></div></div>`;}
function whySection(){const c=site.copy||DEFAULT_SITE.copy;return `<section class="section section-dark" id="home-why"><div class="container"><div class="section-head"><span class="eyebrow">${esc(c.whyEyebrow)}</span><h2>${esc(c.whyTitle)}</h2><p>${esc(c.whyIntro)}</p></div><div class="why-grid">${(site.extras.whyCards||[]).map((w,i)=>`<article class="why-card"><div class="why-number">${String(i+1).padStart(2,'0')}</div><h3>${esc(w.title)}</h3><p>${esc(w.text)}</p></article>`).join('')}</div></div></section>`;}
function processSection(){const c=site.copy||DEFAULT_SITE.copy;return `<section class="section section-soft" id="home-process"><div class="container"><div class="section-head"><span class="eyebrow">${esc(c.processEyebrow)}</span><h2>${esc(c.processTitle)}</h2></div><div class="process-grid"><article class="process-card"><span class="step">1</span><h3>${esc(c.process1Title)}</h3><p>${esc(c.process1Text)}</p></article><article class="process-card"><span class="step">2</span><h3>${esc(c.process2Title)}</h3><p>${esc(c.process2Text)}</p></article><article class="process-card"><span class="step">3</span><h3>${esc(c.process3Title)}</h3><p>${esc(c.process3Text)}</p></article><article class="process-card"><span class="step">4</span><h3>${esc(c.process4Title)}</h3><p>${esc(c.process4Text)}</p></article></div></div></section>`;}
function faqSection(){const c=site.copy||DEFAULT_SITE.copy;return `<section class="section section-soft" id="home-faq"><div class="container"><div class="section-head"><span class="eyebrow">${esc(c.homeFaqEyebrow||'FAQ')}</span><h2>${esc(c.homeFaqTitle||'Frequently Asked Questions')}</h2></div><div class="faq-list">${site.faq.filter(f=>f.published!==false).map((f,i)=>`<div class="faq-item" style="--i:${i}"><button class="faq-question" type="button" aria-expanded="false">${esc(f.q)} <span>＋</span></button><div class="faq-answer"><div class="faq-answer-inner">${esc(f.a)}</div></div></div>`).join('')}</div></div></section>`;}
/* Phone "app" tabs: the home page stays short and each tab carries its own part. Computers never show .ph-only. */
const phoneTabs=()=>site.phone?.tabs!==false;
const phOnly=(html,cls='')=>phoneTabs()&&html?`<div class="ph-only ${cls}">${html}</div>`:'';
function homeResults(){
  if(!phoneTabs()||site.homeVisibility?.portfolio===false)return;
  const list=site.portfolio.filter(p=>p.status==='published').sort((x,y)=>(y.featured===true)-(x.featured===true)).slice(0,6);
  if(!list.length)return;
  const after=document.querySelector('#ph-home')||document.querySelector('.stats-wrap');
  after?.insertAdjacentHTML('afterend',`<section class="ph-only ph-results container" id="ph-results"><div class="ph-head"><h2>${esc(site.phone?.resultsTitle||'Top Results')}</h2><a href="/portfolio">See All</a></div><div class="ph-row">${list.map(projectCard).join('')}</div></section>`);
}
function renderPricing(){
  navState('');document.title=`${site.nav.pricing||'Pricing'} | ${site.brand.name}`;
  app.innerHTML=`<div class="ph-page">${pricingSection(site)}${site.homeVisibility?.process===false?'':processSection()}</div>`;
  mountServiceTabs(app);
}
function renderHome(){
  ensureLegacyLinks();navState('home');
  const h=site.home, c=site.copy||DEFAULT_SITE.copy, stats=statCards(site,{safeLink,linkAttrs});
  const visibleServices=site.services.filter(s=>s.published!==false&&!s.parentId);
  const featured=visibleServices.filter(s=>s.featured&&s.category==='youtube');
  const others=visibleServices.filter(s=>!s.featured&&s.category==='youtube');
  const digital=visibleServices.filter(s=>s.category!=='youtube');
  const publishedProjects=site.portfolio.filter(p=>p.status==='published');
  const publishedReviews=collectPublicTestimonials(site.testimonials,remoteReviews,{includeSamples:previewDraft});
  app.innerHTML=`
    ${heroSection(site,heroVideoSpotlight(),{linkAttrs})}
    <div class="container stats-wrap"><div class="stats-bar">${stats}</div></div>
    <section class="container about-preview" id="about-preview">
      ${popPhoto(site,'about-image')}
      <div class="about-text"><span class="eyebrow">${esc(h.aboutEyebrow)}</span><h2>${esc(h.aboutTitle).replace(esc(site.brand.name),`<span>${esc(site.brand.name)}</span>`)}</h2><p>${esc(h.aboutText)}</p><a class="btn btn-blue btn-small" ${linkAttrs(h.aboutButtonUrl||'/about')}>${esc(h.aboutButton)} →</a></div>
      <div class="expertise-list">${(h.expertise||[]).map((x,i)=>`<div><i>${['▥','◉','◎','♧','◌','▣'][i%6]}</i>${esc(x)}</div>`).join('')}</div>
    </section>
    ${renderCustomSections('beforeServices')}
    <section class="section section-soft" id="home-services"><div class="container"><div class="section-head"><span class="eyebrow">${esc(c.homeServicesEyebrow)}</span><h2>${esc(c.homeServicesTitle)}</h2><p>${esc(c.homeServicesIntro)}</p></div>${serviceSections(site,serviceCard,visibleServices,{all:true,cols:3})}<div style="text-align:center;margin-top:30px"><a class="btn btn-blue" href="/services">${esc(c.homeAllServices)} →</a></div></div></section>
    ${pricingSection(site)}
    ${renderCustomSections('beforeWhy')}
    ${whySection()}
    ${processSection()}
    ${renderCustomSections('beforePortfolio')}
    <section class="section" id="home-portfolio"><div class="container">${portfolioHead(site)}${publishedProjects.length?portfolioGrid(site,[...publishedProjects].sort((x,y)=>(y.featured===true)-(x.featured===true)).map(projectCard),'home-portfolio-grid'):noItems(c.portfolioEmptyTitle,c.portfolioEmptyText) }</div></section>
    ${renderCustomSections('beforeTestimonials')}
    <section class="section section-soft" id="home-testimonials"><div class="container">${testimonialsBlock(site,publishedReviews,previewDraft,sum=>`<div class="section-head tm-head"><span class="eyebrow">${esc(c.testimonialEyebrow)}</span><h2>${esc(c.testimonialTitle)}</h2>${sum}</div>`,noItems(c.testimonialEmptyTitle,c.testimonialEmptyText))}<div style="text-align:center;margin-top:22px"><a href="/testimonials" class="learn-link">${esc(c.homeTestimonialsLink||'View testimonials and submit a review')} →</a></div></div></section>
    ${credentialsBlock(site)}
    ${renderCustomSections('beforeFaq')}
    ${faqSection()}${renderCustomSections('beforeCta')}<section class="section" id="home-cta">${ctaBlock()}</section>`;
  const homeVisibility=site.homeVisibility||{};const sectionIds={about:'about-preview',services:'home-services',pricing:'home-pricing',why:'home-why',process:'home-process',portfolio:'home-portfolio',testimonials:'home-testimonials',faq:'home-faq',cta:'home-cta'};for(const [key,id] of Object.entries(sectionIds))if(homeVisibility[key]===false)document.getElementById(id)?.remove();
  mountTestimonials(app);mountCredentials(app);mountServiceTabs(app);homeExtras(site);phoneCategories(site,visibleServices);countUp(site);homeResults();homeMotion(site);
  phoneHome(site,{reviews:publishedReviews,cover:projectCover,video:heroVideoSpotlight(),tools:toolsSection(site),credentials:site.phone?.homeCredentials===false?'':credentialsBlock(site),testimonials:head=>testimonialsBlock(site,publishedReviews,previewDraft,head,'')});mountTestimonials(app);mountCredentials(app);mountRing(app);
}
let statsRO=null;
function homeMotion(s){
  const x=s.extras||{},m=x.motion||{},layout=x.statsStyle?.layout||'bar';
  const wrap=document.querySelector('.stats-wrap');
  statsRO?.disconnect();statsRO=null;
  if(wrap){
    wrap.classList.toggle('stats-merged',layout!=='cards');
    const bar=wrap.firstElementChild;
    if(layout!=='cards'&&bar){
      /* Put the middle of the bar exactly on the line between the hero and the next section, at any screen size. */
      const hx=document.querySelector('.hx,.hero');
      const apply=()=>{const half=Math.round(bar.offsetHeight/2);wrap.style.marginTop=`${-half}px`;if(hx){hx.style.paddingBottom='';const base=parseFloat(getComputedStyle(hx).paddingBottom)||0;if(base<half+44)hx.style.paddingBottom=`${half+44}px`;}};
      apply();
      if('ResizeObserver' in window){statsRO=new ResizeObserver(apply);statsRO.observe(bar);}
    }else{wrap.style.marginTop='';const hx=document.querySelector('.hx,.hero');if(hx)hx.style.paddingBottom='';}
  }
  /* Homepage section order chosen in the admin panel */
  {const main=document.querySelector('#app-main');const def=DEFAULT_SITE.extras.homeOrder;const want=[...(x.homeOrder||[]),...def].filter((k,i,a)=>a.indexOf(k)===i);
   const els=want.map(id=>main?.querySelector('#'+id)).filter(Boolean);
   const slots=[...els].sort((a,b)=>(a.compareDocumentPosition(b)&4)?-1:1);
   const marks=slots.map(el=>{const c=document.createComment('');el.before(c);return c;});
   marks.forEach((c,i)=>c.replaceWith(els[i]));}
  document.querySelector('#home-faq')?.classList.toggle('anim-faq',m.faq!==false);
  const proc=document.querySelector('#home-process');
  proc?.classList.toggle('anim-process',m.process!==false);
  proc?.querySelectorAll('.fx-card,.process-card').forEach((el,i)=>el.style.setProperty('--i',i));
}
function mediaUrl(u=''){const s=String(u||'').trim();if(!s)return '';if(/^https?:\/\//i.test(s))return s;if(/^data:(image|video|audio)\/[a-z0-9.+-]+;base64,/i.test(s)||/^data:application\/pdf;base64,/i.test(s))return s;return /^(?![a-z][a-z0-9+.-]*:)/i.test(s)?s:'';}
function projectCover(p){return p.imageUrl||(p.blocks||[]).find(b=>b.type==='image'&&b.url)?.url||(p.galleryUrls||[])[0]||'';}
function projectMediaHtml(p){
  const blocks=Array.isArray(p.blocks)&&p.blocks.length?p.blocks:(p.galleryUrls||[]).map(u=>({type:'image',url:u}));
  const html=blocks.map(b=>{
    const u=mediaUrl(b.url);
    if(b.type==='text')return b.text?`<p class="pf-text">${esc(b.text)}</p>`:'';
    if(!u)return '';
    if(b.type==='image')return `<figure class="pf-media"><img src="${esc(u)}" alt="${esc(p.title)} — project image" loading="lazy"></figure>`;
    if(b.type==='video'){const id=youtubeVideoId(u);if(id)return `<div class="pf-video"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${esc(p.title)} video" loading="lazy" allowfullscreen></iframe></div>`;if(/^data:video\//i.test(u)||/\.(mp4|webm|ogg|mov)(\?|$)/i.test(u))return `<video class="pf-av" controls preload="metadata" src="${esc(u)}"></video>`;return `<a class="btn btn-blue pf-linkbtn" target="_blank" rel="noopener" href="${esc(u)}">Watch video ↗</a>`;}
    if(b.type==='audio')return `<audio class="pf-av" controls preload="metadata" src="${esc(u)}"></audio>`;
    if(b.type==='file')return `<a class="pf-file" target="_blank" rel="noopener" href="${esc(u)}" download>📄 ${esc(b.title||'Download file')}</a>`;
    if(b.type==='link'){const l=safeUrl(u);return l?`<a class="btn btn-blue pf-linkbtn" target="_blank" rel="noopener" href="${esc(l)}">${esc(b.title||l)} ↗</a>`:'';}
    return '';
  }).join('');
  return html?`<div class="pf-content">${html}</div>`:'';
}
function projectCard(p){return fxProjectCard(site,p,projectCover(p));}
function renderAbout(){navState('about');const a=site.about,c=site.copy||DEFAULT_SITE.copy;app.innerHTML=`${pageHero(site.nav.about,c.aboutPageTitle,c.aboutPageIntro)}<section class="page-content"><div class="container"><div class="about-detail-grid"><div>${paragraphs(a.paragraphs)}<h3 id="credentials">${esc(c.aboutCredentials)}</h3><div class="pill-row">${(a.credentials||[]).map((x,i)=>{const url=safeLink(a.credentialLinks?.[i]);return url?`<a class="pill credential-link" ${linkAttrs(url)}>${esc(x)} ↗</a>`:`<span class="pill">${esc(x)}</span>`;}).join('')}</div><h3 style="margin-top:25px">${esc(c.aboutApproach)}</h3><ul class="detail-list">${(a.approach||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h3 style="margin-top:25px">${esc(c.aboutConnectTitle||'Connect with me')}</h3><div class="social-large">${socialItems('button')||`<span class="form-note">${esc(c.aboutNoSocial||'Social links can be added from the admin dashboard.')}</span>`}</div></div><div>${popPhoto(site)}<div class="sidebar-box" style="margin-top:18px"><h3>${esc(c.aboutPrimary)}</h3><p>${esc(c.aboutPrimaryText)}</p><a href="/services" class="learn-link">${esc(c.aboutExploreServices||'Explore my services')} →</a></div></div></div></div></section><section class="section section-soft"><div class="container">${ctaBlock(c.aboutCtaTitle,c.aboutCtaText)}</div></section>`;}
function renderServices(){navState('services');const c=site.copy||DEFAULT_SITE.copy,visible=site.services.filter(s=>s.published!==false&&!s.parentId),yt=visible.filter(s=>s.category==='youtube'),dm=visible.filter(s=>s.category!=='youtube');app.innerHTML=`${pageHero(site.nav.services,c.servicesPageTitle,c.servicesPageIntro)}<section class="page-content"><div class="container">${serviceSections(site,serviceCard,visible,{all:true})}</div></section><div class="ph-hide">${pricingSection(site)}</div>${phOnly((site.homeVisibility?.why===false?'':whySection())+toolsSection(site))}`;mountServiceTabs(app);speedTools(site);}
function renderServiceDetail(id,childId=''){
  navState('services');const parent=site.services.find(x=>x.id===id&&x.published!==false&&!x.parentId);const s=childId?site.services.find(x=>x.id===childId&&x.parentId===id&&x.published!==false):parent;
  if(!s){renderServices();return;}const children=childId?[]:serviceChildren(s.id);const parentLink=childId?`<a class="learn-link" href="/services/${encodeURIComponent(parent.id)}">← ${esc(site.copy?.serviceParentLabel||parent.name)}</a>`:'';
  const relatedServices=(s.relatedServiceIds||[]).map(k=>site.services.find(x=>x.id===k&&x.published!==false)).filter(Boolean);
  const related=(s.relatedPortfolioIds||[]).map(k=>site.portfolio.find(x=>x.id===k&&x.status==='published')).filter(Boolean);
  app.innerHTML=`${pageHero(site.nav.services,s.name,s.summary)}<section class="page-content"><div class="container detail-layout"><article class="detail-panel">${parentLink}${s.imageUrl?`<img src="${esc(s.imageUrl)}" alt="${esc(s.name)}" style="width:100%;max-height:300px;object-fit:cover;border-radius:14px;margin-bottom:20px">`:''}<span class="eyebrow">${s.category==='youtube'?(site.copy?.serviceYoutubeBadge||'YouTube Growth & SEO'):(site.copy?.serviceDigitalBadge||'Digital Marketing')}</span><h2>${esc(site.copy?.serviceDetailTitle||'What this service covers')}</h2><p>${esc(s.detail)}</p>${children.length?`<h2 style="margin-top:28px">${esc(site.copy?.serviceOptionsTitle||'Available service options')}</h2><div class="service-child-list">${children.map(ch=>`<a href="${esc(serviceHref(ch))}"><span><b>${esc(ch.name)}</b><small>${esc(ch.summary||'Explore this service in detail.')}</small></span><i>↗</i></a>`).join('')}</div>`:''}<h2 style="margin-top:28px">${esc(site.copy?.serviceDeliverables||'Deliverables')}</h2><ul class="detail-list">${(s.deliverables||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${s.extraDetails?`<h2 style="margin-top:28px">${esc(site.copy?.serviceAdditionalDetails||'Additional details')}</h2>${paragraphs(s.extraDetails)}`:''}${relatedServices.length?`<h2 style="margin-top:28px">Related services</h2><div class="related-link-list">${relatedServices.map(x=>`<a href="${esc(serviceHref(x))}">${esc(x.name)} <span>↗</span></a>`).join('')}</div>`:''}${related.length?`<h2 style="margin-top:28px">${esc(site.copy?.serviceRelatedProjectsTitle||'Related portfolio projects')}</h2><div class="related-link-list">${related.map(p=>`<a href="/portfolio/${encodeURIComponent(p.id)}">${esc(p.title)} <span>↗</span></a>`).join('')}</div>`:''}<div style="margin-top:28px"><a class="btn btn-red" href="/consultation">${esc(site.copy?.serviceDiscussButton||'Discuss This Service')} →</a></div></article><aside><div class="sidebar-box"><h3>${esc(site.copy?.serviceRelated||'Related services')}</h3><div class="footer-links">${site.services.filter(x=>x.published!==false&&x.id!==s.id&&x.category===s.category).filter(x=>!x.parentId||x.parentId===s.parentId).slice(0,7).map(x=>`<a href="${esc(serviceHref(x))}">${esc(x.name)} →</a>`).join('')}</div></div><div class="sidebar-box" style="margin-top:16px"><h3>${esc(site.copy?.serviceNeedHelp||'Need a recommendation?')}</h3><p>${esc(site.copy?.serviceHelpText||'Share your channel URL and current goals. I can help identify the most relevant starting point.')}</p><a href="/contact" class="learn-link">${esc(site.copy?.serviceContactLink||'Contact me')} →</a></div></aside></div></section>`;
}
function renderPortfolio(){drawPortfolio();app.insertAdjacentHTML('beforeend',phOnly(credentialsBlock(site)));mountCredentials(app);}
function drawPortfolio(){navState('portfolio');const c=site.copy||DEFAULT_SITE.copy,projects=site.portfolio.filter(p=>p.status==='published'),categories=[...new Set(projects.map(p=>p.category).filter(Boolean))];app.innerHTML=`<section class="page-content" style="padding-top:130px"><div class="container">${portfolioHead(site,'h1')}${projects.length?`<div class="pill-row filter-row ${site.extras.filterStyle.animate===false?'still':''}" role="group" aria-label="Filter projects"><button type="button" class="pill filter-pill active" aria-pressed="true" data-filter="all">${esc(c.portfolioFilterAll||'All')}${site.extras.filterStyle.showCount!==false?`<b>${projects.length}</b>`:''}</button>${categories.map(cat=>`<button type="button" class="pill filter-pill" aria-pressed="false" data-filter="${esc(cat)}">${esc(cat)}${site.extras.filterStyle.showCount!==false?`<b>${projects.filter(p=>p.category===cat).length}</b>`:''}</button>`).join('')}</div>${portfolioGrid(site,projects.map(projectCard),'portfolio-grid')}`:noItems(c.portfolioSetupTitle,c.portfolioSetupText)}</div></section>`;document.title=`${site.nav?.portfolio||'Portfolio'} | ${site.brand.name}`;const cn=document.querySelector('link[rel="canonical"]');if(cn)cn.href=SITE_ORIGIN+window.location.pathname;}
function renderProjectDetail(id){navState('portfolio');const p=site.portfolio.find(x=>x.id===id&&x.status==='published');if(!p){renderPortfolio();return;}const blocks=[[site.copy?.projectOverviewTitle||'Overview',p.overview],[site.copy?.projectResponsibilitiesTitle||'My Responsibilities',p.responsibilities],[site.copy?.projectChallengeTitle||'Challenge',p.challenge],[site.copy?.projectStrategyTitle||'Strategy Implemented',p.strategy],[site.copy?.projectResultsTitle||'Verified Results',p.results],[site.copy?.projectDurationTitle||'Project Duration',p.duration]].filter(x=>x[1]);app.innerHTML=`${pageHero(site.nav.portfolio,p.title,p.category||'Case Study')}<section class="page-content"><div class="container detail-layout"><article class="detail-panel">${projectMediaHtml(p)}${blocks.map(([h,t])=>`<h2>${esc(h)}</h2><p>${esc(t)}</p>`).join('')}${p.link&&safeUrl(p.link)?`<a class="btn btn-blue" target="_blank" rel="noopener" href="${esc(safeUrl(p.link))}">${esc(site.copy?.projectPublicLink||'View Public Project')} ↗</a>`:''}${(()=>{const related=(p.relatedServiceIds||[]).map(id=>site.services.find(s=>s.id===id&&s.published!==false)).filter(Boolean);return related.length?`<h2 style="margin-top:28px">${esc(site.copy?.projectRelatedServicesTitle||'Related services')}</h2><div class="related-link-list">${related.map(s=>`<a href="${esc(serviceHref(s))}">${esc(s.name)} <span>↗</span></a>`).join('')}</div>`:''})()}</article><aside class="sidebar-box">${(p.galleryUrls||[]).length&&!(p.blocks&&p.blocks.length)?`<h3>${esc(site.copy?.projectImagesTitle||'Project images')}</h3>${p.galleryUrls.map(u=>`<img src="${esc(u)}" alt="Project screenshot" style="width:100%;border-radius:10px;margin:8px 0">`).join('')}`:''}<h3>${esc(site.copy?.projectInfoTitle||'Project information')}</h3><p><b>${esc(site.copy?.projectClientLabel||'Client')}:</b> ${esc(p.client||site.copy?.projectClientPrivate||'Not disclosed')}</p><p><b>${esc(site.copy?.projectChannelLabel||'Channel')}:</b> ${esc(p.channel||'—')}</p><p><b>${esc(site.copy?.projectCategoryLabel||'Category')}:</b> ${esc(p.category||'—')}</p>${p.role?`<p><b>Role:</b> ${esc(p.role)}</p>`:''}${(p.skills||[]).length?`<p><b>Skills &amp; deliverables:</b></p><div class="pill-row">${p.skills.map(x=>`<span class="pill">${esc(x)}</span>`).join('')}</div>`:''}<a href="/portfolio" class="learn-link">← ${esc(site.copy?.backToPortfolio||'Back to portfolio')}</a></aside></div></section>`;}
async function renderTestimonials(){
  navState('testimonials');const c=site.copy||DEFAULT_SITE.copy;
  try{const sb=await getSupabase();if(sb){const {data}=await sb.from('public_approved_reviews').select('*').order('created_at',{ascending:false});if(data)remoteReviews=data;}else remoteReviews=localApprovedReviews();}catch(e){}
  const reviews=collectPublicTestimonials(site.testimonials,remoteReviews,{includeSamples:previewDraft});
  app.innerHTML=`${pageHero(site.nav.testimonials,c.testimonialTitle,c.testimonialsPageIntro||'Reviews are published only after administrator approval.')}<section class="page-content"><div class="container">${testimonialsBlock(site,reviews,previewDraft,sum=>`<div class="tm-head tm-page-head">${sum}</div>`,noItems(c.testimonialEmptyTitle,c.testimonialEmptyText))}<div class="form-card" style="margin-top:45px"><h2 style="margin-top:0">${esc(c.reviewFormTitle||'Share your experience')}</h2><p class="form-note">${esc(c.reviewFormNote||'Your review will remain private until it has been reviewed and approved by the site administrator.')}</p><form id="review-form"><div class="form-grid"><div class="field"><label>${esc(c.reviewNameLabel||'Your name *')}</label><input name="client" required maxlength="90"></div><div class="field"><label>${esc(c.reviewProjectLabel||'Project / service')}</label><input name="project" maxlength="120"></div><div class="field"><label>${esc(c.reviewRatingLabel||'Rating *')}</label><select name="rating" required><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select></div><div class="field full"><label>${esc(c.reviewFeedbackLabel||'Your feedback *')}</label><textarea name="text" required maxlength="1500"></textarea></div></div><p id="review-message"></p><button class="btn btn-blue" type="submit">${esc(c.reviewSubmitButton||'Submit for Review')} →</button></form></div></div></section>`;
  mountTestimonials(app);
  $('#review-form').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form);try{const result=await submitReview({client:f.get('client'),project:f.get('project'),rating:Number(f.get('rating')),text:f.get('text')});$('#review-message').className='form-success';$('#review-message').textContent=result.local?(c.reviewPreviewSaved||'Preview mode: this review is stored only in this browser. Connect Supabase for secure review moderation.'):(c.reviewSubmitted||'Thank you. Your review has been submitted and is pending approval.');form.reset();}catch(err){$('#review-message').className='form-error';$('#review-message').textContent=err.message;}});
}
function renderCourses(id=''){
  const c=site.copy||DEFAULT_SITE.copy,items=(site.courses||[]).filter(x=>x.status==='published');if(id){const course=items.find(x=>x.id===id);if(!course){renderCourses();return;}app.innerHTML=`${pageHero('Courses',course.title,course.summary)}<section class="page-content"><div class="container detail-panel course-detail">${course.imageUrl?`<img src="${esc(course.imageUrl)}" alt="${esc(course.title)}" style="width:100%;max-height:340px;object-fit:cover;border-radius:15px">`:''}<div class="pill-row"><span class="pill">${esc(course.category==='youtube'?'YouTube & Creator Growth':'Social Media & Digital Marketing')}</span><span class="pill">${esc(course.level||'')}</span><span class="pill">${esc(course.duration||'')}</span></div><h2>${esc(c.courseOverviewTitle||'Course overview')}</h2>${paragraphs(String(course.content||course.summary||'').split(/\n\s*\n/))}<h2>${esc(c.courseCurriculumTitle||'What you will learn')}</h2><ul class="detail-list">${(course.curriculum||[]).map(i=>`<li>${esc(i)}</li>`).join('')}</ul><a class="btn btn-blue" href="${esc(safeLink(course.ctaUrl)||'/contact')}">${esc(course.ctaLabel||c.courseEnquireLabel||'Enquire about this course')} →</a></div></div></section>`;return;}
  const youtube=items.filter(x=>x.category==='youtube'),digital=items.filter(x=>x.category!=='youtube');const card=x=>`<a class="course-card" href="/courses/${encodeURIComponent(x.id)}">${x.imageUrl?`<img src="${esc(x.imageUrl)}" alt="${esc(x.title)}">`:''}<span class="eyebrow">${esc(x.category==='youtube'?'YouTube & Creator Growth':'Social Media & Digital Marketing')}</span><h3>${esc(x.title)}</h3><p>${esc(x.summary||'')}</p><small>${esc(x.level||'')} · ${esc(x.duration||'')}</small><b>View course →</b></a>`;
  app.innerHTML=`${pageHero('Courses','Courses & Learning','Add and manage professional learning programs from the Admin Dashboard.') }<section class="page-content"><div class="container">${youtube.length?`<h2>YouTube & Creator Growth</h2><div class="course-grid">${youtube.map(card).join('')}</div>`:''}${digital.length?`<h2>Social Media & Digital Marketing</h2><div class="course-grid">${digital.map(card).join('')}</div>`:''}${!items.length?noItems('Courses will be announced soon','New YouTube, creator-growth, and social media courses can be added from the Admin Dashboard.') :''}</div></section>`;
}
function renderCustomPage(id){const p=(site.customPages||[]).find(x=>x.id===id&&x.published!==false);if(!p){renderHome();return;}navState('');app.innerHTML=`${pageHero(p.eyebrow||p.navLabel||p.title,p.title,p.intro||'')}<section class="page-content"><div class="container"><article class="detail-panel custom-page-panel">${p.imageUrl?`<img src="${esc(p.imageUrl)}" alt="${esc(p.title)}" style="width:100%;max-height:380px;object-fit:cover;border-radius:15px;margin-bottom:25px">`:''}${paragraphs(String(p.content||'').split(/\n\s*\n/))}</article></div></section>`;}
function renderBlog(){navState('blog');const c=site.copy||DEFAULT_SITE.copy,posts=site.blog.filter(p=>p.status==='published');app.innerHTML=`${pageHero(site.nav.blog,c.blogPageTitle,c.blogPageIntro)}<section class="page-content"><div class="container">${posts.length?`<div class="blog-grid">${posts.map(p=>`<article class="blog-card"><div class="blog-cover">${p.featuredImage?`<img src="${esc(p.featuredImage)}" alt="${esc(p.title)}" style="width:100%;height:100%;object-fit:cover">`:'✎'}</div><div class="blog-card-body"><small>${esc(p.category||'Insights')} · ${esc(p.date||'')}</small><h3>${esc(p.title)}</h3><p>${esc(p.excerpt||'')}</p><a class="learn-link" href="/blog/${encodeURIComponent(p.id)}">${esc(c.readArticle||'Read Article')} →</a></div></article>`).join('')}</div>`:noItems(c.blogEmptyTitle,c.blogEmptyText)}</div></section>`;}
function renderArticle(id){navState('blog');const c=site.copy||DEFAULT_SITE.copy;const p=site.blog.find(x=>x.id===id&&x.status==='published');if(!p){renderBlog();return;}app.innerHTML=`${pageHero(site.nav.blog,p.title,p.excerpt||'')}<section class="page-content"><div class="container"><article class="detail-panel" style="max-width:900px;margin:auto"><div class="project-category">${esc(p.category||'Insights')} · ${esc(p.date||'')}</div>${String(p.content||'').split(/\n\s*\n/).map(x=>`<p>${esc(x)}</p>`).join('')}<a class="learn-link" href="/blog">← ${esc(c.backToBlog||'Back to Blog')}</a></article></div></section>`;}
function renderHire(){
  navState('');const c=site.copy||DEFAULT_SITE.copy,p=site.payment||{},checkout=safePaymentUrl(p.payoneerPaymentUrl)||safePaymentUrl(p.checkoutUrl);
  const paymentReady=Boolean(p.enabled&&checkout);const payoneerEmail=String(p.payoneerEmail||'').trim();const payoneerEmailVisible=Boolean(p.showPayoneerEmail&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payoneerEmail));
  app.innerHTML=`${pageHero(c.hirePageCrumb||site.nav.hire||'Hire Me',c.hirePageTitle||'Let’s discuss working together',c.hirePageIntro||'Share your project details and the service you need.')}<section class="page-content"><div class="container hire-simple"><div class="form-card hire-form-card"><h2>${esc(c.hireFormTitle||'Start a project inquiry')}</h2><p class="hire-sub">${esc(c.hirePageIntro||'Tell me what you need help with and I will reply with the next steps.')}</p><form id="hire-form"><div class="form-grid"><div class="field"><label>${esc(c.contactNameLabel||'Your name *')}</label><input name="name" required maxlength="100"></div><div class="field"><label>${esc(c.contactEmailLabel||'Email address *')}</label><input name="email" type="email" required></div><div class="field full"><label>${esc(c.contactServiceLabel||'Service required')}</label><select name="service" required><option value="">${esc(c.contactServicePrompt||'Choose a service')}</option>${site.services.filter(s=>s.published!==false).map(s=>`<option>${esc(s.name)}</option>`).join('')}</select></div><div class="field"><label>${esc(c.contactBudgetLabel||'Budget range')}</label><select name="budget"><option value="Not specified">${esc(c.contactBudgetPrompt||'Select (optional)')}</option>${(site.contact.budgetOptions||[]).map(x=>`<option>${esc(x)}</option>`).join('')}</select></div><div class="field full"><label>${esc(c.contactDetailsLabel||'Project details *')}</label><textarea name="details" required maxlength="3000" placeholder="${esc(c.contactDetailsPlaceholder||'Tell me about your channel, goals, and current challenges…')}"></textarea></div></div><p id="hire-message" aria-live="polite"></p><button class="btn btn-red" type="submit">${esc(c.hireSubmitButton||'Send Hire Request')} →</button></form></div>${paymentsSection(site)}</div></section>`;
  bindPayments();
  $('#hire-form').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form),msg=$('#hire-message');try{const result=await submitLead({name:f.get('name'),email:f.get('email'),service:f.get('service'),budget:f.get('budget'),details:`[HIRE REQUEST]\n${f.get('details')}${document.querySelector('.pay-card.on')?`\n\nPreferred payment method: ${document.querySelector('.pay-card.on').dataset.name}`:''}`});msg.className='form-success';msg.textContent=result.local?(c.contactPreviewSaved||'Preview mode: this request is saved in this browser only. Connect Supabase to receive live inquiries.'):(c.hireSuccess||'Thank you. Your hire request has been received.');form.reset();document.querySelector('.pay-card.on')?.classList.remove('on');}catch(err){msg.className='form-error';msg.textContent=err.message;}});
}
function renderOrder(){
  navState('');
  app.innerHTML=orderPage(site);
  bindOrderPage(site,submitLead);
}
function contactQuick(){
  const c=site.copy||DEFAULT_SITE.copy;
  return phOnly(`<section class="container ph-talk"><h1>${esc(site.phone?.contactTitle||'Let’s Talk')}</h1><div class="social-large">${socialItems('button')}</div><button type="button" class="btn btn-outline ph-write" aria-expanded="false">${esc(site.phone?.writeLabel||'Send A Message')}</button></section>`)+phOnly(site.homeVisibility?.faq===false?'':faqSection());
}
function renderContact(){drawContact();if(!phoneTabs())return;const form=app.querySelector('.page-content');form.classList.add('ph-form');app.querySelector('.page-hero')?.classList.add('ph-hide');form.insertAdjacentHTML('beforebegin',contactQuick());
  app.querySelector('.ph-write')?.addEventListener('click',e=>{const open=form.classList.toggle('ph-open');e.currentTarget.setAttribute('aria-expanded',String(open));if(open)form.scrollIntoView({behavior:'smooth'});});}
function drawContact(){
  navState('contact');const c=site.copy||DEFAULT_SITE.copy;
  app.innerHTML=`${pageHero(site.nav.contact,c.contactPageTitle,c.contactPageIntro)}<section class="page-content"><div class="container"><div class="detail-layout"><div><h2>${esc(site.contact.formTitle)}</h2><p style="color:#5c6878">${esc(site.contact.formIntro)}</p><div class="social-large">${socialItems('button')||`<span class="form-note">${esc(c.contactNoSocial||'Social links will appear here when configured.')}</span>`}</div><div class="sidebar-box" style="margin-top:25px"><h3>${esc(c.contactInfoTitle||'Contact information')}</h3>${site.contact.email?`<p>✉ <a href="mailto:${esc(site.contact.email)}">${esc(site.contact.email)}</a></p>`:''}${site.contact.phone?`<p>☎ ${esc(site.contact.phone)}</p>`:''}${site.contact.location?`<p>⌖ ${esc(site.contact.location)}</p>`:''}</div></div><div class="contact-form-wrap"><div class="response-note"><span class="response-note-icon">✓</span><div><strong>${esc(site.contact.replyTimeNote||'I aim to reply within 24 hours.')}</strong><p>${esc(site.contact.spamNote||'Please check your spam folder if you do not see my reply.')}</p></div></div><div class="form-card"><form id="contact-form"><div class="form-grid"><div class="field"><label>${esc(c.contactNameLabel||'Your name *')}</label><input name="name" required maxlength="100"></div><div class="field"><label>${esc(c.contactEmailLabel||'Email address *')}</label><input name="email" type="email" required></div><div class="field"><label>${esc(c.contactServiceLabel||'Service required')}</label><select name="service"><option value="">${esc(c.contactServicePrompt||'Choose a service')}</option>${site.services.filter(s=>s.published!==false).map(s=>`<option>${esc(s.name)}</option>`).join('')}</select></div><div class="field"><label>${esc(c.contactBudgetLabel||'Budget range')}</label><select name="budget"><option value="Not specified">${esc(c.contactBudgetPrompt||'Select (optional)')}</option>${(site.contact.budgetOptions||DEFAULT_SITE.contact.budgetOptions||[]).map(x=>`<option>${esc(x)}</option>`).join('')}</select></div><div class="field full"><label>${esc(c.contactDetailsLabel||'Project details *')}</label><textarea name="details" required maxlength="3000" placeholder="${esc(c.contactDetailsPlaceholder||'Tell me about your channel, goals, and current challenges…')}"></textarea></div></div><p id="contact-message"></p><button class="btn btn-red" type="submit">${esc(c.contactSubmitButton||'Send Inquiry')} →</button></form></div></div></div></div></section>`;
  enhanceForm(site,'contact-form');$('#contact-form').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form),msg=$('#contact-message');try{const result=await submitLead({name:f.get('name'),email:f.get('email'),service:f.get('service'),budget:f.get('budget'),details:f.get('details')});msg.className='form-success';msg.textContent=result.local?(c.contactPreviewSaved||'Preview mode: your inquiry is saved in this browser only. Connect Supabase to receive inquiries online.'):(c.contactSubmitted||'Thank you. Your inquiry has been received.');form.reset();}catch(err){msg.className='form-error';msg.textContent=err.message;}});
}
function monthLabel(y,m){return new Date(y,m,1).toLocaleString('en',{month:'long',year:'numeric'});}
function dateKey(y,m,d){return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;}
function renderCalendar(){
  const first=new Date(bookingState.year,bookingState.month,1),days=new Date(bookingState.year,bookingState.month+1,0).getDate(),offset=first.getDay();
  let cells='';['Su','Mo','Tu','We','Th','Fr','Sa'].forEach(x=>cells+=`<span class="weekday">${x}</span>`);
  for(let i=0;i<offset;i++)cells+='<span></span>';
  const today=new Date();today.setHours(0,0,0,0);
  for(let d=1;d<=days;d++){const dt=new Date(bookingState.year,bookingState.month,d);const key=dateKey(bookingState.year,bookingState.month,d);const enabled=dt>=today&&(site.booking.weekdays||[]).includes(dt.getDay());cells+=`<button type="button" data-date="${key}" ${enabled?'':'disabled'} class="${bookingState.date===key?'selected':''}">${d}</button>`;}
  return `<div class="calendar-head"><button type="button" id="prev-month" aria-label="${esc(site.copy?.bookingPrevMonth||'Previous month')}">‹</button><strong>${monthLabel(bookingState.year,bookingState.month)}</strong><button type="button" id="next-month" aria-label="${esc(site.copy?.bookingNextMonth||'Next month')}">›</button></div><div class="calendar-grid">${cells}</div>`;
}
async function renderBooking(){
  navState('');const c=site.copy||DEFAULT_SITE.copy;bookingState.date='';bookingState.time='';
  app.innerHTML=`${pageHero(c.bookingPageCrumb||'Consultation',c.bookingPageTitle,c.bookingPageIntro)}<section class="page-content"><div class="container"><div class="form-card" style="max-width:1000px"><p class="form-note">${esc(site.booking.notice)} · ${esc(c.bookingTimezoneLabel||'Time zone')}: ${esc(site.booking.timezone)} · ${Number(site.booking.duration)||30} ${esc(c.bookingDurationSuffix||'minutes')}</p><div class="calendar-layout"><div class="calendar-card"><h3 style="margin:0 0 14px">${esc(c.bookingChooseDate||'Choose a date')}</h3><div id="calendar-widget">${renderCalendar()}</div></div><div class="slots-card"><h3 style="margin:0">${esc(c.bookingAvailableTimes||'Available times')}</h3><p class="form-note" id="selected-date-label">${esc(c.bookingSelectDate||'Select a date first.')}</p><div class="slots-list" id="slots-list"><span class="form-note">${esc(c.bookingChooseDateHelp||'Choose a date on the calendar to see the preferred times.')}</span></div></div></div><form id="booking-form" style="display:none;margin-top:25px"><h3>${esc(c.bookingFormTitle||'Your details')}</h3><div class="form-grid"><div class="field"><label>${esc(c.bookingNameLabel||'Your name *')}</label><input name="name" required></div><div class="field"><label>${esc(c.bookingEmailLabel||'Email address *')}</label><input name="email" type="email" required></div><div class="field full"><label>${esc(c.bookingNotesLabel||'What would you like to discuss?')}</label><textarea name="notes" placeholder="${esc(c.bookingNotesPlaceholder||'Your channel URL, goals, or questions…')}"></textarea></div></div><p id="booking-message"></p><button class="btn btn-red" type="submit">${esc(c.bookingSubmitButton||'Request This Meeting')} →</button></form></div></div></section>`;
  bindCalendar();
}
async function bindCalendar(){
  const calendar=$('#calendar-widget');if(!calendar)return;
  calendar.addEventListener('click',async e=>{
    if(e.target.id==='prev-month'||e.target.id==='next-month'){
      bookingState.month+=e.target.id==='prev-month'?-1:1;if(bookingState.month<0){bookingState.month=11;bookingState.year--;}if(bookingState.month>11){bookingState.month=0;bookingState.year++;}calendar.innerHTML=renderCalendar();return;
    }
    if(e.target.dataset.date){bookingState.date=e.target.dataset.date;bookingState.time='';bookingState.confirmed=await getConfirmedSlots(bookingState.date);calendar.innerHTML=renderCalendar();const dt=new Date(bookingState.date+'T00:00:00');$('#selected-date-label').textContent=dt.toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric',year:'numeric'});const list=$('#slots-list');list.innerHTML=(site.booking.slots||[]).map(t=>`<button type="button" class="slot-btn" data-time="${esc(t)}" ${bookingState.confirmed.includes(t)?'disabled':''}>${esc(t)}</button>`).join('')||`<span class="form-note">${esc(site.copy?.bookingNoSlots||'No time slots configured. Contact the site owner.')}</span>`;$('#booking-form').style.display='block';}
  });
  $('#slots-list').addEventListener('click',e=>{if(e.target.dataset.time){bookingState.time=e.target.dataset.time;$('#slots-list').querySelectorAll('.slot-btn').forEach(b=>b.classList.toggle('selected',b.dataset.time===bookingState.time));}});
  $('#booking-form').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,msg=$('#booking-message');if(!bookingState.date||!bookingState.time){msg.className='form-error';msg.textContent=site.copy?.bookingSelectError||'Please select a date and time first.';return;}const f=new FormData(form);try{const result=await submitBooking({name:f.get('name'),email:f.get('email'),notes:f.get('notes'),booking_date:bookingState.date,booking_time:bookingState.time,timezone:site.booking.timezone,duration:Number(site.booking.duration)||30,status:'pending'});msg.className='form-success';msg.textContent=result.local?(site.copy?.bookingPreviewSaved||'Preview mode: booking request saved in this browser only. Connect Supabase to manage live booking requests.'):(site.copy?.bookingSubmitted||'Your meeting request has been submitted. The administrator will review your request and contact you to confirm the appointment.');form.reset();}catch(err){msg.className='form-error';msg.textContent=err.message;}});
}
function renderLegal(type){const title=type==='privacy'?(site.copy?.privacyTitle||'Privacy Policy'):(site.copy?.termsTitle||'Terms & Conditions');const text=type==='privacy'?site.legal.privacy:site.legal.terms;app.innerHTML=`${pageHero(title,title,'')}<section class="page-content"><div class="container"><article class="detail-panel" style="max-width:850px;margin:auto">${paragraphs(String(text||'').split('\n\n'))}</article></div></section>`;}
function initMotion(){
  if(revealObserver){revealObserver.disconnect();revealObserver=null;}
  const targets=document.querySelectorAll('.section-head,.stats-wrap,.stat-item,.about-preview,.service-card,.service-child-list a,.why-card,.process-card,.project-card,.review-carousel,.review-card,.cr-tabs,.faq-item,.fx-card,.cta-band,.page-heading,.detail-panel,.form-card,.sidebar-box,.hire-highlight,.payment-card,.custom-section-card,.course-card,.hero-video-card');
  targets.forEach((el,i)=>{el.classList.add('reveal-on-scroll');el.style.setProperty('--reveal-delay',`${(i%4)*55}ms`);});
  if(!('IntersectionObserver' in window)){targets.forEach(el=>el.classList.add('is-visible'));return;}
  revealObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver?.unobserve(entry.target);}});},{threshold:.12,rootMargin:'0px 0px -35px 0px'});
  targets.forEach(el=>revealObserver.observe(el));
}
function applySeo(){
  const page=pageSeo(site,location.pathname);
  if(page){document.title=page.title;for(const [sel,val] of [['meta[name="description"]',page.description],['meta[property="og:title"]',page.title],['meta[property="og:description"]',page.description]]){const m=document.querySelector(sel);if(m)m.content=val;}}
  const schema=document.querySelector('#site-schema');if(schema)schema.textContent=JSON.stringify(structuredData(site,location.pathname,SITE_ORIGIN));
}
/* A small Back button above the heading of every inner page (never on the home page). */
function syncBack(){
  app.querySelector('.site-back')?.remove();
  const c=site.backButton||{},p=location.pathname;
  if(c.enabled===false||p==='/'||p==='/index.html')return;
  const host=app.querySelector('.page-hero .container, .od-hero .container')||app.querySelector('.container')||app;
  host.insertAdjacentHTML('afterbegin',`<button type="button" class="site-back">← ${esc(c.label||'Back')}</button>`);
}
app.addEventListener('click',e=>{
  if(!e.target.closest('.site-back'))return;
  if(window.__back){window.__back();return;}
  if(history.length>1&&document.referrer.startsWith(location.origin))history.back();else location.assign('/');
});
/* Phone theme: Admin → নাম, ছবি ও মেনু → "ফোন থিম". Fonts load only when a theme is on, and only on phones. */
const SKIN_FONTS=['','Manrope:wght@400;600;800','Plus+Jakarta+Sans:wght@400;600;800','Outfit:wght@400;600;800','Space+Grotesk:wght@400;500;700','Fraunces:ital,wght@0,500;0,600;1,400;1,500&family=Inter:wght@400;600;800','Roboto:wght@400;500;700;900','Cormorant+Garamond:ital,wght@0,600;1,600&family=Jost:wght@400;500;700','Nunito:wght@400;700;900','IBM+Plex+Sans:wght@400;600;700&family=IBM+Plex+Mono:wght@600','Sora:wght@400;600;800'];
function phoneSkin(){const k=Number(window.__skin??site.phone?.skin)||0,on=SKIN_FONTS[k]?k:0;document.body.dataset.skin=on;
  /* Clean White opens light on phones until the visitor picks day or night */
  if(on===1&&matchMedia('(max-width:600px)').matches){let s=null;try{s=localStorage.getItem('ha-theme')}catch(e){}if(!s)applyTheme('light');}if(!on||!matchMedia('(max-width:600px)').matches)return;
  let l=document.getElementById('skin-font');if(!l){l=document.createElement('link');l.id='skin-font';l.rel='stylesheet';document.head.append(l);}l.href=`https://fonts.googleapis.com/css2?family=${SKIN_FONTS[on]}&display=swap`;}
async function route(){
  if(site.phone?.tabs!==false&&matchMedia('(max-width:600px)').matches&&location.pathname==='/'){const to={'#home-pricing':'/pricing','#home-portfolio':'/portfolio'}[(window.__route?window.__route():location).hash];if(to){if(window.__route)location.hash='!'+to;else location.replace(to);return;}}
  unmountTestimonials();unmountCredentials();
  const parts=location.pathname.split('/').filter(Boolean).map(decodeURIComponent);const path=parts[0]||'home';const param=parts[1]||'';
  document.querySelectorAll('.nav-dropdown').forEach(x=>x.classList.remove('open'));$('#main-nav').classList.remove('open');$('#mobile-menu-toggle').setAttribute('aria-expanded','false');
  if(path==='home'||!path)renderHome();else if(path==='pricing')renderPricing();else if(path==='about')renderAbout();else if(path==='services'&&param)renderServiceDetail(param,parts[2]||'');else if(path==='services')renderServices();else if(path==='portfolio'&&param)renderProjectDetail(param);else if(path==='portfolio')renderPortfolio();else if(path==='testimonials')await renderTestimonials();else if(path==='courses'&&param)renderCourses(param);else if(path==='courses')renderCourses();else if(path==='pages'&&param)renderCustomPage(param);else if(path==='blog'&&param)renderArticle(param);else if(path==='blog')renderBlog();else if(path==='contact')renderContact();else if(path==='hire')renderHire();else if(path==='order')renderOrder();else if(path==='consultation')await renderBooking();else if(path==='privacy'||path==='terms')renderLegal(path);else renderHome();
  setBrand();ensureLegacyLinks();if(path==='courses')navState('courses');document.querySelectorAll('[data-custom-page]').forEach(a=>a.classList.toggle('active',path==='pages'&&a.dataset.customPage===param));initMotion();if(path==='home'||!path){document.title=site.seo?.title||`${site.brand.name} | YouTube SEO`;const m=document.querySelector('meta[name="description"]');if(m)m.content=site.seo?.description||'';const ogTitle=document.querySelector('meta[property="og:title"]');if(ogTitle)ogTitle.content=document.title;const ogDesc=document.querySelector('meta[property="og:description"]');if(ogDesc)ogDesc.content=site.seo?.description||'';}const canonical=document.querySelector('link[rel="canonical"]');if(canonical)canonical.href=SITE_ORIGIN+window.location.pathname;const ogUrl=document.querySelector('meta[property="og:url"]');if(ogUrl)ogUrl.content=SITE_ORIGIN+window.location.pathname;if(location.hash){const anchor=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(anchor)setTimeout(()=>anchor.scrollIntoView({behavior:'smooth',block:'start'}),60);else window.scrollTo({top:0,behavior:'smooth'});}else window.scrollTo({top:0,behavior:'smooth'});
  document.body.classList.toggle('card-glow',site.cardGlow!==false);document.body.classList.toggle('big-names',site.bigSectionNames!==false);document.body.classList.toggle('title-case',site.titleCaseHeadings!==false);
  applySeo();syncBack();
  phoneBar(site,path||'home');document.body.classList.toggle('ph-tabs',phoneTabs());document.body.classList.toggle('ph-home-route',path==='home');
  document.body.classList.toggle('ph-hide-board',site.phone?.hideBoard!==false);
  document.body.classList.toggle('ph-grid',site.phone?.twoColumns!==false);document.body.dataset.ph=['a','c'].includes(site.phone?.style)?site.phone.style:'b';phonePriceMore();phoneSkin();tintFor(site,path||'home');
  const priceNav=document.querySelector('[data-nav="pricing"]');if(priceNav&&site.pricing?.enabled===false)priceNav.hidden=true;
}

$('#mobile-menu-toggle').addEventListener('click',()=>{const open=$('#main-nav').classList.toggle('open');$('#mobile-menu-toggle').setAttribute('aria-expanded',String(open));});
/* The phone menu closes as soon as a link is chosen (also for links that only scroll) or on a tap outside */
function closeMobileMenu(){$('#main-nav').classList.remove('open');$('#mobile-menu-toggle').setAttribute('aria-expanded','false');document.querySelectorAll('.nav-dropdown').forEach(x=>x.classList.remove('open'));}
document.addEventListener('click',e=>{if(!$('#main-nav').classList.contains('open')||e.target.closest('#mobile-menu-toggle'))return;if(e.target.closest('#main-nav a')||!e.target.closest('#main-nav'))closeMobileMenu();},true);
const servicesDropdown=$('#services-dropdown'),servicesToggle=$('.nav-dropdown-toggle');
function setServicesDropdown(open){servicesDropdown.classList.toggle('open',open);servicesToggle.setAttribute('aria-expanded',String(open));}
let wasOpenBeforePress=false;servicesToggle.addEventListener('pointerdown',()=>{wasOpenBeforePress=servicesDropdown.classList.contains('open');});servicesToggle.addEventListener('click',e=>{e.stopPropagation();const next=e.detail===0?!servicesDropdown.classList.contains('open'):!wasOpenBeforePress;setServicesDropdown(next);});
servicesDropdown.addEventListener('mouseenter',()=>{if(window.matchMedia('(hover: hover) and (min-width: 901px)').matches)setServicesDropdown(true);});
servicesDropdown.addEventListener('mouseleave',()=>{if(window.matchMedia('(hover: hover) and (min-width: 901px)').matches){if(servicesDropdown.contains(document.activeElement))document.activeElement.blur();setServicesDropdown(false);}});
servicesDropdown.addEventListener('focusin',()=>setServicesDropdown(true));
servicesDropdown.addEventListener('focusout',e=>{if(!servicesDropdown.contains(e.relatedTarget))setServicesDropdown(false);});
document.addEventListener('click',e=>{if(!e.target.closest('#services-dropdown')){if(servicesDropdown.contains(document.activeElement))document.activeElement.blur();setServicesDropdown(false);}const q=e.target.closest('.faq-question');if(q){const it=q.closest('.faq-item');q.setAttribute('aria-expanded',String(it.classList.toggle('open')));}});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="/#"]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;if(location.pathname!=='/'&&location.pathname!=='/index.html')return;const el=document.getElementById(decodeURIComponent(a.getAttribute('href').slice(2)));if(!el)return;e.preventDefault();history.replaceState(null,'',a.getAttribute('href'));el.scrollIntoView({behavior:'smooth',block:'start'});});
window.addEventListener('popstate',route);window.addEventListener('scroll',()=>$('#site-header').classList.toggle('scrolled',window.scrollY>35));
$('#app-main').addEventListener('click',e=>{const play=e.target.closest('[data-youtube-play]');if(play){e.preventDefault();openYouTubeModal(play.dataset.youtubePlay,play.dataset.videoTitle||'Client Video Review');return;}const f=e.target.closest('[data-filter]');if(f){const val=f.dataset.filter;markFilter(f);const g=document.getElementById('portfolio-grid');if(g){resetGridFilter(g,val);if(site.extras.filterStyle.animate!==false)[...g.children].forEach((card,i)=>card.animate([{opacity:0,transform:'translateY(22px) scale(.95)'},{opacity:1,transform:'none'}],{duration:450,delay:Math.min(i,8)*70,easing:'cubic-bezier(.2,.9,.3,1.2)',fill:'backwards'}));}}});

/* Fast reload: paint from the copy saved on the last visit, then check for newer content in the background. */
const CACHE_KEY='ha-content-cache';
const canCache=!!window.SITE_CONFIG?.SUPABASE_URL&&!/[?&](preview|ha_measure)=/.test(location.search);
let cached=null;
if(canCache){try{cached=JSON.parse(localStorage.getItem(CACHE_KEY));}catch(e){}}
async function fetchReviews(){try{const sb=await getSupabase();if(!sb)return localApprovedReviews();const {data}=await sb.from('public_approved_reviews').select('*').order('created_at',{ascending:false}).limit(500);return data||null;}catch(e){return null;}}
async function fetchLive(){const [result,reviews]=await Promise.all([loadSiteContent(DEFAULT_SITE),fetchReviews()]);return {result,reviews};}
function saveCache(live){if(!canCache||!live.result.remote)return;try{localStorage.setItem(CACHE_KEY,JSON.stringify(live));}catch(e){}}
function useContent(result){previewDraft=!!result.draft;site=mergeDefaults(DEFAULT_SITE,upgradeContent(structuredClone(result.content)));const version=Number(result.content?.meta?.contentVersion||0);if(version<3){const known=new Set((site.services||[]).map(x=>x.id));for(const child of DEFAULT_SITE.services.filter(x=>x.parentId))if(!known.has(child.id))site.services.push(structuredClone(child));site.meta={...(site.meta||{}),contentVersion:4};}remoteContent=result.remote;}
if(cached?.result?.content){
  useContent(cached.result);if(cached.reviews)remoteReviews=cached.reviews;
  fetchLive().then(live=>{
    if(!live.reviews)live.reviews=cached.reviews;
    if(JSON.stringify(live)===JSON.stringify(cached))return;
    saveCache(live);
    /* Something changed since the last visit: refresh once, but never while the visitor is busy on the page. */
    const busy=scrollY>100||[...document.querySelectorAll('input,textarea')].some(f=>f.value&&f.type!=='hidden'&&f.type!=='checkbox'&&f.type!=='radio');
    let last=0;try{last=Number(sessionStorage.getItem('ha-refreshed'))||0;}catch(e){}
    if(!busy&&Date.now()-last>30000){try{sessionStorage.setItem('ha-refreshed',String(Date.now()));}catch(e){return;}location.reload();}
  }).catch(e=>console.warn('Could not refresh live content; showing the saved copy.',e));
}else{
  try{const live=await fetchLive();useContent(live.result);if(live.reviews)remoteReviews=live.reviews;saveCache(live);}catch(e){console.warn('Could not load live content; showing default content.',e);site=structuredClone(DEFAULT_SITE);}
}
if(!/[?&]ha_measure=1/.test(location.search))applyDesignOverrides(site);document.documentElement.dataset.swipePower=site.extras?.sliders?.swipePower||100;renderDropdown();setBrand();mountChrome(site);mountAiChat(site);
/* remember the brand so the next reload paints the right photo immediately */
try{localStorage.setItem('ha-brand',JSON.stringify({logo:site.brand.logoUrl,name:site.brand.name,tagline:site.brand.tagline}));}catch(e){}
try{await route();}finally{document.documentElement.classList.remove('booting');}
/* Admin-defined text replacements for built-in labels (no effect unless set in Admin → Button & Fixed Texts). */
{const map=site.textOverrides||{};if(Object.keys(map).some(k=>map[k])){const fix=n=>{const t=n.nodeValue.trim();if(t&&Object.prototype.hasOwnProperty.call(map,t)&&map[t])n.nodeValue=n.nodeValue.replace(t,()=>map[t]);};const apply=r=>{if(r.nodeType===3)return fix(r);const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())fix(n);};apply(document.body);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(apply))).observe(document.body,{childList:true,subtree:true});}}
