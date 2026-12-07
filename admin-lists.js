/* Add / edit / delete / reorder lists (payment methods, tools, steps…) in the same "list on the left, editor on the right"
   style as Portfolio, plus "Upload" buttons beside image fields. */
import {sortable} from './admin-ui.js?v=20261215';
export function createListEditor({esc, collect, upload, confirmModal}) {
  const imgOf = item => item.iconUrl || item.logoUrl || item.imageUrl || item.thumbnailUrl || '';
  const labelOf = (item, opts, i) => {
    if (opts.label) return opts.label(item, i);
    if (item.value && item.label) return item.value + ' ' + item.label;
    return item.name || item.title || item.value || item.label || item.text || item.q || '';
  };
  return function mount(selector, getList, opts) {
    const box = document.querySelector(selector); if (!box) return;
    let sel = 0, animate = false;
    const plural = /s$/i.test(opts.title) ? opts.title : opts.title + 's';
    const fieldHtml = (item, [k, label, type = 'text', options]) => type === 'select'
      ? `<div class="field"><label>${esc(label)}</label><select data-k="${k}">${options.map(([v, t]) => `<option value="${esc(v)}" ${v === item[k] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`
      : type === 'lines' ? `<div class="field full"><label>${esc(label)}</label><textarea data-k="${k}" data-lines>${esc((item[k] || []).join('\n'))}</textarea></div>`
      : type === 'checkbox'
      ? `<div class="field"><div class="check-row"><input type="checkbox" data-k="${k}" ${item[k] !== false ? 'checked' : ''}><label>${esc(label)}</label></div></div>`
      : `<div class="field ${type === 'textarea' ? 'full' : ''}"><label>${esc(label)}</label>${type === 'textarea' ? `<textarea data-k="${k}">${esc(item[k])}</textarea>` : `<input type="${type}" data-k="${k}" value="${esc(item[k])}">`}</div>`;
    const draw = () => {
      const list = getList();
      if (sel >= list.length) sel = list.length - 1;
      if (sel < 0) sel = 0;
      const item = list[sel];
      const rows = list.map((it, i) => `<div class="pf-row ${i === sel ? 'active' : ''}" draggable="true" data-i="${i}" tabindex="0" role="button"><span class="pf-grip" title="Drag to reorder">⠿</span><span class="pf-num">${i + 1}</span>${imgOf(it) ? `<span class="pf-thumb"><img draggable="false" loading="lazy" src="${esc(imgOf(it))}" alt=""></span>` : ''}<span class="pf-rtitle"><b>${esc(labelOf(it, opts, i) || 'Untitled')}</b><small>${esc(opts.title)} ${i + 1}</small></span><span class="pf-arrows"><button type="button" data-up="${i}" aria-label="Move up">▲</button><button type="button" data-down="${i}" aria-label="Move down">▼</button></span></div>`).join('');
      box.innerHTML = `<div class="pf-layout pf-mini"><aside class="pf-list-card"><div class="pf-list-head"><strong>${esc(plural)} (${list.length})</strong><button type="button" class="pf-btn pf-green sm" data-act="add">${esc(opts.add)}</button></div><div class="pf-rows">${rows || '<div class="empty-admin">Nothing here yet.</div>'}</div>${list.length > 1 ? '<p class="pf-tip">Drag a row (or use ▲ ▼) to change the order.</p>' : ''}</aside>${item ? `<section class="pf-editor pf-skin ${animate ? 'pf-anim' : ''}" data-i="${sel}"><div class="pf-head"><div><h2>${esc(opts.title)} ${sel + 1}${labelOf(item, opts, sel) ? ': ' + esc(labelOf(item, opts, sel)) : ''}</h2><p>Changes are kept as you type. Use the Save button of this page to store them.</p></div></div><div class="form-grid">${opts.fields.map(f => fieldHtml(item, f)).join('')}</div><div class="pf-foot"><span class="pf-spacer"></span><button type="button" class="pf-btn danger" data-act="del">Delete this ${esc(opts.title.toLowerCase())}</button></div></section>` : '<section class="pf-editor"><div class="empty-admin">Nothing selected. Click the add button to create one.</div></section>'}</div>`;
      animate = false;
      sortable(box.querySelector('.pf-rows'), '.pf-row[draggable]', (from, to) => { collect(); const l = getList(); l.splice(to, 0, l.splice(from, 1)[0]); sel = to; draw(); });
    };
    const write = el => {
      const card = el.closest('.pf-editor[data-i]'); if (!card || !el.dataset.k) return;
      const it = getList()[Number(card.dataset.i)]; if (!it) return;
      it[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.hasAttribute('data-lines') ? el.value.split('\n').map(x => x.trim()).filter(Boolean) : el.value;
      const h2 = card.querySelector('h2'), row = box.querySelector(`.pf-row[data-i="${card.dataset.i}"] .pf-rtitle b`);
      const lab = labelOf(it, opts, Number(card.dataset.i));
      if (row) row.textContent = lab || 'Untitled';
      if (h2) h2.textContent = `${opts.title} ${Number(card.dataset.i) + 1}${lab ? ': ' + lab : ''}`;
    };
    box.addEventListener('input', e => write(e.target));
    box.addEventListener('change', e => write(e.target));
    const pick = i => { if (i === sel) return; sel = i; animate = true; draw(); };
    box.addEventListener('keydown', e => { const r = e.target.closest?.('.pf-row'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(Number(r.dataset.i)); } });
    box.addEventListener('click', async e => {
      const up = e.target.closest('[data-up]'), down = e.target.closest('[data-down]');
      const list = getList();
      if (up || down) { e.stopPropagation(); collect(); const i = Number((up || down).dataset[up ? 'up' : 'down']), j = up ? i - 1 : i + 1; if (j >= 0 && j < list.length) { [list[i], list[j]] = [list[j], list[i]]; sel = j; draw(); } return; }
      const b = e.target.closest('[data-act]');
      if (b) {
        collect();
        if (b.dataset.act === 'add') { list.push(opts.blank()); sel = list.length - 1; animate = true; draw(); box.querySelector('.pf-editor input,.pf-editor textarea')?.focus(); }
        if (b.dataset.act === 'del') { if (!await confirmModal({title: 'Delete this item?', text: 'It is removed when you save and publish.'})) return; list.splice(sel, 1); sel = Math.max(0, sel - 1); animate = true; draw(); }
        return;
      }
      const row = e.target.closest('.pf-row'); if (row) pick(Number(row.dataset.i));
    });
    draw();
  };
}

const IMAGE_FIELD = /(image|logo|photo|thumbnail|icon image).*url|^(imageUrl|logoUrl|iconUrl|featuredImage|aboutImage)$/i;
export function attachUploaders(root, {upload, notice}) {
  const add = () => root.querySelectorAll('input[data-path],input[data-field],input[data-k]').forEach(input => {
    if (input.dataset.up || input.type === 'checkbox' || input.type === 'color' || input.type === 'number') return;
    const key = input.dataset.field || input.dataset.k || input.dataset.path.split('.').pop();
    const label = input.closest('.field')?.querySelector('label')?.textContent || '';
    if (!IMAGE_FIELD.test(key) && !IMAGE_FIELD.test(label)) return;
    input.dataset.up = '1';
    const wrap = document.createElement('div'); wrap.className = 'img-up';
    const preview = document.createElement('img'); preview.alt = '';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn secondary'; btn.textContent = 'Upload / change photo';
    const clear = document.createElement('button'); clear.type = 'button'; clear.className = 'btn danger'; clear.textContent = 'Remove';
    const show = () => { preview.hidden = !input.value; if (input.value) preview.src = input.value; };
    const set = v => { input.value = v; input.dispatchEvent(new Event('input', {bubbles: true})); show(); };
    btn.onclick = () => {
      const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp';
      file.onchange = async () => {
        const f = file.files[0]; if (!f) return;
        if (f.size > 8 * 1024 * 1024) return notice('Please choose an image under 8 MB.', true);
        btn.disabled = true; btn.textContent = 'Uploading…';
        try { set(await upload(f)); notice('Photo added. Click Save, then Publish.'); } catch (e) { notice(e.message, true); }
        btn.disabled = false; btn.textContent = 'Upload / change photo';
      };
      file.click();
    };
    clear.onclick = () => set('');
    input.addEventListener('change', show);
    wrap.append(preview, btn, clear); input.after(wrap); show();
  });
  new MutationObserver(add).observe(root, {childList: true, subtree: true});
}
