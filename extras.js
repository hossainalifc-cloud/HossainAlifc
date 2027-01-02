/* v1.7 design layer: theme toggle, WhatsApp button, open-for-work badge, tools marquee,
   how-I-work, tips, free audit, accepted payments, portfolio cards, service chips, lightbox.
   Every text/list here is editable in Admin → Design & Extras. */
import {submitLead} from './backend.js?v=20261215';

const esc = (v = '') => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ex = site => site.extras || {};
const on = o => o && o.enabled !== false;
let site = null;

/* ----------------------------------------------------------------- theme */
export function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  const b = document.getElementById('theme-toggle');
  if (b) { b.textContent = t === 'dark' ? '☀' : '☾'; b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); b.title = b.getAttribute('aria-label'); }
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === 'dark' ? '#0b0b0d' : '#ffffff';
}
function initTheme() {
  let stored = null; try { stored = localStorage.getItem('ha-theme'); } catch (e) {}
  applyTheme(stored || (ex(site).theme?.default === 'light' ? 'light' : 'dark'));
}

/* ---------------------------------------------------------------- chrome */
function whatsappHref() {
  const w = ex(site).whatsapp || {};
  const msg = encodeURIComponent(w.message || '');
  const num = String(w.number || '').replace(/\D/g, '');
  if (num) return `https://wa.me/${num}${msg ? '?text=' + msg : ''}`;
  const link = site.contact?.whatsapp || site.social?.whatsapp || '';
  if (/^https?:\/\//i.test(link)) return link;
  const digits = String(link).replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}${msg ? '?text=' + msg : ''}` : '/contact';
}
export function mountChrome(s) {
  site = s; const e = ex(site);
  initTheme();
  const cta = document.querySelector('.header-cta');
  if (cta && !document.getElementById('theme-toggle')) {
    const wrap = document.createElement('div'); wrap.className = 'header-tools'; wrap.id = 'header-tools';
    wrap.innerHTML = `<button type="button" id="theme-toggle" class="theme-toggle"></button>`;
    cta.before(wrap);
    wrap.querySelector('#theme-toggle').onclick = () => { const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('ha-theme', next); } catch (er) {} applyTheme(next); };
  }
  const tt = document.getElementById('theme-toggle'); if (tt) { tt.style.display = e.theme?.showToggle === false ? 'none' : ''; applyTheme(document.documentElement.dataset.theme || 'dark'); }
  const nb = document.getElementById('name-badge');
  if (nb) { nb.hidden = !(on(e.openForWork) && e.openForWork?.position !== 'hero'); nb.querySelector('b').textContent = e.openForWork?.label || 'Open for work'; nb.title = nb.querySelector('b').textContent; }
  /* WhatsApp */
  let wa = document.getElementById('wa-float');
  if (!wa) { wa = document.createElement('a'); wa.id = 'wa-float'; wa.className = 'wa-float'; document.body.append(wa); }
  const w = e.whatsapp || {}; wa.style.display = on(w) ? '' : 'none';
  const href = whatsappHref(); wa.href = href; if (/^https?:/.test(href)) { wa.target = '_blank'; wa.rel = 'noopener noreferrer'; } else { wa.removeAttribute('target'); }
  wa.innerHTML = `<svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.600-1.700A13 13 0 1 0 16 3z"/></svg><span>${esc(w.label || 'WhatsApp')}</span>`;
  document.documentElement.style.setProperty('--ofw-scale', String(Math.min(2, Math.max(0.7, (Number(e.openForWork?.scale) || 100) / 100))));
  document.documentElement.style.setProperty('--avail', /^#[0-9a-f]{6}$/i.test(e.openForWork?.color || '') ? e.openForWork.color : '#3b82f6');
}

/* ------------------------------------------------------------ hero (no photo) */
let typer = null;
/* The top of the homepage is written without hyphens or dashes */
const noDash = v => String(v ?? '').replace(/\s*[—–]\s*/g, ', ').replace(/(?<=[\p{L}\p{N}])-(?=\p{L})/gu, ' ');
export function heroSection(s, videoHtml, {linkAttrs}) {
  site = s; const e = ex(s), raw = e.hero || {}, h = s.home, c = s.copy || {};
  const x = {...raw}; ['byline', 'title', 'titleAccent', 'lede', 'resultTitle', 'resultMeta'].forEach(k => { x[k] = noDash(x[k]); });
  ['points', 'keywords', 'meters', 'steps'].forEach(k => { if (Array.isArray(x[k])) x[k] = x[k].map(noDash); });
  const img = x.visual === 'image' && x.imageUrl ? `<img class="hx-custom" src="${esc(x.imageUrl)}" alt="">` : '';
  const board = `<div class="hx-board" aria-hidden="true"><div class="hx-search"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><span class="hx-typed">${esc((x.keywords || [])[0] || '')}</span><span class="hx-caret"></span></div><div class="hx-result"><span class="hx-thumb">▶</span><span><strong>${esc(x.resultTitle)}</strong><small>${esc(x.resultMeta)}</small></span><span class="hx-rank">${esc(x.rank)}</span></div><div class="hx-meters">${((x.meters && x.meters.length) ? x.meters : ['Search visibility', 'Click through rate', 'Audience retention']).slice(0, 4).map((m, i) => `<div class="hx-meter" style="--w:${Math.min(100, Math.max(5, Number((x.meterValues || [])[i]) || [86, 72, 92, 64][i]))}%;--d:${i * 220}ms"><span>${esc(m)}</span><i><b></b></i></div>`).join('')}</div><div class="hx-steps">${(x.steps || []).slice(0, 4).map(v => `<span>${esc(v)}</span>`).join('')}</div></div>`;
  const baseVisual = img || (x.visual === 'none' ? '' : board);
  const visual = videoHtml ? `<div class="hx-stack">${baseVisual}${videoHtml}</div>` : baseVisual;
  clearInterval(typer); typer = null;
  const words = (x.keywords || []).filter(Boolean);
  if (words.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let w = 0, n = words[0].length, dir = -1, wait = 25;
    typer = setInterval(() => {
      const el = document.querySelector('.hx-typed'); if (!el) { clearInterval(typer); return; }
      if (wait-- > 0) return;
      n += dir; el.textContent = words[w].slice(0, n);
      if (n <= 0) { dir = 1; w = (w + 1) % words.length; } else if (dir > 0 && n >= words[w].length) { dir = -1; wait = 25; }
    }, 70);
  }
  const width = Math.min(520, Math.max(280, Number(e.heroBoardWidth) || 380));
  return `<section class="hx" style="--board:${width}px">${backdrop(e.heroBg || {})}<div class="container hx-grid ${visual ? '' : 'solo'}"><div>${on(e.openForWork) && ['hero', 'both'].includes(e.openForWork.position) ? `<span class="avail"><i></i>${esc(e.openForWork?.label || 'Open for work')}</span>` : ''}<p class="hx-by">${x.showName ? `<b>${esc(h.nameLine)}</b>` : ''}<span>${esc(x.byline)}</span></p><h1>${esc(x.title)}<em style="font-size:${Math.min(100, Math.max(50, Number(x.accentSize) || 85))}%">${esc(x.titleAccent)}</em></h1><div class="hx-lede">${x.lede.split(/\n+/).filter(t => t.trim()).map(t => `<p>${esc(t)}</p>`).join('')}</div><div class="hx-actions"><a class="btn btn-red" ${linkAttrs(h.primaryCtaUrl || '/consultation')}>${esc(h.primaryCta)} →</a>${x.showPortfolioButton ? `<a class="btn btn-outline" ${linkAttrs(h.secondaryCtaUrl || '/portfolio')}>${esc(h.secondaryCta)}</a>` : ''}<a class="btn btn-outline" href="/hire">${esc(c.hireButton || 'Hire Me')} ↗</a></div>${x.showPoints && (x.points || []).length ? `<ul class="hx-points">${x.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div>${visual ? `<div>${visual}</div>` : ''}</div></section>`;
}

function backdrop(b) {
  if (b.style === 'none') return '';
  const color = /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#ff4b44';
  const strength = Math.min(100, Math.max(10, Number(b.opacity) || 60)) / 100;
  const wrap = inner => `<div class="hx-bg" style="--bgc:${color};--bgo:${strength}" aria-hidden="true">${inner}</div>`;
  if (b.style === 'image') return b.imageUrl ? wrap(`<img src="${esc(b.imageUrl)}" alt="">`) : '';
  const heights = [14, 20, 17, 26, 23, 32, 28, 39, 36, 47, 43, 55, 51, 64, 60, 73, 70, 83, 80, 94];
  const bars = `<svg class="hx-bars" viewBox="0 0 1200 200" preserveAspectRatio="none">${heights.map((h, i) => `<rect x="${i * 60 + 12}" y="${200 - h * 1.7}" width="34" height="${h * 1.7}" rx="6" style="--d:${i * 60}ms"/>`).join('')}<path d="M0 182 C160 170 260 150 380 148 S620 112 760 96 S1040 52 1200 14"/></svg>`;
  const cards = [[30,128,150],[210,96,120],[390,150,138],[580,84,126],[770,138,144],[960,100,132],[1130,126,120]].map(([x,y,w],i)=>`<g class="hx-vc" style="--d:${i*140}ms"><rect x="${x}" y="${y}" width="${w}" height="${w*0.5625}" rx="10"/><path d="m${x+w/2-7} ${y+w*0.28-9} 16 9-16 9z"/></g>`).join('');
  const vids = `<svg class="hx-vids" viewBox="0 0 1300 260" preserveAspectRatio="xMidYMax slice">${cards}</svg>`;
  const icon = [
    '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
    '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    '<path d="M7 11v9H3v-9zM7 11l4-8c2 0 3 1 3 3l-1 4h6c1.5 0 2 1 2 2l-2 6c-.5 1.5-1 2-3 2H7"/>',
    '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
    '<path d="M5 12v7h14v-7M16 6l-4-4-4 4M12 2v13"/>',
    '<path d="M9 3 7 21M17 3l-2 18M4 8h17M3 16h17"/>'
  ].map((d, i) => `<svg class="hx-ico n${i + 1}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`).join('');
  return wrap((b.style === 'videos' ? vids : (b.style !== 'icons' ? bars : '')) + (b.style !== 'bars' ? icon : ''));
}

export function popPhoto(s, cls = '') {
  const h = s.home, size = Math.min(460, Math.max(180, Number(h.aboutImageSize) || 300));
  const color = /^#[0-9a-f]{6}$/i.test(h.aboutImageFrameColor || '') ? h.aboutImageFrameColor : '#c93a36';
  return `<div class="pop-photo ${h.aboutImageFrame === false ? 'no-frame' : ''}" style="--photo-size:${size}px;--frame:${color}"><img class="${cls}" src="${esc(h.aboutImage || 'assets/hossain-ali-profile.webp')}" alt="${esc(s.brand.name)}"></div>`;
}

/* ------------------------------------------------------------ statistics */
const ICONS = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4"/>',
  play: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.500 8 8 9 4.500-1 8-4 8-9V6z"/><path d="m8.500 12 2.500 2.500 4.500-5"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="m8.500 14-1.500 7 5-3 5 3-1.500-7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  star: '<path d="m12 3 2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100-4.400-4.300 6.100-.9z"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c2.500.7 4 2.700 4 6"/>',
  chart: '<path d="M5 12v7h14v-7M16 6l-4-4-4 4M12 2v13"/>'
};
export const ICON_NAMES = Object.keys(ICONS);
export function statCards(s, {safeLink, linkAttrs}) {
  const fallback = ['calendar', 'play', 'shield', 'award', 'globe'];
  return (s.home.stats || []).map((st, i) => {
    const href = safeLink(st.linkUrl), tag = href ? 'a' : 'div';
    const icon = ICONS[st.icon] || ICONS[fallback[i % fallback.length]];
    return `<${tag} class="stat-item" ${href ? linkAttrs(href) : ''}><span class="stat-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg></span><strong data-count="${esc(st.value)}">${esc(st.value)}</strong><span class="stat-label">${esc(noDash(st.label))}</span></${tag}>`;
  }).join('');
}
export function countUp(s) {
  if (ex(s).statsStyle?.countUp === false || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(list => list.forEach(({isIntersecting, target}) => {
    if (!isIntersecting) return; io.unobserve(target);
    const m = target.dataset.count.match(/^(\D*)(\d+)(.*)$/); if (!m) return;
    const start = performance.now();
    const tick = now => { const k = Math.min(1, (now - start) / 1300); target.textContent = m[1] + Math.round(Number(m[2]) * (1 - Math.pow(1 - k, 3))) + m[3]; if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), {threshold: .6});
  document.querySelectorAll('[data-count]').forEach(el => io.observe(el));
}
export function markFilter(button) {
  document.querySelectorAll('.filter-pill').forEach(x => { x.classList.toggle('active', x === button); x.setAttribute('aria-pressed', String(x === button)); });
}

/* ------------------------------------------------ payments: Hire Me page only */
export function paymentsSection(s) {
  const e = ex(s), cfg = e.paySettings || {}, list = (e.payMethods || []).filter(m => m.enabled !== false && m.name);
  if (cfg.enabled === false || !list.length) return '';
  const color = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#8a8a96';
  return `<div class="form-card pay-box" id="pay-box"><h2>${esc(cfg.title)}</h2><p>${esc(cfg.intro)}</p><div class="pay-grid">${list.map(m => `<div class="pay-card" data-name="${esc(m.name)}"><button type="button" class="pay-head" aria-pressed="false">${m.logoUrl ? `<img src="${esc(m.logoUrl)}" alt="">` : `<i style="background:${color(m.color)}"></i>`}${esc(m.name)}</button>${m.type ? `<span class="pay-type">${esc(m.type)}</span>` : ''}${m.account ? `<div class="pay-acc"><span>${esc(m.account)}</span><button type="button" class="pay-copy" data-copy="${esc(m.account)}">Copy</button></div>` : ''}${m.instructions ? `<p>${esc(m.instructions)}</p>` : ''}${/^https:\/\//i.test(m.link || '') ? `<a href="${esc(m.link)}" target="_blank" rel="noopener noreferrer">Open payment page ↗</a>` : ''}</div>`).join('')}</div>${cfg.note ? `<p class="pay-note">${esc(cfg.note)}</p>` : ''}</div>`;
}
export function bindPayments() {
  document.getElementById('pay-box')?.addEventListener('click', async ev => {
    const copy = ev.target.closest('[data-copy]');
    if (copy) { try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied ✓'; } catch { copy.textContent = 'Select & copy'; } return; }
    const card = ev.target.closest('.pay-card'); if (!card || ev.target.closest('a')) return;
    const was = card.classList.contains('on');
    document.querySelectorAll('.pay-card').forEach(c => { c.classList.remove('on'); c.querySelector('.pay-head').setAttribute('aria-pressed', 'false'); });
    if (!was) { card.classList.add('on'); card.querySelector('.pay-head').setAttribute('aria-pressed', 'true'); }
  });
}

/* ------------------------------------------------------------ tool popup */
function closeTool() { document.querySelector('.tool-pop')?.remove(); document.querySelectorAll('.tool-chip.on').forEach(c => c.classList.remove('on')); document.querySelector('.marquee')?.classList.remove('paused'); }
function openTool(chip) {
  closeTool(); chip.classList.add('on'); chip.closest('.marquee')?.classList.add('paused');
  const pop = document.createElement('div'); pop.className = 'tool-pop'; pop.setAttribute('role', 'status');
  pop.innerHTML = `<b>${esc(chip.dataset.tool)}</b>${chip.dataset.note ? `<span>${esc(chip.dataset.note)}</span>` : ''}`;
  const icon = chip.querySelector('img, .tool-letter')?.cloneNode(true); if (icon) pop.prepend(icon);
  document.body.append(pop);
  const r = chip.getBoundingClientRect();
  pop.style.left = Math.max(12, Math.min(innerWidth - pop.offsetWidth - 12, r.left + r.width / 2 - pop.offsetWidth / 2)) + 'px';
  pop.style.top = Math.max(8, r.top - pop.offsetHeight - 14) + 'px';
}
document.addEventListener('click', ev => { const c = ev.target.closest('.tool-chip'); if (c) openTool(c); else closeTool(); });
document.addEventListener('pointerover', ev => { if (ev.pointerType !== 'mouse') return; const c = ev.target.closest('.tool-chip'); if (c && !c.classList.contains('on')) openTool(c); });
document.addEventListener('pointerout', ev => { if (ev.pointerType === 'mouse' && ev.target.closest('.tool-chip') && !ev.relatedTarget?.closest?.('.tool-chip')) closeTool(); });
addEventListener('scroll', closeTool, {passive: true});
addEventListener('popstate', closeTool);

/* ------------------------------------------------------------ home blocks */
const head = (eyebrow, title, intro, tag = 'h2') => `<div class="fx-head">${eyebrow ? `<span class="fx-eyebrow">${esc(eyebrow)}</span>` : ''}<${tag}>${esc(title)}</${tag}>${intro ? `<p>${esc(intro)}</p>` : ''}</div>`;
export function toolsSection(s) {
  const t = ex(s).tools || {};
  if (!on(t) || !(t.items || []).some(i => i.name && i.enabled !== false)) return '';
  const row = (t.items || []).filter(i => i.name && i.enabled !== false).map(i => `<button type="button" class="tool-chip" data-tool="${esc(i.name)}" data-note="${esc(i.note)}">${i.iconUrl ? `<img src="${esc(i.iconUrl)}" alt="" width="20" height="20" loading="lazy" decoding="async">` : `<i class="tool-letter" aria-hidden="true">${esc(String(i.name).trim().charAt(0))}</i>`}<span class="tool-name">${esc(i.name)}</span></button>`).join('');
  const rowClone = row.replace(/<button /g, '<button tabindex="-1" aria-hidden="true" ');
  return `<section class="fx-tools" id="fx-tools" aria-label="${esc(t.title || 'Tools I use')}"><div class="fx-tools-title">${esc(t.title || 'Tools I use')}</div><div class="marquee"><div class="marquee-track" style="--marquee-time:${Number(t.speed) || 40}s">${row}${rowClone}${rowClone}${rowClone}</div></div></section>`;
}
export function speedTools(s) {
  const px = Number(s.extras?.sliders?.toolsSpeed), track = document.querySelector('#fx-tools .marquee-track');
  if (px > 0 && track?.offsetWidth) track.style.setProperty('--marquee-time', (track.offsetWidth / 4 / px).toFixed(1) + 's');
}

export function homeExtras(s) {
  site = s; const e = ex(site);
  const q = sel => document.querySelector(sel);
  /* Tools marquee: moves right → left */
  const t = e.tools || {};
  q('#fx-tools')?.remove();
  const tools = toolsSection(s);
  if (tools) {
    q('.stats-wrap')?.insertAdjacentHTML('afterend', tools);
    speedTools(s);
  }
  /* How I work */
  const h = e.howItWorks || {};
  const proc = q('#home-process');
  if (proc && on(h)) {
    proc.className = 'section fx-section'; proc.innerHTML = `<div class="container">${head(h.eyebrow, h.title, h.intro)}<div class="fx-grid fx-grid-4">${(h.steps || []).map((st, i) => `<article class="fx-card"><span class="fx-num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(st.title)}</h3><p>${esc(st.text)}</p></article>`).join('')}</div></div>`;
  }
  /* Tips */
  const tp = e.tips || {};
  q('#fx-tips')?.remove(); q('#fx-audit')?.remove();
  const faq = q('#home-faq') || q('#home-cta');
  if (on(tp) && (tp.items || []).length) {
    faq?.insertAdjacentHTML('beforebegin', `<section class="section fx-section" id="fx-tips"><div class="container">${head(tp.eyebrow, tp.title, tp.intro)}<div class="fx-grid fx-grid-3">${tp.items.filter(x => x.text).map((x, i) => `<button type="button" class="fx-tip" aria-expanded="false" style="--d:${(i % 3) * 90}ms"><b>${String(i + 1).padStart(2, '0')}</b><span>${esc(x.text)}${x.detail ? `<span class="tip-more"><span>${esc(x.detail)}</span></span>` : ''}</span>${x.detail ? '<em aria-hidden="true">+</em>' : ''}</button>`).join('')}</div></div></section>`);
  }
  /* Free audit */
  const a = e.audit || {};
  if (on(a)) {
    q('#home-cta')?.insertAdjacentHTML('beforebegin', `<section class="section fx-section" id="fx-audit"><div class="container"><div class="audit-card"><div><span class="fx-eyebrow">${esc(a.eyebrow || 'Free offer')}</span><h2>${esc(a.title)}</h2><p>${esc(a.intro)}</p><ul class="audit-points">${(a.points || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><form class="audit-form" id="audit-form"><input name="channel" required maxlength="300" placeholder="${esc(a.channelPlaceholder || 'Your YouTube channel link')}" aria-label="Channel link"><input name="email" type="email" required maxlength="160" placeholder="${esc(a.emailPlaceholder || 'Your email')}" aria-label="Email"><button class="btn btn-red" type="submit">${esc(a.button || 'Get my free audit')}</button><p id="audit-msg" class="audit-msg"></p><a class="audit-wa" href="${esc(whatsappHref())}" ${/^https?:/.test(whatsappHref()) ? 'target="_blank" rel="noopener noreferrer"' : ''}>${esc(a.whatsappText || 'or message me on WhatsApp')}</a></form></div></div></section>`);
  }
}

/* --------------------------------------------------------- portfolio card */
export function projectCard(s, p, cover) {
  site = s; const c = s.copy || {}; const pl = ex(s).portfolioList || {};
  const img = cover || p.imageUrl || (p.galleryUrls || [])[0] || '';
  const full = (p.galleryUrls || [])[0] || img;
  const row = (k, v) => v ? `<div class="pc-row"><b>${esc(k)}</b><p>${esc(v)}</p></div>` : '';
  const has = p.challenge || p.strategy || p.results;
  /* No Problem/Strategy/Result written yet: show the overview as the Result so the card is never empty. */
  const body = has ? row(pl.problemLabel || 'Problem', p.challenge) + row(pl.strategyLabel || 'Strategy', p.strategy) + row(pl.resultLabel || 'Result', p.results) : row(pl.resultLabel || 'Result', p.overview);
  return `<article class="project-card pc" data-cat="${esc(p.category || '')}"><button type="button" class="pc-media" data-lightbox="${esc(full)}" aria-label="Enlarge: ${esc(p.title)}">${img ? `<img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy">` : `<span class="pc-empty">▶</span>`}</button><div class="pc-body"><h3>${esc(p.title)}</h3>${body}<a class="pc-link" href="/portfolio/${encodeURIComponent(p.id)}">${esc(c.viewCaseStudy || 'View Case Study')} →</a></div></article>`;
}

/* Portfolio grid: 3 per row, first N shown, "View More" reveals the next batch (also works with category filters). */
export function portfolioGrid(s, cards, id) {
  site = s; const pl = ex(s).portfolioList || {};
  const same = pl.sameSize !== false, init = initCount();
  const html = cards.map((c, i) => i >= init ? c.replace('class="project-card pc"', 'class="project-card pc is-more-hidden"') : c).join('');
  return `<div class="project-grid${same ? ' pg-same' : ''}" id="${id}" data-shown="${init}" data-step="${Math.max(3, Number(pl.step) || 6)}" data-filter-value="all">${html}</div><div class="more-wrap" data-more-for="${id}" ${cards.length <= init ? 'hidden' : ''}><button type="button" class="btn btn-outline more-btn" data-more="${id}" data-mode="more">${esc(pl.viewMore || 'View More')} <span>↓</span></button></div>`;
}
/* Equal size cards sit four to a row, so the first batch is rounded up to full rows. */
const initCount = () => { const pl = ex(site).portfolioList || {}, n = Math.max(3, Number(pl.initialCount) || 6); return pl.sameSize === false ? n : Math.ceil(n / 4) * 4; };
export function refreshGrid(grid) {
  if (!grid) return;
  const f = grid.dataset.filterValue || 'all', shown = Number(grid.dataset.shown) || initCount();
  const cards = [...grid.children]; const match = cards.filter(c => f === 'all' || c.dataset.cat === f);
  cards.forEach(c => c.classList.toggle('is-filtered', !match.includes(c)));
  match.forEach((c, i) => c.classList.toggle('is-more-hidden', i >= shown));
  const wrap = document.querySelector(`[data-more-for="${grid.id}"]`); if (!wrap) return;
  const pl = ex(site).portfolioList || {}, btn = wrap.querySelector('button'), all = shown >= match.length;
  wrap.hidden = match.length <= initCount();
  btn.dataset.mode = all ? 'less' : 'more';
  btn.innerHTML = all ? `${esc(pl.viewLess || 'Show Less')} <span>↑</span>` : `${esc(pl.viewMore || 'View More')} <span>↓</span>`;
}
export function resetGridFilter(grid, value) { grid.dataset.filterValue = value; grid.dataset.shown = initCount(); refreshGrid(grid); }

/* -------------------------------------------------------- service sections */
/* Two separate sections (YouTube SEO / Social Media Marketing). 6 or 8 services = two tidy rows,
   more than 8 = first rows + "View More" button. Admin → Design & Extras → Services layout. */
/* Services: two tabs (YouTube SEO | Digital Marketing). Unlike Certifications & Experience the cards do NOT move:
   the chosen tab simply shows its own heading and a still grid of cards. Tab names + on/off are editable in Admin. */
const SVG = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SVC_ICON = {
  youtube: SVG('<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9.2 5 2.8-5 2.8z"/>'),
  social: SVG('<path d="M3 10.5v3a1 1 0 0 0 1 1h2.5L14 19V5L6.5 9.5H4a1 1 0 0 0-1 1z"/><path d="M17.5 8.5a5 5 0 0 1 0 7"/><path d="M20 6a8.5 8.5 0 0 1 0 12"/>'),
  ads: SVG('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>'),
  editing: SVG('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>')
};
export const SVC_DEFAULT_TABS = {youtube: 'YouTube', social: 'Digital Marketing', ads: 'Paid Advertisement Management', editing: 'Video Editing'};
export const SVC_TAB_KEYS = ['youtube', 'social', 'ads', 'editing'];

/* Services: up to four tabs in one row - YouTube | Digital Marketing | Paid Advertisement Management | Video Editing.
   Unlike Certifications & Experience the cards do NOT move: the chosen tab shows its own heading and a still grid.
   The "ads" and "editing" tabs show the sub-services of one main service (sourceId, set in Admin). Digital Marketing
   shows the remaining non-YouTube services. */
export function serviceGroups(s, list) {
  const cfg = ex(s).servicesLayout || {}, all = s.services || [];
  const src = k => String(cfg[k]?.sourceId ?? '').trim();
  const taken = new Set(['ads', 'editing'].map(src).filter(Boolean));
  const kids = id => all.filter(x => x.parentId === id && x.published !== false);
  const fromSource = k => { const id = src(k); if (!id) return []; const p = all.find(x => x.id === id && !x.parentId && x.published !== false); if (!p) return []; const c = kids(id); return c.length ? c : [p]; };
  return [
    ['youtube', list.filter(x => x.category === 'youtube')],
    ['social', list.filter(x => x.category !== 'youtube' && !taken.has(x.id))],
    ['ads', fromSource('ads')],
    ['editing', fromSource('editing')]
  ].filter(([, items]) => items.length);
}

export function serviceSections(s, cardFn, list, opts = {}) {
  site = s; const cfg = ex(s).servicesLayout || {};
  const groups = serviceGroups(s, list);
  const block = ([key, items]) => {
    const g = cfg[key] || {};
    const limit = (opts.all || items.length <= 8) ? items.length : Math.max(3, Number(cfg.initialCount) || 6);
    const cols = items.length === 4 ? 4 : (opts.cols || ([4, 7, 8].includes(limit) ? 4 : 3));
    const kick = key === 'ads' || key === 'editing' ? String(g.eyebrow || '').trim() : '';
    const cards = items.map((x, i) => {
      let h = cardFn(x).replace('class="service-card', `class="service-card${i >= limit ? ' is-more-hidden' : ''}`);
      if (kick) h = h.replace(/(<span class="service-card-kicker">)[^<]*(<\/span>)/, (_, a, b) => a + esc(kick) + b);
      return h;
    }).join('');
    return `<div class="svc-block" id="svc-${key}"><div class="svc-head"><span class="fx-eyebrow">${esc(g.eyebrow || '')}</span><h3>${esc(g.title || '')}</h3>${g.intro ? `<p>${esc(g.intro)}</p>` : ''}</div><div class="svc-grid cols-${cols}" id="svc-grid-${key}" data-limit="${limit}">${cards}</div>${items.length > limit ? `<div class="more-wrap"><button type="button" class="btn btn-outline more-btn" data-svc-more="svc-grid-${key}" data-more-label="${esc(cfg.viewMore || 'View More Services')}" data-less-label="${esc(cfg.viewLess || 'Show Less')}">${esc(cfg.viewMore || 'View More Services')} <span>↓</span></button></div>` : ''}</div>`;
  };
  /* Tabs off in Admin, or only one group has services: plain stacked blocks */
  if (cfg.tabs === false || groups.length < 2) return groups.map(block).join('');
  const tabLabel = k => String(cfg[k]?.tabLabel ?? '').trim() || SVC_DEFAULT_TABS[k];
  const bar = groups.map(([k, items], i) => `<button type="button" role="tab" class="cr-tab${i ? '' : ' on'}" id="svc-tab-${k}" data-svc-tab="${k}" aria-selected="${i ? 'false' : 'true'}" aria-controls="svc-panel-${k}" tabindex="${i ? '-1' : '0'}"><span class="cr-tab-ico">${SVC_ICON[k]}</span><span class="cr-tab-label">${esc(tabLabel(k))}</span><em>${items.length}</em></button>`).join('');
  const panels = groups.map((g, i) => `<div class="svc-panel" role="tabpanel" id="svc-panel-${g[0]}" data-svc-panel="${g[0]}" aria-labelledby="svc-tab-${g[0]}"${i ? ' hidden' : ''}>${block(g)}</div>`).join('');
  return `<div class="svc-wrap" data-svc-root><div class="cr-tabs svc-tabs" role="tablist" aria-label="${esc(opts.label || 'Services')}"><span class="cr-ind" aria-hidden="true"></span>${bar}</div><div class="svc-panels">${panels}</div></div>`;
}

/* the soft glow on a service card follows the mouse, like the Certifications cards */
if (!window.__svcGlow) {
  window.__svcGlow = true;
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const c = e.target.closest?.('.svc-grid .service-card, .project-card'); if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px');
  }, {passive: true});
}

export function mountServiceTabs(scope = document) {
  scope.querySelectorAll('[data-svc-root]').forEach(root => {
    if (root.dataset.mounted) return; root.dataset.mounted = '1';
    const tabs = [...root.querySelectorAll('.cr-tab')], ind = root.querySelector('.cr-ind');
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const place = () => { const t = root.querySelector('.cr-tab.on'); if (!t || !ind) return; ind.style.width = t.offsetWidth + 'px'; ind.style.height = t.offsetHeight + 'px'; ind.style.transform = `translate(${t.offsetLeft}px, ${t.offsetTop}px)`; };
    const activate = (key, focus = false, first = false) => {
      tabs.forEach(t => { const o = t.dataset.svcTab === key; t.classList.toggle('on', o); t.setAttribute('aria-selected', String(o)); t.tabIndex = o ? 0 : -1; if (o && focus) t.focus({preventScroll: true}); });
      root.querySelectorAll('.svc-panel').forEach(p => {
        const o = p.dataset.svcPanel === key; p.hidden = !o; p.classList.remove('svc-enter');
        if (o && !first && !still()) { void p.offsetWidth; p.classList.add('svc-enter'); }
        if (o) p.querySelectorAll('.reveal-on-scroll').forEach(el => el.classList.add('is-visible'));
      });
      root.dataset.active = key; place();
    };
    tabs.forEach(t => t.addEventListener('click', () => { if (t.dataset.svcTab !== root.dataset.active) activate(t.dataset.svcTab); }));
    root.querySelector('.svc-tabs')?.addEventListener('keydown', e => {
      const i = tabs.findIndex(t => t.classList.contains('on')); let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length; else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tabs.length - 1;
      if (j >= 0) { e.preventDefault(); activate(tabs[j].dataset.svcTab, true); }
    });
    /* a link like /services#svc-social opens the Digital Marketing tab */
    const want = (location.hash.match(/^#svc-(youtube|social|ads|editing)$/) || [])[1];
    /* /pricing#monetization opens the Monetization tab */
    const mono = /#monetization$/.test(location.hash) && tabs.find(t => t.dataset.svcTab === 'monetization');
    activate(mono ? 'monetization' : tabs.find(t => t.dataset.svcTab === want)?.dataset.svcTab || tabs[0].dataset.svcTab, false, true);
    requestAnimationFrame(place); if (document.fonts?.ready) document.fonts.ready.then(place);
    if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(place)).observe(root);
  });
}

export function portfolioHead(s, tag = 'h2') {
  const e = ex(s).portfolioHead || {};
  return head(e.eyebrow || 'Portfolio', e.title || 'Selected work.', e.intro || 'Real channels, real results. Tap any image to enlarge.', tag);
}

/* ------------------------------------------------------ service chips form */
export function enhanceForm(s, formId) {
  site = s; const f = document.getElementById(formId); const cfg = ex(site).serviceChips || {};
  if (!f || !on(cfg)) return;
  const sel = f.querySelector('select[name="service"]'); if (!sel) return;
  const groups = (cfg.groups || []).filter(g => (g.items || []).length);
  const html = `<div class="field full chips-field"><label>${esc(cfg.label || 'Services you need')}</label>${groups.map(g => `<div class="chip-group"><span class="chip-title">${esc(g.title)}</span><div class="chip-row">${g.items.map(i => `<button type="button" class="chip" aria-pressed="false">${esc(i)}</button>`).join('')}</div></div>`).join('')}<input type="text" class="chip-custom" maxlength="160" placeholder="${esc(cfg.customPlaceholder || 'Or type a service you need…')}"><input type="hidden" name="service" value=""></div>`;
  sel.closest('.field').replaceWith(Object.assign(document.createElement('div'), {innerHTML: html}).firstElementChild);
  const hidden = f.querySelector('input[name="service"]');
  f.addEventListener('click', ev => { const b = ev.target.closest('.chip'); if (b) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
  f.addEventListener('reset', () => setTimeout(() => f.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', 'false')), 0));
  f.addEventListener('submit', () => {
    const picked = [...f.querySelectorAll('.chip[aria-pressed="true"]')].map(b => b.textContent.trim());
    const custom = f.querySelector('.chip-custom').value.trim(); if (custom) picked.push(custom);
    hidden.value = picked.join(', ');
  }, true);
}

/* ------------------------------------------------- lightbox + audit submit */
document.addEventListener('click', ev => {
  const m = ev.target.closest('[data-more]');
  if (m) { const g = document.getElementById(m.dataset.more); if (g) { if (m.dataset.mode === 'less') { g.dataset.shown = initCount(); refreshGrid(g); g.scrollIntoView({behavior: 'smooth', block: 'start'}); } else { g.dataset.shown = 9999; refreshGrid(g); } } return; }
  const sm = ev.target.closest('[data-svc-more]');
  if (sm) { const g = document.getElementById(sm.dataset.svcMore); const open = sm.dataset.open !== '1'; sm.dataset.open = open ? '1' : '0'; const lim = Number(g.dataset.limit) || 0; [...g.children].forEach((c, i) => { if (i >= lim) c.classList.toggle('is-more-hidden', !open); }); sm.innerHTML = `${esc(open ? sm.dataset.lessLabel : sm.dataset.moreLabel)} <span>${open ? '↑' : '↓'}</span>`; return; }
  const b = ev.target.closest('[data-lightbox]'); if (b && b.dataset.lightbox) {
    const box = document.createElement('div'); box.className = 'lightbox'; box.innerHTML = `<button type="button" class="lightbox-close" aria-label="Close">×</button><img src="${esc(b.dataset.lightbox)}" alt="">`;
    const close = () => { box.remove(); document.removeEventListener('keydown', key); }; const key = e => { if (e.key === 'Escape') close(); };
    box.onclick = close; document.addEventListener('keydown', key); document.body.append(box);
  }
});
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'audit-form' && !ev.target.classList?.contains('audit-form')) return; ev.preventDefault();
  const f = ev.target, msg = f.querySelector('.audit-msg'), a = ex(site).audit || {}, btn = f.querySelector('button');
  btn.disabled = true;
  try {
    const d = new FormData(f); const email = d.get('email');
    const r = await submitLead({name: 'Free audit request', email, service: 'Free channel audit', budget: 'Not specified', details: `[FREE AUDIT REQUEST]\nChannel: ${d.get('channel')}`});
    msg.className = 'audit-msg ok'; msg.textContent = r.local ? 'Preview mode: saved in this browser only.' : (a.success || 'Thanks! I will review your channel and email you the top fixes.'); f.reset();
  } catch (err) { msg.className = 'audit-msg err'; msg.textContent = err.message || 'Could not send. Please try again.'; }
  btn.disabled = false;
});

/* tips: tap to open, glow follows the pointer */
document.addEventListener('click', ev => {
  const tip = ev.target.closest('button.fx-tip'); if (!tip) return;
  const open = !tip.classList.contains('open');
  document.querySelectorAll('.fx-tip.open').forEach(t => { t.classList.remove('open'); t.setAttribute('aria-expanded', 'false'); });
  if (open) { tip.classList.add('open'); tip.setAttribute('aria-expanded', 'true'); }
});
document.addEventListener('pointermove', ev => {
  const tip = ev.target.closest?.('.fx-tip, .tm-card, .cr-card'); if (!tip) return;
  const r = tip.getBoundingClientRect(); tip.style.setProperty('--x', ev.clientX - r.left + 'px'); tip.style.setProperty('--y', ev.clientY - r.top + 'px');
}, {passive: true});

/* ------------------------------------------------ phone: category cards and bottom bar */
const PH_ICONS = {
  youtube: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9.5 5 2.5-5 2.5z"/>',
  social: '<path d="M3 10v4h3l8 4V6l-8 4z"/><path d="M17.5 9a4 4 0 0 1 0 6"/>',
  ads: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>',
  editing: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 12h18"/>',
  home: '<path d="m3 11 9-7 9 7v9h-6v-6H9v6H3z"/>',
  services: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  portfolio: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',
  pricing: '<circle cx="12" cy="12" r="8.5"/><path d="M14.500 9.500c-.500-1-1.400-1.500-2.500-1.500-1.400 0-2.500.800-2.500 2s1 1.600 2.500 2 2.500.800 2.500 2-1.100 2-2.500 2c-1.100 0-2.100-.600-2.500-1.500M12 6.500v11"/>',
  contact: '<path d="M4 5h16v11H9l-5 4z"/>'
};
const phIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PH_ICONS[k]}</svg>`;

/* Home, phone only: what I do, at a glance. Call after the page is drawn. */
export function phoneCategories(s, list) {
  const cfg = s.phone || {}, wrap = document.querySelector('.stats-wrap');
  if (!wrap || (cfg.categories === false && cfg.tabs === false)) return;
  const tabbed = cfg.tabs !== false;
  const layout = ex(s).servicesLayout || {};
  const groups = cfg.categories !== false && document.getElementById('home-services') ? serviceGroups(s, list) : [];
  const tiles = groups.map(([key, items]) => `<${tabbed ? `a href="/services#svc-${key}"` : 'button type="button"'} class="ph-cat" data-ph-cat="${key}"><i>${phIcon(key)}</i><b>${esc(String(layout[key]?.tabLabel ?? '').trim() || SVC_DEFAULT_TABS[key])}</b><small>${items.length} ${items.length === 1 ? 'Service' : 'Services'}</small></${tabbed ? 'a' : 'button'}>`).join('');
  const links = [['home-portfolio', s.nav.portfolio || 'Portfolio', '/portfolio'], ['home-pricing', s.nav.pricing || 'Pricing', '/pricing'], ['home-testimonials', s.nav.testimonials || 'Testimonials', '/testimonials'], ['about-preview', s.nav.about || 'About', '/about']]
    .filter(([id]) => document.getElementById(id) && (tabbed || id !== 'about-preview'))
    .map(([id, label, href]) => tabbed ? `<a href="${href}">${esc(label)}</a>` : `<button type="button" data-ph-go="${id}">${esc(label)}</button>`).join('');
  if (!tiles && !links) return;
  wrap.insertAdjacentHTML('afterend', `<section class="ph-home container" id="ph-home">${tiles ? `<h2>${esc(cfg.categoriesTitle || 'What I Do')}</h2><div class="ph-cats">${tiles}</div>` : ''}<div class="ph-links">${links}</div></section>`);
  const go = id => document.getElementById(id)?.scrollIntoView({behavior: 'smooth', block: 'start'});
  document.getElementById('ph-home').addEventListener('click', e => {
    const cat = e.target.closest('[data-ph-cat]'), link = e.target.closest('[data-ph-go]');
    if (link) go(link.dataset.phGo);
    if (!cat || tabbed) return;
    const tab = document.querySelector(`#home-services [data-svc-tab="${cat.dataset.phCat}"]`);
    tab?.click(); go(tab ? 'home-services' : 'svc-' + cat.dataset.phCat);
  });
}

/* Every page, phone only: the five main places one tap away */
export function phoneBar(s, path) {
  let bar = document.getElementById('ph-bar');
  const vis = s.navVisibility || {};
  const tabbed = s.phone?.tabs !== false;
  const home = ['home', '/', s.nav.home], services = ['services', '/services', s.nav.services], work = ['portfolio', '/portfolio', tabbed ? s.phone?.workLabel || 'Work' : s.nav.portfolio];
  const items = [home, ...(tabbed ? [work, services] : [services, work]), ['pricing', tabbed ? '/pricing' : '/#home-pricing', s.nav.pricing || 'Pricing'], ['contact', '/contact', s.nav.contact]]
    .filter(([k]) => vis[k] !== false && !(k === 'pricing' && s.pricing?.enabled === false));
  const show = s.phone?.bar !== false && items.length > 0;
  document.body.classList.toggle('has-ph-bar', show);
  if (!show) { bar?.remove(); return; }
  if (!bar) { bar = document.createElement('nav'); bar.id = 'ph-bar'; bar.setAttribute('aria-label', 'Quick menu'); document.body.append(bar); }
  bar.innerHTML = items.map(([k, href, label]) => `<a href="${href}" class="${path === k ? 'on' : ''}">${phIcon(k)}<span>${esc(label)}</span></a>`).join('');
}

/* Phone: packages start short; the button (hidden on computers) opens the full details */
export function phonePriceMore() {
  document.querySelectorAll('.pr-card > .pr-body > ul').forEach(ul => {
    const body = ul.parentElement;
    if (!ul.children.length || body.nextElementSibling?.classList.contains('ph-more')) return;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ph-more';
    const label = open => { btn.textContent = open ? 'Hide Details' : 'Details'; btn.setAttribute('aria-expanded', String(open)); };
    label(false);
    btn.addEventListener('click', () => label(btn.closest('.pr-card').classList.toggle('ph-open')));
    body.after(btn);
  });
}
