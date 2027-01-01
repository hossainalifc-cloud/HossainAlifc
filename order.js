import {amount, money, quoteFor, clampQty, tiersFor, DEFAULT_PRICING} from './pricing.js?v=20270129';
/* Order page (/order?package=…). Packages: site.offers. Payment methods: site.extras.payMethods.
   Niches, add-ons and texts: site.orderForm (Admin -> Order Page). */
export const DEFAULT_ORDER = {
  title: 'Get your channel ready',
  titleAccent: 'to grow',
  intro: 'One-time payment. No subscription.',
  theme: 'white',
  buttonLabel: 'Place order',
  checkoutLabel: 'Proceed to checkout',
  cartNote: 'No password needed. Organic methods only.',
  payTitle: 'Payment options',
  payIntro: 'Choose the method that suits you. I will confirm the amount and details before you pay.',
  payNote: 'Please do not send any payment until we have agreed on the scope and price.',
  success: 'Thank you! Your order has been received. I will confirm it by email or WhatsApp.',
  addons: [
    {name: '5 Extra Thumbnails', description: 'Five custom thumbnails for your videos', priceLabel: '$50', oldPrice: '', enabled: true},
    {name: 'Deep Competitor Audit', description: 'Keyword and content review of 3 competitors', priceLabel: '$30', oldPrice: '', enabled: true}
  ],
  niches: ['Vlogging', 'Lifestyle', 'Tech & Gadgets', 'Software & Apps', 'AI & Automation', 'Coding & Programming', 'Gaming', 'Mobile Gaming', 'Esports', 'Education', 'Online Courses', 'Language Learning', 'Science', 'History', 'Documentary', 'Facts & Curiosities', 'News & Politics', 'Business', 'Entrepreneurship', 'Finance', 'Investing', 'Crypto & Trading', 'Real Estate', 'Marketing', 'Make Money Online', 'E-commerce & Dropshipping', 'Career & Jobs', 'Motivation', 'Self Improvement', 'Productivity', 'Health', 'Fitness & Gym', 'Yoga & Meditation', 'Nutrition', 'Mental Health', 'Cooking & Recipes', 'Food Review', 'Travel', 'Beauty & Makeup', 'Skincare', 'Fashion', 'Hair & Grooming', 'Parenting & Family', 'Kids & Animation', 'Cartoons', 'Storytelling', 'True Crime', 'Horror & Mystery', 'Comedy', 'Pranks & Challenges', 'Entertainment', 'Movies & TV Review', 'Anime & Manga', 'Music', 'Dance', 'Art & Drawing', 'DIY & Crafts', 'Home & Interior', 'Gardening', 'Farming & Agriculture', 'Pets & Animals', 'Cars', 'Bikes', 'Sports', 'Cricket', 'Football', 'Fishing & Outdoors', 'ASMR', 'Relaxation & Sleep Music', 'Religion & Spirituality', 'Islamic Content', 'Books', 'Photography & Filmmaking', 'Video Editing', 'Graphic Design', 'Freelancing', 'Law', 'Medical', 'Engineering', 'Product Reviews', 'Unboxing', 'Shorts Channel', 'Faceless Channel', 'Podcast', 'Local Business', 'NGO & Social Cause', 'Other']
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
/* offers with "quantity discount" use the per-video tiers; the rest multiply their price */
export function totals(offer, qty, addons, tiers) {
  const base = amount(offer.priceLabel), old = amount(offer.oldPrice);
  const extra = addons.reduce((t, a) => t + (amount(a.priceLabel) || 0), 0);
  const quote = addons.filter(a => amount(a.priceLabel) === null);
  const q = base !== null && offer.tiered ? quoteFor(base, qty, tiers) : null;
  return {line: base === null ? null : q ? q.total : base * qty, total: base === null ? null : (q ? q.total : base * qty) + extra,
    unit: q ? q.unit : base, save: q ? q.save : base !== null && old > base ? (old - base) * qty : 0, quote};
}
const config = site => ({...DEFAULT_ORDER, ...(site.orderForm || {})});
const offers = site => (site.offers || []).filter(o => o.published !== false && o.name);
const methods = site => (site.extras?.paySettings?.enabled === false ? [] : (site.extras?.payMethods || []).filter(m => m.enabled !== false && m.name));
const dot = m => `<i style="background:${/^#[0-9a-f]{6}$/i.test(m.color || '') ? m.color : '#8a8a96'}"></i>`;
const field = (label, input, full) => `<div class="field${full ? ' full' : ''}"><label>${label}</label>${input}</div>`;

/* The cart lives in this browser tab, so it survives going to step 2 and back. */
const KEY = 'ha-cart';
let memory = null;
const loadCart = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || memory; } catch { return memory; } };
const saveCart = c => { memory = c; try { sessionStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
export const clearCart = () => { memory = null; try { sessionStorage.removeItem(KEY); } catch {} };
/* choosing a plan again starts a fresh cart */
if (typeof document !== 'undefined') document.addEventListener('click', e => { if (e.target.closest?.('.pr-cta')) clearCart(); }, true);

/* A new "Choose this plan" link replaces the cart; coming back to the same link keeps it. */
export function cartFrom(query, stored, list) {
  const p = new URLSearchParams(query), id = p.get('package');
  const from = id ? [id, p.get('qty') || '', p.get('channel') || ''].join('|') : '';
  if (stored && (!from || stored.from === from)) return stored;
  const offer = list.find(o => o.id === id) || list[0];
  return {from, id: offer?.id, qty: clampQty(p.get('qty') || 1), channel: p.get('channel') === '1', addons: [], details: {}, removed: false};
}
const channelAddon = (site, offer) => {
  const p = {...DEFAULT_PRICING, ...(site.pricing || {})};
  return offer?.custom && offer.category !== 'strategy' && amount(p.channelPrice) !== null ? {name: p.channelLabel, priceLabel: p.channelPrice} : null;
};
const addonList = c => (c.addons || []).filter(a => a.enabled !== false && a.name);
const query = () => (window.__route ? window.__route() : location).search;

export function orderPage(site) {
  const c = config(site), details = new URLSearchParams(query()).get('step') === 'details';
  const hero = `<header class="od-hero"><div class="container"><h1>${esc(c.title)}${c.titleAccent ? ` <span>${esc(c.titleAccent)}</span>` : ''}</h1><p>${esc(c.intro)}</p></div></header>`;
  return `<section class="od${c.theme === 'site' ? '' : ' od-light'}">${hero}<div class="container"><div id="od-root" data-step="${details ? 'details' : 'cart'}"></div></div></section>`;
}

export function bindOrderPage(site, submitLead) {
  const root = document.getElementById('od-root');
  if (!root) return;
  const c = config(site), list = offers(site), addons = addonList(c), details = root.dataset.step === 'details';
  const cart = cartFrom(query(), loadCart(), list);
  const offer = () => list.find(o => o.id === cart.id) || list[0];
  const extras = () => { const ch = channelAddon(site, offer()); return [...(ch && cart.channel ? [ch] : []), ...addons.filter(a => cart.addons.includes(a.name))]; };
  const sums = () => totals(offer(), cart.qty, extras(), tiersFor(site.pricing, offer()));
  const shownTotal = t => t.total === null ? offer().priceLabel : money(t.total);
  const whatsapp = /^https:\/\//.test(site.contact?.whatsapp || '') ? `<a class="od-wa" target="_blank" rel="noopener" href="${esc(site.contact.whatsapp)}">Questions? Chat on WhatsApp</a>` : '';
  const row = (a, b, cls = '') => `<div class="od-row${cls}"><span>${a}</span><b>${b}</b></div>`;

  const summary = () => {
    const o = offer(), t = sums();
    return `${t.save ? `<div class="od-banner">YOU SAVE ${money(t.save)}</div>` : ''}<div class="od-sumbody"><h2>Order summary</h2><p class="od-once">One-time payment</p>
      ${row(`${esc(o.name)} × ${cart.qty}`, t.line === null ? esc(o.priceLabel) : money(t.line))}
      ${extras().map(a => row(esc(a.name), esc(a.priceLabel))).join('')}
      ${t.save ? row('Subtotal', `<s>${money(t.total + t.save)}</s>`) : ''}
      <div class="od-total"><span>Total</span><strong>${esc(shownTotal(t))}</strong></div>
      ${t.total !== null && t.quote.length ? '<p class="od-hint">Add-ons priced on request are not in this total.</p>' : ''}
      ${details ? `<button class="btn od-submit" type="submit">${esc(c.buttonLabel)} · ${esc(shownTotal(t))}</button>` : `<a class="btn od-submit" href="/order?step=details">${esc(c.checkoutLabel)} →</a>`}
      ${c.cartNote ? `<p class="od-fine">${esc(c.cartNote)}</p>` : ''}${whatsapp}<div id="od-message" role="status"></div></div>`;
  };

  const cartStep = () => {
    const o = offer(), t = sums(), ch = channelAddon(site, o), old = t.save ? money(t.line + t.save) : '';
    return `<div class="od-main"><div class="form-card od-item">
        <h2>${esc(o.name)}${o.badge ? ` <span class="od-badge">${esc(o.badge)}</span>` : ''}</h2>
        ${o.description ? `<p class="od-desc">${esc(o.description)}</p>` : ''}
        <ul class="od-features">${(o.features || []).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        ${o.target ? `<p class="od-target">${esc(o.target)}</p>` : ''}
        ${ch ? `<label class="od-channel"><input type="checkbox" id="od-channel"${cart.channel ? ' checked' : ''}><span>${esc(ch.name)} <b>+${esc(ch.priceLabel)}</b></span></label>` : ''}
        <div class="od-actions"><div class="od-qty">${o.tiered ? '<span>Videos</span>' : ''}<button type="button" data-qty="-1" aria-label="Fewer">−</button><input id="od-qty" type="number" min="1" max="200" value="${cart.qty}" inputmode="numeric" aria-label="${o.tiered ? 'Number of videos' : 'Quantity'}"><button type="button" data-qty="1" aria-label="More">+</button></div>
          <button type="button" class="od-remove" data-remove>Remove</button>
          <span class="od-price">${old ? `<s>${old}</s> ` : ''}<strong>${t.line === null ? esc(o.priceLabel) : money(t.line)}</strong></span></div>
        ${o.tiered && t.unit !== null && cart.qty > 1 ? `<p class="od-hint">${money(t.unit)} per video</p>` : ''}
      </div>
      ${addons.length ? `<div class="od-more"><h3>Frequently added</h3>${addons.map((a, i) => { const on = cart.addons.includes(a.name); return `<div class="od-addon"><div><b>${esc(a.name)}</b><small>${esc(a.description)}</small><span>${esc(a.priceLabel)}${a.oldPrice ? ` <s>${esc(a.oldPrice)}</s>` : ''}</span></div><button type="button" data-addon="${i}" aria-pressed="${on}">${on ? '✓ Added' : '+ Add'}</button></div>`; }).join('')}</div>` : ''}
    </div><aside class="od-summary">${summary()}</aside>`;
  };

  const detailsStep = () => {
    const d = cart.details || {}, pay = methods(site), v = k => esc(d[k] || '');
    const chosen = pay.some(m => m.name === d.pay) ? d.pay : pay[0]?.name;
    return `<div class="od-main"><div class="form-card"><h2>Your details</h2><div class="form-grid">
      ${field('Full name *', `<input name="name" required maxlength="100" autocomplete="name" placeholder="Your name" value="${v('name')}">`)}
      ${field('Phone (WhatsApp) *', `<input name="phone" type="tel" required maxlength="30" autocomplete="tel" placeholder="+1 555 000 0000" value="${v('phone')}">`)}
      ${field('Email *', `<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@email.com" value="${v('email')}">`, true)}
      ${field('Channel or video link *', `<input name="channel" required maxlength="200" placeholder="youtube.com/@yourchannel" value="${v('channel')}">`)}
      ${field('Niche', `<select name="niche"><option value="">Choose your niche</option>${(c.niches || []).map(n => `<option${n === d.niche ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`)}
      ${field('Goal / note (optional)', `<textarea name="note" rows="3" maxlength="1200">${v('note')}</textarea>`, true)}
    </div></div>
    ${pay.length ? `<div class="form-card"><h2>${esc(c.payTitle)}</h2><p class="od-desc">${esc(c.payIntro)}</p><div class="od-pay">${pay.map(m => `<label class="od-method"><input type="radio" name="pay" value="${esc(m.name)}"${m.name === chosen ? ' checked' : ''}>${m.logoUrl ? `<img src="${esc(m.logoUrl)}" alt="">` : dot(m)}<span><b>${esc(m.name)}</b><small>${esc(m.type)}</small></span></label>`).join('')}</div>${c.payNote ? `<p class="od-hint">${esc(c.payNote)}</p>` : ''}</div>` : ''}
    </div><aside class="od-summary">${summary()}</aside>`;
  };

  const draw = () => {
    if (!list.length || cart.removed) {
      root.innerHTML = `<div class="form-card od-empty"><h2>${list.length ? 'Your cart is empty' : 'No packages are available right now'}</h2><a class="btn" href="${list.length ? '/#home-pricing' : '/contact'}">${list.length ? 'See the plans' : 'Contact me'}</a></div>`;
      return;
    }
    root.innerHTML = details ? `<form id="order-form" class="od-grid">${detailsStep()}</form>` : `<div class="od-grid">${cartStep()}</div>`;
    if (details) bindForm();
    /* a logo that cannot be loaded falls back to the colour dot */
    root.querySelectorAll('.od-method img').forEach(img => img.addEventListener('error', () => { const m = methods(site).find(x => x.name === img.closest('label').querySelector('input').value); img.outerHTML = dot(m); }, {once: true}));
  };
  const update = () => { saveCart(cart); draw(); };

  const bindForm = () => {
    const form = root.querySelector('form');
    const remember = () => { cart.details = Object.fromEntries(new FormData(form)); saveCart(cart); };
    form.addEventListener('input', remember);
    form.addEventListener('change', remember);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(form), o = offer(), t = sums(), msg = form.querySelector('#od-message'), btn = form.querySelector('.od-submit');
      const total = shownTotal(t), method = methods(site).find(m => m.name === f.get('pay'));
      const text = [`[ORDER] ${o.name} × ${cart.qty}`, `Total: ${total}`, extras().length ? 'Add-ons: ' + extras().map(a => `${a.name} (${a.priceLabel})`).join(', ') : '',
        `Phone/WhatsApp: ${f.get('phone')}`, `Channel: ${f.get('channel')}`, `Niche: ${f.get('niche') || '-'}`, method ? `Payment method: ${method.name}` : '', f.get('note') ? `Note: ${f.get('note')}` : ''].filter(Boolean).join('\n').slice(0, 3000);
      btn.disabled = true; msg.className = ''; msg.textContent = 'Sending…';
      try {
        const r = await submitLead({name: f.get('name'), email: f.get('email'), service: o.name, budget: total, details: text});
        const link = method && /^https:\/\//i.test(method.link || '') ? method.link : '';
        msg.className = 'form-success';
        msg.innerHTML = `<p>${esc(r.local ? 'Preview mode: this order is saved in this browser only.' : c.success)}</p>` + (method ? `<p><b>${esc(method.name)}</b> · ${esc(total)}<br>${method.account ? `Send to: <b>${esc(method.account)}</b><br>` : ''}${esc(method.instructions || (method.account || link ? '' : 'Payment details will be sent to you when the order is confirmed.'))}</p>${link ? `<a class="btn" target="_blank" rel="noopener" href="${esc(link)}">Pay with ${esc(method.name)} ↗</a>` : ''}` : '');
        btn.textContent = 'Order sent ✓';
        clearCart();
      } catch (err) { msg.className = 'form-error'; msg.textContent = err.message || 'Could not send. Please try again.'; btn.disabled = false; }
    });
  };

  if (!details) {
    root.addEventListener('click', e => {
      const q = e.target.closest('[data-qty]'), a = e.target.closest('[data-addon]');
      if (q) { cart.qty = clampQty(cart.qty + Number(q.dataset.qty)); update(); }
      if (a) { const name = addons[Number(a.dataset.addon)].name; cart.addons = cart.addons.includes(name) ? cart.addons.filter(x => x !== name) : [...cart.addons, name]; update(); }
      if (e.target.closest('[data-remove]')) { cart.removed = true; update(); }
    });
    root.addEventListener('change', e => {
      if (e.target.id === 'od-qty') { cart.qty = clampQty(e.target.value); update(); }
      if (e.target.id === 'od-channel') { cart.channel = e.target.checked; update(); }
    });
  }
  saveCart(cart);
  draw();
}
