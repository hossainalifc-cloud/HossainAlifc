/* Portfolio editor: Upwork-style project form, mixed content blocks, drag-and-drop ordering. */
const TYPES = {
  image: {icon: '🖼', label: 'Image', accept: 'image/*', multi: true},
  video: {icon: '🎥', label: 'Video', accept: 'video/*'},
  text: {icon: 'T', label: 'Text'},
  link: {icon: '🔗', label: 'Link'},
  file: {icon: '📄', label: 'File', accept: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.zip', multi: true},
  audio: {icon: '♪', label: 'Audio', accept: 'audio/*'}
};
const LIMITS = {title: 70, role: 70, desc: 600, skills: 5};
const DEFAULT_CATEGORIES = ['YouTube SEO', 'Channel Growth', 'Thumbnail Design', 'Organic Growth', 'Monetization', 'Channel Management', 'Research'];

export function createPortfolioEditor(ctx) {
  const {esc} = ctx;
  const $ = (s, r = document) => r.querySelector(s);
  let editing; // undefined = auto-open first project, null = closed, object = open
  let composer = null;

  const site = () => ctx.getSite();
  const list = () => site().portfolio || (site().portfolio = []);
  const clone = o => JSON.parse(JSON.stringify(o));
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'project';
  const imageBlocks = it => (it.blocks || []).filter(b => b.type === 'image' && b.url);
  const firstImage = it => imageBlocks(it)[0]?.url || '';
  const thumbOf = p => p.imageUrl || imageBlocks(p)[0]?.url || (p.galleryUrls || [])[0] || '';

  function work(p) {
    const it = clone(p);
    it.skills = Array.isArray(it.skills) ? it.skills : [];
    it.role = it.role || '';
    it.overview = it.overview || '';
    if (!Array.isArray(it.blocks)) it.blocks = (it.galleryUrls || []).map(u => ({type: 'image', url: u}));
    return it;
  }
  const blank = () => ({id: '', title: '', client: '', channel: '', category: 'YouTube SEO', duration: '', link: '', featured: false, overview: '', responsibilities: '', challenge: '', strategy: '', results: '', imageUrl: '', galleryUrls: [], imageEmoji: '▶', relatedServiceIds: [], role: '', skills: [], blocks: [], status: 'draft'});
  function open(id) {
    const p = list().find(x => x.id === id);
    if (!p) { editing = null; return; }
    const it = work(p);
    editing = {isNew: false, id, item: it, origFirst: firstImage(it)};
    composer = null;
  }
  function startNew() { editing = {isNew: true, id: '', item: work(blank()), origFirst: ''}; composer = null; }

  function showMsg(text, ok = false) {
    const m = $('#pf-msg'); if (!m) return;
    m.className = 'pf-msg ' + (text ? (ok ? 'ok' : 'err') : '');
    m.textContent = text || '';
    if (text) m.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }

  /* ---------- drag & drop helper ---------- */
  function sortable(container, rowSel, onMove) {
    if (!container) return;
    let from = null;
    const clear = () => container.querySelectorAll('.drop-before,.drop-after,.dragging').forEach(x => x.classList.remove('drop-before', 'drop-after', 'dragging'));
    container.querySelectorAll(rowSel).forEach(row => {
      row.addEventListener('dragstart', e => { from = Number(row.dataset.i); row.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(from)); });
      row.addEventListener('dragend', () => { clear(); from = null; });
      row.addEventListener('dragover', e => {
        if (from === null) return;
        e.preventDefault();
        const r = row.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
        container.querySelectorAll('.drop-before,.drop-after').forEach(x => x.classList.remove('drop-before', 'drop-after'));
        row.classList.add(after ? 'drop-after' : 'drop-before');
      });
      row.addEventListener('drop', e => {
        if (from === null) return;
        e.preventDefault();
        const r = row.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
        let to = Number(row.dataset.i) + (after ? 1 : 0);
        if (from < to) to--;
        const f = from; from = null; clear();
        if (to !== f) onMove(f, to);
      });
    });
  }

  /* ---------- project list ---------- */
  function listHtml() {
    const items = list();
    return `<div class="pf-list-head"><strong>Projects (${items.length})</strong><button type="button" class="pf-btn pf-green sm" id="pf-add">+ Add project</button></div>
    <div class="pf-rows" id="pf-rows">${editing?.isNew ? '<div class="pf-row active pf-newrow"><span class="pf-num">＋</span><span class="pf-rtitle"><b>New project</b><small>Not saved yet</small></span></div>' : ''}${items.map((p, i) => `<div class="pf-row ${editing && !editing.isNew && editing.id === p.id ? 'active' : ''}" draggable="true" data-i="${i}" data-id="${esc(p.id)}"><span class="pf-grip" title="Drag to reorder">⠿</span><span class="pf-num">${i + 1}</span><span class="pf-thumb">${thumbOf(p) ? `<img draggable="false" loading="lazy" src="${esc(thumbOf(p))}" alt="">` : '▶'}</span><span class="pf-rtitle"><b>${esc(p.title || 'Untitled')}</b><small>${p.status === 'published' ? '● Live' : '○ Draft'}${p.category ? ' · ' + esc(p.category) : ''}</small></span><span class="pf-arrows"><button type="button" data-up="${i}" title="Move up" aria-label="Move up">▲</button><button type="button" data-down="${i}" title="Move down" aria-label="Move down">▼</button></span></div>`).join('') || (editing?.isNew ? '' : '<div class="empty-admin">No projects yet.</div>')}</div>
    <p class="pf-tip">Drag a row (or use ▲ ▼) to change the order. Order is saved to your draft automatically.</p>`;
  }
  async function moveProject(f, to) {
    const a = list();
    if (to < 0 || to >= a.length || f === to) return;
    a.splice(to, 0, a.splice(f, 1)[0]);
    try { await ctx.persist(); ctx.notice('Order saved to draft. Click Publish to make it live.'); } catch (e) { ctx.notice(e.message, true); }
    render();
  }
  function bindList() {
    $('#pf-add').onclick = () => { startNew(); render(); };
    document.querySelectorAll('#pf-rows .pf-row[data-id]').forEach(row => row.addEventListener('click', e => {
      if (e.target.closest('[data-up],[data-down]')) return;
      open(row.dataset.id); render();
    }));
    document.querySelectorAll('#pf-rows [data-up]').forEach(b => b.onclick = e => { e.stopPropagation(); const i = Number(b.dataset.up); moveProject(i, i - 1); });
    document.querySelectorAll('#pf-rows [data-down]').forEach(b => b.onclick = e => { e.stopPropagation(); const i = Number(b.dataset.down); moveProject(i, i + 1); });
    sortable($('#pf-rows'), '.pf-row[draggable]', moveProject);
  }

  /* ---------- editor ---------- */
  function updateCounts() {
    const it = editing?.item; if (!it) return;
    const set = (id, v) => { const el = $(id); if (el) { el.textContent = v; el.parentElement.classList.toggle('over', v < 0); } };
    set('#cnt-title', LIMITS.title - it.title.length);
    set('#cnt-role', LIMITS.role - it.role.length);
    set('#cnt-desc', LIMITS.desc - it.overview.length);
    set('#cnt-skills', LIMITS.skills - it.skills.length);
  }
  function drawSkills() {
    const it = editing.item, box = $('#pf-skills');
    box.innerHTML = it.skills.map((s, i) => `<span class="pf-tag">${esc(s)}<button type="button" data-rm-skill="${i}" aria-label="Remove ${esc(s)}">×</button></span>`).join('');
    box.querySelectorAll('[data-rm-skill]').forEach(b => b.onclick = () => { it.skills.splice(Number(b.dataset.rmSkill), 1); drawSkills(); });
    const inp = $('#pf-skill-in'); if (inp) inp.disabled = it.skills.length >= LIMITS.skills;
    updateCounts();
  }
  function addSkill(raw) {
    const it = editing.item;
    const v = String(raw || '').replace(/,/g, ' ').trim().slice(0, 40);
    if (!v) return;
    if (it.skills.length >= LIMITS.skills) return showMsg('You can add up to 5 skills.');
    if (it.skills.some(s => s.toLowerCase() === v.toLowerCase())) return;
    it.skills.push(v); showMsg(''); drawSkills();
  }

  function blockLabel(b) {
    const u = String(b.url || '');
    const name = u.startsWith('data:') ? 'Uploaded ' + b.type : decodeURIComponent(u.split('?')[0].split('/').pop() || u);
    if (b.type === 'text') return (b.text || '').slice(0, 90) || 'Text';
    if (b.type === 'link') return (b.title ? b.title + ' — ' : '') + u;
    return b.title || name;
  }
  function drawBlocks() {
    const it = editing.item, box = $('#pf-blocks');
    box.innerHTML = it.blocks.length ? it.blocks.map((b, i) => `<div class="pf-block" draggable="true" data-i="${i}"><span class="pf-grip" title="Drag to reorder">⠿</span><span class="pf-bthumb">${b.type === 'image' && b.url ? `<img draggable="false" src="${esc(b.url)}" alt="">` : TYPES[b.type]?.icon || '•'}</span><span class="pf-blabel"><b>${esc(TYPES[b.type]?.label || b.type)}</b><small>${esc(blockLabel(b))}</small></span><span class="pf-arrows"><button type="button" data-bup="${i}" aria-label="Move up">▲</button><button type="button" data-bdown="${i}" aria-label="Move down">▼</button><button type="button" data-bdel="${i}" aria-label="Remove" class="del">✕</button></span></div>`).join('') + '<p class="pf-tip">The first image is used as the project card cover. Drag to reorder.</p>' : '<p class="pf-tip">Nothing added yet. Add images, videos, text, links, files or audio — the first image becomes the card cover.</p>';
    const mv = (f, to) => { if (to < 0 || to >= it.blocks.length) return; it.blocks.splice(to, 0, it.blocks.splice(f, 1)[0]); drawBlocks(); };
    box.querySelectorAll('[data-bup]').forEach(b => b.onclick = () => mv(Number(b.dataset.bup), Number(b.dataset.bup) - 1));
    box.querySelectorAll('[data-bdown]').forEach(b => b.onclick = () => mv(Number(b.dataset.bdown), Number(b.dataset.bdown) + 1));
    box.querySelectorAll('[data-bdel]').forEach(b => b.onclick = () => { it.blocks.splice(Number(b.dataset.bdel), 1); drawBlocks(); });
    sortable(box, '.pf-block', mv);
  }

  async function upload(files, forceType) {
    const it = editing.item;
    const status = $('#pf-upload-status');
    for (const f of files) {
      const type = forceType || (f.type.startsWith('image/') ? 'image' : f.type.startsWith('video/') ? 'video' : f.type.startsWith('audio/') ? 'audio' : 'file');
      try {
        if (status) status.textContent = 'Uploading ' + f.name + '…';
        const url = await ctx.uploadMedia(f, 'portfolio');
        it.blocks.push(type === 'file' ? {type, url, title: f.name} : {type, url});
        showMsg('');
      } catch (err) { showMsg(err.message || 'Upload failed.'); }
    }
    if (status) status.textContent = '';
    drawBlocks();
  }
  function pick(type) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = TYPES[type].accept || ''; inp.multiple = !!TYPES[type].multi;
    inp.onchange = () => { if (inp.files.length) upload([...inp.files], type); };
    inp.click();
  }
  function drawComposer() {
    const box = $('#pf-composer'); if (!box) return;
    document.querySelectorAll('.pf-ic').forEach(b => b.classList.toggle('on', b.dataset.add === composer));
    if (!composer) { box.innerHTML = ''; return; }
    const t = TYPES[composer], it = editing.item;
    let html = '';
    if (composer === 'text') html = '<textarea id="pf-c-text" rows="4" placeholder="Write a paragraph to show between your media…"></textarea><div class="pf-crow"><button type="button" class="pf-btn pf-green sm" id="pf-c-add">Add text</button><button type="button" class="pf-btn ghost sm" id="pf-c-cancel">Cancel</button></div>';
    else if (composer === 'link') html = '<input id="pf-c-title" placeholder="Link title (optional)"><input id="pf-c-url" type="url" placeholder="https://…"><div class="pf-crow"><button type="button" class="pf-btn pf-green sm" id="pf-c-add">Add link</button><button type="button" class="pf-btn ghost sm" id="pf-c-cancel">Cancel</button></div>';
    else html = `<div class="pf-crow"><button type="button" class="pf-btn pf-green sm" id="pf-c-upload">Upload ${t.label.toLowerCase()}${t.multi ? '(s)' : ''}</button></div><div class="pf-or">or paste a URL${composer === 'video' ? ' (YouTube link or direct video file)' : ''}</div><input id="pf-c-url" type="url" placeholder="https://…"><div class="pf-crow"><button type="button" class="pf-btn pf-green sm" id="pf-c-add">Add ${t.label.toLowerCase()}</button><button type="button" class="pf-btn ghost sm" id="pf-c-cancel">Cancel</button></div><small id="pf-upload-status" class="pf-tip"></small>`;
    box.innerHTML = html;
    $('#pf-c-cancel').onclick = () => { composer = null; drawComposer(); };
    $('#pf-c-upload')?.addEventListener('click', () => pick(composer));
    $('#pf-c-add').onclick = () => {
      if (composer === 'text') { const v = $('#pf-c-text').value.trim(); if (!v) return; it.blocks.push({type: 'text', text: v}); }
      else {
        const url = $('#pf-c-url').value.trim();
        if (!/^https?:\/\//i.test(url)) return showMsg('Please paste a full URL starting with https://');
        it.blocks.push(composer === 'link' ? {type: 'link', url, title: $('#pf-c-title').value.trim()} : {type: composer, url});
      }
      showMsg(''); composer = null; drawComposer(); drawBlocks();
    };
  }

  function drawEditor() {
    const e = $('#pf-editor');
    if (!editing) { e.innerHTML = '<div class="empty-admin">Select a project from the list, or click <b>+ Add project</b>.</div>'; return; }
    const it = editing.item;
    const cats = [...new Set([...DEFAULT_CATEGORIES, ...list().map(p => p.category).filter(Boolean)])];
    const skillSuggestions = ['YouTube SEO', 'Keyword Research', 'Metadata Optimization', 'Thumbnail Design', 'Channel Growth', 'YouTube Analytics', 'Organic Promotion', 'Monetization', 'Competitor Research', 'Channel Audit'];
    e.innerHTML = `<div class="pf-head"><div><h2>${editing.isNew ? 'Add a new portfolio project' : 'Edit portfolio project'}</h2><p>All fields are required unless indicated.</p></div><button type="button" class="pf-x" id="pf-close" aria-label="Close editor">✕</button></div>
    <div class="pf-msg" id="pf-msg" role="status"></div>
    <div class="pf-field"><label for="pf-title">Project title <i>*</i></label><input id="pf-title" maxlength="${LIMITS.title}" placeholder="Enter a brief but descriptive title." value="${esc(it.title)}"><div class="pf-count"><span id="cnt-title"></span> characters left</div></div>
    <div class="pf-cols">
      <div class="pf-col">
        <div class="pf-field"><label for="pf-role">Your role <span>(optional)</span></label><input id="pf-role" maxlength="${LIMITS.role}" placeholder="e.g., YouTube SEO specialist or Channel manager" value="${esc(it.role)}"><div class="pf-count"><span id="cnt-role"></span> characters left</div></div>
        <div class="pf-field"><label for="pf-desc">Project description <i>*</i></label><textarea id="pf-desc" rows="5" maxlength="${LIMITS.desc}" placeholder="Briefly describe the project’s goals, your solution and the impact you made here.">${esc(it.overview)}</textarea><div class="pf-count"><span id="cnt-desc"></span> characters left</div></div>
        <div class="pf-field"><label for="pf-problem">Problem <span>(shown on the portfolio card)</span></label><textarea id="pf-problem" rows="2" maxlength="220" placeholder="e.g., Slow growth: about 1 upload a month and only 674 weekly views.">${esc(it.challenge || '')}</textarea></div>
        <div class="pf-field"><label for="pf-strategy">Strategy <span>(shown on the portfolio card)</span></label><textarea id="pf-strategy" rows="2" maxlength="220" placeholder="e.g., Consistent weekly uploads, longer videos and SEO-optimized titles and thumbnails.">${esc(it.strategy || '')}</textarea></div>
        <div class="pf-field"><label for="pf-result">Result <span>(shown on the portfolio card)</span></label><textarea id="pf-result" rows="2" maxlength="220" placeholder="e.g., 2.8K → 30K subscribers, 102,936 weekly views.">${esc(it.results || '')}</textarea></div>
        <div class="pf-field"><label for="pf-skill-in">Skills and deliverables <i>*</i></label><div class="pf-skills" id="pf-skills"></div><input id="pf-skill-in" list="pf-skill-list" placeholder="Type to add skills relevant to this project (press Enter)"><datalist id="pf-skill-list">${skillSuggestions.map(s => `<option value="${esc(s)}">`).join('')}</datalist><div class="pf-count"><span id="cnt-skills"></span> skills left</div></div>
        <div class="pf-field"><label for="pf-link">Related link <span>(optional)</span></label><input id="pf-link" type="url" placeholder="https://… (public project, video or channel)" value="${esc(it.link)}"></div>
        <div class="pf-field"><label for="pf-cat">Category <span>(used for the filter buttons)</span></label><input id="pf-cat" list="pf-cat-list" value="${esc(it.category)}"><datalist id="pf-cat-list">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
        <label class="pf-check"><input type="checkbox" id="pf-feat" ${it.featured ? 'checked' : ''}> Show on the homepage (first 3 featured projects)</label>
      </div>
      <div class="pf-col">
        <div class="pf-drop" id="pf-drop"><div class="pf-icons">${Object.entries(TYPES).map(([k, t]) => `<button type="button" class="pf-ic" data-add="${k}" title="${t.label}" aria-label="Add ${t.label}">${t.icon}</button>`).join('')}</div><div class="pf-addlabel">Add content</div><div class="pf-droptip">or drag &amp; drop files here</div><div id="pf-composer"></div></div>
        <div id="pf-blocks" class="pf-blocks"></div>
      </div>
    </div>
    <div class="pf-foot"><span class="pf-status">${it.status === 'published' ? '● Live on draft site' : '○ Draft (hidden)'}</span>${editing.isNew ? '' : '<button type="button" class="pf-btn danger" id="pf-del">Delete</button>'}<span class="pf-spacer"></span>${it.status === 'published' ? '<button type="button" class="pf-btn ghost" id="pf-unlive" title="Hide this project from the live website (it is kept)">Unpublish</button>' : '<button type="button" class="pf-btn ghost" id="pf-draft">Save as draft</button>'}<button type="button" class="pf-btn ghost" id="pf-preview">Preview</button><button type="button" class="pf-btn pf-green" id="pf-live">Save &amp; Publish live</button></div>`;

    $('#pf-title').oninput = ev => { it.title = ev.target.value; updateCounts(); };
    $('#pf-role').oninput = ev => { it.role = ev.target.value; updateCounts(); };
    $('#pf-desc').oninput = ev => { it.overview = ev.target.value; updateCounts(); };
    $('#pf-problem').oninput = ev => { it.challenge = ev.target.value; };
    $('#pf-strategy').oninput = ev => { it.strategy = ev.target.value; };
    $('#pf-result').oninput = ev => { it.results = ev.target.value; };
    $('#pf-link').oninput = ev => { it.link = ev.target.value.trim(); };
    $('#pf-cat').oninput = ev => { it.category = ev.target.value.trim(); };
    $('#pf-feat').onchange = ev => { it.featured = ev.target.checked; };
    const sk = $('#pf-skill-in');
    sk.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ',') { ev.preventDefault(); addSkill(sk.value); sk.value = ''; } };
    sk.onchange = () => { addSkill(sk.value); sk.value = ''; };
    $('#pf-close').onclick = () => { editing = null; composer = null; render(); };
    e.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { composer = composer === b.dataset.add ? null : b.dataset.add; drawComposer(); });
    const drop = $('#pf-drop');
    drop.addEventListener('dragover', ev => { if ([...(ev.dataTransfer?.types || [])].includes('Files')) { ev.preventDefault(); drop.classList.add('over'); } });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', ev => { if (!ev.dataTransfer?.files?.length) return; ev.preventDefault(); drop.classList.remove('over'); upload([...ev.dataTransfer.files]); });
    $('#pf-draft')?.addEventListener('click', () => save('draft'));
    $('#pf-unlive')?.addEventListener('click', () => save('unlive'));
    $('#pf-preview').onclick = () => save('preview');
    $('#pf-live').onclick = () => save('live');
    $('#pf-del')?.addEventListener('click', removeProject);
    drawSkills(); drawBlocks(); drawComposer(); updateCounts();
  }

  /* ---------- save / delete ---------- */
  async function save(mode) {
    const it = editing.item;
    const title = it.title.trim();
    if (!title) return showMsg('Please enter a project title.');
    if (it.overview.length > LIMITS.desc) return showMsg('The description is over 600 characters. Please shorten it.');
    if (mode === 'preview' || mode === 'live') {
      if (!it.overview.trim()) return showMsg('Please add a project description.');
      if (!it.skills.length) return showMsg('Please add at least one skill or deliverable.');
    }
    const w = mode === 'preview' ? window.open('', '_blank') : null;
    const out = clone(it);
    out.title = title; out.overview = it.overview.trim(); out.role = it.role.trim();
    out.status = (mode === 'preview' || mode === 'live') ? 'published' : 'draft';
    out.galleryUrls = imageBlocks(out).map(b => b.url);
    const fi = firstImage(out);
    if (!out.imageUrl || fi !== editing.origFirst) out.imageUrl = fi;
    const a = list();
    if (editing.isNew) {
      let id = slug(title), n = 2;
      while (a.some(x => x.id === id)) id = slug(title) + '-' + n++;
      out.id = id; a.unshift(out);
    } else {
      const idx = a.findIndex(x => x.id === editing.id);
      if (idx < 0) a.unshift(out); else a[idx] = out;
    }
    editing = {isNew: false, id: out.id, item: work(out), origFirst: firstImage(out)};
    try { await ctx.persist(); } catch (err) { if (w) w.close(); render(); return showMsg(err.message || 'Could not save.'); }
    render();
    if (mode === 'live' || mode === 'unlive') {
      try { await ctx.publishLive(); showMsg(mode === 'live' ? 'Saved and published — this project is live on your website now.' : 'Unpublished — this project is hidden from your website now (it is kept as a draft).', true); }
      catch (er) { showMsg('Saved to your draft, but publishing failed. Press Publish at the top right.'); }
      return;
    }
    showMsg(mode === 'preview' ? 'Saved to your draft website. The preview opened in a new tab — click Publish (top right) to make it live.' : 'Saved as a draft (hidden from visitors).', true);
    if (w) w.location = '/portfolio/' + encodeURIComponent(out.id) + '?preview=draft';
  }
  async function removeProject() {
    if (!editing || editing.isNew) return;
    const ok = await ctx.confirmModal({title: 'Delete this project?', text: 'It will be removed from your draft. You can still restore an earlier version from Publish & History.'});
    if (!ok) return;
    const id = editing.id;
    site().portfolio = list().filter(x => x.id !== id);
    (site().services || []).forEach(s => { s.relatedPortfolioIds = (s.relatedPortfolioIds || []).filter(v => v !== id); });
    editing = undefined; composer = null;
    try { await ctx.persist(); } catch (err) { ctx.notice(err.message, true); }
    render();
  }

  function render() {
    if (editing === undefined) { const first = list()[0]; if (first) open(first.id); else editing = null; }
    const panel = ctx.panel();
    panel.innerHTML = `${ctx.heading('Portfolio', 'Add, edit and arrange your projects. The first project in the list appears first on your website.')}<div class="pf-layout"><aside class="pf-list-card">${listHtml()}</aside><section class="pf-editor" id="pf-editor"></section></div>`;
    bindList(); drawEditor();
  }

  return {render};
}
