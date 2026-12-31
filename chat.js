/* The chat button and window. Answers come from /api/chat (see api/chat.mjs). Admin → Design & Extras → "AI chat". */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const history = [];
let site = null;

/* only used by the preview demo, where there is no server: fixed sample answers from the site's own content */
function sample(q) {
  const t = q.toLowerCase(), bn = /[\u0980-\u09ff]/.test(q);
  const offers = (site.offers || []).filter(o => o.published !== false).slice(0, 4).map(o => `• ${o.name}: ${o.priceLabel}${o.priceNote ? ' · ' + o.priceNote : ''}`).join('\n');
  if (/price|cost|plan|package|দাম|প্রাইস|খরচ/.test(t)) return (bn ? 'আমাদের প্ল্যানগুলো:\n' : 'Here are the plans:\n') + offers;
  if (/service|seo|strategy|সার্ভিস|কী করেন/.test(t)) return (bn ? 'মূল সার্ভিসগুলো:\n' : 'Main services:\n') + (site.services || []).filter(x => x.published !== false).slice(0, 5).map(x => '• ' + x.name).join('\n');
  if (/how|process|work|order|কীভাবে|অর্ডার/.test(t)) return (site.pricing?.steps || []).map((x, i) => `${i + 1}. ${x}`).join('\n');
  if (/view|subscri|guarantee|rank|ভিউ|গ্যারান্টি/.test(t)) return site.pricing?.disclaimer || 'Results are targets, not guarantees.';
  return bn ? 'এই বিষয়ে নিশ্চিত নই। WhatsApp-এ সরাসরি জিজ্ঞেস করুন।' : 'I am not sure about that. Please ask on WhatsApp.';
}

async function ask(text) {
  if (window.__chatDemo) { await new Promise(r => setTimeout(r, 600)); return sample(text); }
  const r = await fetch('/api/chat', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({messages: history})});
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.reply) throw new Error(data.error || 'The assistant is not available right now. Please use WhatsApp.');
  return data.reply;
}

function build(cfg) {
  const root = el('div', 'ai'); root.id = 'ai-chat';
  const fab = el('button', 'ai-fab'); fab.type = 'button'; fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4a2 2 0 0 1-2-2z"/></svg><b>AI</b>';
  const box = el('section', 'ai-box'); box.hidden = true; box.setAttribute('role', 'dialog');
  const head = el('header', 'ai-head'), who = el('div'), close = el('button', 'ai-x', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  const title = cfg.name || 'Ask Hossain AI'; box.setAttribute('aria-label', title); fab.setAttribute('aria-label', title);
  who.append(el('strong', '', title), el('small', '', window.__chatDemo ? 'AI Assistant · Demo With Sample Answers' : 'AI Assistant · Can Make Mistakes'));
  head.append(el('i', 'ai-dot', 'AI'), who, close);
  const log = el('div', 'ai-log'); log.setAttribute('aria-live', 'polite');
  const say = (role, text) => { const m = el('div', 'ai-msg ai-' + role, text); log.append(m); log.scrollTop = log.scrollHeight; return m; };
  say('bot', cfg.greeting || 'Hi! Ask me about services, prices or how an order works.');
  const chips = el('div', 'ai-chips');
  String(cfg.questions || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 5).forEach(q => { const b = el('button', '', q); b.type = 'button'; b.onclick = () => submit(q); chips.append(b); });
  const acts = el('div', 'ai-acts');
  const link = (label, href, ext) => { const a = el('a', '', label); a.href = href; if (ext) { a.target = '_blank'; a.rel = 'noopener'; } else a.addEventListener('click', () => toggle(false)); acts.append(a); };
  if (site.pricing?.enabled !== false) link('See Pricing', '/pricing');
  link('Contact Form', '/contact');
  if (/^https:\/\//.test(site.contact?.whatsapp || '')) link('WhatsApp', site.contact.whatsapp, true);
  const form = el('form', 'ai-form'), input = el('input'), send = el('button', '', '➤'); input.id = 'ai-input'; input.maxLength = 500; input.placeholder = 'Type Your Question…'; input.setAttribute('aria-label', 'Your question'); input.autocomplete = 'off'; send.type = 'submit'; send.setAttribute('aria-label', 'Send');
  form.append(input, send);
  box.append(head, log, chips, acts, form, el('p', 'ai-note', 'Answered by a third-party AI. Do not share passwords or payment details.'));
  let busy = false;
  async function submit(text) {
    text = text.trim(); if (!text || busy) return;
    busy = true; send.disabled = true; input.value = ''; say('me', text); history.push({role: 'user', content: text});
    const wait = say('bot', '• • •'); wait.classList.add('ai-wait');
    try { const reply = await ask(text); wait.textContent = reply; history.push({role: 'assistant', content: reply}); }
    catch (e) { wait.textContent = e.message; history.pop(); }
    wait.classList.remove('ai-wait'); busy = false; send.disabled = false; log.scrollTop = log.scrollHeight;
  }
  function toggle(open) { box.hidden = !open; fab.setAttribute('aria-expanded', String(open)); document.body.classList.toggle('ai-open', open); if (open && matchMedia('(min-width:601px)').matches) input.focus(); if (!open) fab.focus({preventScroll: true}); }
  fab.onclick = () => toggle(box.hidden); close.onclick = () => toggle(false);
  form.onsubmit = e => { e.preventDefault(); submit(input.value); };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
  root.append(box, fab); document.body.append(root);
}

export function mountAiChat(s) {
  site = s;
  if (s.chat?.enabled === false) { document.getElementById('ai-chat')?.remove(); return; }
  if (!document.getElementById('ai-chat')) build(s.chat || {});
}
