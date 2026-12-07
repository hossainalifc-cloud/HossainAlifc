/* Admin → Typography: independent controls for every text element, per device.
   Untouched properties are not written, so the original design stays exactly as it is.
   "Original" values are measured from the real public site (hidden frame) so sliders start where the design is. */
import {TYPO_ELEMENTS, DEVICES, PROPS, buildTypographyCss} from './typography.js?v=20261215';

const FALLBACK = {
  testimonialTitle: {size: 18, weight: 800, lineHeight: 1.28, letterSpacing: 0, align: 'left'},
  clientName: {size: 13, weight: 600, lineHeight: 1.5, letterSpacing: 0, align: 'left'},
  testimonialText: {size: 14, weight: 400, lineHeight: 1.6, letterSpacing: 0, align: 'left'}
};
const WIDTH = {desktop: 1280, tablet: 820, mobile: 390};

export function createTypographyEditor(ctx) {
  const {getSite, panel, esc, heading, notice, persist, jump} = ctx;
  const ui = {key: TYPO_ELEMENTS[0].key, device: 'desktop', busy: false, light: false};
  let originals = null, measuring = null;

  /* ---- measure the original design from the public site (no overrides applied) ---- */
  function measure() {
    if (originals) return Promise.resolve(originals);
    if (measuring) return measuring;
    measuring = new Promise(resolve => {
      const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.style.cssText = 'position:fixed;left:-20000px;top:0;height:900px;border:0;width:1280px;visibility:hidden';
      f.src = 'index.html?ha_measure=1'; document.body.append(f);
      const done = res => { f.remove(); originals = res; resolve(res); };
      const timer = setTimeout(() => done({}), 12000);
      f.onload = async () => {
        try {
          const doc = f.contentDocument, win = f.contentWindow, out = {};
          for (let i = 0; i < 40 && !doc.querySelector('.hx h1'); i++) await new Promise(r => setTimeout(r, 150));
          await new Promise(r => setTimeout(r, 600));
          for (const dev of DEVICES) {
            f.style.width = WIDTH[dev.key] + 'px'; await new Promise(r => setTimeout(r, 250));
            for (const el of TYPO_ELEMENTS) {
              const node = doc.querySelector(el.sel.join(','));
              if (!node) continue;
              const cs = win.getComputedStyle(node), fs = parseFloat(cs.fontSize);
              (out[el.key] ??= {})[dev.key] = {size: Math.round(fs * 10) / 10, weight: Number(cs.fontWeight) || 400,
                lineHeight: cs.lineHeight === 'normal' ? 1.2 : Math.round(parseFloat(cs.lineHeight) / fs * 100) / 100,
                letterSpacing: cs.letterSpacing === 'normal' ? 0 : Math.round(parseFloat(cs.letterSpacing) / fs * 1000) / 1000,
                align: ['left', 'center', 'right', 'justify'].includes(cs.textAlign) ? cs.textAlign : (cs.textAlign === 'start' ? 'left' : 'left'), color: rgbToHex(cs.color)};
            }
          }
          clearTimeout(timer); done(out);
        } catch (e) { clearTimeout(timer); done({}); }
      };
    });
    return measuring;
  }
  const rgbToHex = c => { const m = String(c).match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(n => Math.round(Number(n)).toString(16).padStart(2, '0')).join('') : '#ffffff'; };
  const orig = (key, dev) => originals?.[key]?.[dev] || originals?.[key]?.desktop || FALLBACK[key] || {size: 16, weight: 400, lineHeight: 1.5, letterSpacing: 0, align: 'left', color: '#ffffff'};

  const store = () => { const s = getSite(); return s.typography ??= {}; };
  const val = (key, dev, prop) => store()[key]?.[dev]?.[prop];
  function setVal(key, dev, prop, v) {
    const t = store(); const empty = v === '' || v === null || v === undefined;
    if (empty) { if (t[key]?.[dev]) { delete t[key][dev][prop]; if (!Object.keys(t[key][dev]).length) delete t[key][dev]; if (!Object.keys(t[key]).length) delete t[key]; } return; }
    ((t[key] ??= {})[dev] ??= {})[prop] = v;
  }
  const edited = key => DEVICES.some(d => Object.keys(store()[key]?.[d.key] || {}).length);

  function control(prop, def) {
    const meta = PROPS[prop], cur = val(ui.key, ui.device, prop), o = orig(ui.key, ui.device)[prop], set = cur !== undefined && cur !== '';
    const shown = set ? cur : (o ?? '');
    const state = `<span class="ty-state ${set ? 'custom' : ''}">${set ? 'Custom' : 'Original'}</span>`;
    let input;
    if (prop === 'align') input = `<select data-prop="align"><option value="">Original (${esc(o || 'left')})</option>${meta.options.map(a => `<option value="${a}" ${cur === a ? 'selected' : ''}>${a[0].toUpperCase() + a.slice(1)}</option>`).join('')}</select>`;
    else if (prop === 'color') input = `<div class="ty-color"><input type="color" data-prop="color" value="${esc(set ? cur : (o || '#ffffff'))}"><span>${esc(set ? cur : 'Original ' + (o || ''))}</span></div>`;
    else if (prop === 'weight') input = `<select data-prop="weight"><option value="">Original (${esc(o)})</option>${[300, 400, 500, 600, 700, 800, 900].map(w => `<option value="${w}" ${Number(cur) === w ? 'selected' : ''}>${w} ${({300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi-bold', 700: 'Bold', 800: 'Extra-bold', 900: 'Black'})[w]}</option>`).join('')}</select>`;
    else input = `<div class="ty-slider"><input type="range" data-prop="${prop}" min="${meta.min}" max="${meta.max}" step="${meta.step}" value="${shown === '' ? meta.min : shown}"><input type="number" data-prop-num="${prop}" min="${meta.min}" max="${meta.max}" step="${meta.step}" value="${shown}" aria-label="${meta.label} value">${meta.unit ? `<em>${meta.unit}</em>` : ''}</div>`;
    return `<div class="ty-row"><label>${meta.label}</label>${input}${state}<button type="button" class="ty-reset" data-reset="${prop}" ${set ? '' : 'disabled'} title="Back to the original value">Reset</button></div>`;
  }

  function sampleStyle() {
    const d = {...orig(ui.key, ui.device)}; for (const p of Object.keys(PROPS)) { const v = val(ui.key, ui.device, p); if (v !== undefined && v !== '') d[p] = v; }
    return `font-size:${d.size}px;font-weight:${d.weight};line-height:${d.lineHeight};letter-spacing:${d.letterSpacing}em;text-align:${d.align};color:${d.color || 'inherit'}`;
  }

  const current = () => { const d = {...orig(ui.key, ui.device)}; for (const p of Object.keys(PROPS)) { const v = val(ui.key, ui.device, p); if (v !== undefined && v !== '') d[p] = v; } return d; };
  const readout = () => { const d = current(); return `<span><b>${esc(d.size)}</b> px</span><span>weight <b>${esc(d.weight)}</b></span><span>line <b>${esc(d.lineHeight)}</b></span><span>spacing <b>${esc(d.letterSpacing)}</b> em</span>`; };
  const FRAME = {desktop: '100%', tablet: '560px', mobile: '320px'};
  const LONG = new Set(['paragraph', 'description', 'testimonialText', 'credentialText']);
  const sampleText = el => LONG.has(el.key) ? `${el.sample} ${el.sample} ${el.sample}` : `${el.sample} ${el.sample}`;
  const previewHtml = el => `<aside class="ty-preview" aria-label="Live preview"><div class="ty-pv-head"><b>Live preview</b><span class="ty-pv-dev">${esc(DEVICES.find(d => d.key === ui.device).label)}</span><button type="button" class="ty-pv-theme" id="ty-theme" title="Switch preview background">${ui.light ? '☀ Light' : '☾ Dark'}</button></div>
      <div class="ty-stage ${ui.light ? 'light' : ''}"><div class="ty-frame" style="max-width:${FRAME[ui.device]}"><div class="ty-sample" style="${sampleStyle()}">${esc(sampleText(el))}</div></div></div>
      <div class="ty-readout" id="ty-readout">${readout()}</div><p class="ty-pv-note">Drag a slider and watch the text change here. “Original” values keep the website's current design.</p></aside>`;

  function render() {
    const el = TYPO_ELEMENTS.find(e => e.key === ui.key), groups = [...new Set(TYPO_ELEMENTS.map(e => e.group))];
    panel().innerHTML = `${heading('Typography', 'Set the size, weight, spacing and alignment of each text element independently for desktop, tablet and mobile. Anything you do not change keeps the original design.', true)}
    <div class="ty-layout"><aside class="panel-card ty-list" aria-label="Text elements">${groups.map(g => `<div class="ty-group">${esc(g)}</div>${TYPO_ELEMENTS.filter(e => e.group === g).map(e => `<button type="button" class="ty-item ${e.key === ui.key ? 'on' : ''}" data-key="${e.key}">${esc(e.label)}${edited(e.key) ? '<i title="Customised"></i>' : ''}</button>`).join('')}`).join('')}</aside>
    <section class="panel-card ty-editor"><h2>${esc(el.label)}</h2><p class="panel-desc ty-where">Affects only: <code>${esc(el.sel.join('  ·  '))}</code></p>
      <div class="ty-tabs" role="tablist">${DEVICES.map(d => `<button type="button" role="tab" aria-selected="${d.key === ui.device}" class="ty-tab ${d.key === ui.device ? 'on' : ''}" data-device="${d.key}">${d.label}<small>${d.key === 'desktop' ? 'all screens' : d.key === 'tablet' ? '≤ 1024px' : '≤ 640px'}</small></button>`).join('')}</div>
      <p class="save-hint">${ui.device === 'desktop' ? 'Desktop values apply everywhere unless a tablet or mobile value overrides them.' : `${ui.device === 'tablet' ? 'Tablet' : 'Mobile'} values override the desktop value on these screens only.`}${originals && !Object.keys(originals).length ? ' (Original values could not be measured; defaults shown are estimates.)' : ''}</p>
      <div class="ty-split"><div class="ty-controls">${['size', 'weight', 'lineHeight', 'letterSpacing', 'align', 'color'].map(control).join('')}</div>${previewHtml(el)}</div>
      <div class="save-row"><button type="button" class="btn" id="ty-publish">Save &amp; Publish live</button><button type="button" class="btn" id="ty-save">Save Draft</button><button type="button" class="btn secondary" id="ty-preview">Save &amp; preview on website</button><button type="button" class="btn ghost" id="ty-reset-el">Reset this element</button><button type="button" class="btn ghost" id="ty-reset-all">Reset all typography</button></div><div class="tmx-msg" id="ty-msg" role="status"></div></section></div>`;
    bind();
  }

  async function save(openPreview) {
    if (ui.busy) return; ui.busy = true; const m = panel().querySelector('#ty-msg');
    try { await persist(); m.className = 'tmx-msg ok'; m.textContent = 'Typography saved to your draft. Click Publish to make it live.'; if (openPreview) window.open('index.html?preview=draft', '_blank', 'noopener'); }
    catch (e) { m.className = 'tmx-msg err'; m.textContent = 'Could not save: ' + e.message; }
    ui.busy = false;
  }

  function bind() {
    const root = panel();
    root.querySelectorAll('[data-key]').forEach(b => b.onclick = () => { ui.key = b.dataset.key; render(); });
    root.querySelectorAll('[data-device]').forEach(b => b.onclick = () => { ui.device = b.dataset.device; render(); });
    const refresh = () => { const sm = root.querySelector('.ty-sample'); if (sm) sm.setAttribute('style', sampleStyle()); const ro = root.querySelector('#ty-readout'); if (ro) ro.innerHTML = readout(); };
    root.querySelector('.ty-controls').oninput = e => {
      const t = e.target, prop = t.dataset.prop || t.dataset.propNum; if (!prop) return;
      let v = t.value; if (prop === 'align' || prop === 'color') v = t.value; else if (v !== '') v = Number(v);
      if (prop === 'weight' && v === 0) v = '';
      setVal(ui.key, ui.device, prop, v);
      if (t.dataset.prop && t.type === 'range') { const n = t.parentElement.querySelector('[data-prop-num]'); if (n) n.value = t.value; }
      if (t.dataset.propNum) { const r = t.parentElement.querySelector('[data-prop]'); if (r) r.value = t.value; }
      refresh();
    };
    root.querySelector('.ty-controls').onchange = e => { if (e.target.matches('select,input[type=color],input[type=number],input[type=range]')) render(); };
    root.querySelectorAll('[data-reset]').forEach(b => b.onclick = () => { setVal(ui.key, ui.device, b.dataset.reset, ''); render(); });
    root.querySelector('#ty-save').onclick = () => save(false);
    root.querySelector('#ty-theme').onclick = () => { ui.light = !ui.light; render(); };
    root.querySelector('#ty-publish').onclick = async () => { if (ui.busy) return; ui.busy = true; const m = root.querySelector('#ty-msg'); try { await persist(); await ctx.publishLive(); m.className = 'tmx-msg ok'; m.textContent = 'Saved and published — the new text sizes are live on your website now.'; } catch (e) { m.className = 'tmx-msg err'; m.textContent = 'Could not publish: ' + e.message; } ui.busy = false; };
    root.querySelector('#ty-preview').onclick = () => save(true);
    root.querySelector('#ty-reset-el').onclick = () => { delete store()[ui.key]; render(); };
    root.querySelector('#ty-reset-all').onclick = async () => { if (await ctx.confirmModal({title: 'Reset all typography?', text: 'Every text element returns to the original design in your draft.', confirmLabel: 'Reset all'})) { getSite().typography = {}; render(); } };
    const sv = root.querySelector('#save-site'); if (sv) sv.onclick = () => save(false);
  }
  return {render: async () => { render(); await measure(); if (document.querySelector('.ty-layout')) render(); }};
}
