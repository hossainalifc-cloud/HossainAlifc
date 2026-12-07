/* Admin → Certifications & Experience (v3.0).
   Same "list on the left, animated editor on the right" layout as Portfolio and Reviews.
   Three lists live inside the site content (site.credentials.certifications / employment / other),
   so they use the normal private draft -> Publish workflow and version history. */
import {cardHtml, modalBodyHtml, credCfg, safeHref, CRED_KEYS, CRED_DEFAULT_LABELS, CRED_DEFAULTS} from './credentials-ui.js?v=20261215';
import {sortable, replay, initials, clone, tint} from './admin-ui.js?v=20261215';

const NAMES = {certifications: 'Certifications', employment: 'Employment History', other: 'Other Professional Experience'};
const SHORT = {certifications: 'Certifications', employment: 'Employment', other: 'Other'};
const SINGLE = {certifications: 'certificate', employment: 'job', other: 'experience'};
const LIM = {title: 200, provider: 120, issued: 40, expires: 40, credentialId: 80, verifiedBy: 60, link: 500, company: 120, period: 60, description: 3000};

/* [key, label, hint, kind] — kind: text | url | area */
const FIELDS = {
  certifications: [
    ['title', 'Certificate name', 'e.g. YouTube SEO', 'text', true],
    ['provider', 'Provider / issuer', 'e.g. Google, YouTube', 'text'],
    ['issued', 'Issued', 'e.g. March 2026', 'text'],
    ['expires', 'Expiry date (optional)', 'e.g. April 2027', 'text'],
    ['credentialId', 'Certification ID (optional)', 'Shown in the pop-up', 'text'],
    ['verifiedBy', 'Verification note (optional)', 'e.g. Verified by Upwork', 'text'],
    ['link', 'Certificate link (optional)', 'https://… — the certificate name on the website opens this page', 'url'],
    ['description', 'Description', 'Shown in full when a visitor clicks the card', 'area']
  ],
  employment: [
    ['title', 'Job title', 'e.g. Marketing Manager', 'text', true],
    ['company', 'Company', 'e.g. Hotel Royal International Ltd.', 'text'],
    ['period', 'Employment period', 'e.g. January 2023 – January 2025', 'text'],
    ['description', 'Responsibilities & achievements', 'Shown in full when a visitor clicks the card', 'area']
  ],
  other: [
    ['title', 'Heading / roles', 'e.g. Graphics Designer | Digital Marketing Specialist', 'text', true],
    ['company', 'Company or place (optional)', '', 'text'],
    ['period', 'Period (optional)', '', 'text'],
    ['description', 'Professional experience', 'Shown in full when a visitor clicks the card', 'area']
  ]
};
const BLANK = {
  certifications: () => ({title: '', provider: '', issued: '', expires: '', credentialId: '', verifiedBy: '', link: '', description: '', enabled: true}),
  employment: () => ({title: '', company: '', period: '', description: '', enabled: true}),
  other: () => ({title: '', company: '', period: '', description: '', enabled: true})
};

