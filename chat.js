/* The chat button and window. Answers come from /api/chat (see api/chat.mjs). Admin → Design & Extras → "AI chat". */
import {submitLead} from './backend.js?v=20261215';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
let history = [];
try { history = JSON.parse(sessionStorage.getItem('ha-ai') || '[]').filter(m => m && typeof m.content === 'string'); } catch (e) {}
const keep = () => { try { sessionStorage.setItem('ha-ai', JSON.stringify(history.slice(-20))); } catch (e) {} };
const TAG = /\[\[plan:([\w-]+)(?::(\d{1,3}))?\]\]/g;
let site = null;

/* only used by the preview demo, where there is no server: fixed sample answers from the site's own content */
function sample(q) {
  const t = q.toLowerCase().replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)), bn = /[\u0980-\u09ff]/.test(q);
  const plan = /recommend|which|best|suggest|কোন|ভালো হবে|সাজেস্ট/.test(t), many = t.match(/(\d{1,3})\s*(টা|টি)?\s*(video|ভিডিও)/);
  if (many) return (bn ? `${many[1]}টা ভিডিওর অর্ডার নিচের বোতাম থেকে দিতে পারবেন, মোট দাম ওখানে দেখাবে।` : `You can order ${many[1]} videos with the button below. The total is shown there.`) + `\n[[plan:custom-order:${many[1]}]]`;
  if (plan) return (bn ? 'নতুন শুরু করলে একটা ভিডিও দিয়ে দেখুন। নিয়মিত ভিডিও দিলে ১০টার বান্ডেলে খরচ কম।' : 'To try it out, start with one video. If you upload regularly, the 10 video bundle costs less per video.') + '\n[[plan:single-video]] [[plan:ten-videos]]';
  const offers = (site.offers || []).filter(o => o.published !== false).slice(0, 4).map(o => `• ${o.name}: ${o.priceLabel}${o.priceNote ? ' · ' + o.priceNote : ''}`).join('\n');
  if (/price|cost|plan|package|দাম|প্রাইস|খরচ/.test(t)) return (bn ? 'আমাদের প্ল্যানগুলো:\n' : 'Here are the plans:\n') + offers;
  if (/service|seo|strategy|সার্ভিস|কী করেন/.test(t)) return (bn ? 'মূল সার্ভিসগুলো:\n' : 'Main services:\n') + (site.services || []).filter(x => x.published !== false).slice(0, 5).map(x => '• ' + x.name).join('\n');
  if (/how|process|work|order|কীভাবে|অর্ডার/.test(t)) return (site.pricing?.steps || []).map((x, i) => `${i + 1}. ${x}`).join('\n');
  if (/view|subscri|guarantee|rank|ভিউ|গ্যারান্টি/.test(t)) return site.pricing?.disclaimer || 'Results are targets, not guarantees.';
  return bn ? 'এই বিষয়ে নিশ্চিত নই। WhatsApp-এ সরাসরি জিজ্ঞেস করুন।' : 'I am not sure about that. Please ask on WhatsApp.';
}

async function ask(text) {
  if (window.__chatDemo) { await new Promise(r => setTimeout(r, 600)); return sample(text); }
  const r = await fetch('/api/chat', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({messages: history.slice(-8)})});
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.reply) throw new Error(data.error || 'The assistant is not available right now. Please use WhatsApp.');
  return data.reply;
}

