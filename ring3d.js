/* Phone only: the 3D menu ring, and a colour for each section. Plain CSS 3D, no library.
   Admin → নাম, ছবি ও মেনু → "3D রিং মেনু" / "আলাদা রং". */
const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[m]));
const P = {
  work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',
  services: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  pricing: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1.1 0-2.1-.6-2.5-1.5M12 6.5v11"/>',
  reviews: '<path d="m12 4 2.4 5 5.4.7-4 3.7 1.1 5.4L12 16.1l-4.9 2.7 1.1-5.4-4-3.7 5.4-.7z"/>',
  about: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-4 3.6-5.5 7-5.5s6.2 1.5 7 5.5"/>',
  contact: '<path d="M4 5h16v11H9l-5 4z"/>'
};
/* Each section has the colour of its ring card. Home always shows the site's own colours.
   Pages that are not on the ring (order, consultation…) keep the colour you came from. */
const TINT = {portfolio: 'red', services: 'blue', pricing: 'green', testimonials: 'orange', about: 'purple', contact: 'slate'};
export function tintFor(s, path) {
  const b = document.body;
  if (s.phone?.colors === false || path === 'home') delete b.dataset.tint;
  else if (TINT[path]) b.dataset.tint = TINT[path];
}

export function ring3d(s) {
  const n = s.nav, vis = s.navVisibility || {};
  const items = [['work', '/portfolio', s.phone?.workLabel || 'Work', 'See Real Results'], ['services', '/services', n.services, 'What I Do'], ['pricing', '/pricing', n.pricing || 'Pricing', 'Plans And Prices'], ['reviews', '/testimonials', 'Reviews', 'Client Feedback'], ['about', '/about', 'About', 'Who I Am'], ['contact', '/contact', n.contact, 'Let’s Talk']]
    .filter(([k]) => vis[{work: 'portfolio', reviews: 'testimonials'}[k] || k] !== false && !(k === 'pricing' && s.pricing?.enabled === false));
  if (items.length < 3) return '';
  return `<nav class="r3" aria-label="Sections"><div class="r3-view"><div class="r3-spin">${items.map(([k, href, label, sub]) => `<a class="r3-face r3-${k}" href="${href}" draggable="false"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg></i><strong>${esc(label)}</strong><em></em><span>${esc(sub)}</span></a>`).join('')}</div></div>
  <div class="r3-dots" aria-hidden="true">${items.map(() => '<i></i>').join('')}</div></nav>`;
}
let dragged = false;
/* runs before every other click handler, so a swipe never opens a page */
if (typeof window !== 'undefined') window.addEventListener('click', e => { if (dragged && e.target.closest?.('.r3-view')) { e.preventDefault(); e.stopPropagation(); } dragged = false; }, true);

/* It never stops for a finger or a mouse: it glides slowly, follows a swipe, then eases back to its own pace. */
const PACE = -13; /* degrees per second, right to left */
export function mountRing(scope = document) {
  scope.querySelectorAll('.r3:not([data-on])').forEach(root => {
    root.dataset.on = '1';
    const view = root.querySelector('.r3-view'), spin = root.querySelector('.r3-spin'), faces = [...spin.children], dots = [...root.querySelectorAll('.r3-dots i')];
    const step = 360 / faces.length, base = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : PACE;
    let a = 0, v = base, to = null, x = null, xt = 0, moved = 0, last = 0, seen = true;
    const layout = () => { const w = faces[0].offsetWidth; if (!w) return; const r = Math.round(w / 2 / Math.tan(Math.PI / faces.length) + w * .14); faces.forEach((f, i) => f.style.transform = `rotateY(${i * step}deg) translateZ(${r}px)`); root.style.setProperty('--r', r + 'px'); };
    view.addEventListener('pointerdown', e => { x = e.clientX; xt = e.timeStamp; moved = 0; dragged = false; to = null; });
    view.addEventListener('pointermove', e => {
      if (x === null) return;
      const d = e.clientX - x, dt = Math.max(8, e.timeStamp - xt); x = e.clientX; xt = e.timeStamp; moved += Math.abs(d);
      if (moved > 8 && !dragged) { dragged = true; try { view.setPointerCapture(e.pointerId); } catch (er) {} }
      if (dragged) { a += d * .42; v = Math.max(-220, Math.min(220, d * .42 / dt * 1000)); }
    });
    const up = () => { x = null; };
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('pointerleave', up);
    /* keyboard users: bring the focused card to the front */
    faces.forEach((f, i) => f.addEventListener('focus', () => { if (f.matches(':focus-visible')) to = a + ((((-i * step - a) % 360) + 540) % 360 - 180); }));
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(root);
    const tick = now => {
      if (!root.isConnected) return;
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (seen) {
        if (to !== null) { a += (to - a) * Math.min(1, dt * 8); if (!root.matches(':focus-within')) to = null; }
        else if (!(x !== null && dragged)) { v += (base - v) * Math.min(1, dt * 1.6); a += v * dt; }
        spin.style.transform = `translateZ(calc(var(--r, 150px) * -1)) rotateX(-6deg) rotateY(${a}deg)`;
        let front = 0, best = -2;
        faces.forEach((f, i) => { const c = Math.cos((i * step + a) * Math.PI / 180); if (c > best) { best = c; front = i; } f.style.opacity = String(.35 + .65 * Math.max(0, c)); f.style.filter = `brightness(${(.6 + .4 * Math.max(0, c)).toFixed(2)})`; f.style.pointerEvents = c > .2 ? 'auto' : 'none'; });
        dots.forEach((d, i) => d.classList.toggle('on', i === front));
      }
      requestAnimationFrame(tick);
    };
    layout(); if ('ResizeObserver' in window) new ResizeObserver(layout).observe(faces[0]); requestAnimationFrame(tick);
  });
}
