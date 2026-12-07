/* Pure testimonial logic (no DOM): normalising records, deciding which are public, and the
   automatic rating summary. Used by the public site, the admin panel and the automated tests. */

export const STATUSES = ['draft', 'published', 'unpublished'];

const clean = v => String(v ?? '').trim();

/* Accepts records saved by older versions (status "approved"/"pending"/"rejected", no id). */
export function normalizeTestimonial(raw, index = 0) {
  const t = {...(raw || {})};
  t.id = clean(t.id) || 'legacy-' + (index + 1);
  t.project = clean(t.project ?? t.category);
  t.client = clean(t.client ?? t.name);
  t.text = clean(t.text ?? t.review);
  t.avatarUrl = clean(t.avatarUrl);
  t.source = clean(t.source).slice(0, 40);   /* optional: where the review came from, e.g. "Upwork" */
  t.date = clean(t.date).slice(0, 30);       /* optional: free text, e.g. "Oct 2026" */
  const r = Number(t.rating);
  t.rating = Number.isInteger(r) && r >= 1 && r <= 5 ? r : null;
  const s = clean(t.status).toLowerCase();
  t.status = s === 'approved' ? 'published' : s === 'pending' ? 'draft' : s === 'rejected' ? 'unpublished' : STATUSES.includes(s) ? s : 'draft';
  t.enabled = t.enabled !== false;
  t.isSample = t.isSample === true;
  delete t.category; delete t.name; delete t.review;
  return t;
}

/* Visible on the public website: published, enabled, genuine (not a sample), and has real content. */
/* opts.includeSamples is used ONLY by the signed-in admin's draft preview, so you can see the section filled in.
   It is never used for the public website. */
export function isPublicTestimonial(t, opts = {}) {
  if (!t || t.enabled === false || !clean(t.client) || !clean(t.text)) return false;
  if (t.isSample === true) return opts.includeSamples === true;
  return t.status === 'published';
}
/* Counts toward the public rating: public AND a valid whole-number rating from 1 to 5. */
export function isRatedTestimonial(t, opts = {}) {
  return isPublicTestimonial(t, opts) && Number.isInteger(t.rating) && t.rating >= 1 && t.rating <= 5;
}
const signature = t => [t.client, t.project, t.text].map(x => clean(x).toLowerCase().replace(/\s+/g, ' ')).join('|');

/* Merge site-owned testimonials with visitor reviews approved in the database, without duplicates. */
export function collectPublicTestimonials(siteTestimonials = [], remoteApproved = [], opts = {}) {
  const seenId = new Set(), seenSig = new Set(), out = [];
  const add = t => {
    if (!isPublicTestimonial(t, opts) || seenId.has(t.id)) return;
    const sig = signature(t); if (seenSig.has(sig)) return;
    seenId.add(t.id); seenSig.add(sig); out.push(t);
  };
  (siteTestimonials || []).map(normalizeTestimonial).forEach(add);
  (remoteApproved || []).map((r, i) => normalizeTestimonial({id: 'db-' + (r.id ?? i), project: r.project, client: r.client, text: r.text, rating: r.rating, status: 'published'}, i)).forEach(add);
  return out;
}

/* Average = sum of eligible star ratings / number of eligible rated testimonials (unrounded);
   only the display string is rounded to one decimal. */
export function computeRatingStats(publicTestimonials = [], opts = {}) {
  const rated = publicTestimonials.filter(t => isRatedTestimonial(t, opts));
  const distribution = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};
  let sum = 0;
  for (const t of rated) { distribution[t.rating]++; sum += t.rating; }
  const count = rated.length;
  const average = count ? sum / count : null;
  return {count, sum, average, display: average === null ? '' : average.toFixed(1), distribution};
}

/* ---------- bulk publish (admin) ---------- */
const norm = v => clean(v).toLowerCase().replace(/\s+/g, ' ');
/* True when the text is still exactly one of the built-in FICTIONAL sample reviews (untouched). */
export const isSampleText = (text, sampleTexts = []) => { const n = norm(text); return !!n && sampleTexts.some(s => norm(s) === n); };
/* Decides which records a "Publish all genuine" click would publish. A record is skipped when it is
   still the untouched fictional sample text, incomplete (title/client/text/rating missing) or deliberately disabled. */
export function planBulkPublish(list = [], sampleTexts = []) {
  const publish = [], skipped = [];
  for (const t of list) {
    if (t.status === 'published' && t.isSample !== true) continue;                 /* already public */
    if (isSampleText(t.text, sampleTexts)) { skipped.push({t, why: 'still the fictional sample text'}); continue; }
    if (t.enabled === false) { skipped.push({t, why: 'disabled'}); continue; }
    if (!clean(t.project) || !clean(t.client) || !clean(t.text)) { skipped.push({t, why: 'title, client name or review text is empty'}); continue; }
    if (!(Number.isInteger(t.rating) && t.rating >= 1 && t.rating <= 5)) { skipped.push({t, why: 'no star rating'}); continue; }
    publish.push(t);
  }
  return {publish, skipped};
}
