/* Admin extensions (v1.5.0): unified inbox, all-text editor, fixed-text overrides,
   email notification settings, draft/publish/history, confirmation dialogs. */
import {listRows, updateRow, deleteRow, listVersions, getVersion, loadEmailSettings, saveEmailSettings, sendTestEmail} from './backend.js?v=20261215';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = (s, r = document) => r.querySelector(s);

/* ------------------------------------------------------------------ dialogs */
export function askModal({title = 'Are you sure?', text = '', confirmLabel = 'Confirm', danger = false, inputLabel = '', inputValue = ''} = {}) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true"><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}${inputLabel ? `<label class="modal-label">${esc(inputLabel)}<input type="text" id="modal-input" value="${esc(inputValue)}" maxlength="140"></label>` : ''}<div class="modal-actions"><button type="button" class="btn secondary" data-no>Cancel</button><button type="button" class="btn ${danger ? 'danger-solid' : ''}" data-yes>${esc(confirmLabel)}</button></div></div>`;
    const done = v => { document.removeEventListener('keydown', onKey); wrap.remove(); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') done(null); if (e.key === 'Enter' && e.target.id === 'modal-input') done({value: e.target.value}); };
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-no]')) done(null); if (e.target.closest('[data-yes]')) done({value: $('#modal-input', wrap)?.value || ''}); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    ($('#modal-input', wrap) || $('[data-yes]', wrap)).focus();
  });
}
export const confirmModal = opts => askModal({danger: true, confirmLabel: 'Delete', ...opts}).then(r => !!r);

/* ---------------------------------------------------------- email defaults */
export const DEFAULT_EMAIL = {
  enabled: false,
  siteName: 'Hossain Ali',
  ownerEmail: '',
  fromEmail: 'Hossain Ali <onboarding@resend.dev>',
  replyTo: '',
  notifyOwner: {inquiry: true, hire: true, booking: true, review: true},
  clientMail: {ackInquiry: true, ackHire: true, ackBooking: true, bookingConfirmed: true},
  bccOwnerOnClientMail: true,
  templates: {
    ownerInquiry: {subject: 'New inquiry from {{name}}', body: 'You received a new website inquiry.\n\nName: {{name}}\nEmail: {{email}}\nService: {{service}}\nBudget: {{budget}}\n\nMessage:\n{{details}}'},
    ownerHire: {subject: 'New hire request from {{name}}', body: 'A client submitted a hire request.\n\nName: {{name}}\nEmail: {{email}}\nService: {{service}}\nBudget: {{budget}}\n\nProject details:\n{{details}}'},
    ownerBooking: {subject: 'New consultation request: {{date}} {{time}}', body: 'A client requested a consultation.\n\nName: {{name}}\nEmail: {{email}}\nDate: {{date}}\nTime: {{time}} ({{timezone}})\nDuration: {{duration}} minutes\n\nNotes:\n{{notes}}\n\nOpen the Admin → Inbox to confirm or cancel this request.'},
    ownerReview: {subject: 'New review submitted by {{name}}', body: 'A new review is waiting for your approval.\n\nClient: {{name}}\nProject: {{project}}\nRating: {{rating}} / 5\n\n{{text}}'},
    clientAckInquiry: {subject: 'We received your message — {{site}}', body: 'Hi {{name}},\n\nThank you for contacting me. I received your message and will reply as soon as possible. If you do not see my reply, please check your spam folder.\n\nBest regards,\n{{site}}'},
    clientAckHire: {subject: 'Your hire request was received — {{site}}', body: 'Hi {{name}},\n\nThank you for your hire request. I will review the project details and reply with the next steps. No payment is required at this stage.\n\nBest regards,\n{{site}}'},
    clientAckBooking: {subject: 'Consultation request received — {{date}} {{time}}', body: 'Hi {{name}},\n\nI received your consultation request for {{date}} at {{time}} ({{timezone}}). This is a request, not a confirmed appointment yet — you will get another email once it is confirmed.\n\nBest regards,\n{{site}}'},
    clientBookingConfirmed: {subject: 'Your consultation is confirmed — {{date}} {{time}}', body: 'Hi {{name}},\n\nYour consultation is confirmed.\n\nDate: {{date}}\nTime: {{time}} ({{timezone}})\nDuration: {{duration}} minutes\n\nI will contact you with the meeting details. Please reply to this email if you need to reschedule.\n\nBest regards,\n{{site}}'}
  }
};
const TEMPLATE_LABELS = {
  ownerInquiry: 'To you — new contact inquiry', ownerHire: 'To you — new hire request / order', ownerBooking: 'To you — new consultation booking', ownerReview: 'To you — new review submitted',
  clientAckInquiry: 'To client — inquiry received', clientAckHire: 'To client — hire request received', clientAckBooking: 'To client — booking request received', clientBookingConfirmed: 'To client — booking confirmed'
};
function mergeEmail(saved) {
  const d = structuredClone(DEFAULT_EMAIL); if (!saved) return d;
  const out = {...d, ...saved, notifyOwner: {...d.notifyOwner, ...saved.notifyOwner}, clientMail: {...d.clientMail, ...saved.clientMail}, templates: {...d.templates}};
  for (const k of Object.keys(d.templates)) out.templates[k] = {...d.templates[k], ...(saved.templates?.[k] || {})};
  return out;
}

