/* Admin collections in the "new system" (v3.5): the same layout as Certifications & Experience —
   list on the left (drag / ▲ ▼ reorder, coloured badges, optional tabs), animated editor on the right with a
   live preview, "Save changes" (private draft) and "Save & Publish live". One engine, used for Services,
   Blog, FAQ, Courses, Custom homepage sections and Custom pages. */
import {sortable, replay, initials, clone, tint, safeUrl} from './admin-ui.js?v=20261215';

const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\x00-\x7f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const SLUG_OK = /^[a-z0-9][a-z0-9-]*$/;
const LINK_OK = v => !v || (!/^\s*(javascript|data(?!:image\/(png|jpe?g|webp|gif);base64,)|vbscript):/i.test(v) && /^(https?:\/\/|\/|#|mailto:|tel:|assets\/|data:image\/)/i.test(v.trim()));

export function createCollectionEditor(ctx, cfg) {
  const {getSite, panel, esc, heading, notice, persist, confirmModal} = ctx;
  const ui = {tab: cfg.tabs?.[0]?.id || '', filter: '', open: {}, isNew: false, work: null, dirty: false, busy: false, slugTouched: false};
  const $ = (s, r) => (r || panel()).querySelector(s);
  const nameKey = cfg.nameKey || 'title';
  const nameOf = x => String(x[nameKey] || '').trim();

  const all = () => {
    const s = getSite(); const a = s[cfg.key] = Array.isArray(s[cfg.key]) ? s[cfg.key] : [];
    a.forEach((x, i) => { if (!x.id) x.id = (cfg.idPrefix || cfg.key.slice(0, 4)) + '-' + Date.now().toString(36) + i; });
    return a;
  };
  const tabsOf = () => typeof cfg.tabs === 'function' ? cfg.tabs(getSite()) : cfg.tabs;
  const tabDef = (id = ui.tab) => tabsOf()?.find(t => t.id === id);
  const inView = x => { const t = tabDef(); if (!t) return true; if (!t.test(x)) return false; return !(t.filter && ui.filter) || t.filter.test(x, ui.filter); };
  const view = () => all().filter(inView);
  const find = id => all().find(x => x.id === id);
  const tabCount = t => all().filter(t.test).length;
  const live = x => cfg.live ? cfg.live(x) : x.published !== false;
  const confirmDiscard = () => confirmModal({title: 'Discard unsaved edits?', text: 'You have changes in this item that have not been saved.', confirmLabel: 'Discard'});

  /* ---------------------------------------------------------------- summary */
  const drawSummary = () => { const el = $('#cl-sum'); if (el) el.innerHTML = cfg.summary ? cfg.summary(getSite(), all(), esc) : ''; };

  /* ---------------------------------------------------------------- list */
  function rows() {
    const arr = view();
    const newRow = ui.isNew && ui.work ? `<div class="pf-row active pf-newrow"><span class="pf-num">＋</span><span class="pf-rtitle"><b>${esc(nameOf(ui.work) || 'New ' + cfg.single)}</b><small>Not saved yet</small></span></div>` : '';
    const body = arr.map((x, i) => {
      const img = cfg.thumb ? safeUrl(cfg.thumb(x)) : '';
      const badge = img ? `<span class="pf-thumb"><img draggable="false" loading="lazy" src="${esc(img)}" alt=""></span>` : `<span class="pf-thumb rv-thumb rv-ini" style="background:${tint(nameOf(x))}">${esc(cfg.badge ? cfg.badge(x) : initials(nameOf(x)))}</span>`;
      const sub = [cfg.subline ? cfg.subline(x, getSite()) : '', live(x) ? '' : 'hidden'].filter(Boolean).join(' · ') || 'No details yet';
      return `<div class="pf-row rv-row ${!ui.isNew && ui.open[ui.tab] === x.id ? 'active' : ''} ${live(x) ? '' : 'is-off'}" draggable="true" data-i="${i}" data-id="${esc(x.id)}" tabindex="0" role="button" aria-label="Edit ${esc(nameOf(x) || 'item')}"><span class="pf-grip" title="Drag to reorder">⠿</span><span class="pf-num">${i + 1}</span>${badge}<span class="pf-rtitle"><b>${esc(nameOf(x) || 'Untitled')}</b><small>${esc(sub)}</small></span><span class="pf-arrows"><button type="button" data-up="${i}" title="Move up" aria-label="Move up">▲</button><button type="button" data-down="${i}" title="Move down" aria-label="Move down">▼</button></span></div>`;
    }).join('');
    return newRow + (body || (newRow ? '' : `<div class="empty-admin">${esc(cfg.empty || 'Nothing here yet.')} Click <b>+ Add</b>.</div>`));
  }
  function listHead() {
    const t = tabDef();
    const tabs = tabsOf() ? `<div class="rv-tabs cre-tabs" role="tablist">${tabsOf().map(x => `<button type="button" role="tab" class="rv-tab ${x.id === ui.tab ? 'on' : ''}" data-tab="${x.id}">${esc(x.label)} <em class="cre-n">${tabCount(x)}</em></button>`).join('')}</div>` : '';
    const filt = t?.filter ? `<div class="cl-filter"><label for="cl-filter">${esc(t.filter.label)}</label><select id="cl-filter"><option value="">${esc(t.filter.all)}</option>${t.filter.options(getSite(), all()).map(([v, l, n]) => `<option value="${esc(v)}" ${v === ui.filter ? 'selected' : ''}>${esc(l)}${n != null ? ' (' + n + ')' : ''}</option>`).join('')}</select></div>` : '';
    return `<div class="pf-list-head"><strong>${esc(t ? t.label : cfg.plural)} (${view().length})</strong><button type="button" class="pf-btn pf-green sm" id="cl-add">+ Add</button></div>${tabs}${filt}`;
  }

  /* ---------------------------------------------------------------- editor */
  const openItem = id => { const x = find(id); if (!x) { ui.open[ui.tab] = null; ui.work = null; return; } ui.open[ui.tab] = id; ui.isNew = false; ui.work = clone(x); ui.dirty = false; };
  function startNew() {
    const w = cfg.blank(ui.tab, ui, getSite());
    if (!w.id) w.id = (cfg.idPrefix || cfg.key.slice(0, 4)) + '-' + Date.now().toString(36);
    ui.work = w; ui.open[ui.tab] = w.id; ui.isNew = true; ui.dirty = false; ui.slugTouched = false;
  }
  const checkVal = (f, w) => f.def === false ? !!w[f.k] : w[f.k] !== false;
  function fieldHtml(f, w) {
    const id = 'cl-f-' + f.k, raw = w[f.k], v = Array.isArray(raw) ? raw.join('\n') : (raw ?? '');
    const lab = `<label for="${id}">${esc(f.label)}${f.req ? ' <i>*</i>' : ''}</label>`;
    const tip = f.hint ? `<div class="pf-tip">${esc(f.hint)}</div>` : '';
    const cnt = f.max ? `<div class="pf-count"><span id="cc-${f.k}"></span> characters left${f.soft ? ' (recommended)' : ''}</div>` : '';
    const limit = f.max && !f.soft ? ` maxlength="${f.max}"` : '';
    switch (f.kind) {
      case 'check': return `<label class="pf-check"><input type="checkbox" data-f="${f.k}" ${checkVal(f, w) ? 'checked' : ''}> ${esc(f.label)}</label>${tip}`;
      case 'select': return `<div class="pf-field">${lab}<select id="${id}" data-f="${f.k}">${f.options(w, getSite()).map(([ov, ol]) => `<option value="${esc(ov)}" ${ov === (raw ?? '') ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select>${tip}</div>`;
      case 'area': case 'lines': return `<div class="pf-field">${lab}<textarea id="${id}" data-f="${f.k}" ${f.kind === 'lines' ? 'data-lines' : ''} rows="${f.rows || 5}"${limit} placeholder="${esc(f.ph || '')}">${esc(v)}</textarea>${tip}${cnt}</div>`;
      case 'multi': { const cur = Array.isArray(raw) ? raw : [], opts = f.options(w, getSite()); return `<div class="pf-field"><label>${esc(f.label)}</label><div class="admin-multi-options">${opts.length ? opts.map(([ov, ol]) => `<label class="admin-multi-option"><input type="checkbox" data-fm="${f.k}" value="${esc(ov)}" ${cur.includes(ov) ? 'checked' : ''}><span>${esc(ol)}</span></label>`).join('') : '<small>Nothing available yet.</small>'}</div>${tip}</div>`; }
      case 'image': return `<div class="pf-field">${lab}<input id="${id}" data-f="${f.k}" type="text" placeholder="https://… or leave empty" value="${esc(v)}"><div class="img-up"><img alt="" data-prev="${f.k}" ${safeUrl(v) ? `src="${esc(v)}"` : 'hidden'}><button type="button" class="btn secondary" data-upload="${f.k}">Upload / change image</button><button type="button" class="btn danger" data-clear="${f.k}">Remove</button></div>${tip}</div>`;
      case 'icon': return `<div class="pf-field">${lab}<input id="${id}" data-f="${f.k}" type="text" maxlength="4" value="${esc(v)}"><div class="cl-chips">${f.chips.map(c => `<button type="button" data-chip="${f.k}" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>${tip}</div>`;
      case 'slug': return `<div class="pf-field">${lab}<input id="${id}" data-f="${f.k}" type="text" maxlength="60" value="${esc(v)}" ${ui.isNew ? '' : 'readonly'} placeholder="${esc(f.ph || 'letters-numbers-and-dashes')}">${ui.isNew ? tip : '<div class="pf-tip">Fixed after creation, because it is part of the page address.</div>'}</div>`;
      default: return `<div class="pf-field">${lab}<input id="${id}" data-f="${f.k}" type="${f.kind === 'url' ? 'text' : f.kind === 'date' ? 'date' : 'text'}"${limit} placeholder="${esc(f.ph || (f.kind === 'url' ? 'https://… or /page' : ''))}" value="${esc(v)}">${tip}${cnt}</div>`;
    }
  }
  function footHtml() {
    const l = live(ui.work);
    return `<div class="pf-foot"><span class="pf-status">${ui.isNew ? '○ New — not saved yet' : (l ? '● Shown on the website once published' : '◌ Hidden from the website')}</span>${ui.isNew ? '' : '<button type="button" class="pf-btn danger" data-do="delete">Delete</button>'}<span class="pf-spacer"></span><button type="button" class="pf-btn ghost" data-do="save">${ui.isNew ? 'Add to list' : 'Save changes'}</button><button type="button" class="pf-btn pf-green" data-do="publish">Save &amp; Publish live</button></div>`;
  }
  function drawEditor() {
    const e = $('#cl-editor'); if (!e) return;
    const w = ui.work;
    if (!w) { e.innerHTML = `<div class="empty-admin">Select an item from the list, or click <b>+ Add</b>.</div>`; return; }
    const fs = cfg.fields(w, getSite(), ui), left = fs.filter(f => !f.right), wide = fs.filter(f => f.right);
    e.innerHTML = `<div class="pf-head"><div><h2>${ui.isNew ? 'Add ' + esc(cfg.a || 'a ' + cfg.single) : 'Edit ' + esc(cfg.single)}</h2><p>${esc(cfg.editHint || 'Changes show on the website after you save and publish.')}</p></div><button type="button" class="pf-x" id="cl-close" aria-label="Close editor">✕</button></div>
      <div class="pf-msg" id="cl-msg" role="status"></div>
      <div class="pf-cols"><div class="pf-col">${[...left, ...wide].map(f => fieldHtml(f, w)).join('')}</div>
      <div class="pf-col cl-prevcol"><div class="tmx-pv-label">${esc(cfg.previewLabel || 'How it looks on your website')}</div><div class="cl-pv" id="cl-pv"></div></div></div>
      ${footHtml()}`;
    replay(e); bindEditor(e); drawPreview(); counts();
  }
  const drawPreview = () => { const w = ui.work, el = $('#cl-pv'); if (w && el) el.innerHTML = cfg.preview(w, getSite(), esc) || '<span class="pf-tip">Start typing to see a preview.</span>'; };
  function counts() {
    const w = ui.work; if (!w) return;
    (cfg.fields(w, getSite(), ui)).filter(f => f.max).forEach(f => { const el = $('#cc-' + f.k); if (!el) return; const left = f.max - String(w[f.k] || '').length; el.textContent = left; el.parentElement.classList.toggle('over', left < 0); });
  }
  function showMsg(text, ok = false, withPublish = false) {
    const m = $('#cl-msg'); if (!m) return;
    m.className = 'pf-msg ' + (text ? (ok ? 'ok' : 'err') : '');
    m.innerHTML = text ? esc(text) + (withPublish ? ' <button type="button" class="pf-btn pf-green sm" id="cl-pubnow">Publish website now</button>' : '') : '';
    $('#cl-pubnow')?.addEventListener('click', () => ctx.publish());
    if (text) m.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }
  function bindEditor(e) {
    const w = ui.work;
    const read = el => {
      if (el.dataset.fm) { w[el.dataset.fm] = [...e.querySelectorAll(`[data-fm="${el.dataset.fm}"]:checked`)].map(x => x.value); ui.dirty = true; return; }
      const k = el.dataset.f; if (!k) return;
      w[k] = el.type === 'checkbox' ? el.checked : el.hasAttribute('data-lines') ? el.value.split('\n').map(x => x.trim()).filter(Boolean) : el.value;
      ui.dirty = true;
      if (ui.isNew && k === 'id') ui.slugTouched = true;
      if (ui.isNew && k === nameKey && !ui.slugTouched && !cfg.noSlug) { const s = slugify(w[nameKey]); if (s) { w.id = s; const si = $('#cl-f-id', e); if (si) si.value = s; } }
      if (k === nameKey) { const nr = $('.pf-newrow b'); if (nr) nr.textContent = nameOf(w) || 'New ' + cfg.single; }
      counts(); drawPreview();
    };
    e.addEventListener('input', ev => read(ev.target));
    e.addEventListener('change', ev => { read(ev.target); if (ev.target.dataset.f && cfg.redrawOn?.includes(ev.target.dataset.f)) { const keep = ev.target.dataset.f; drawEditor(); $('#cl-f-' + keep)?.focus(); } if (ev.target.dataset.f === 'enabled' || ev.target.dataset.f === 'published' || ev.target.dataset.f === 'status') { const st = $('.pf-status'); if (st && !ui.isNew) st.textContent = live(w) ? '● Shown on the website once published' : '◌ Hidden from the website'; } });
    e.querySelectorAll('[data-chip]').forEach(b => b.onclick = () => { const i = $('#cl-f-' + b.dataset.chip, e); i.value = b.dataset.v; read(i); });
    e.querySelectorAll('[data-upload]').forEach(b => b.onclick = () => {
      const k = b.dataset.upload, file = document.createElement('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp';
      file.onchange = async () => {
        const f = file.files[0]; if (!f) return;
        if (f.size > 8 * 1024 * 1024) return showMsg('Please choose an image under 8 MB.');
        const old = b.textContent; b.disabled = true; b.textContent = 'Uploading…';
        try { const url = await ctx.uploadMedia(f, 'library'); const i = $('#cl-f-' + k, e); i.value = url; read(i); const p = $(`[data-prev="${k}"]`, e); p.src = url; p.hidden = false; showMsg('Image added. Now save the item.', true); }
        catch (er) { showMsg(er.message || 'Upload failed.'); }
        b.disabled = false; b.textContent = old;
      };
      file.click();
    });
    e.querySelectorAll('[data-clear]').forEach(b => b.onclick = () => { const k = b.dataset.clear, i = $('#cl-f-' + k, e); i.value = ''; read(i); const p = $(`[data-prev="${k}"]`, e); p.hidden = true; });
    e.querySelectorAll('[data-prev]').forEach(p => { const i = $('#cl-f-' + p.dataset.prev, e); i?.addEventListener('input', () => { p.hidden = !safeUrl(i.value); if (!p.hidden) p.src = i.value; }); });
    $('#cl-close', e).onclick = () => closeEditor();
    e.querySelectorAll('[data-do]').forEach(b => b.onclick = () => act(b.dataset.do));
  }
  async function closeEditor() {
    if (ui.dirty && !await confirmDiscard()) return;
    ui.dirty = false; ui.isNew = false; ui.open[ui.tab] = null; ui.work = null; drawRows(); drawEditor();
  }

  /* ---------------------------------------------------------------- actions */
  function validate(d) {
    const fs = cfg.fields(d, getSite(), ui);
    for (const f of fs) {
      if (f.req && !String(Array.isArray(d[f.k]) ? d[f.k].join('') : d[f.k] || '').trim()) return `Please fill in “${f.label}”.`;
      if (f.kind === 'url' && !LINK_OK(String(d[f.k] || ''))) return `“${f.label}” must start with https://, / or #.`;
      if (f.kind === 'image' && d[f.k] && !safeUrl(d[f.k])) return `“${f.label}” must be an https:// address or an uploaded image.`;
    }
    if (!cfg.noSlug) {
      if (ui.isNew) {
        if (!SLUG_OK.test(d.id || '')) return 'The page address (ID) may use only small letters, numbers and dashes, and must start with a letter or number.';
        if (all().some(x => x.id === d.id)) return 'Another item already uses this ID. Please change it.';
      }
    }
    return cfg.validate ? cfg.validate(d, {isNew: ui.isNew, all: all(), site: getSite(), tab: ui.tab}) || '' : '';
  }
  const snapshot = () => Object.fromEntries([cfg.key, ...(cfg.touches || [])].map(k => [k, clone(getSite()[k] || [])]));
  const restore = snap => Object.entries(snap).forEach(([k, v]) => { getSite()[k] = v; });
  async function act(what) {
    const w = ui.work; if (!w || ui.busy) return;
    if (what === 'delete') return removeItem();
    const d = {...w}; Object.keys(d).forEach(k => { if (typeof d[k] === 'string') d[k] = d[k].trim(); });
    const err = validate(d); if (err) return showMsg(err);
    const snap = snapshot(); let arr = all(); const idx = arr.findIndex(x => x.id === d.id), before = idx >= 0 ? arr[idx] : null;
    if (idx >= 0) arr[idx] = d; else { const at = cfg.insertAt ? cfg.insertAt(d, arr) : -1; if (at >= 0) arr.splice(at, 0, d); else arr.push(d); }
    if (cfg.afterSave) cfg.afterSave(d, before, getSite());
    ui.busy = true; $('#cl-editor')?.querySelectorAll('button').forEach(b => b.disabled = true);
    try {
      await persist();
      const fresh = find(d.id) || d;
      const t = tabsOf()?.find(x => x.test(fresh)); if (t) { ui.tab = t.id; if (t.filter && ui.filter && !t.filter.test(fresh, ui.filter)) ui.filter = ''; }
      ui.busy = false; ui.dirty = false; ui.isNew = false; ui.open[ui.tab] = d.id; ui.work = clone(fresh);
      refreshHead(); drawRows(); drawEditor(); drawSummary();
      if (what === 'publish') { try { await ctx.publishLive(); showMsg('Saved and published — it is live on your website now.', true); } catch (er) { showMsg('Saved to your draft, but publishing failed. Press Publish at the top right.'); } }
      else showMsg('Saved to your draft website. It goes live for visitors when you press Publish.', true, true);
    } catch (er) {
      restore(snap); ui.busy = false; $('#cl-editor')?.querySelectorAll('button').forEach(b => b.disabled = false); showMsg('Could not save: ' + er.message);
    }
  }
  async function removeItem() {
    const w = ui.work; if (!w) return;
    if (ui.isNew) { ui.work = null; ui.isNew = false; ui.open[ui.tab] = undefined; ui.dirty = false; return draw(); }
    const extra = cfg.deleteNote ? cfg.deleteNote(w, getSite()) : '';
    if (!await confirmModal({title: 'Delete this ' + cfg.single + '?', text: `“${nameOf(w) || 'Untitled'}” will be removed from your draft.${extra ? ' ' + extra : ''} You can still restore an earlier version from Publish & History.`})) return;
    const snap = snapshot(), arr = all(), i = arr.findIndex(x => x.id === w.id); if (i >= 0) arr.splice(i, 1);
    if (cfg.onDelete) cfg.onDelete(w, getSite());
    ui.open[ui.tab] = undefined; ui.work = null; ui.dirty = false;
    try { await persist(); notice('Deleted from your draft. Press Publish to update the website.'); } catch (er) { restore(snap); notice(er.message, true); }
    refreshHead(); drawSummary(); draw();
  }
  async function selectItem(id) {
    if (!ui.isNew && ui.open[ui.tab] === id) return;
    if (ui.dirty && !await confirmDiscard()) return;
    ui.isNew = false; openItem(id); drawRows(); drawEditor();
  }
  /* Reorder inside what is visible (the tab / filter); items outside keep their own places. */
  async function moveItem(from, to) {
    const a = all(), slots = a.map((x, i) => inView(x) ? i : -1).filter(i => i >= 0);
    if (to < 0 || to >= slots.length || from === to || from < 0 || from >= slots.length) return;
    if (ui.dirty && !await confirmDiscard()) return;
    ui.dirty = false;
    const items = slots.map(i => a[i]); items.splice(to, 0, items.splice(from, 1)[0]); slots.forEach((g, j) => { a[g] = items[j]; });
    try { await persist(); notice('Order saved to draft. Click Publish to make it live.'); } catch (er) { notice(er.message, true); }
    if (ui.work && !ui.isNew) openItem(ui.work.id);
    drawRows(); drawEditor();
  }

  /* ---------------------------------------------------------------- drawing */
  function drawRows() {
    const box = $('#cl-rows'); if (!box) return;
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
  function refreshHead() { const h = $('#cl-head'); if (h) { h.innerHTML = listHead(); bindHead(); } }
  const settle = () => { const v = view(); if (ui.open[ui.tab] === undefined || (ui.open[ui.tab] && !v.some(x => x.id === ui.open[ui.tab]))) ui.open[ui.tab] = v[0]?.id ?? null; if (ui.open[ui.tab]) openItem(ui.open[ui.tab]); else ui.work = null; };
  function bindHead() {
    const root = $('#cl-head');
    root.querySelector('#cl-add').onclick = async () => { if (ui.dirty && !await confirmDiscard()) return; startNew(); drawRows(); drawEditor(); $('#cl-f-' + nameKey)?.focus(); };
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = async () => {
      const t = b.dataset.tab; if (t === ui.tab) return;
      if (ui.dirty && !await confirmDiscard()) return;
      ui.tab = t; ui.dirty = false; ui.isNew = false; ui.filter = ''; settle(); refreshHead(); drawRows(); drawEditor();
    });
    const f = root.querySelector('#cl-filter');
    if (f) f.onchange = async () => { if (ui.dirty && !await confirmDiscard()) { f.value = ui.filter; return; } ui.filter = f.value; ui.dirty = false; ui.isNew = false; ui.open[ui.tab] = undefined; settle(); refreshHead(); drawRows(); drawEditor(); };
  }
  function draw() {
    if (!ui.isNew) settle();
    const lay = $('#cl-layout'); if (!lay) return;
    lay.innerHTML = `<aside class="pf-list-card rv-list"><div id="cl-head"></div><div class="pf-rows" id="cl-rows"></div><p class="pf-tip">Click an item to edit it. Drag a row (or use ▲ ▼) to change the order.</p></aside><section class="pf-editor rv-editor" id="cl-editor"></section>`;
    refreshHead(); drawRows(); drawEditor();
  }
  function render() {
    ui.isNew = false; ui.work = null; ui.dirty = false; ui.open = {}; ui.filter = ''; ui.tab = tabsOf()?.[0]?.id || '';
    panel().innerHTML = `${heading(cfg.title, cfg.desc, false)}<div id="cl-sum"></div><div id="cl-layout" class="pf-layout"></div>`;
    drawSummary(); draw();
  }
  return {render};
}