function build(cfg) {
  let tip;
  const root = el('div', 'ai'); root.id = 'ai-chat';
  const fab = el('button', 'ai-fab'); fab.type = 'button'; fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4a2 2 0 0 1-2-2z"/></svg><b>AI</b>';
  const box = el('section', 'ai-box'); box.hidden = true; box.setAttribute('role', 'dialog');
  const head = el('header', 'ai-head'), who = el('div'), close = el('button', 'ai-x', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  const title = cfg.name || 'Ask Hossain AI'; box.setAttribute('aria-label', title); fab.setAttribute('aria-label', title);
  who.append(el('strong', '', title), el('small', '', window.__chatDemo ? 'AI Assistant · Demo With Sample Answers' : 'AI Assistant · Can Make Mistakes'));
  head.append(el('i', 'ai-dot', 'AI'), who, close);
  const log = el('div', 'ai-log'); log.setAttribute('aria-live', 'polite');
  const fill = (m, text) => {
    const plans = [...text.matchAll(TAG)];
    m.textContent = text.replace(TAG, '').replace(/\*\*/g, '').trim();
    plans.slice(0, 2).forEach(([, id, qty]) => {
      const o = (site.offers || []).find(x => x.id === id && x.published !== false);
      if (!o || site.pricing?.enabled === false) return;
      const n = o.custom ? Math.min(200, Math.max(1, Number(qty) || 2)) : 0;
      const a = el('a', 'ai-order', `Order: ${o.name}${n ? ` (${n} Videos)` : ` · ${o.priceLabel}`} →`);
      a.href = `/order?package=${encodeURIComponent(o.id)}${n ? `&qty=${n}` : ''}`; a.addEventListener('click', () => toggle(false)); m.append(a);
    });
  };
  const say = (role, text) => { const m = el('div', 'ai-msg ai-' + role); if (role === 'bot') fill(m, text); else m.textContent = text; log.append(m); log.scrollTop = log.scrollHeight; return m; };
  say('bot', cfg.greeting || 'Hi! Ask me about services, prices or how an order works.');
  history.forEach(m => say(m.role === 'user' ? 'me' : 'bot', m.content));
  const fresh = el('button', 'ai-new', 'New Chat'); fresh.type = 'button'; fresh.onclick = () => { history = []; keep(); while (log.children.length > 1) log.lastChild.remove(); };
  head.insertBefore(fresh, close);
  const chips = el('div', 'ai-chips');
  String(cfg.questions || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 5).forEach(q => { const b = el('button', '', q); b.type = 'button'; b.onclick = () => submit(q); chips.append(b); });
  const acts = el('div', 'ai-acts');
  const link = (label, href, ext) => { const a = el('a', '', label); a.href = href; if (ext) { a.target = '_blank'; a.rel = 'noopener'; } else a.addEventListener('click', () => toggle(false)); acts.append(a); };
  if (site.pricing?.enabled !== false) link('See Pricing', '/pricing');
  const note = el('button', '', 'Leave A Message'); note.type = 'button'; acts.append(note);
  const wa = site.contact?.whatsapp || '';
  if (/^https:\/\//.test(wa)) {
    link('WhatsApp', wa, true);
    /* the visitor's own questions travel with them, so nothing has to be typed again */
    acts.lastChild.addEventListener('click', e => { const q = history.filter(m => m.role === 'user').slice(-3).map(m => '- ' + m.content).join('\n');
      e.currentTarget.href = q && /wa\.me/.test(wa) ? wa + (wa.includes('?') ? '&' : '?') + 'text=' + encodeURIComponent('Hello, I was asking on your website:\n' + q) : wa; });
  }
  const lead = el('form', 'ai-lead'); lead.hidden = true;
  const field = (tag, name, label, max, required) => { const f = el(tag); f.name = name; f.id = 'ai-' + name; f.placeholder = label; f.setAttribute('aria-label', label); f.maxLength = max; f.required = required; lead.append(f); return f; };
  field('input', 'name', 'Your Name', 100, true); field('input', 'email', 'Email Address', 254, true).type = 'email'; field('input', 'phone', 'WhatsApp Number (Optional)', 30, false);
  const msg = field('textarea', 'details', 'Your Message', 1500, true), status = el('p'), go = el('button', '', 'Send Message'), back = el('button', 'ai-back', 'Back To Chat'); go.type = 'submit'; back.type = 'button'; lead.append(status, go, back);
  const showLead = on => { lead.hidden = !on; log.hidden = chips.hidden = acts.hidden = on; form.hidden = on; };
  note.onclick = () => { msg.value = history.filter(m => m.role === 'user').slice(-3).map(m => m.content).join('\n'); status.textContent = ''; showLead(true); };
  back.onclick = () => showLead(false);
  lead.onsubmit = async e => {
    e.preventDefault(); go.disabled = true; const d = new FormData(lead);
    try {
      await submitLead({name: d.get('name'), email: d.get('email'), service: 'Message from AI chat', budget: 'Not specified', details: `[AI CHAT]\n${d.get('details')}${d.get('phone') ? `\n\nWhatsApp: ${d.get('phone')}` : ''}`});
      lead.reset(); showLead(false); say('bot', 'Thank you. Your message has been sent. ' + (site.contact?.replyTimeNote || ''));
    } catch (err) { status.textContent = 'Could not send. Please try again or use WhatsApp.'; }
    go.disabled = false;
  };
  const form = el('form', 'ai-form'), input = el('input'), send = el('button', '', '➤'); input.id = 'ai-input'; input.maxLength = 500; input.placeholder = 'Type Your Question…'; input.setAttribute('aria-label', 'Your question'); input.autocomplete = 'off'; send.type = 'submit'; send.setAttribute('aria-label', 'Send');
  form.append(input, send);
  box.append(head, log, chips, acts, form, lead, el('p', 'ai-note', 'Answered by a third-party AI. Do not share passwords or payment details.'));
  let busy = false;
  async function submit(text) {
    text = text.trim(); if (!text || busy) return;
    busy = true; send.disabled = fresh.disabled = true; input.value = ''; say('me', text); history.push({role: 'user', content: text});
    const wait = say('bot', '• • •'); wait.classList.add('ai-wait');
    try { const reply = await ask(text); fill(wait, reply); history.push({role: 'assistant', content: reply}); keep(); }
    catch (e) { wait.textContent = e.message; history.pop(); }
    wait.classList.remove('ai-wait'); busy = false; send.disabled = fresh.disabled = false; log.scrollTop = log.scrollHeight;
  }
  function toggle(open) { tip?.remove(); box.hidden = !open; fab.setAttribute('aria-expanded', String(open)); document.body.classList.toggle('ai-open', open); if (open && matchMedia('(min-width:601px)').matches) input.focus(); if (!open) fab.focus({preventScroll: true}); }
  fab.onclick = () => toggle(box.hidden); close.onclick = () => toggle(false);
  form.onsubmit = e => { e.preventDefault(); submit(input.value); };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
  root.append(box, fab); document.body.append(root);
  /* a small invitation beside the button, once per visit */
  let shown = false; try { shown = !!sessionStorage.getItem('ha-ai-tip'); } catch (e) {}
  if (cfg.teaser && !shown) setTimeout(() => {
    if (!box.hidden) return;
    tip = el('button', 'ai-tip', cfg.teaser); tip.type = 'button'; tip.onclick = () => toggle(true); root.append(tip);
    try { sessionStorage.setItem('ha-ai-tip', '1'); } catch (e) {}
    setTimeout(() => tip.remove(), 9000);
  }, 6000);
}

export function mountAiChat(s) {
  site = s;
  if (s.chat?.enabled === false) { document.getElementById('ai-chat')?.remove(); return; }
  if (!document.getElementById('ai-chat')) build(s.chat || {});
}
