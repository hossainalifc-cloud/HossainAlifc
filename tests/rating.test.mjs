import test from 'node:test';
import assert from 'node:assert/strict';
import {computeRatingStats, collectPublicTestimonials, isPublicTestimonial, normalizeTestimonial} from '../testimonials-core.js';
import {SAMPLE_TESTIMONIALS} from '../testimonial-samples.js';
import {upgradeContent} from '../upgrade.js';
import {buildTypographyCss, buildSectionCss} from '../typography.js';

const rec = (id, rating, extra = {}) => ({id, project: 'P' + id, client: 'C' + id, text: 'Review ' + id, rating, status: 'published', ...extra});
const stats = list => computeRatingStats(collectPublicTestimonials(list));

test('spec example: ten 5-star + one 4-star = 4.909 -> "4.9", 11 reviews', () => {
  const s = stats([...Array.from({length: 10}, (_, i) => rec('a' + i, 5)), rec('b', 4)]);
  assert.equal(s.count, 11); assert.equal(s.sum, 54);
  assert.ok(Math.abs(s.average - 54 / 11) < 1e-12);   /* unrounded value kept internally */
  assert.equal(s.display, '4.9');
  assert.deepEqual(s.distribution, {5: 10, 4: 1, 3: 0, 2: 0, 1: 0});
});
test('no eligible ratings -> count 0, average null (UI shows "No Ratings Yet")', () => {
  const s = stats([]); assert.equal(s.count, 0); assert.equal(s.average, null);
});
test('excludes drafts, unpublished, disabled, samples and invalid ratings', () => {
  const s = stats([rec(1, 5), rec(2, 5, {status: 'draft'}), rec(3, 5, {status: 'unpublished'}), rec(4, 5, {enabled: false}), rec(5, 5, {isSample: true}), rec(6, 0), rec(7, 6), rec(8, 'x'), rec(9, 3)]);
  assert.equal(s.count, 2); assert.equal(s.sum, 8); assert.equal(s.display, '4.0');
});
test('unrated published review is shown but not counted', () => {
  const list = collectPublicTestimonials([rec(1, 5), rec(2, null)]);
  assert.equal(list.length, 2); assert.equal(computeRatingStats(list).count, 1);
});
test('duplicates (same id or identical content) do not inflate the count', () => {
  const s = stats([rec(1, 5), rec(1, 5), {...rec(2, 5), id: 'other', client: 'C1', project: 'P1', text: 'Review 1'}]);
  assert.equal(s.count, 1);
});
test('visitor-approved database reviews are included once and de-duplicated', () => {
  const remote = [{id: 'x1', client: 'Zed', project: 'SEO', rating: 4, text: 'Nice'}, {id: 'x2', client: 'C1', project: 'P1', text: 'Review 1', rating: 5}];
  assert.equal(computeRatingStats(collectPublicTestimonials([rec(1, 5)], remote)).count, 2);
});
test('rating updates when records are added, edited, unpublished and deleted', () => {
  let l = [rec(1, 5), rec(2, 5)]; assert.equal(stats(l).display, '5.0');
  l.push(rec(3, 1)); assert.equal(stats(l).display, '3.7');           /* add */
  l[2].rating = 4; assert.equal(stats(l).display, '4.7');              /* edit */
  l[0].status = 'unpublished'; assert.equal(stats(l).count, 2);        /* unpublish */
  l[0].status = 'published'; assert.equal(stats(l).count, 3);          /* republish */
  l = l.slice(1); assert.equal(stats(l).count, 2);                     /* delete */
});
test('legacy "approved" records become published and genuine', () => {
  const t = normalizeTestimonial({name: 'Old', category: 'SEO', text: 'Hi', rating: 5, status: 'approved'}, 0);
  assert.equal(t.status, 'published'); assert.ok(isPublicTestimonial(t));
});
test('20 sample records: exact content, 5 stars, unpublished, never public or counted', () => {
  assert.equal(SAMPLE_TESTIMONIALS.length, 20);
  assert.equal(new Set(SAMPLE_TESTIMONIALS.map(s => s.id)).size, 20);
  for (const s of SAMPLE_TESTIMONIALS) { assert.equal(s.rating, 5); assert.equal(s.status, 'draft'); assert.equal(s.isSample, true); assert.ok(s.project && s.client && s.text.length > 100); }
  assert.equal(SAMPLE_TESTIMONIALS[0].client, 'Daniel Carter'); assert.equal(SAMPLE_TESTIMONIALS[19].project, 'Paid Advertising & Performance Marketing');
  assert.equal(stats(SAMPLE_TESTIMONIALS).count, 0);
  assert.equal(stats(SAMPLE_TESTIMONIALS.map(s => ({...s, status: 'published'}))).count, 0);   /* even if wrongly "published" */
});
test('upgradeContent adds the 5 genuine Upwork reviews once, drops fictional samples, never reseeds after deletion', () => {
  const a = upgradeContent({testimonials: [rec('mine', 5), ...SAMPLE_TESTIMONIALS]});
  assert.equal(a.testimonials.length, 6);                                   /* 5 Upwork + mine, no samples */
  assert.ok(a.testimonials.every(t => !t.isSample)); assert.equal(a.testimonials[5].id, 'mine');
  assert.ok(a.testimonials.slice(0, 5).every(t => t.status === 'published' && t.rating === 5 && t.source === 'Upwork' && t.client));
  assert.equal(stats(collectPublicTestimonials(a.testimonials)).count, 6);
  const b = upgradeContent(a); assert.equal(b.testimonials.length, 6);
  const deleted = {...a, testimonials: []}; assert.equal(upgradeContent(deleted).testimonials.length, 0);
});
test('typography CSS only emits explicitly set values, per device, scoped per element', () => {
  assert.equal(buildTypographyCss({}), '');
  const css = buildTypographyCss({toolsHeading: {desktop: {size: 24}, mobile: {size: 18, weight: 600}}});
  assert.match(css, /\.fx-tools \.fx-tools-title\{font-size:24px !important/);
  assert.match(css, /@media \(max-width:640px\)/);
  assert.doesNotMatch(css, /\.hx h1/);
  assert.doesNotMatch(buildTypographyCss({mainHeading: {desktop: {size: 40, color: 'red; background:url(x)'}}}), /background/);   /* injection-safe */
});
test('section CSS is limited to known sections and clamps values', () => {
  const css = buildSectionCss({'home-faq': {paddingTop: 9999}, evil: {paddingTop: 5}});
  assert.match(css, /#home-faq/); assert.match(css, /240px/); assert.doesNotMatch(css, /evil/);
});

test('draft-preview option shows samples but live (default) never does', () => {
  const list = collectPublicTestimonials(SAMPLE_TESTIMONIALS);            /* live */
  assert.equal(list.length, 0);
  const pv = collectPublicTestimonials(SAMPLE_TESTIMONIALS, [], {includeSamples: true});   /* admin draft preview */
  assert.equal(pv.length, 20);
  assert.equal(computeRatingStats(pv).count, 0);                           /* default stats still exclude samples */
  assert.equal(computeRatingStats(pv, {includeSamples: true}).display, '5.0');
});

/* ---------- v2.9: bulk "Publish all genuine" ---------- */
import {planBulkPublish, isSampleText} from '../testimonials-core.js';
const SAMPLE_TEXTS = SAMPLE_TESTIMONIALS.map(s => s.text);
test('bulk publish: replaced sample records are published, untouched sample text is never published', () => {
  const list = SAMPLE_TESTIMONIALS.map(s => ({...s}));
  list[0] = {...list[0], text: 'Hossain doubled our watch time in two months. Real client words.'};   /* user replaced the text */
  list[1] = {...list[1], text: 'Another genuine review pasted from Upwork.', rating: null};            /* no star rating */
  list[2] = {...list[2], text: 'Genuine but disabled.', enabled: false};
  const {publish, skipped} = planBulkPublish(list, SAMPLE_TEXTS);
  assert.deepEqual(publish.map(t => t.id), ['sample-01']);
  assert.equal(skipped.length, 19);
  assert.equal(skipped.filter(s => s.why === 'still the fictional sample text').length, 17);
  assert.ok(skipped.some(s => s.why === 'no star rating') && skipped.some(s => s.why === 'disabled'));
});
test('bulk publish: already-public reviews are left alone; incomplete ones are skipped', () => {
  const {publish, skipped} = planBulkPublish([rec(1, 5), rec(2, 4, {status: 'draft'}), rec(3, 5, {status: 'draft', client: ''})], SAMPLE_TEXTS);
  assert.deepEqual(publish.map(t => String(t.id)), ['2']); assert.equal(skipped.length, 1);
});
test('isSampleText ignores case and spacing only', () => {
  assert.ok(isSampleText('  ' + SAMPLE_TEXTS[0].toUpperCase().replace(/ /g, '   '), SAMPLE_TEXTS));
  assert.ok(!isSampleText(SAMPLE_TEXTS[0] + ' Plus real words.', SAMPLE_TEXTS));
});
test('source and date are optional and kept by normalizeTestimonial', () => {
  const t = normalizeTestimonial({id: 'x', client: 'A', text: 'B', source: ' Upwork ', date: 'Oct 2026'});
  assert.equal(t.source, 'Upwork'); assert.equal(t.date, 'Oct 2026'); assert.equal(normalizeTestimonial({id: 'y'}).source, '');
});
