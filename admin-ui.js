/* Shared admin UI helpers (v2.9): the "list on the left, editor on the right" style used by Portfolio,
   Reviews and every other collection. Drag-to-reorder, the animated editor and small utilities. */

/* Drag a row to a new position. onMove(fromIndex, toIndex) receives positions inside the container's rows. */
export function sortable(container, rowSel, onMove) {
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

/* Re-run the "editor slides in" animation on an element that stays in the page. */
export function replay(el, cls = 'pf-anim') {
  if (!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
}

export const initials = s => String(s || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => Array.from(w)[0]).join('').toUpperCase() || '•';
export const clone = o => JSON.parse(JSON.stringify(o));
export const safeUrl = (u = '') => { const s = String(u || '').trim(); return /^(https?:\/\/|data:image\/(png|jpe?g|webp|gif);base64,|\/|assets\/)/i.test(s) ? s : ''; };

/* A colour for an initials badge that is always the same for the same text. */
export function tint(text) {
  let h = 0; for (const ch of String(text || '')) h = (h * 31 + ch.codePointAt(0)) % 360;
  return `hsl(${h} 45% 36%)`;
}
