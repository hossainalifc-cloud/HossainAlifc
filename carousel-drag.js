/* Drag / swipe with momentum for the auto-moving rows (tools, testimonials, credentials).
   The CSS animation keeps running as before; while a finger or mouse is involved we only move its timeline. */
const ROWS = '.marquee, .tm-marquee, .cr-marquee';
const BOOST = 1.6, MAX_SPEED = 4500, FRICTION = 0.9; /* release multiplier, px/s cap, seconds to slow down */
let live = null;

function timeline(row) {
  const track = row.firstElementChild, anim = track?.getAnimations?.().find(a => a.animationName);
  if (!anim) return null;
  const frames = anim.effect.getKeyframes(), pct = /(-?[\d.]+)%/.exec(frames[frames.length - 1].transform || '');
  const duration = anim.effect.getComputedTiming().duration, distance = pct ? Math.abs(pct[1]) / 100 * track.offsetWidth : 0;
  if (!duration || !distance) return null;
  return {anim, duration, msPerPx: duration / distance, base: distance / (duration / 1000)};
}
const wrap = (t, d) => ((t % d) + d) % d;
const move = (s, px) => { s.time = wrap(s.time + px * s.msPerPx, s.duration); s.anim.currentTime = s.time; }; /* px > 0 = leftwards */

/* Admin -> Slider Speed, 100 = normal */
const power = () => Math.min(3, Math.max(0.3, (Number(document.documentElement.dataset.swipePower) || 100) / 100));
function stop() { if (live) { cancelAnimationFrame(live.raf); live = null; } }

document.addEventListener('pointerdown', e => {
  const row = e.target.closest?.(ROWS);
  if (!row || e.button) return;
  const t = timeline(row); if (!t) return;
  stop();
  const s = live = {...t, row, id: e.pointerId, x: e.clientX, startX: e.clientX, dragged: false, down: true, speed: 0, samples: [[performance.now(), e.clientX]], time: wrap(Number(t.anim.currentTime) || 0, t.duration)};
  const hold = () => { if (live !== s || !s.down) return; s.anim.currentTime = s.time; s.raf = requestAnimationFrame(hold); }; /* finger down = stand still */
  hold();
});

document.addEventListener('pointermove', e => {
  const s = live; if (!s || !s.down || e.pointerId !== s.id) return;
  if (!s.dragged && Math.abs(e.clientX - s.startX) < 6) return;
  if (!s.dragged) {
    s.dragged = true; s.row.classList.add('dragging');
    s.row.setPointerCapture?.(s.id);
    document.querySelector('.tool-pop')?.remove();
    document.querySelectorAll('.tool-chip.on').forEach(c => c.classList.remove('on'));
    s.row.classList.remove('paused');
  }
  move(s, s.x - e.clientX); s.x = e.clientX;
  const now = performance.now(); s.samples.push([now, e.clientX]);
  while (s.samples.length > 2 && now - s.samples[0][0] > 100) s.samples.shift();
});

function release(e) {
  const s = live; if (!s || !s.down || e.pointerId !== s.id) return;
  s.down = false; cancelAnimationFrame(s.raf); s.row.classList.remove('dragging');
  if (!s.dragged) { live = null; return; }
  /* swallow the click that follows a drag, so a card does not open by accident */
  const block = ev => { ev.stopPropagation(); ev.preventDefault(); };
  s.row.addEventListener('click', block, {capture: true, once: true});
  setTimeout(() => s.row.removeEventListener('click', block, {capture: true}), 50);
  const [t0, x0] = s.samples[0], dt = (performance.now() - t0) / 1000;
  s.speed = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, dt > 0 ? (x0 - e.clientX) / dt * BOOST * power() : 0));
  let last = performance.now();
  /* the tools row also stops under a mouse; all three then wait there until it leaves */
  const resting = () => matchMedia('(hover: hover)').matches && s.row.matches(':hover');
  const spin = now => {
    if (live !== s) return;
    const step = Math.min(0.05, (now - last) / 1000); last = now;
    const target = resting() ? 0 : s.base;
    s.speed = target + (s.speed - target) * Math.exp(-step / FRICTION);
    move(s, s.speed * step);
    if (Math.abs(s.speed - target) > 3) s.raf = requestAnimationFrame(spin); else live = null;
  };
  s.raf = requestAnimationFrame(spin);
}
document.addEventListener('pointerup', release);
document.addEventListener('pointercancel', release);
document.addEventListener('dragstart', e => { if (e.target.closest?.(ROWS)) e.preventDefault(); });