export function createCredentialsEditor(ctx) {
  const {getSite, panel, esc, heading, notice, persist, confirmModal, publish} = ctx;
  const ui = {tab: 'certifications', open: {}, isNew: false, work: null, dirty: false, busy: false};
  const $ = (s, r) => (r || panel()).querySelector(s);

  const cred = () => {
    const s = getSite(); const c = s.credentials = s.credentials || {};
    CRED_KEYS.forEach(k => { if (!Array.isArray(c[k])) c[k] = []; c[k].forEach((x, i) => { if (!x.id) x.id = k.slice(0, 4) + '-' + Date.now().toString(36) + i; }); });
    return c;
  };
  const list = (k = ui.tab) => cred()[k];
  const newId = k => (k === 'certifications' ? 'cert-' : k === 'employment' ? 'job-' : 'other-') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const confirmDiscard = () => confirmModal({title: 'Discard unsaved edits?', text: 'You have changes in this item that have not been saved.', confirmLabel: 'Discard'});

  /* ---------------------------------------------------------------- summary */
  function summaryHtml() {
    const c = cred(), on = k => c[k].filter(x => x.enabled !== false).length;
    return `<div class="panel-card cre-sum"><div class="cre-sum-title"><h2>What visitors will see</h2><p class="panel-desc">Three options in one row on the homepage. Click one and its cards move automatically, just like the reviews. A certificate name with a link opens that certificate.</p></div>
      <div class="tmx-counts">${CRED_KEYS.map(k => `<div><b>${on(k)}<small>/${c[k].length}</small></b><span>${esc(NAMES[k])}</span></div>`).join('')}</div></div>`;
  }
  const drawSummary = () => { const el = $('#cre-sum'); if (el) el.innerHTML = summaryHtml(); };

  /* ---------------------------------------------------------------- list */
  function subline(k, x) {
    const bits = k === 'certifications' ? [x.provider, x.issued] : [x.company, x.period];
    return [...bits.filter(Boolean), x.enabled === false ? 'hidden' : ''].filter(Boolean).join(' · ') || 'No details yet';
  }
  function rows() {
    const k = ui.tab, all = list();
    const newRow = ui.isNew && ui.work ? `<div class="pf-row active pf-newrow"><span class="pf-num">＋</span><span class="pf-rtitle"><b>${esc(ui.work.title || 'New ' + SINGLE[k])}</b><small>Not saved yet</small></span></div>` : '';
    const body = all.map((x, i) => `<div class="pf-row rv-row ${!ui.isNew && ui.open[k] === x.id ? 'active' : ''} ${x.enabled === false ? 'is-off' : ''}" draggable="true" data-i="${i}" data-id="${esc(x.id)}" tabindex="0" role="button" aria-label="Edit ${esc(x.title || 'item')}">
      <span class="pf-grip" title="Drag to reorder">⠿</span><span class="pf-num">${i + 1}</span><span class="pf-thumb rv-thumb rv-ini" style="background:${tint(x.title)}">${esc(initials(x.title))}</span>
      <span class="pf-rtitle"><b>${esc(x.title || 'Untitled')}</b><small>${esc(subline(k, x))}</small></span>
      <span class="pf-arrows"><button type="button" data-up="${i}" title="Move up" aria-label="Move up">▲</button><button type="button" data-down="${i}" title="Move down" aria-label="Move down">▼</button></span></div>`).join('');
    return newRow + (body || (newRow ? '' : `<div class="empty-admin">Nothing here yet. Click <b>+ Add</b>.</div>`));
  }
  function listHead() {
    const k = ui.tab;
    return `<div class="pf-list-head"><strong>${esc(NAMES[k])} (${list().length})</strong><button type="button" class="pf-btn pf-green sm" id="cre-add">+ Add</button></div>
      <div class="rv-tabs cre-tabs" role="tablist">${CRED_KEYS.map(t => `<button type="button" role="tab" class="rv-tab ${t === k ? 'on' : ''}" data-tab="${t}">${esc(SHORT[t])} <em class="cre-n">${list(t).length}</em></button>`).join('')}</div>`;
  }

  /* ---------------------------------------------------------------- editor */
  const openItem = id => { const x = list().find(i => i.id === id); if (!x) { ui.open[ui.tab] = null; ui.work = null; return; } ui.open[ui.tab] = id; ui.isNew = false; ui.work = clone(x); ui.dirty = false; };
  function startNew() { const w = {id: newId(ui.tab), ...BLANK[ui.tab]()}; ui.work = w; ui.open[ui.tab] = w.id; ui.isNew = true; ui.dirty = false; }

  function fieldHtml([key, label, hint, kind, req], w) {
    const id = 'cre-f-' + key, v = esc(w[key] || ''), lim = LIM[key] || 200;
    const input = kind === 'area'
      ? `<textarea id="${id}" data-f="${key}" rows="9" maxlength="${lim}" placeholder="${esc(hint)}">${v}</textarea>`
      : `<input id="${id}" data-f="${key}" type="${kind === 'url' ? 'url' : 'text'}" maxlength="${lim}" placeholder="${esc(kind === 'url' ? 'https://…' : hint)}" value="${v}">`;
    return `<div class="pf-field"><label for="${id}">${esc(label)}${req ? ' <i>*</i>' : ''}</label>${input}${kind === 'url' && hint ? `<div class="pf-tip">${esc(hint)}</div>` : kind === 'area' ? `<div class="pf-count"><span id="cc-${key}"></span> characters left</div>` : ''}</div>`;
  }
  function footHtml() {
    return `<div class="pf-foot"><span class="pf-status">${ui.isNew ? '○ New — not saved yet' : (ui.work.enabled === false ? '◌ Hidden from the website' : '● Shown on the website once published')}</span>${ui.isNew ? '' : '<button type="button" class="pf-btn danger" data-do="delete">Delete</button>'}<span class="pf-spacer"></span><button type="button" class="pf-btn ghost" data-do="save">${ui.isNew ? 'Add to list' : 'Save changes'}</button><button type="button" class="pf-btn pf-green" data-do="publish">Save &amp; Publish live</button></div>`;
  }
  function drawEditor() {
    const e = $('#cre-editor'); if (!e) return;
    const w = ui.work, k = ui.tab;
    if (!w) { e.innerHTML = `<div class="empty-admin">Select an item from the list, or click <b>+ Add</b>.</div>`; return; }
    const f = FIELDS[k], textual = f.filter(x => x[3] !== 'area'), area = f.filter(x => x[3] === 'area');
    e.innerHTML = `<div class="pf-head"><div><h2>${ui.isNew ? 'Add a ' + SINGLE[k] : 'Edit ' + SINGLE[k]}</h2><p>${k === 'certifications' ? 'Add a link so the certificate name on your website opens the certificate.' : 'Shown as a moving card; the full text opens in a pop-up.'}</p></div><button type="button" class="pf-x" id="cre-close" aria-label="Close editor">✕</button></div>
      <div class="pf-msg" id="cre-msg" role="status"></div>
      <div class="pf-cols"><div class="pf-col">${textual.map(x => fieldHtml(x, w)).join('')}${area.map(x => fieldHtml(x, w)).join('')}
        <label class="pf-check"><input type="checkbox" id="cre-enabled" ${w.enabled !== false ? 'checked' : ''}> Show on the website — untick to hide without deleting</label></div>
      <div class="pf-col"><div class="tmx-pv-label">Moving card on your website</div><div class="tm-preview-theme rv-pv"><div class="cr-pv" id="cre-pv-card"></div></div><div class="tmx-pv-label">When a visitor clicks it</div><div class="tm-preview-theme rv-pv"><div class="cr-pv-panel" id="cre-pv-full"></div></div></div></div>
      ${footHtml()}`;
    replay(e); bindEditor(e); drawPreview(); counts();
  }
  function drawPreview() {
    const w = ui.work; if (!w) return; const cfg = credCfg(getSite());
    const card = $('#cre-pv-card'), full = $('#cre-pv-full');
    if (card) card.innerHTML = w.title || w.description ? cardHtml(ui.tab, {...w, id: 'preview'}, cfg, 0).replace('<article ', '<article inert ') : '<span class="pf-tip">Start typing to see the card.</span>';
    if (full) full.innerHTML = modalBodyHtml(ui.tab, w, cfg).replace(' id="cr-modal-title"', '');
  }
  function counts() {
    const w = ui.work; if (!w) return;
    const el = $('#cc-description'); if (el) { const left = LIM.description - (w.description || '').length; el.textContent = left; el.parentElement.classList.toggle('over', left < 0); }
  }
  function showMsg(text, ok = false, withPublish = false) {
    const m = $('#cre-msg'); if (!m) return;
    m.className = 'pf-msg ' + (text ? (ok ? 'ok' : 'err') : '');
    m.innerHTML = text ? esc(text) + (withPublish ? ' <button type="button" class="pf-btn pf-green sm" id="cre-pubnow">Publish website now</button>' : '') : '';
    $('#cre-pubnow')?.addEventListener('click', () => publish());
    if (text) m.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }
  function bindEditor(e) {
    const w = ui.work;
    e.querySelectorAll('[data-f]').forEach(el => { el.oninput = () => { w[el.dataset.f] = el.value; ui.dirty = true; counts(); drawPreview(); if (el.dataset.f === 'title') { const nr = $('.pf-newrow b'); if (nr) nr.textContent = w.title || 'New ' + SINGLE[ui.tab]; } }; });
    $('#cre-enabled', e).onchange = ev => { w.enabled = ev.target.checked; ui.dirty = true; };
    $('#cre-close', e).onclick = () => closeEditor();
    e.querySelectorAll('[data-do]').forEach(b => b.onclick = () => act(b.dataset.do));
  }
  async function closeEditor() {
    if (ui.dirty && !await confirmDiscard()) return;
    ui.dirty = false; ui.isNew = false; ui.open[ui.tab] = null; ui.work = null; drawRows(); drawEditor();
  }

  /* ---------------------------------------------------------------- actions */
  function validate(d) {
    if (!d.title) return `Add a ${ui.tab === 'certifications' ? 'certificate name' : 'title'} first.`;
    if (d.link && !safeHref(d.link)) return 'The certificate link must start with https:// (or http://).';
    if ((d.description || '').length > LIM.description) return `The description is over ${LIM.description} characters. Please shorten it.`;
    return '';
  }
  async function act(what) {
    const w = ui.work; if (!w || ui.busy) return;
    if (what === 'delete') return removeItem();
    const d = {...w}; Object.keys(d).forEach(k => { if (typeof d[k] === 'string') d[k] = d[k].trim(); });
    const err = validate(d); if (err) return showMsg(err);
    const arr = list(), idx = arr.findIndex(x => x.id === d.id), before = idx >= 0 ? arr[idx] : null;
    if (idx >= 0) arr[idx] = d; else arr.push(d);
    ui.busy = true; $('#cre-editor')?.querySelectorAll('button').forEach(b => b.disabled = true);
    try {
      await persist();
      ui.busy = false; ui.dirty = false; ui.isNew = false; ui.open[ui.tab] = d.id; ui.work = clone(d);
      refreshHead(); drawRows(); drawEditor(); drawSummary();
      if (what === 'publish') { try { await ctx.publishLive(); showMsg('Saved and published — it is live on your website now.', true); } catch (er) { showMsg('Saved to your draft, but publishing failed. Press Publish at the top right.', false); } }
      else showMsg('Saved to your draft website. It goes live for visitors when you press Publish.', true, true);
    } catch (er) {
      if (before) arr[idx] = before; else arr.pop();
      ui.busy = false; $('#cre-editor')?.querySelectorAll('button').forEach(b => b.disabled = false); showMsg('Could not save: ' + er.message);
    }
  }
  async function removeItem() {
    const w = ui.work; if (!w) return;
    if (ui.isNew) { ui.work = null; ui.isNew = false; ui.open[ui.tab] = undefined; ui.dirty = false; return draw(); }
    if (!await confirmModal({title: 'Delete this ' + SINGLE[ui.tab] + '?', text: `“${w.title || 'Untitled'}” will be removed from your draft. You can still restore an earlier version from Publish & History.`})) return;
    const arr = list(), i = arr.findIndex(x => x.id === w.id); if (i >= 0) arr.splice(i, 1);
    ui.open[ui.tab] = undefined; ui.work = null; ui.dirty = false;
    try { await persist(); notice('Deleted from your draft. Press Publish to update the website.'); } catch (er) { notice(er.message, true); }
    draw();
  }
  async function selectItem(id) {
    if (!ui.isNew && ui.open[ui.tab] === id) return;
    if (ui.dirty && !await confirmDiscard()) return;
    ui.isNew = false; openItem(id); drawRows(); drawEditor();
  }
  async function moveItem(from, to) {
    const a = list(); if (to < 0 || to >= a.length || from === to) return;
    if (ui.dirty && !await confirmDiscard()) return;
    ui.dirty = false; a.splice(to, 0, a.splice(from, 1)[0]);
    try { await persist(); notice('Order saved to draft. Click Publish to make it live.'); } catch (er) { notice(er.message, true); }
    if (ui.work && !ui.isNew) openItem(ui.work.id);
    drawRows(); drawEditor();
  }

  /* ---------------------------------------------------------------- drawing */
  function drawRows() {
    const box = $('#cre-rows'); if (!box) return;
    box.innerHTML = rows();
    box.querySelectorAll('.pf-row[data-id]').forEach(row => {
      const go = () => selectItem(row.dataset.id);
      row.addEventListener('click', e => { if (e.target.closest('[data-up],[data-down]')) return; go(); });
      row.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); go(); } });
    });
    box.querySelectorAll('[data-up]').forEach(b => b.onclick = e => { e.stopPropagation(); const i = Number(b.dataset.up); moveItem(i, i - 1); });
    box.querySelectorAll('[data-down]').forEach(b => b.onclick = e => { e.stopPropagation(); const i = Number(b.dataset.down); moveItem(i, i + 1); });
    sortable(box, '.pf-row[draggable]', moveItem);
  }
  function refreshHead() { const h = $('#cre-head'); if (h) { h.innerHTML = listHead(); bindHead(); } }
  function bindHead() {
    const root = $('#cre-head');
    root.querySelector('#cre-add').onclick = async () => { if (ui.dirty && !await confirmDiscard()) return; startNew(); drawRows(); drawEditor(); $('#cre-f-title')?.focus(); };
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = async () => {
      const t = b.dataset.tab; if (t === ui.tab) return;
      if (ui.dirty && !await confirmDiscard()) return;
      ui.tab = t; ui.dirty = false; ui.isNew = false;
      if (ui.open[t] === undefined) ui.open[t] = list(t)[0]?.id ?? null;
      if (ui.open[t]) openItem(ui.open[t]); else ui.work = null;
      refreshHead(); drawRows(); drawEditor();
    });
  }
  function draw() {
    if (ui.open[ui.tab] === undefined) ui.open[ui.tab] = list()[0]?.id ?? null;
    if (!ui.isNew) { if (ui.open[ui.tab]) openItem(ui.open[ui.tab]); else ui.work = null; }
    const lay = $('#cre-layout'); if (!lay) return;
    lay.innerHTML = `<aside class="pf-list-card rv-list"><div id="cre-head"></div><div class="pf-rows" id="cre-rows"></div><p class="pf-tip">Click an item to edit it. Drag a row (or use ▲ ▼) to change the order of the moving cards.</p></aside><section class="pf-editor rv-editor" id="cre-editor"></section>`;
    refreshHead(); drawRows(); drawEditor();
  }

  /* ---------------------------------------------------------------- section settings */
  const flash = (el, text, ok) => { if (!el) return; el.className = 'tmx-msg ' + (ok ? 'ok' : 'err'); el.textContent = text; };
  function settingsHtml() {
    const c = cred(), cfg = credCfg(getSite()), t = cfg.tabLabels;
    const inp = (label, p, v, hint = '') => `<div class="field"><label>${esc(label)}</label><input data-p="${p}" value="${esc(v ?? '')}">${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
    return `<form class="panel-card" id="cre-settings"><h2>Section settings</h2><p class="panel-desc">Heading, tab names and speed of the Certifications & Experience section.</p><div class="form-grid">
      <div class="field"><div class="check-row"><input type="checkbox" data-p="enabled" ${c.enabled !== false ? 'checked' : ''}><label>Show this section on the homepage</label></div></div>
      ${inp('Small label above heading', 'eyebrow', c.eyebrow ?? 'Credentials')}
      ${inp('Section heading', 'title', c.title ?? 'Certifications & Experience')}
      ${inp('Short introduction (optional)', 'intro', c.intro ?? '')}
      ${inp('Tab 1 name', 'tabLabels.certifications', t.certifications)}
      ${inp('Tab 2 name', 'tabLabels.employment', t.employment)}
      ${inp('Tab 3 name', 'tabLabels.other', t.other)}
      <div class="field"><label>“View all” buttons</label><p class="panel-desc" style="margin:0 0 8px">A “View all” button under each tab opens every item in a large pop-up. Switch it on or off for each tab whenever you need.</p>
        <div class="check-row"><input type="checkbox" data-p="viewAll.certifications" ${cfg.viewAll.certifications !== false ? 'checked' : ''}><label>Certifications — show “View all”</label></div>
        <div class="check-row"><input type="checkbox" data-p="viewAll.employment" ${cfg.viewAll.employment !== false ? 'checked' : ''}><label>Employment History — show “View all”</label></div>
        <div class="check-row"><input type="checkbox" data-p="viewAll.other" ${cfg.viewAll.other !== false ? 'checked' : ''}><label>Other Professional Experience — show “View all”</label></div></div>
      ${inp('“View all” button text', 'viewAllLabel', cfg.viewAllLabel)}
      ${inp('“Back” button text (inside the pop-up)', 'viewAllBackLabel', cfg.viewAllBackLabel)}
      <div class="field"><label>Animation speed (pixels per second)</label><div class="tmx-range"><input type="range" min="10" max="100" step="2" data-p="speed" value="${Number(cfg.speed) || 34}"><output>${Number(cfg.speed) || 34}</output></div><small>Lower = slower. 28–40 is a calm pace.</small></div>
      ${inp('“Read more” text on cards', 'readMoreLabel', cfg.readMoreLabel)}
      ${inp('“View certificate” button text', 'viewCertificateLabel', cfg.viewCertificateLabel)}
      <div class="field"><label>Text sizes</label><button type="button" class="btn secondary" data-panel-jump="typography">Open Typography settings →</button></div></div>
      <div class="save-row"><button class="btn" type="submit">Save Draft</button><button type="button" class="btn secondary" id="cre-publish">Publish website…</button><a class="btn secondary" href="index.html?preview=draft#home-credentials" target="_blank" rel="noopener">Preview on website ↗</a><span class="save-hint">Saving keeps changes private. Nothing is public until you click Publish.</span></div><div class="tmx-msg" id="cre-settings-msg"></div></form>`;
  }

  function render() {
    ui.isNew = false; ui.work = null; ui.dirty = false; ui.open = {};
    panel().innerHTML = `${heading('Certifications & Experience', 'Add, edit, hide, reorder and publish your certifications, employment history and other professional experience. They appear on the homepage as three options in one row, with moving animated cards under them.', true)}
      <div id="cre-sum"></div><div id="cre-layout" class="pf-layout"></div>${settingsHtml()}`;
    drawSummary(); draw();
    const root = panel();
    root.querySelectorAll('.tmx-range input[type=range]').forEach(r => r.oninput = () => r.nextElementSibling.textContent = r.value);
    root.querySelector('#cre-settings').onsubmit = async e => {
      e.preventDefault(); if (ui.busy) return; const c = cred(), m = root.querySelector('#cre-settings-msg');
      e.currentTarget.querySelectorAll('[data-p]').forEach(el => {
        const keys = el.dataset.p.split('.'), last = keys.pop(), o = keys.reduce((a, k) => a[k] ??= {}, c);
        o[last] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
      });
      CRED_KEYS.forEach(k => { if (!String(c.tabLabels?.[k] ?? '').trim()) c.tabLabels[k] = CRED_DEFAULT_LABELS[k]; });
      ['viewAllLabel', 'viewAllBackLabel'].forEach(k => { if (!String(c[k] ?? '').trim()) c[k] = CRED_DEFAULTS[k]; });
      ui.busy = true; try { await persist(); flash(m, 'Saved to draft. Click Publish to make it live.', true); drawSummary(); } catch (er) { flash(m, 'Could not save: ' + er.message, false); } ui.busy = false;
    };
    root.querySelector('#cre-publish').onclick = () => publish();
    const sv = root.querySelector('#save-site'); if (sv) sv.onclick = () => root.querySelector('#cre-settings').requestSubmit();
  }
  return {render};
}
