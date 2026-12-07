/* Admin → Reviews (v2.9). Same "list on the left, editor on the right" layout as Portfolio.
   - My reviews: records live inside the site content (site.testimonials), so they use the same private
     draft -> Publish workflow, version history and preview as everything else.
   - Visitor submissions: reviews sent through the public form (database table "reviews"). Approve,
     unapprove, reject, edit, add a private note or delete them.
   Public rating figures are computed from the records that are published, enabled and genuine. */
import {normalizeTestimonial, isPublicTestimonial, computeRatingStats, planBulkPublish, isSampleText} from './testimonials-core.js?v=20261215';
import {cardHtml, modalBodyHtml} from './testimonials-ui.js?v=20261215';
import {SAMPLE_TESTIMONIALS} from './testimonial-samples.js?v=20261215';
import {listRows, updateRow, deleteRow} from './backend.js?v=20261215';
import {sortable, replay, initials, clone, safeUrl, tint} from './admin-ui.js?v=20261215';

const STATUS_LABEL = {draft: 'Draft', published: 'Published', unpublished: 'Unpublished'};
const V_LABEL = {pending: 'Pending', approved: 'Approved', rejected: 'Rejected'};
const LIM = {project: 120, client: 90, text: 1500, source: 40, date: 30};
const SAMPLE_TEXTS = SAMPLE_TESTIMONIALS.map(s => s.text);
const SOURCES = ['Upwork', 'Fiverr', 'LinkedIn', 'Direct client', 'YouTube comment'];