/* ------------------------------------------------------- fixed (hard-coded) texts */
const FIXED_TEXTS = [
  'Explore my services →', 'Submit for Review →', 'Send Inquiry →', 'Send Hire Request →', 'Request This Meeting →',
  'Courses will be announced soon', 'Add and manage professional learning programs from the Admin Dashboard.',
  'New YouTube, creator-growth, and social media courses can be added from the Admin Dashboard.', 'Loading website…'
];

/* --------------------------------------------------------------- text editor */
const TEXT_SECTIONS = {brand: 'Brand & footer', nav: 'Navigation labels', home: 'Homepage', about: 'About Me', services: 'Services', courses: 'Courses', portfolio: 'Portfolio', testimonials: 'Testimonials', blog: 'Blog', faq: 'FAQ', contact: 'Contact', social: 'Social links', copy: 'Headings & labels (all pages)', seo: 'SEO', legal: 'Privacy & Terms', customSections: 'Custom homepage sections', customPages: 'Custom pages'};
const SKIP_TOP = new Set(['media', 'meta', 'navVisibility', 'homeVisibility', 'textOverrides', 'payment', 'booking']);
const SKIP_KEYS = new Set(['id', 'parentId', 'icon', 'tone', 'category', 'status', 'published', 'featured', 'logoFit', 'slug', 'date', 'relatedServices', 'relatedProjects', 'relatedServiceIds', 'relatedProjectIds', 'serviceIds']);
const looksLikeLink = s => /^(https?:\/\/|\/|\.\/|assets\/|data:|mailto:|tel:|#[0-9a-f]{3,8}$)/i.test(s);
const humanKey = s => String(s).replace(/([A-Z])/g, ' $1').replace(/[._-]/g, ' ').replace(/\b\w/g, x => x.toUpperCase()).trim();

function collectTextEntries(site, showLinks) {
  const out = [];
  const walk = (node, path, crumbs, top) => {
    if (typeof node === 'string') {
      const key = path.at(-1);
      if (!node.trim() || SKIP_KEYS.has(key)) return;
      if (!showLinks && looksLikeLink(node.trim())) return;
      out.push({path: path.join('.'), crumbs, top, value: node});
    } else if (Array.isArray(node)) {
      node.forEach((item, i) => {
        const label = item && typeof item === 'object' ? (item.name || item.title || item.q || item.client || item.heading || `Item ${i + 1}`) : `Line ${i + 1}`;
        walk(item, [...path, String(i)], [...crumbs, label], top);
      });
    } else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, [...path, k], [...crumbs, humanKey(k)], top);
    }
  };
  for (const [k, v] of Object.entries(site)) { if (SKIP_TOP.has(k)) continue; walk(v, [k], [], k); }
  return out;
}

