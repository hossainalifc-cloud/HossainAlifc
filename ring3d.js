/* Phone only: the 3D menu ring and the colour picker under it. Plain CSS 3D, no library.
   Admin → নাম, ছবি ও মেনু → "3D রিং মেনু" / "রং বাছার বাটন". */
const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[m]));
const P = {
  work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',
  services: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  pricing: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1.1 0-2.1-.6-2.5-1.5M12 6.5v11"/>',
  reviews: '<path d="m12 4 2.4 5 5.4.7-4 3.7 1.1 5.4L12 16.1l-4.9 2.7 1.1-5.4-4-3.7 5.4-.7z"/>',
  about: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-4 3.6-5.5 7-5.5s6.2 1.5 7 5.5"/>',
  contact: '<path d="M4 5h16v11H9l-5 4z"/>'
};
/* id, name, colour. The visitor's choice is remembered on their own phone. */
export const COLORS = [['red', 'Red', '#e5262f'], ['blue', 'Blue', '#1463d8'], ['green', 'Green', '#078a5b'], ['orange', 'Orange', '#c25e00'], ['purple', 'Purple', '#6a35d9'], ['pink', 'Pink', '#d1206a'], ['teal', 'Teal', '#0b7f8c']];
const saved = () => { try { return localStorage.getItem('ha-color'); } catch (e) { return null; } };
export function applyColor(id) {
  const ok = COLORS.some(c => c[0] === id) ? id : '';
  if (ok) document.body.dataset.tint = ok; else delete document.body.dataset.tint;
  document.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color === (ok || 'red'))));
}
export const restoreColor = s => applyColor(s.phone?.colors === false ? '' : saved());
if (typeof document !== 'undefined') document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-color]'); if (!b) return;
  try { localStorage.setItem('ha-color', b.dataset.color); } catch (er) {}
  applyColor(b.dataset.color);
});
const swatches = () => `<div class="r3-colors"><small>Choose Your Color</small><div>${COLORS.map(([id, name, hex]) => `<button type="button" data-color="${id}" style="--sw:${hex}" aria-label="${name}" aria-pressed="false"></button>`).join('')}</div></div>`;

export function ring3d(s) {
  const n = s.nav, vis = s.navVisibility || {};
  const items = [['work', '/portfolio', s.phone?.workLabel || 'Work', 'See Real Results'], ['services', '/services', n.services, 'What I Do'], ['pricing', '/pricing', n.pricing || 'Pricing', 'Plans And Prices'], ['reviews', '/testimonials', 'Reviews', 'Client Feedback'], ['about', '/about', 'About', 'Who I Am'], ['contact', '/contact', n.contact, 'Let’s Talk']]
    .filter(([k]) => vis[{work: 'portfolio', reviews: 'testimonials'}[k] || k] !== false && !(k === 'pricing' && s.pricing?.enabled === false));
  if (items.length < 3) return '';
  return `<nav class="r3" aria-label="Sections"><div class="r3-view"><div class="r3-spin">${items.map(([k, href, label, sub]) => `<a class="r3-face r3-${k}" href="${href}" draggable="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg><strong>${esc(label)}</strong><span>${esc(sub)}</span></a>`).join('')}</div></div>
  <div class="r3-ctl"><button type="button" data-r3="1" aria-label="Previous">‹</button><small>Drag To Turn · Tap To Open</small><button type="button" data-r3="-1" aria-label="Next">›</button></div>${s.phone?.colors === false ? '' : swatches()}</nav>`;
}
let dragged = false;
/* runs before every other click handler, so a swipe never opens a page */
if (typeof window !== 'undefined') window.addEventListener('click', e => { if (dragged && e.target.closest?.('.r3-view')) { e.preventDefault(); e.stopPropagation(); } dragged = false; }, true);

export function mountRing(scope = document) {
  scope.querySelectorAll('.r3:not([data-on])').forEach(root => {
    root.dataset.on = '1';
    const view = root.querySelector('.r3-view'), spin = root.querySelector('.r3-spin'), faces = [...spin.children];
    const step = 360 / faces.length, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let a = 0, to = null, x = null, moved = 0, hold = 0;
    const layout = () => { const w = faces[0].offsetWidth; if (!w) return; const r = Math.round(w / 2 / Math.tan(Math.PI / faces.length) + w * .12); faces.forEach((f, i) => f.style.transform = `rotateY(${i * step}deg) translateZ(${r}px)`); root.style.setProperty('--r', r + 'px'); };
    const wait = () => hold = performance.now() + 3500;
    view.addEventListener('pointerdown', e => { x = e.clientX; moved = 0; dragged = false; to = null; });
    view.addEventListener('pointermove', e => { if (x === null) return; const d = e.clientX - x; x = e.clientX; moved += Math.abs(d); if (moved > 8 && !dragged) { dragged = true; try { view.setPointerCapture(e.pointerId); } catch (er) {} } a += d * .45; wait(); });
    const up = () => { if (x === null) return; x = null; if (dragged) to = Math.round(a / step) * step; wait(); };
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('pointerleave', up);
    root.querySelectorAll('[data-r3]').forEach(b => b.addEventListener('click', () => { to = (Math.round((to ?? a) / step) + Number(b.dataset.r3)) * step; wait(); }));
    faces.forEach((f, i) => f.addEventListener('focus', () => { to = a + ((((-i * step - a) % 360) + 540) % 360 - 180); wait(); }));
    let seen = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(root);
    const tick = now => {
      if (!root.isConnected) return;
      if (seen) {
        if (to !== null) { a += (to - a) * .14; if (Math.abs(to - a) < .1) { a = to; to = null; } }
        else if (x === null && !still && now > hold && !root.matches(':focus-within') && !(matchMedia('(hover: hover)').matches && view.matches(':hover'))) a -= .25;
        spin.style.transform = `translateZ(calc(var(--r, 150px) * -1)) rotateX(-7deg) rotateY(${a}deg)`;
        faces.forEach((f, i) => { const c = Math.cos((i * step + a) * Math.PI / 180); f.style.opacity = String(.45 + .55 * Math.max(0, c)); f.style.pointerEvents = c > .2 ? 'auto' : 'none'; });
      }
      requestAnimationFrame(tick);
    };
    layout(); if ('ResizeObserver' in window) new ResizeObserver(layout).observe(faces[0]); requestAnimationFrame(tick);
  });
}