export function createTestimonialsEditor(ctx) {
  const {getSite, panel, esc, heading, notice, persist, uploadMedia, confirmModal, askModal, publish} = ctx;
  const ui = {
    tab: 'mine', open: undefined, isNew: false, work: null, dirty: false, busy: false, filter: 'all', q: '',
    vFilter: 'all', vOpen: undefined, vWork: null, vDirty: false,
    remote: {rows: [], loaded: false, loading: false, error: ''}
  };
  const $ = (s, r) => (r || panel()).querySelector(s);

  const list = () => { const s = getSite(); s.testimonials = (s.testimonials || []).map((t, i) => t.id ? t : normalizeTestimonial(t, i)); return s.testimonials; };
  const find = id => list().find(t => t.id === id);
  const newId = () => 'tm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const stars = n => n ? '★'.repeat(n) + '☆'.repeat(5 - n) : 'No rating';

  /* ------------------------------------------------------------------ stats */
  function statsCard() {
    const items = list(), pub = items.filter(isPublicTestimonial), st = computeRatingStats(pub);
    const c = k => items.filter(t => t.status === k).length;
    return `<div class="panel-card tmx-stats"><div class="tmx-rate"><span class="tmx-big">${st.count ? '★ ' + st.display + '<small>/5</small>' : '—'}</span><span class="tmx-sub">${st.count ? `Based on ${st.count} ${st.count === 1 ? 'Review' : 'Reviews'}` : 'No Ratings Yet'}</span><small>What the public rating will show once this draft is published. Calculated automatically from published, enabled, genuine reviews only.</small></div>
      <div class="tmx-dist">${[5, 4, 3, 2, 1].map(n => `<div><span>${n}★</span><i><b style="width:${st.count ? st.distribution[n] / st.count * 100 : 0}%"></b></i><em>${st.distribution[n]}</em></div>`).join('')}</div>
      <div class="tmx-counts"><div><b>${items.length}</b><span>Total</span></div><div><b>${c('published')}</b><span>Published</span></div><div><b>${c('draft')}</b><span>Drafts</span></div><div><b>${c('unpublished')}</b><span>Unpublished</span></div><div><b>${items.filter(t => t.isSample).length}</b><span>Samples</span></div></div></div>`;
  }
  const drawStats = () => { const el = $('#rv-stats'); if (el) el.innerHTML = statsCard(); };

  /* ------------------------------------------------------------------ filters */
  function visibleMine() {
    const q = ui.q.trim().toLowerCase();
    return list().filter(t => {
      if (ui.filter === 'sample' && !t.isSample) return false;
      if (['draft', 'published', 'unpublished'].includes(ui.filter) && t.status !== ui.filter) return false;
      return !q || [t.project, t.client, t.text, t.source].join(' ').toLowerCase().includes(q);
    });
  }
  function visibleRemote() {
    const q = ui.q.trim().toLowerCase();
    return ui.remote.rows.filter(r => (ui.vFilter === 'all' || r.status === ui.vFilter) && (!q || [r.project, r.client, r.text].join(' ').toLowerCase().includes(q)));
  }
  const pendingCount = () => ui.remote.rows.filter(r => r.status === 'pending').length;

  /* ------------------------------------------------------------------ list */
  function thumb(t) {
    const u = safeUrl(t.avatarUrl);
    return u ? `<span class="pf-thumb rv-thumb"><img draggable="false" loading="lazy" src="${esc(u)}" alt=""></span>` : `<span class="pf-thumb rv-thumb rv-ini" style="background:${tint(t.client)}">${esc(initials(t.client))}</span>`;
  }
  const dot = (cls, label) => `<span class="rv-dot ${cls}"></span>${esc(label)}`;

  function rowsMine() {
    const all = list(), items = visibleMine(), canMove = ui.filter === 'all' && !ui.q.trim();
    const newRow = ui.isNew && ui.work ? `<div class="pf-row active pf-newrow"><span class="pf-num">＋</span><span class="pf-rtitle"><b>${esc(ui.work.project || 'New review')}</b><small>Not saved yet</small></span></div>` : '';
    const rows = items.map(t => {
      const i = all.indexOf(t);
      return `<div class="pf-row rv-row ${!ui.isNew && ui.open === t.id ? 'active' : ''} ${t.enabled === false ? 'is-off' : ''}" ${canMove ? 'draggable="true"' : ''} data-i="${i}" data-id="${esc(t.id)}" tabindex="0" role="button" aria-label="Edit review: ${esc(t.project || 'Untitled')}">
        <span class="pf-grip" title="${canMove ? 'Drag to reorder' : 'Clear the filter to reorder'}">⠿</span><span class="pf-num">${i + 1}</span>${thumb(t)}
        <span class="pf-rtitle"><b>${esc(t.project || 'Untitled review')}</b><small>${dot('s-' + t.status, STATUS_LABEL[t.status] || 'Draft')} · ${esc(t.client || 'No client name')}${t.rating ? ' · ★' + t.rating : ''}${t.isSample ? ' · <i class="rv-samp">SAMPLE</i>' : ''}${t.enabled === false ? ' · hidden' : ''}</small></span>
        <span class="pf-arrows"><button type="button" data-up="${i}" ${canMove ? '' : 'disabled'} title="Move up" aria-label="Move up">▲</button><button type="button" data-down="${i}" ${canMove ? '' : 'disabled'} title="Move down" aria-label="Move down">▼</button></span></div>`;
    }).join('');
    return newRow + (rows || (newRow ? '' : '<div class="empty-admin">No reviews match this filter.</div>'));
  }
  function rowsRemote() {
    if (ui.remote.loading && !ui.remote.loaded) return '<div class="empty-admin">Loading visitor reviews…</div>';
    if (ui.remote.error) return `<div class="pf-msg err">${esc(ui.remote.error)}</div>`;
    const items = visibleRemote();
    return items.map((r, n) => `<div class="pf-row rv-row ${ui.vOpen === r.id ? 'active' : ''}" data-id="${esc(r.id)}" tabindex="0" role="button" aria-label="Open visitor review from ${esc(r.client)}">
      <span class="pf-num">${n + 1}</span><span class="pf-thumb rv-thumb rv-ini" style="background:${tint(r.client)}">${esc(initials(r.client))}</span>
      <span class="pf-rtitle"><b>${esc(r.project || 'Visitor review')}</b><small>${dot('v-' + r.status, V_LABEL[r.status] || r.status)} · ${esc(r.client)} · ★${Number(r.rating) || 0}</small></span></div>`).join('') || '<div class="empty-admin">No visitor reviews here yet. Reviews sent from the website form will appear in this list.</div>';
  }

  function listHead() {
    const mine = ui.tab === 'mine';
    const chips = (mine ? [['all', 'All'], ['published', 'Published'], ['draft', 'Drafts'], ['unpublished', 'Unpublished'], ['sample', 'Samples']] : [['all', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']]);
    const cur = mine ? ui.filter : ui.vFilter;
    return `<div class="pf-list-head"><strong>${mine ? `Reviews (${list().length})` : `Visitor reviews (${ui.remote.rows.length})`}</strong>${mine ? '<button type="button" class="pf-btn pf-green sm" id="rv-add">+ Add review</button>' : '<button type="button" class="pf-btn ghost sm" id="rv-refresh">↻ Refresh</button>'}</div>
      <div class="rv-tabs" role="tablist"><button type="button" role="tab" class="rv-tab ${mine ? 'on' : ''}" data-tab="mine">My reviews</button><button type="button" role="tab" class="rv-tab ${mine ? '' : 'on'}" data-tab="visitors">From visitors${pendingCount() ? ` <em>${pendingCount()}</em>` : ''}</button></div>
      <div class="rv-filters">${chips.map(([k, l]) => `<button type="button" class="rv-chip ${cur === k ? 'on' : ''}" data-filter="${k}">${l}</button>`).join('')}</div>
      <input type="search" class="rv-search" id="rv-search" placeholder="Search title, client or review…" value="${esc(ui.q)}" aria-label="Search reviews">
      ${mine ? '<div class="rv-bulk"><button type="button" class="pf-btn ghost sm" id="rv-bulk-pub" title="Publish every complete review that is not the untouched sample text">✓ Publish all genuine…</button><button type="button" class="pf-btn ghost sm" id="rv-bulk-unpub">Unpublish all</button></div>' : ''}`;
  }

  /* ------------------------------------------------------------------ messages */
  function showMsg(text, ok = false, withPublish = false) {
    const m = $('#rv-msg'); if (!m) return;
    m.className = 'pf-msg ' + (text ? (ok ? 'ok' : 'err') : '');
    m.innerHTML = text ? esc(text) + (withPublish ? ' <button type="button" class="pf-btn pf-green sm" id="rv-pubnow">Publish website now</button>' : '') : '';
    $('#rv-pubnow')?.addEventListener('click', () => publish());
    if (text) m.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }

  /* ------------------------------------------------------------------ my reviews: editor */
  function openRecord(id) { const t = find(id); if (!t) { ui.open = null; ui.work = null; return; } ui.open = id; ui.isNew = false; ui.work = normalizeTestimonial(clone(t)); ui.dirty = false; }
  function startNew() {
    const w = normalizeTestimonial({id: newId(), project: '', client: '', text: '', rating: 0, status: 'draft', source: 'Upwork'});
    w.rating = null; ui.work = w; ui.open = w.id; ui.isNew = true; ui.dirty = false;
  }
  const starPick = n => [1, 2, 3, 4, 5].map(i => `<button type="button" class="tmx-star ${i <= n ? 'on' : ''}" data-star="${i}" aria-label="${i} star${i > 1 ? 's' : ''}" aria-pressed="${i === n}">★</button>`).join('');

  function footMine(w) {
    const s = ui.isNew ? 'draft' : w.status;
    const pubBtn = s === 'published'
      ? '<button type="button" class="pf-btn ghost" data-do="unpublish" title="Hide this review from the website (it is kept)">Unapprove</button><button type="button" class="pf-btn pf-green" data-do="save">Save changes</button>'
      : s === 'unpublished'
        ? '<button type="button" class="pf-btn ghost" data-do="save">Save (stays hidden)</button><button type="button" class="pf-btn pf-green" data-do="publish">Approve &amp; Publish</button>'
        : '<button type="button" class="pf-btn ghost" data-do="draft">Save as draft</button><button type="button" class="pf-btn pf-green" data-do="publish">Approve &amp; Publish</button>';
    const label = s === 'published' ? '● Published (draft site)' : s === 'unpublished' ? '◌ Unpublished — hidden' : '○ Draft — hidden';
    return `<div class="pf-foot"><span class="pf-status">${label}</span>${ui.isNew ? '' : '<button type="button" class="pf-btn danger" data-do="delete">Delete</button>'}<span class="pf-spacer"></span>${pubBtn}</div>`;
  }

  function drawEditorMine(e) {
    const w = ui.work;
    if (!w) { e.innerHTML = '<div class="empty-admin">Select a review from the list, or click <b>+ Add review</b>.</div>'; return; }
    e.innerHTML = `<div class="pf-head"><div><h2>${ui.isNew ? 'Add a new review' : 'Edit review'}</h2><p>Title, client name, review and star rating are required to publish.</p></div><button type="button" class="pf-x" id="rv-close" aria-label="Close editor">✕</button></div>
      <div class="pf-msg" id="rv-msg" role="status"></div>
      ${w.isSample ? '<div class="rv-sample"><b>Sample record.</b> This card is flagged as a fictional sample, so it never appears on your public website. After you replace the text with a genuine client review, press <b>Approve &amp; Publish</b> and confirm that it is genuine.</div>' : ''}
      <div class="pf-field"><label for="rv-project">Project / service title <i>*</i></label><input id="rv-project" maxlength="${LIM.project}" placeholder="e.g. YouTube Channel Growth" value="${esc(w.project)}"><div class="pf-count"><span id="c-project"></span> characters left</div></div>
      <div class="pf-cols"><div class="pf-col">
        <div class="pf-field"><label for="rv-client">Client name <i>*</i></label><input id="rv-client" maxlength="${LIM.client}" value="${esc(w.client)}"><div class="pf-count"><span id="c-client"></span> characters left</div></div>
        <div class="pf-field"><label for="rv-text">Full review <i>*</i></label><textarea id="rv-text" rows="7" maxlength="${LIM.text}" placeholder="Paste the client’s review exactly as they wrote it.">${esc(w.text)}</textarea><div class="pf-count"><span id="c-text"></span> characters left</div></div>
        <div class="pf-field"><label>Star rating <i>*</i></label><div class="tmx-stars" id="rv-stars" data-rating="${w.rating || ''}">${starPick(w.rating || 0)}</div><div class="pf-tip">Choose 1 to 5. A published review without a rating is shown but not counted.</div></div>
        <div class="rv-two"><div class="pf-field"><label for="rv-source">Source <span>(optional)</span></label><input id="rv-source" list="rv-source-list" maxlength="${LIM.source}" placeholder="e.g. Upwork" value="${esc(w.source)}"><datalist id="rv-source-list">${SOURCES.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div><div class="pf-field"><label for="rv-date">Review date <span>(optional)</span></label><input id="rv-date" maxlength="${LIM.date}" placeholder="e.g. Oct 2026" value="${esc(w.date)}"></div></div>
        <div class="pf-field"><label for="rv-avatar">Client image <span>(optional)</span></label><input id="rv-avatar" placeholder="Image URL, or use Upload" value="${esc(w.avatarUrl)}"><div class="img-up" id="rv-avatar-tools"><img alt="" ${safeUrl(w.avatarUrl) ? `src="${esc(safeUrl(w.avatarUrl))}"` : 'hidden'}><button type="button" class="pf-btn ghost sm" id="rv-avatar-up">Upload image</button><button type="button" class="pf-btn danger sm" id="rv-avatar-rm">Remove</button></div></div>
        <label class="pf-check"><input type="checkbox" id="rv-enabled" ${w.enabled !== false ? 'checked' : ''}> Enabled — untick to hide it without deleting</label>
      </div><div class="pf-col"><div class="tmx-pv-label">Moving card on your website</div><div class="tm-preview-theme rv-pv"><div class="tm-wrap" style="--tm-w:300px;--tm-h:214px" id="rv-pv-card"></div></div><div class="tmx-pv-label">When a visitor clicks it</div><div class="tm-preview-theme rv-pv"><div class="tm-pv-panel" id="rv-pv-full"></div></div></div></div>
      ${footMine(w)}`;
    replay(e); bindEditorMine(e); drawPreview(); counts();
  }
  function counts() {
    const w = ui.work; if (!w) return;
    const set = (id, left) => { const el = $(id); if (el) { el.textContent = left; el.parentElement.classList.toggle('over', left < 0); } };
    set('#c-project', LIM.project - w.project.length); set('#c-client', LIM.client - w.client.length); set('#c-text', LIM.text - w.text.length);
  }
  function drawPreview() {
    const w = ui.work; if (!w) return;
    const card = $('#rv-pv-card'), full = $('#rv-pv-full');
    if (card) card.innerHTML = cardHtml({...w, isSample: false});
    if (full) full.innerHTML = modalBodyHtml(w).replace(' id="tm-modal-title"', '');
  }

  function bindEditorMine(e) {
    const w = ui.work, touch = () => { ui.dirty = true; };
    const bind = (id, key, lim) => { const el = $(id, e); el.oninput = () => { w[key] = el.value; touch(); counts(); drawPreview(); if (key === 'project') { const nr = $('.pf-newrow b'); if (nr) nr.textContent = w.project || 'New review'; } }; };
    bind('#rv-project', 'project'); bind('#rv-client', 'client'); bind('#rv-text', 'text'); bind('#rv-source', 'source'); bind('#rv-date', 'date');
    $('#rv-enabled', e).onchange = ev => { w.enabled = ev.target.checked; touch(); };
    const av = $('#rv-avatar', e), tools = $('#rv-avatar-tools', e), img = tools.querySelector('img');
    const setAv = v => { av.value = v; w.avatarUrl = v.trim(); const u = safeUrl(w.avatarUrl); img.hidden = !u; if (u) img.src = u; touch(); drawPreview(); };
    av.oninput = () => setAv(av.value);
    $('#rv-avatar-rm', e).onclick = () => setAv('');
    $('#rv-avatar-up', e).onclick = () => {
      const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/png,image/jpeg,image/webp';
      f.onchange = async () => {
        const file = f.files[0]; if (!file) return;
        if (file.size > 8 * 1024 * 1024) return showMsg('Please choose an image under 8 MB.');
        const b = $('#rv-avatar-up', e); b.disabled = true; b.textContent = 'Uploading…';
        try { setAv(await uploadMedia(file, 'testimonials')); showMsg(''); } catch (err) { showMsg(err.message || 'Upload failed.'); }
        b.disabled = false; b.textContent = 'Upload image';
      };
      f.click();
    };
    $('#rv-stars', e).onclick = ev => { const b = ev.target.closest('[data-star]'); if (!b) return; const n = Number(b.dataset.star); w.rating = n; touch(); ev.currentTarget.dataset.rating = n; ev.currentTarget.querySelectorAll('[data-star]').forEach(x => { x.classList.toggle('on', Number(x.dataset.star) <= n); x.setAttribute('aria-pressed', String(Number(x.dataset.star) === n)); }); drawPreview(); };
    $('#rv-close', e).onclick = () => closeEditor();
    e.querySelectorAll('[data-do]').forEach(b => b.onclick = () => act(b.dataset.do));
  }

  async function closeEditor() {
    if (ui.dirty && !await confirmModal({title: 'Discard unsaved edits?', text: 'You have changes in this review that have not been saved.', confirmLabel: 'Discard'})) return;
    ui.dirty = false; ui.isNew = false; ui.open = null; ui.work = null; drawRows(); drawEditor();
  }

  function validate(d, forPublish) {
    if (!d.project && !d.client && !d.text) return 'Enter at least a title, a client name or the review text.';
    if (d.text.length > LIM.text) return `The review is over ${LIM.text} characters. Please shorten it.`;
    if (forPublish) {
      if (!d.project) return 'Add a Project / service title before publishing.';
      if (!d.client) return 'Add the client name before publishing.';
      if (!d.text) return 'Add the review text before publishing.';
      if (!d.rating) return 'Choose a star rating from 1 to 5 before publishing.';
    }
    return '';
  }

  async function act(what) {
    const w = ui.work; if (!w || ui.busy) return;
    if (what === 'delete') return removeRecord();
    const d = {...w, project: w.project.trim(), client: w.client.trim(), text: w.text.trim(), source: w.source.trim(), date: w.date.trim(), avatarUrl: (w.avatarUrl || '').trim()};
    d.status = what === 'publish' ? 'published' : what === 'unpublish' ? 'unpublished' : what === 'draft' ? 'draft' : (ui.isNew ? 'draft' : w.status);
    const err = validate(d, d.status === 'published'); if (err) return showMsg(err);
    if (d.status === 'published' && d.isSample) {
      if (isSampleText(d.text, SAMPLE_TEXTS)) return showMsg('This is still the built-in sample text. Replace it with the genuine client review first.');
      const ok = await askModal({title: 'Publish as a genuine client review?', text: 'This record was a fictional sample. Publishing it removes the sample flag and shows it on your website as a real client review. Continue only if the text is a genuine review from your client.', confirmLabel: 'Yes, it is genuine'});
      if (!ok) return;
      d.isSample = false;
    }
    ui.busy = true; e_buttons(true);
    const all = list(), idx = all.findIndex(x => x.id === d.id), before = idx >= 0 ? all[idx] : null;
    if (idx >= 0) all[idx] = d; else all.unshift(d);
    try {
      await persist();
      ui.busy = false; ui.dirty = false; ui.isNew = false; ui.open = d.id; ui.work = normalizeTestimonial(clone(d));
      drawStats(); drawRows(); drawEditor();
      let liveDone = false;
      if (what === 'publish' || what === 'unpublish') { try { await ctx.publishLive(); liveDone = true; } catch (er) { /* the top bar shows the error; the draft is still saved */ } }
      const msgText = liveDone && d.status === 'published' ? 'Approved and published — it is live on your website now.' : liveDone && d.status === 'unpublished' ? 'Unpublished — it is hidden from your website now (the review is kept).' : d.status === 'published' ? 'Approved and published in your draft website. It goes live for visitors when you press Publish.' : d.status === 'unpublished' ? 'Unapproved. It is hidden from the website once you press Publish (the review is kept).' : 'Saved. It stays hidden from visitors.';
      showMsg(msgText, true, d.status !== 'draft' && !liveDone);
    } catch (er) {
      if (before) all[idx] = before; else all.shift();
      ui.busy = false; e_buttons(false); showMsg('Could not save: ' + er.message);
    }
  }
  const e_buttons = off => $('#rv-editor')?.querySelectorAll('button').forEach(b => b.disabled = off);

  async function removeRecord() {
    const w = ui.work; if (!w) return;
    if (ui.isNew) { ui.work = null; ui.isNew = false; ui.open = undefined; ui.dirty = false; return draw(); }
    const ok = await confirmModal({title: 'Delete this review?', text: `“${w.project || 'Untitled'}” by ${w.client || 'unknown'} will be removed from your draft. You can still restore an earlier version from Publish & History.`});
    if (!ok) return;
    const all = list(), i = all.findIndex(x => x.id === w.id); if (i >= 0) all.splice(i, 1);
    ui.open = undefined; ui.work = null; ui.dirty = false;
    try { await persist(); notice('Review deleted from your draft.'); } catch (er) { notice(er.message, true); }
    draw(); drawStats();
  }

  async function selectRecord(id) {
    if (!ui.isNew && ui.open === id) return;
    if (ui.dirty && !await confirmModal({title: 'Discard unsaved edits?', text: 'You have changes in this review that have not been saved.', confirmLabel: 'Discard'})) return;
    ui.isNew = false; openRecord(id); drawRows(); drawEditor();
  }
  async function moveRec(from, to) {
    const a = list(); if (to < 0 || to >= a.length || from === to) return;
    a.splice(to, 0, a.splice(from, 1)[0]);
    try { await persist(); notice('Order saved to draft. Click Publish to make it live.'); } catch (er) { notice(er.message, true); }
    drawRows();
  }

  /* ---------- bulk actions ---------- */
  async function bulkPublish() {
    const {publish: todo, skipped} = planBulkPublish(list(), SAMPLE_TEXTS);
    const why = {}; skipped.forEach(s => (why[s.why] ||= []).push(s.t.client || s.t.project || 'untitled'));
    const skipText = Object.entries(why).map(([k, v]) => `${v.length} skipped — ${k}`).join('; ');
    if (!todo.length) { await askModal({title: 'Nothing to publish', text: skipText ? `No review is ready. ${skipText}. Edit them first, then try again.` : 'Every complete review is already published.', confirmLabel: 'OK'}); return; }
    const ok = await askModal({title: `Publish ${todo.length} review${todo.length === 1 ? '' : 's'}?`, text: `These ${todo.length} reviews will be set to Published in your draft and marked as genuine client reviews (the sample flag is removed). ${skipText ? 'Not included: ' + skipText + '. ' : ''}Continue only if they are real reviews from your clients, for example copied from Upwork.`, confirmLabel: `Publish ${todo.length}`});
    if (!ok) return;
    todo.forEach(t => { t.status = 'published'; t.isSample = false; });
    try { await persist(); notice(`${todo.length} review${todo.length === 1 ? '' : 's'} published in your draft. Press Publish (top right) to put them live.`); } catch (er) { notice(er.message, true); }
    if (ui.work && !ui.isNew) { const t = find(ui.work.id); if (t) ui.work = normalizeTestimonial(clone(t)); }
    drawStats(); drawRows(); drawEditor();
  }
  async function bulkUnpublish() {
    const live = list().filter(t => t.status === 'published'); if (!live.length) return notice('No published reviews to unpublish.', true);
    if (!await askModal({title: `Unpublish ${live.length} reviews?`, text: 'They stay in your list but are hidden from the website after you press Publish. You can publish them again at any time.', confirmLabel: 'Unpublish all'})) return;
    live.forEach(t => { t.status = 'unpublished'; });
    try { await persist(); notice('All reviews unpublished in your draft.'); } catch (er) { notice(er.message, true); }
    if (ui.work && !ui.isNew) { const t = find(ui.work.id); if (t) ui.work = normalizeTestimonial(clone(t)); }
    drawStats(); drawRows(); drawEditor();
  }

  /* ------------------------------------------------------------------ visitor reviews */
  async function loadRemote(force) {
    if (ui.remote.loading || (ui.remote.loaded && !force)) return;
    ui.remote.loading = true; ui.remote.error = '';
    try { ui.remote.rows = await listRows('reviews'); ui.remote.loaded = true; }
    catch (er) { ui.remote.error = 'Could not load visitor reviews: ' + er.message; }
    ui.remote.loading = false;
    if (ui.vOpen === undefined) ui.vOpen = visibleRemote()[0]?.id ?? null;
    if (ui.vOpen) { const r = ui.remote.rows.find(x => x.id === ui.vOpen); ui.vWork = r ? {...r} : null; }
    const head = $('.rv-list .pf-list-head')?.parentElement; if (head) refreshHead();
    drawRows(); if (ui.tab === 'visitors') drawEditor();
  }
  function selectRemote(id) { ui.vOpen = id; const r = ui.remote.rows.find(x => x.id === id); ui.vWork = r ? {...r} : null; ui.vDirty = false; drawRows(); drawEditor(); }

  function drawEditorRemote(e) {
    const w = ui.vWork;
    if (!w) { e.innerHTML = ui.remote.error ? '' : '<div class="empty-admin">Select a visitor review from the list.</div>'; return; }
    const when = (() => { try { return new Date(w.created_at).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'}); } catch { return ''; } })();
    e.innerHTML = `<div class="pf-head"><div><h2>Visitor review</h2><p>Sent through the website form${when ? ' on ' + esc(when) : ''}. Approved reviews appear on the website straight away and count in the rating.</p></div><button type="button" class="pf-x" id="rv-close" aria-label="Close editor">✕</button></div>
      <div class="pf-msg" id="rv-msg" role="status"></div>
      <div class="pf-field"><label for="rv-v-project">Project / service <span>(optional)</span></label><input id="rv-v-project" maxlength="120" value="${esc(w.project || '')}"></div>
      <div class="pf-cols"><div class="pf-col">
        <div class="pf-field"><label for="rv-v-client">Client name <i>*</i></label><input id="rv-v-client" maxlength="${LIM.client}" value="${esc(w.client)}"></div>
        <div class="pf-field"><label for="rv-v-text">Review <i>*</i></label><textarea id="rv-v-text" rows="7" maxlength="${LIM.text}">${esc(w.text)}</textarea></div>
        <div class="pf-field"><label>Star rating <i>*</i></label><div class="tmx-stars" id="rv-v-stars" data-rating="${Number(w.rating) || ''}">${starPick(Number(w.rating) || 0)}</div></div>
      </div><div class="pf-col"><div class="pf-field" style="margin-top:0"><label for="rv-v-note">Private note <span>(only you can see this)</span></label><textarea id="rv-v-note" rows="5" placeholder="e.g. Checked with the client by email.">${esc(w.admin_note || '')}</textarea></div><div class="rv-vstatus">Status: <span class="rv-badge v-${esc(w.status)}">${esc(V_LABEL[w.status] || w.status)}</span></div></div></div>
      <div class="pf-foot"><span class="pf-status">${w.status === 'approved' ? '● Live on website' : w.status === 'rejected' ? '✕ Rejected — hidden' : '○ Waiting for your decision'}</span><button type="button" class="pf-btn danger" data-vdo="delete">Delete</button><span class="pf-spacer"></span>${w.status !== 'rejected' ? '<button type="button" class="pf-btn ghost" data-vdo="rejected">Reject</button>' : ''}${w.status === 'approved' ? '<button type="button" class="pf-btn ghost" data-vdo="pending">Unapprove</button>' : '<button type="button" class="pf-btn pf-green" data-vdo="approved">Approve</button>'}<button type="button" class="pf-btn ghost" data-vdo="save">Save changes</button></div>`;
    replay(e);
    const touch = () => { ui.vDirty = true; };
    [['#rv-v-project', 'project'], ['#rv-v-client', 'client'], ['#rv-v-text', 'text'], ['#rv-v-note', 'admin_note']].forEach(([id, k]) => { $(id, e).oninput = ev => { w[k] = ev.target.value; touch(); }; });
    $('#rv-v-stars', e).onclick = ev => { const b = ev.target.closest('[data-star]'); if (!b) return; const n = Number(b.dataset.star); w.rating = n; touch(); ev.currentTarget.querySelectorAll('[data-star]').forEach(x => { x.classList.toggle('on', Number(x.dataset.star) <= n); x.setAttribute('aria-pressed', String(Number(x.dataset.star) === n)); }); };
    $('#rv-close', e).onclick = () => { ui.vOpen = null; ui.vWork = null; drawRows(); drawEditor(); };
    e.querySelectorAll('[data-vdo]').forEach(b => b.onclick = () => actRemote(b.dataset.vdo));
  }
  async function actRemote(what) {
    const w = ui.vWork; if (!w || ui.busy) return;
    if (what === 'delete') {
      if (!await confirmModal({title: 'Delete this visitor review permanently?', text: `${w.client || 'This review'} will be removed. This cannot be undone.`})) return;
      try { await deleteRow('reviews', w.id); ui.remote.rows = ui.remote.rows.filter(r => r.id !== w.id); ui.vOpen = visibleRemote()[0]?.id ?? null; const n = ui.remote.rows.find(r => r.id === ui.vOpen); ui.vWork = n ? {...n} : null; refreshHead(); drawRows(); drawEditor(); notice('Visitor review deleted.'); } catch (er) { showMsg(er.message); }
      return;
    }
    const patch = {client: String(w.client || '').trim(), project: String(w.project || '').trim() || null, text: String(w.text || '').trim(), rating: Number(w.rating) || 0, admin_note: String(w.admin_note || '')};
    if (!patch.client || !patch.text) return showMsg('Client name and review text cannot be empty.');
    if (!(patch.rating >= 1 && patch.rating <= 5)) return showMsg('Choose a star rating from 1 to 5.');
    if (what !== 'save') patch.status = what;
    ui.busy = true;
    try {
      await updateRow('reviews', w.id, patch);
      const row = ui.remote.rows.find(r => r.id === w.id); Object.assign(row, patch); ui.vWork = {...row}; ui.vDirty = false;
      ui.busy = false; refreshHead(); drawRows(); drawEditor();
      showMsg(what === 'approved' ? 'Approved. It is now live on the website and counted in the rating.' : what === 'pending' ? 'Unapproved. It was removed from the website and is pending again.' : what === 'rejected' ? 'Rejected. It will not be shown.' : 'Changes saved.', true);
    } catch (er) { ui.busy = false; showMsg('Could not save: ' + er.message); }
  }

  /* ------------------------------------------------------------------ drawing */
  function refreshHead() { const box = $('#rv-head'); if (box) { box.innerHTML = listHead(); bindHead(); } }
  function drawRows() {
    const box = $('#rv-rows'); if (!box) return;
    box.innerHTML = ui.tab === 'mine' ? rowsMine() : rowsRemote();
    box.querySelectorAll('.pf-row[data-id]').forEach(row => {
      const go = () => ui.tab === 'mine' ? selectRecord(row.dataset.id) : selectRemote(row.dataset.id);
      row.addEventListener('click', e => { if (e.target.closest('[data-up],[data-down]')) return; go(); });
      row.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); go(); } });
    });
    if (ui.tab === 'mine') {
      box.querySelectorAll('[data-up]').forEach(b => b.onclick = e => { e.stopPropagation(); const i = Number(b.dataset.up); moveRec(i, i - 1); });
      box.querySelectorAll('[data-down]').forEach(b => b.onclick = e => { e.stopPropagation(); const i = Number(b.dataset.down); moveRec(i, i + 1); });
      if (ui.filter === 'all' && !ui.q.trim()) sortable(box, '.pf-row[draggable]', moveRec);
    }
  }
  function drawEditor() {
    const e = $('#rv-editor'); if (!e) return;
    if (ui.tab === 'visitors') drawEditorRemote(e); else drawEditorMine(e);
  }
  function bindHead() {
    const root = $('#rv-head');
    root.querySelector('#rv-add')?.addEventListener('click', async () => { if (ui.dirty && !await confirmModal({title: 'Discard unsaved edits?', text: 'You have changes in this review that have not been saved.', confirmLabel: 'Discard'})) return; startNew(); drawRows(); drawEditor(); $('#rv-project')?.focus(); });
    root.querySelector('#rv-refresh')?.addEventListener('click', () => loadRemote(true));
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = async () => {
      const t = b.dataset.tab; if (t === ui.tab) return;
      if (ui.tab === 'mine' && ui.dirty && !await confirmModal({title: 'Discard unsaved edits?', text: 'You have changes in this review that have not been saved.', confirmLabel: 'Discard'})) return;
      ui.tab = t; ui.q = ''; ui.dirty = false; ui.isNew = false;
      if (t === 'mine') { ui.open = undefined; autoOpen(); } else { loadRemote(); if (ui.vOpen === undefined) ui.vOpen = visibleRemote()[0]?.id ?? null; const r = ui.remote.rows.find(x => x.id === ui.vOpen); ui.vWork = r ? {...r} : null; }
      refreshHead(); drawRows(); drawEditor();
    });
    root.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { if (ui.tab === 'mine') ui.filter = b.dataset.filter; else ui.vFilter = b.dataset.filter; root.querySelectorAll('[data-filter]').forEach(x => x.classList.toggle('on', x === b)); drawRows(); });
    const sr = root.querySelector('#rv-search'); sr.oninput = () => { ui.q = sr.value; drawRows(); };
    root.querySelector('#rv-bulk-pub')?.addEventListener('click', bulkPublish);
    root.querySelector('#rv-bulk-unpub')?.addEventListener('click', bulkUnpublish);
  }
  function autoOpen() { if (ui.open === undefined) { const first = list()[0]; if (first) openRecord(first.id); else { ui.open = null; ui.work = null; } } }
  function draw() {
    autoOpen();
    const lay = $('#rv-layout'); if (!lay) return;
    lay.innerHTML = `<aside class="pf-list-card rv-list"><div id="rv-head"></div><div class="pf-rows" id="rv-rows"></div><p class="pf-tip">Click a review to edit it. Drag a row (or use ▲ ▼) to change the order of the moving cards.</p></aside><section class="pf-editor rv-editor" id="rv-editor"></section>`;
    refreshHead(); drawRows(); drawEditor();
  }

  /* ------------------------------------------------------------------ section settings */
  const msg = (el, text, ok) => { if (!el) return; el.className = 'tmx-msg ' + (ok ? 'ok' : 'err'); el.textContent = text; };
  function settingsHtml() {
    const s = getSite(), c = s.copy, ts = s.testimonialSettings || (s.testimonialSettings = {});
    return `<form class="panel-card" id="tmx-settings"><h2>Section settings</h2><div class="form-grid">
      <div class="field"><label>Small label above heading</label><input data-p="copy.testimonialEyebrow" value="${esc(c.testimonialEyebrow)}"></div>
      <div class="field"><label>Section heading</label><input data-p="copy.testimonialTitle" value="${esc(c.testimonialTitle)}"></div>
      <div class="field"><label>Animation speed (pixels per second)</label><div class="tmx-range"><input type="range" min="10" max="100" step="2" data-p="testimonialSettings.speed" value="${Number(ts.speed) || 38}"><output>${Number(ts.speed) || 38}</output></div><small>Lower = slower. 30–45 is a calm pace.</small></div>
      <div class="field"><div class="check-row"><input type="checkbox" data-p="testimonialSettings.showDistribution" ${ts.showDistribution !== false ? 'checked' : ''}><label>Show 5-to-1 star distribution inside “View All Reviews”</label></div></div>
      <div class="field"><label>“View All Reviews” button text</label><input data-p="testimonialSettings.viewAllLabel" value="${esc(ts.viewAllLabel ?? 'View All Reviews')}"></div>
      <div class="field"><label>“Show Less” button text</label><input data-p="testimonialSettings.showLessLabel" value="${esc(ts.showLessLabel ?? 'Show Less')}"></div>
      <div class="field"><label>Text when there are no ratings</label><input data-p="testimonialSettings.noRatingsLabel" value="${esc(ts.noRatingsLabel ?? 'No Ratings Yet')}"></div>
      <div class="field"><label>Text size of the review elements</label><button type="button" class="btn secondary" data-panel-jump="typography">Open Typography settings →</button></div></div>
      <div class="save-row"><button class="btn" type="submit">Save Draft</button><button type="button" class="btn secondary" id="tmx-publish">Publish website…</button><a class="btn secondary" href="index.html?preview=draft#home-testimonials" target="_blank" rel="noopener">Preview on website ↗</a><span class="save-hint">Saving keeps changes private. Nothing is public until you click Publish.</span></div><div class="tmx-msg" id="tmx-settings-msg"></div></form>`;
  }

  function render() {
    ui.open = undefined; ui.isNew = false; ui.work = null; ui.dirty = false; ui.q = '';
    panel().innerHTML = `${heading('Reviews & Client Feedback', 'Add, edit, approve, unapprove, reorder and publish client reviews. Click a review on the left to edit it on the right. The moving cards, the pop-up, View All Reviews and the overall rating update automatically.', true)}
      <div id="rv-stats"></div>
      <div id="rv-layout" class="pf-layout"></div>
      ${settingsHtml()}`;
    drawStats(); draw();
    loadRemote();   /* load once in the background so the "From visitors" badge is right */
    const root = panel();
    root.querySelectorAll('.tmx-range input[type=range]').forEach(r => r.oninput = () => r.nextElementSibling.textContent = r.value);
    root.querySelector('#tmx-settings').onsubmit = async e => {
      e.preventDefault(); if (ui.busy) return; const s = getSite(); const m = root.querySelector('#tmx-settings-msg');
      e.currentTarget.querySelectorAll('[data-p]').forEach(el => { const keys = el.dataset.p.split('.'); const last = keys.pop(); const o = keys.reduce((a, k) => a[k] ??= {}, s); o[last] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value; });
      ui.busy = true; try { await persist(); msg(m, 'Saved to draft. Click Publish to make it live.', true); } catch (er) { msg(m, 'Could not save: ' + er.message, false); } ui.busy = false;
    };
    root.querySelector('#tmx-publish').onclick = () => publish();
    const sv = root.querySelector('#save-site'); if (sv) sv.onclick = () => root.querySelector('#tmx-settings').requestSubmit();
  }
  return {render, stats: () => computeRatingStats(list().filter(isPublicTestimonial)), counts: () => { const a = list(); return {total: a.length, published: a.filter(t => t.status === 'published').length, draft: a.filter(t => t.status === 'draft').length, samples: a.filter(t => t.isSample).length}; }};
}
