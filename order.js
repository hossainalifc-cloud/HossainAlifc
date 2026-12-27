import {amount, money, quoteFor, clampQty, DEFAULT_PRICING} from './pricing.js?v=20270102';
/* Order page (/order?package=…). Packages: site.offers. Payment methods: site.extras.payMethods.
   Niches, add-ons and texts: site.orderForm (Admin -> Order Page). */
export const DEFAULT_ORDER = {
  title: 'Almost there — rank your channel',
  intro: 'Fill in your details, choose how you want to pay and send your order. No channel password is needed.',
  buttonLabel: 'Place order',
  success: 'Thank you! Your order has been received. I will confirm it by email or WhatsApp.',
  notes: ['White-hat, organic methods only', 'No channel password needed', 'Order is confirmed by email or WhatsApp'],
  addons: [
    {name: 'Extra Thumbnail Design Pack', description: '5 custom thumbnails designed for clicks', priceLabel: 'Price on request', oldPrice: '', enabled: true},
    {name: 'Deep Competitor Audit', description: 'Keyword and traffic study of your top 3 competitors', priceLabel: 'Price on request', oldPrice: '', enabled: true}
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
const field = (label, input, full) => `<div class="field${full ? ' full' : ''}"><label>${label}</label>${input}</div>`;

export function orderPage(site, packageId) {
  const c = config(site), list = offers(site), chosen = list.find(o => o.id === packageId) || list[0];
  if (!chosen) return `<section class="page-content"><div class="container"><p class="empty-state">No packages are available right now. <a href="/contact">Contact me</a>.</p></div></section>`;
  const pay = methods(site), addons = (c.addons || []).filter(a => a.enabled !== false && a.name);
  return `<section class="page-content od"><div class="container"><form id="order-form" class="od-grid">
  <div class="od-main">
    <div class="form-card"><h2>Your package</h2>
      ${field('Package', `<select name="package">${list.map(o => `<option value="${esc(o.id)}"${o === chosen ? ' selected' : ''}>${esc(o.name)} — ${esc(o.priceLabel)}</option>`).join('')}</select>`, true)}
      <ul class="od-features" id="od-features"></ul>
      <div class="od-qty"><span id="od-qty-label">Quantity</span><button type="button" data-qty="-1" aria-label="Fewer">−</button><input id="od-qty" type="number" min="1" max="200" value="1" inputmode="numeric" aria-label="Quantity"><button type="button" data-qty="1" aria-label="More">+</button></div>
      ${addons.length ? `<h3>Frequently added</h3>${addons.map((a, i) => `<div class="od-addon"><div><b>${esc(a.name)}</b><small>${esc(a.description)}</small><span>${esc(a.priceLabel)}${a.oldPrice ? ` <s>${esc(a.oldPrice)}</s>` : ''}</span></div><button type="button" data-addon="${i}" aria-pressed="false">+ Add</button></div>`).join('')}` : ''}
    </div>
    <div class="form-card"><h2>Your details</h2><div class="form-grid">
      ${field('Full name *', '<input name="name" required maxlength="100" autocomplete="name">')}
      ${field('Phone (WhatsApp) *', '<input name="phone" type="tel" required maxlength="30" autocomplete="tel" placeholder="+880 1XXX XXXXXX">')}
      ${field('Email *', '<input name="email" type="email" required maxlength="254" autocomplete="email">', true)}
      ${field('Channel link *', '<input name="channel" required maxlength="200" placeholder="youtube.com/@yourchannel">')}
      ${field('Niche', `<select name="niche"><option value="">Choose your niche</option>${(c.niches || []).map(n => `<option>${esc(n)}</option>`).join('')}</select>`)}
      ${field('Goal / note (optional)', '<textarea name="note" rows="3" maxlength="1200" placeholder="e.g. I want my videos to rank for…"></textarea>', true)}
    </div></div>
    ${pay.length ? `<div class="form-card"><h2>Payment method</h2><div class="od-pay">${pay.map((m, i) => `<label class="od-method"><input type="radio" name="pay" value="${esc(m.name)}"${i ? '' : ' checked'}><i style="background:${/^#[0-9a-f]{6}$/i.test(m.color || '') ? m.color : '#8a8a96'}"></i><span><b>${esc(m.name)}</b><small>${esc(m.type)}</small></span></label>`).join('')}</div></div>` : ''}
  </div>
  <aside class="form-card od-summary"><h2>Order summary</h2><div id="od-summary" aria-live="polite"></div>
    <button class="btn od-submit" type="submit">${esc(c.buttonLabel)} →</button>
    ${site.contact?.whatsapp && /^https:\/\//.test(site.contact.whatsapp) ? `<a class="od-wa" target="_blank" rel="noopener" href="${esc(site.contact.whatsapp)}">Questions? Chat on WhatsApp</a>` : ''}
    <ul class="od-notes">${(c.notes || []).filter(Boolean).map(n => `<li>${esc(n)}</li>`).join('')}</ul>
    <div id="od-message" role="status"></div>
  </aside></form></div></section>`;
}

export function bindOrderPage(site, submitLead) {
  const form = document.getElementById('order-form');
  if (!form) return;
  const c = config(site), list = offers(site), addons = (c.addons || []).filter(a => a.enabled !== false && a.name), picked = new Set();
  let qty = clampQty(new URLSearchParams((window.__route ? window.__route() : location).search).get('qty') || 1);
  const tiers = site.pricing?.tiers || DEFAULT_PRICING.tiers;
  const $ = s => form.querySelector(s);
  const current = () => list.find(o => o.id === form.elements.package.value) || list[0];
  const chosenAddons = () => [...picked].map(i => addons[i]);
  const draw = () => {
    const o = current(), t = totals(o, qty, chosenAddons(), tiers), row = (a, b) => `<div class="od-row"><span>${a}</span><b>${b}</b></div>`;
    $('#od-qty').value = qty;
    $('#od-qty-label').textContent = o.tiered ? 'Number of videos' : 'Quantity';
    $('#od-features').innerHTML = (o.features || []).map(f => `<li>${esc(f)}</li>`).join('');
    $('#od-summary').innerHTML = row(`${esc(o.name)} × ${qty}${o.tiered && t.unit !== null ? ` <small>(${money(t.unit)} each)</small>` : ''}`, t.line === null ? esc(o.priceLabel) : money(t.line))
      + chosenAddons().map(a => row(esc(a.name), esc(a.priceLabel))).join('')
      + `<div class="od-total"><span>Total</span><strong>${t.total === null ? esc(o.priceLabel) : money(t.total)}</strong></div>`
      + (t.save ? `<p class="od-save">You save ${money(t.save)}</p>` : '')
      + (t.total !== null && t.quote.length ? '<p class="od-hint">Add-ons priced on request are not in this total.</p>' : '')
      + (o.target ? `<p class="od-hint">${esc(o.target)}</p>` : '');
  };
  form.addEventListener('change', e => { if (e.target.name === 'package') draw(); if (e.target.id === 'od-qty') { qty = clampQty(e.target.value); draw(); } });
  form.addEventListener('click', e => {
    const q = e.target.closest('[data-qty]'), a = e.target.closest('[data-addon]');
    if (q) { qty = clampQty(qty + Number(q.dataset.qty)); draw(); }
    if (a) { const i = Number(a.dataset.addon), on = !picked.has(i); on ? picked.add(i) : picked.delete(i); a.setAttribute('aria-pressed', String(on)); a.textContent = on ? '✓ Added' : '+ Add'; draw(); }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form), o = current(), t = totals(o, qty, chosenAddons(), tiers), msg = $('#od-message'), btn = $('.od-submit');
    const total = t.total === null ? o.priceLabel : money(t.total), method = methods(site).find(m => m.name === f.get('pay'));
    const details = [`[ORDER] ${o.name} × ${qty}`, `Total: ${total}`, chosenAddons().length ? 'Add-ons: ' + chosenAddons().map(a => `${a.name} (${a.priceLabel})`).join(', ') : '',
      `Phone/WhatsApp: ${f.get('phone')}`, `Channel: ${f.get('channel')}`, `Niche: ${f.get('niche') || '-'}`, method ? `Payment method: ${method.name}` : '', f.get('note') ? `Note: ${f.get('note')}` : ''].filter(Boolean).join('\n').slice(0, 3000);
    btn.disabled = true; msg.className = ''; msg.textContent = 'Sending…';
    try {
      const r = await submitLead({name: f.get('name'), email: f.get('email'), service: o.name, budget: total, details});
      const link = method && /^https:\/\//i.test(method.link || '') ? method.link : '';
      msg.className = 'form-success';
      msg.innerHTML = `<p>${esc(r.local ? 'Preview mode: this order is saved in this browser only.' : c.success)}</p>` + (method ? `<p><b>${esc(method.name)}</b> · ${esc(total)}<br>${method.account ? `Send to: <b>${esc(method.account)}</b><br>` : ''}${esc(method.instructions || (method.account || link ? '' : 'Payment details will be sent to you when the order is confirmed.'))}</p>${link ? `<a class="btn" target="_blank" rel="noopener" href="${esc(link)}">Pay with ${esc(method.name)} ↗</a>` : ''}` : '');
      btn.textContent = 'Order sent ✓';
    } catch (err) { msg.className = 'form-error'; msg.textContent = err.message || 'Could not send. Please try again.'; btn.disabled = false; }
  });
  draw();
}