/* ------------------------------------------------------------------- factory */
export function createExtras(ctx) {
  const {setPath} = ctx;

  /* ---------- inbox ---------- */
  const STATUSES = {leads: ['new', 'contacted', 'completed', 'archived'], bookings: ['pending', 'confirmed', 'cancelled', 'completed'], reviews: ['pending', 'approved', 'rejected']};
  const KIND_LABEL = {inquiry: 'Inquiry', hire: 'Hire order', booking: 'Consultation', review: 'Review'};
  const PLURAL = {inquiry: 'Inquiries', hire: 'Hire orders', booking: 'Consultations', review: 'Reviews'};
  const kindOf = (table, r) => table === 'bookings' ? 'booking' : table === 'reviews' ? 'review' : String(r.details || '').startsWith('[HIRE REQUEST]') ? 'hire' : 'inquiry';
  const fmtDate = iso => { try { return new Date(iso).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'}); } catch { return iso || ''; } };

  async function loadAllRows(tables) {
    const results = await Promise.all(tables.map(t => listRows(t).then(rows => rows.map(r => ({...r, _table: t, _kind: kindOf(t, r)}))).catch(e => { throw new Error(`${t}: ${e.message}`); })));
    return results.flat().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  }

  function csvDownload(rows) {
    const cols = ['type', 'status', 'created_at', 'name', 'email', 'service', 'budget', 'booking_date', 'booking_time', 'timezone', 'rating', 'details', 'admin_note'];
    const val = r => ({type: KIND_LABEL[r._kind], name: r.name || r.client, details: r.details || r.notes || r.text || ''}); // fallbacks
    const q = v => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
    const csv = [cols.join(','), ...rows.map(r => { const extra = val(r); return cols.map(c => q(extra[c] ?? r[c])).join(','); })].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type: 'text/csv;charset=utf-8'}));
    a.download = `website-inbox-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  const table_ok = (t, v) => t === 'reviews' && v === 'approved' ? 'Approved & published — moved out of the Inbox to Testimonials & Reviews → From visitors.' : t === 'reviews' && v === 'pending' ? 'Unpublished — the review is hidden from your website again.' : '';
  function rowHtml(r) {
    const t = r._table, statuses = STATUSES[t], name = r.name || r.client || 'Unknown';
    let body = '';
    if (t === 'bookings') body = `<p><b>${esc(r.booking_date)}</b> at <b>${esc(String(r.booking_time).slice(0, 5))}</b> (${esc(r.timezone || '')}) · ${esc(r.duration || '')} min</p>${r.notes ? `<p class="inbox-text">${esc(r.notes)}</p>` : ''}`;
    else if (t === 'reviews') body = `<p>${'★'.repeat(Number(r.rating) || 0)}${'☆'.repeat(5 - (Number(r.rating) || 0))} ${r.project ? '· ' + esc(r.project) : ''}</p><p class="inbox-text">${esc(r.text)}</p>`;
    else body = `${(r.service || r.budget) ? `<p><b>${esc(r.service || '')}</b> ${r.budget ? '· Budget: ' + esc(r.budget) : ''}</p>` : ''}<p class="inbox-text">${esc(String(r.details || '').replace(/^\[HIRE REQUEST\]\s*/, ''))}</p>`;
    const quick = t === 'bookings' ? `<button class="mini ok" data-act="status" data-value="confirmed">Confirm</button><button class="mini" data-act="status" data-value="cancelled">Cancel</button>`
      : t === 'reviews' ? (r.status === 'approved' ? `<button class="mini" data-act="status" data-value="pending">Unpublish</button>` : `<button class="mini ok" data-act="status" data-value="approved">Approve &amp; Publish</button>`) + (r.status === 'rejected' ? '' : `<button class="mini" data-act="status" data-value="rejected">Reject</button>`)
      : `<button class="mini ok" data-act="status" data-value="contacted">Mark contacted</button>`;
    const subject = encodeURIComponent(t === 'bookings' ? `Your consultation on ${r.booking_date}` : `Re: your message`);
    const reply = r.email ? `<a class="mini" href="mailto:${esc(r.email)}?subject=${subject}&body=${encodeURIComponent('Hi ' + name + ',\n\n')}">Reply by email</a>` : '';
    return `<article class="inbox-item" data-table="${t}" data-id="${esc(r.id)}">
      <div class="inbox-head"><span class="kind kind-${r._kind}">${KIND_LABEL[r._kind]}</span><b>${esc(name)}</b>${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ''}<time>${esc(fmtDate(r.created_at))}</time><span class="status ${esc(r.status)}">${esc(r.status)}</span></div>
      <div class="inbox-body">${body}</div>
      <div class="inbox-actions"><select data-act="select">${statuses.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select>${quick}${reply}<button class="mini" data-act="note-toggle">Private note${r.admin_note ? ' •' : ''}</button><button class="mini danger" data-act="delete">Delete</button></div>
      <div class="inbox-note" hidden><textarea placeholder="Private note — only you can see this">${esc(r.admin_note || '')}</textarea><button class="mini ok" data-act="note-save">Save note</button></div>
    </article>`;
  }

  async function mountInbox(box, {tables = ['leads', 'bookings', 'reviews'], tabs = true} = {}) {
    if (!box) return;
    const st = {kind: 'all', status: 'all', q: '', rows: []};
    box.innerHTML = '<div class="empty-admin">Loading…</div>';
    /* Approved reviews are finished work: they live in Testimonials & Reviews -> From visitors, not in the Inbox. */
    const inInbox = r => !(r._table === 'reviews' && r.status === 'approved');
    const draw = () => {
      const q = st.q.trim().toLowerCase();
      const rows = st.rows.filter(inInbox);
      const shown = rows.filter(r => (st.kind === 'all' || r._kind === st.kind) && (st.status === 'all' || r.status === st.status) && (!q || JSON.stringify(r).toLowerCase().includes(q)));
      const counts = k => rows.filter(r => k === 'all' || r._kind === k).length;
      const pending = rows.filter(r => ['new', 'pending'].includes(r.status)).length;
      const kinds = ['all', ...new Set(rows.map(r => r._kind)), ...tables.map(t => t === 'leads' ? ['inquiry', 'hire'] : t === 'bookings' ? ['booking'] : ['review']).flat()].filter((v, i, a) => a.indexOf(v) === i);
      box.innerHTML = `${tabs ? `<div class="inbox-tabs">${kinds.map(k => `<button class="tab ${st.kind === k ? 'active' : ''}" data-kind="${k}">${k === 'all' ? 'All' : PLURAL[k]} <span>${counts(k)}</span></button>`).join('')}</div>` : ''}
      <div class="inbox-tools"><input type="search" placeholder="Search name, email, message…" value="${esc(st.q)}" id="inbox-q"><select id="inbox-status"><option value="all">Any status</option>${[...new Set(Object.values(STATUSES).flat())].filter(s => s !== 'approved').map(s => `<option ${st.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select><button class="btn secondary" id="inbox-csv" type="button">Export CSV</button><span class="inbox-count">${shown.length} shown · ${pending} need attention</span></div>
      <div class="inbox-list">${shown.length ? shown.map(rowHtml).join('') : '<div class="empty-admin">Nothing here yet. New inquiries, hire requests, bookings and reviews will appear here.</div>'}</div>`;
    };
    const reload = async () => { try { st.rows = await loadAllRows(tables); draw(); } catch (e) { box.innerHTML = `<div class="message error">${esc(e.message)}</div>`; } };
    box.onclick = async e => {
      const kind = e.target.closest('[data-kind]'); if (kind) { st.kind = kind.dataset.kind; draw(); return; }
      if (e.target.closest('#inbox-csv')) { csvDownload(st.rows.filter(inInbox).filter(r => (st.kind === 'all' || r._kind === st.kind) && (st.status === 'all' || r.status === st.status))); return; }
      const btn = e.target.closest('[data-act]'); const item = e.target.closest('.inbox-item'); if (!btn || !item) return;
      const table = item.dataset.table, id = item.dataset.id, act = btn.dataset.act, row = st.rows.find(r => r.id === id);
      try {
        if (act === 'status') { await updateRow(table, id, {status: btn.dataset.value}); row.status = btn.dataset.value; draw(); ctx.notice(table === 'reviews' && btn.dataset.value === 'approved' ? 'Approved & published — moved out of the Inbox to Testimonials & Reviews → From visitors.' : table === 'reviews' && btn.dataset.value === 'pending' ? 'Unpublished — the review is hidden from your website again.' : `Marked ${btn.dataset.value}.`); }
        if (act === 'note-toggle') { const n = $('.inbox-note', item); n.hidden = !n.hidden; }
        if (act === 'note-save') { const v = $('.inbox-note textarea', item).value; await updateRow(table, id, {admin_note: v}); row.admin_note = v; draw(); ctx.notice('Note saved.'); }
        if (act === 'delete') { if (await confirmModal({title: 'Delete this item permanently?', text: `${row.name || row.client || 'This item'} will be removed from your inbox. This cannot be undone.`})) { await deleteRow(table, id); st.rows = st.rows.filter(r => r.id !== id); draw(); ctx.notice('Deleted.'); } }
      } catch (err) { ctx.notice('Error: ' + err.message, true); }
    };
    box.onchange = async e => {
      if (e.target.id === 'inbox-status') { st.status = e.target.value; draw(); return; }
      if (e.target.dataset.act === 'select') { const item = e.target.closest('.inbox-item'); const row = st.rows.find(r => r.id === item.dataset.id); try { await updateRow(item.dataset.table, item.dataset.id, {status: e.target.value}); row.status = e.target.value; draw(); ctx.notice(table_ok(item.dataset.table, e.target.value) || `Marked ${e.target.value}.`); } catch (err) { e.target.value = row.status; ctx.notice('Error: ' + err.message, true); } }
    };
    box.oninput = e => { if (e.target.id === 'inbox-q') { st.q = e.target.value; const pos = e.target.selectionStart; draw(); const el = $('#inbox-q', box); el.focus(); el.setSelectionRange(pos, pos); } };
    await reload();
  }

  function renderInbox() {
    $('#panel-content').innerHTML = `${ctx.heading('Inbox', 'Every inquiry, hire request, consultation booking and review in one place. Update status, add private notes, reply by email, or export to CSV.')}<div class="panel-card"><div id="inbox-box"></div></div>`;
    mountInbox($('#inbox-box'));
  }

  async function loadMetrics() {
    try {
      const rows = await loadAllRows(['leads', 'bookings', 'reviews']);
      const n = (t, s) => rows.filter(r => r._table === t && r.status === s).length;
      const set = (id, v) => { const el = $('#metric-' + id); if (el) el.textContent = String(v); };
      set('pending-reviews', n('reviews', 'pending')); set('approved-reviews', n('reviews', 'approved')); set('new-leads', n('leads', 'new')); set('pending-bookings', n('bookings', 'pending'));
      const box = $('#recent-activity');
      if (box) box.innerHTML = rows.length ? rows.slice(0, 6).map(r => `<div class="activity-row"><span class="kind kind-${r._kind}">${KIND_LABEL[r._kind]}</span><b>${esc(r.name || r.client)}</b><span class="status ${esc(r.status)}">${esc(r.status)}</span><time>${esc(fmtDate(r.created_at))}</time></div>`).join('') + '<p style="margin:12px 0 0"><button class="btn secondary" data-panel-jump="inbox">Open Inbox →</button></p>' : '<div class="empty-admin">No activity yet.</div>';
    } catch (e) { const box = $('#recent-activity'); if (box) box.innerHTML = `<div class="message error">${esc(e.message)}</div>`; }
  }

  /* ---------- all-text editor ---------- */
  const tx = {q: '', section: 'all', links: false};
  function renderTexts() {
    const site = ctx.getSite();
    const entries = collectTextEntries(site, tx.links);
    const sections = [...new Set(entries.map(e => e.top))];
    $('#panel-content').innerHTML = `${ctx.heading('All Text Editor', 'Find and change any line of text on the website — headings, buttons, descriptions, footer, legal text and more. Edits go to your draft; use Publish to make them live.')}
      <div class="panel-card"><div class="inbox-tools"><input type="search" id="tx-q" placeholder="Search any text on the website…" value="${esc(tx.q)}"><select id="tx-section"><option value="all">All sections</option>${sections.map(s => `<option value="${esc(s)}" ${tx.section === s ? 'selected' : ''}>${esc(TEXT_SECTIONS[s] || humanKey(s))}</option>`).join('')}</select><label class="check-inline"><input type="checkbox" id="tx-links" ${tx.links ? 'checked' : ''}> Also show links / image URLs</label><button class="btn" id="tx-save" type="button">Save to draft</button></div><div id="save-message"></div><div id="tx-list"></div></div>`;
    const drawList = () => {
      const q = tx.q.trim().toLowerCase();
      const shown = entries.filter(e => (tx.section === 'all' || e.top === tx.section) && (!q || e.value.toLowerCase().includes(q) || e.crumbs.join(' ').toLowerCase().includes(q)));
      const groups = {}; shown.forEach(e => (groups[e.top] ||= []).push(e));
      $('#tx-list').innerHTML = shown.length ? Object.entries(groups).map(([top, list]) => `<details class="tx-group" ${(q || tx.section !== 'all' || Object.keys(groups).length === 1) ? 'open' : ''}><summary>${esc(TEXT_SECTIONS[top] || humanKey(top))} <span>${list.length}</span></summary>${list.map(e => {
        const long = e.value.length > 90 || e.value.includes('\n');
        return `<div class="tx-row"><label>${esc(e.crumbs.join(' › '))}</label>${long ? `<textarea data-tpath="${esc(e.path)}" rows="${Math.min(8, Math.ceil(e.value.length / 80) + 1)}">${esc(e.value)}</textarea>` : `<input data-tpath="${esc(e.path)}" value="${esc(e.value)}">`}</div>`;
      }).join('')}</details>`).join('') : '<div class="empty-admin">No text matches your search.</div>';
    };
    drawList();
    $('#tx-q').oninput = e => { tx.q = e.target.value; drawList(); };
    $('#tx-section').onchange = e => { tx.section = e.target.value; drawList(); };
    $('#tx-links').onchange = e => { tx.links = e.target.checked; renderTexts(); };
    $('#tx-list').oninput = e => { const p = e.target.dataset.tpath; if (p) setPath(ctx.getSite(), p, e.target.value); };
    $('#tx-save').onclick = () => ctx.saveAll();
  }

  /* ---------- fixed texts (text overrides) ---------- */
  function renderFixed() {
    const site = ctx.getSite(); site.textOverrides = site.textOverrides || {};
    const custom = Object.keys(site.textOverrides).filter(k => !FIXED_TEXTS.includes(k));
    const row = (orig, val, isCustom) => `<div class="tx-row"><label>${isCustom ? 'Custom replace' : 'Built-in text'}: <code>${esc(orig)}</code></label><div class="tx-pair"><input data-ov-key="${esc(orig)}" value="${esc(val || '')}" placeholder="New text (leave blank to keep original)">${isCustom ? `<button type="button" class="mini danger" data-ov-del="${esc(orig)}">Remove</button>` : ''}</div></div>`;
    $('#panel-content').innerHTML = `${ctx.heading('Fixed Button & Message Texts', 'A few short labels (for example “Send Inquiry →”) are built into the page code. Replace any of them here. You can also add your own find-and-replace for any exact text on the site.')}
      <div class="panel-card">${FIXED_TEXTS.map(t => row(t, site.textOverrides[t], false)).join('')}${custom.map(t => row(t, site.textOverrides[t], true)).join('')}
      <h3>Add a custom replacement</h3><div class="tx-pair"><input id="ov-new-key" placeholder="Exact existing text on the site"><input id="ov-new-val" placeholder="Replace with"><button type="button" class="btn secondary" id="ov-add">Add</button></div>
      <div class="save-row"><button class="btn" id="ov-save" type="button">Save to draft</button><span class="save-hint">Matches the whole text of a label exactly, including arrows like “→”.</span></div><div id="save-message"></div></div>`;
    $('#panel-content').oninput = e => { const k = e.target.dataset.ovKey; if (k === undefined) return; if (e.target.value.trim()) site.textOverrides[k] = e.target.value; else delete site.textOverrides[k]; };
    $('#panel-content').onclick = e => { const d = e.target.closest('[data-ov-del]'); if (d) { delete site.textOverrides[d.dataset.ovDel]; renderFixed(); } };
    $('#ov-add').onclick = () => { const k = $('#ov-new-key').value.trim(), v = $('#ov-new-val').value; if (!k || !v) return ctx.notice('Enter both the existing text and the new text.', true); site.textOverrides[k] = v; renderFixed(); };
    $('#ov-save').onclick = () => ctx.saveAll();
  }

  /* ---------- email settings ---------- */
  async function renderEmail() {
    $('#panel-content').innerHTML = `${ctx.heading('Email Notifications', 'Optional. The website works fully without email — requests always appear in your Inbox. Turn this on later to get an email for each new inquiry, hire order, booking or review, and to email clients automatically.')}<div class="panel-card">Loading…</div>`;
    let s; try { s = mergeEmail(await loadEmailSettings()); } catch (e) { $('#panel-content').innerHTML += `<div class="message error">${esc(e.message)} — run the latest supabase/schema.sql first.</div>`; return; }
    const chk = (label, path, v) => `<label class="check-inline"><input type="checkbox" data-epath="${path}" ${v ? 'checked' : ''}> ${esc(label)}</label>`;
    const txt = (label, path, v, hint = '') => `<div class="field"><label>${esc(label)}</label><input data-epath="${path}" value="${esc(v)}">${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
    $('#panel-content').innerHTML = `${ctx.heading('Email Notifications', 'Optional. The website works fully without email — requests always appear in your Inbox. Turn this on later to get an email for each new inquiry, hire order, booking or review, and to email clients automatically.')}
      <form class="panel-card" id="email-form">
        <div class="email-status ${s.enabled ? 'on' : 'off'}"><b>Email sending is ${s.enabled ? 'ON' : 'OFF'}</b><span>${s.enabled ? 'Emails are sent when the notify function and webhooks are set up (see steps below).' : 'Nothing will be emailed. Safe default — you can turn it on after completing the setup steps.'}</span></div>
        ${chk('Enable email notifications', 'enabled', s.enabled)}
        <div class="form-grid" style="margin-top:14px">${txt('Your email (receives alerts)', 'ownerEmail', s.ownerEmail)}${txt('Sender name & address', 'fromEmail', s.fromEmail, 'Use an address on a domain you verified in Resend. onboarding@resend.dev works for testing only.')}${txt('Reply-to address (optional)', 'replyTo', s.replyTo, 'Where client replies go. Defaults to your email.')}${txt('Name shown in emails', 'siteName', s.siteName)}</div>
        <h3>Email me when…</h3><div class="check-grid">${chk('A contact inquiry arrives', 'notifyOwner.inquiry', s.notifyOwner.inquiry)}${chk('A hire request / order arrives', 'notifyOwner.hire', s.notifyOwner.hire)}${chk('A consultation is booked', 'notifyOwner.booking', s.notifyOwner.booking)}${chk('A review is submitted', 'notifyOwner.review', s.notifyOwner.review)}</div>
        <h3>Email the client automatically when…</h3><div class="check-grid">${chk('Their inquiry is received', 'clientMail.ackInquiry', s.clientMail.ackInquiry)}${chk('Their hire request / order is received', 'clientMail.ackHire', s.clientMail.ackHire)}${chk('Their booking request is received', 'clientMail.ackBooking', s.clientMail.ackBooking)}${chk('You confirm their booking', 'clientMail.bookingConfirmed', s.clientMail.bookingConfirmed)}</div>
        ${chk('Send me a hidden copy (BCC) of every client email', 'bccOwnerOnClientMail', s.bccOwnerOnClientMail)}
        <h3>Email templates</h3><p class="panel-desc">Placeholders: <code>{{name}}</code> <code>{{email}}</code> <code>{{service}}</code> <code>{{budget}}</code> <code>{{details}}</code> <code>{{date}}</code> <code>{{time}}</code> <code>{{timezone}}</code> <code>{{duration}}</code> <code>{{notes}}</code> <code>{{project}}</code> <code>{{rating}}</code> <code>{{text}}</code> <code>{{site}}</code></p>
        ${Object.keys(DEFAULT_EMAIL.templates).map(k => `<details class="tx-group"><summary>${esc(TEMPLATE_LABELS[k])}</summary><div class="tx-row"><label>Subject</label><input data-epath="templates.${k}.subject" value="${esc(s.templates[k].subject)}"></div><div class="tx-row"><label>Message</label><textarea rows="8" data-epath="templates.${k}.body">${esc(s.templates[k].body)}</textarea></div></details>`).join('')}
        <div class="save-row"><button class="btn" type="submit">Save email settings</button><button class="btn secondary" type="button" id="email-test">Send test email to me</button></div><div id="email-msg"></div>
      </form>
      <div class="panel-card"><h2>Setup steps (one time, when you are ready)</h2><ol class="steps"><li>Create a free account at <b>resend.com</b>, add and verify your domain, and create an API key.</li><li>Install the Supabase CLI and, in this project folder, run:<pre>supabase functions deploy notify --no-verify-jwt
supabase secrets set RESEND_API_KEY=re_xxxxx WEBHOOK_SECRET=choose-a-long-random-string</pre></li><li>Open <code>supabase/email-webhooks.sql</code>, replace <code>PROJECT_REF</code> and the secret, and run it in the Supabase SQL Editor.</li><li>Come back here, turn on <b>Enable email notifications</b>, save, then press <b>Send test email</b>.</li></ol><p class="panel-desc">Your API key is stored only in Supabase secrets — never in this website or its database.</p></div>`;
    const form = $('#email-form');
    const collectEmail = () => { form.querySelectorAll('[data-epath]').forEach(el => { const parts = el.dataset.epath.split('.'); let t = s; for (let i = 0; i < parts.length - 1; i++) t = t[parts[i]]; t[parts.at(-1)] = el.type === 'checkbox' ? el.checked : el.value; }); };
    const msg = (t, ok) => { const el = $('#email-msg'); el.className = 'message ' + (ok ? 'success' : 'error'); el.textContent = t; };
    form.onsubmit = async e => { e.preventDefault(); collectEmail(); if (s.enabled && !/^\S+@\S+\.\S+$/.test(s.ownerEmail)) return msg('Enter a valid email address for yourself before enabling email.', false); try { await saveEmailSettings(s); await renderEmail(); const el = $('#email-msg'); if (el) { el.className = 'message success'; el.textContent = 'Email settings saved.'; } } catch (err) { msg(err.message, false); } };
    $('#email-test').onclick = async () => { collectEmail(); if (!/^\S+@\S+\.\S+$/.test(s.ownerEmail)) return msg('Enter your email address first.', false); try { await saveEmailSettings(s); await sendTestEmail(s.ownerEmail); msg('Test email sent to ' + s.ownerEmail + '. Check your inbox (and spam folder).', true); } catch (err) { msg(err.message, false); } };
  }

  /* ---------- publish & history ---------- */
  async function renderVersions() {
    const unpublished = ctx.isUnpublished();
    $('#panel-content').innerHTML = `${ctx.heading('Publish & History', 'Your edits are saved as a private draft. Publish copies the draft to the live website and keeps a restore point.')}
      <div class="panel-card"><div class="email-status ${unpublished ? 'off' : 'on'}"><b>${unpublished ? 'You have changes that are not live yet' : 'The live website matches your draft'}</b><span>${ctx.isLocal() ? 'Local preview mode: the “live” site is stored in this browser only.' : 'Preview shows the draft exactly as visitors would see it after publishing.'}</span></div>
        <div class="save-row"><button class="btn" id="v-publish" type="button">Publish to live website</button><a class="btn secondary" href="index.html?preview=draft" target="_blank" rel="noopener">Preview draft ↗</a><button class="btn danger" id="v-discard" type="button" ${unpublished ? '' : 'disabled'}>Discard unpublished changes</button></div><div id="save-message"></div></div>
      <div class="panel-card"><h2>Restore points</h2><div id="v-list">Loading…</div></div>
      <div class="panel-card"><h2>Backup</h2><p class="panel-desc">Download all website content as a JSON file, or restore from one.</p><div class="save-row"><button class="btn secondary" id="v-export" type="button">Download backup</button><input type="file" id="v-import" accept="application/json"><button class="btn secondary" id="v-import-btn" type="button">Import backup into draft</button></div><div id="v-msg"></div></div>`;
    $('#v-publish').onclick = () => ctx.publish();
    $('#v-discard').onclick = async () => { if (await confirmModal({title: 'Discard unpublished changes?', text: 'Your draft will be reset to the current live website.', confirmLabel: 'Discard'})) await ctx.discardDraft(); };
    $('#v-export').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(ctx.getSite(), null, 2)], {type: 'application/json'})); a.download = `website-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    $('#v-import-btn').onclick = async () => { const f = $('#v-import').files[0]; if (!f) return ctx.notice('Choose a backup .json file first.', true); try { const data = JSON.parse(await f.text()); if (!data || typeof data !== 'object' || !data.brand || !data.home) throw new Error('This file does not look like a website backup.'); if (!(await askModal({title: 'Replace your draft with this backup?', text: 'Your current draft will be overwritten. Live content is unchanged until you publish.', confirmLabel: 'Import'}))) return; await ctx.replaceDraft(data); } catch (err) { ctx.notice('Import failed: ' + err.message, true); } };
    try {
      const versions = await listVersions();
      $('#v-list').innerHTML = versions.length ? `<div class="table-wrap"><table><thead><tr><th>Published</th><th>Note</th><th></th></tr></thead><tbody>${versions.map(v => `<tr><td>${esc(fmtDate(v.created_at))}</td><td>${esc(v.note || '—')}</td><td><button class="mini" data-restore="${esc(v.id)}">Load into draft</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty-admin">No restore points yet. One is created every time you publish.</div>';
      $('#v-list').onclick = async e => { const b = e.target.closest('[data-restore]'); if (!b) return; if (!(await askModal({title: 'Load this version into your draft?', text: 'Your current draft will be replaced. Nothing goes live until you publish.', confirmLabel: 'Load'}))) return; try { const c = await getVersion(b.dataset.restore); if (!c) throw new Error('Version not found.'); await ctx.replaceDraft(c); } catch (err) { ctx.notice(err.message, true); } };
    } catch (e) { $('#v-list').innerHTML = `<div class="message error">${esc(e.message)} — run the latest supabase/schema.sql.</div>`; }
  }

  return {renderInbox, mountInbox, loadMetrics, renderTexts, renderFixed, renderEmail, renderVersions};
}
