/* Phone home: the top box only. Admin → নাম, ছবি ও মেনু → "Phone top box design". '0' is the plain one. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[m]));
const I = {
  heart: '<path d="M12 20s-7.500-4.500-7.500-10a4.200 4.200 0 0 1 7.500-2.600A4.200 4.200 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10z"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  like: '<path d="M7 11v9H4v-9zM7 11l4-7c2 0 2.500 1.500 2 3.500L12.500 10H19a1.800 1.800 0 0 1 1.700 2.200l-1.500 6.300A2 2 0 0 1 17.300 20H7"/>',
  comment: '<path d="M4 5h16v11H9l-5 4z"/>',
  share: '<path d="M14 5l6 6-6 6v-4c-5 0-8 2-10 6 0-7 3-10 10-10z"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m20 20-4.200-4.200"/>',
  up: '<path d="m4 16 5-5 4 3 7-8M15 6h5v5"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  click: '<path d="m9 9 11 4-5 2-2 5zM5 5l2 2M4 11h3M11 4v3"/>'
};
const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

export const HERO_NAMES = ['সাধারণ', '১ ভিডিও প্লেয়ার', '২ চ্যানেল পেজ', '৩ সার্চে ১ নম্বর', '৪ ভিডিও কার্ড', '৫ গ্রোথ চার্ট', '৬ ঘুরন্ত আইকন', '৭ থাম্বনেইল', '৮ সাবস্ক্রাইব', '৯ অ্যানালিটিক্স', '১০ সোশ্যাল পোস্ট', '১১ লাইভ', '১২ নোটিফিকেশন', '১৩ শর্টস', '১৪ কমেন্ট', '১৫ প্লেলিস্ট', '১৬ ভিডিও এডিটর', '১৭ স্টোরি', '১৮ চ্যাট', '১৯ নিয়ন প্লে', '২০ আসল প্রমাণ'];

export function phoneHero(s, v) {
  const h = s.extras?.hero || {}, n = s.nav, photo = esc(s.brand.logoUrl || 'assets/hossain-ali-profile.webp'), name = esc(s.brand.name);
  const roles = String(h.byline || s.brand.tagline || '').split('·').map(x => x.trim()).filter(Boolean);
  const all = roles.map(esc).join(' · '), role = esc(roles[0] || '');
  const h1 = `<h1>${esc(h.title || '')} <em>${esc(h.titleAccent || '')}</em></h1>`;
  const p = `<p>${esc(String(h.lede || '').split('\n')[0])}</p>`;
  const cta = `<div class="pa-cta"><a class="pa-btn" href="/consultation">${esc(n.consultation || 'Free Consultation')}</a><a class="pa-btn line" href="/hire">${esc(n.hire || 'Hire Me')}</a></div>`;
  const kicker = `<small class="pa-kicker">${all}</small>`;
  const words = (h.keywords || []).filter(Boolean);
  const actions = `<div class="hr-actions">${[['like', 'Like'], ['comment', 'Comment'], ['share', 'Share'], ['bell', 'Subscribe']].map(([k, t]) => `<span>${ic(k)}${t}</span>`).join('')}</div>`;
  const bars = `<div class="hr-bars" aria-hidden="true">${[18, 26, 22, 34, 31, 45, 41, 58, 66, 63, 82, 100].map((x, i) => `<i style="height:${x}%;--d:${i * 70}ms"></i>`).join('')}</div>`;
  const D = {
    1: () => `<div class="hr-screen"><span class="hr-play">${ic('play')}</span>${h1}<div class="hr-line"><i></i></div></div>${kicker}${p}${cta}`,
    2: () => `<div class="hr-banner">${bars}</div><div class="hr-chan"><img src="${photo}" alt="${name}"><div><b>${name}</b><small>${role}</small></div></div>${h1}${p}${cta}<div class="hr-tabs"><a href="/portfolio">Videos</a><a href="/services">Services</a><a href="/testimonials">Reviews</a><a href="/about">About</a></div>`,
    3: () => `<div class="hr-search">${ic('search')}<span>${esc(words[0] || 'how to grow a youtube channel')}</span></div><div class="hr-rank"><b>#1</b><div><i></i><i></i></div></div>${h1}${p}${cta}`,
    4: () => `<div class="hr-thumb"><img src="${photo}" alt="${name}"><div>${h1}</div><span class="hr-play">${ic('play')}</span></div><div class="hr-chan"><img src="${photo}" alt=""><div><b>${name}</b><small>${all}</small></div></div>${p}${cta}`,
    5: () => `${kicker}${h1}<div class="hr-chart">${bars}<span>${ic('up')} Organic Growth</span></div>${p}${cta}`,
    6: () => `<div class="hr-orbit"><img src="${photo}" alt="${name}">${['play', 'like', 'comment', 'share', 'bell', 'up'].map((k, i) => `<i style="--i:${i}">${ic(k)}</i>`).join('')}</div>${h1}${kicker}${p}${cta}`,
    7: () => `<div class="hr-yt"><img src="${photo}" alt="${name}"><h1><span>${esc(h.title || '')}</span><em>${esc(h.titleAccent || '')}</em></h1><b>${ic('up')}</b></div>${kicker}${p}${cta}`,
    8: () => `<div class="hr-chan center"><img src="${photo}" alt="${name}"><div><b>${name}</b><small>${role}</small></div><a href="/consultation">${ic('bell')} Connect</a></div>${h1}${p}${actions}${cta}`,
    9: () => `${kicker}${h1}<div class="hr-studio">${[['eye', 'Views'], ['click', 'Click Rate'], ['clock', 'Watch Time']].map(([k, t], i) => `<div>${ic(k)}<span>${t}</span><svg class="spark" viewBox="0 0 60 24" preserveAspectRatio="none"><path pathLength="1" d="${['M2 20 14 17 24 19 36 11 46 12 58 3', 'M2 19 12 20 24 13 34 15 46 7 58 4', 'M2 21 16 15 26 16 38 9 48 8 58 2'][i]}"/></svg></div>`).join('')}</div>${p}${cta}`,
    10: () => `<div class="hr-chan"><img src="${photo}" alt="${name}"><div><b>${name}</b><small>${role}</small></div></div>${h1}${p}<div class="hr-tags">#YouTubeSEO #ChannelGrowth #ContentStrategy</div>${actions}${cta}`
  };
  const face = (cls = '') => `<img class="${cls}" src="${photo}" alt="${name}">`;
  const who = `<div class="hr-chan">${face()}<div><b>${name}</b><small>${role}</small></div></div>`;
  const steps = (h.steps || []).filter(Boolean);
  const proof = s.portfolio.find(x => x.status === 'published' && x.featured && x.imageUrl) || s.portfolio.find(x => x.status === 'published' && x.imageUrl);
  Object.assign(D, {
    11: () => `<div class="hr-live">${face()}<span class="hr-badge"><i></i>LIVE</span><div class="hr-hearts" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i style="--i:${i}">${ic(i % 2 ? 'like' : 'heart')}</i>`).join('')}</div></div>${h1}${kicker}${p}${cta}`,
    12: () => `<div class="hr-notes">${[['bell', 'New Subscriber', 'Someone joined your channel'], ['up', 'Your Video Is Rising', 'More people found it in search'], ['comment', 'New Comment', 'Someone asked about your video']].map(([k, t, d], i) => `<div style="--d:${i * 350}ms"><i>${ic(k)}</i><span><b>${t}</b><small>${d}</small></span></div>`).join('')}</div>${h1}${p}${cta}`,
    13: () => `<div class="hr-short">${face()}<div class="hr-side" aria-hidden="true">${['like', 'comment', 'share', 'bell'].map(k => `<i>${ic(k)}</i>`).join('')}</div><div class="hr-cap">${h1}<small>${name} · ${role}</small></div></div>${p}${cta}`,
    14: () => `<div class="hr-talk"><div class="q"><i>?</i><span><b>Creator</b>${esc(words[2] || 'why are my views dropping')}?</span></div><div class="a">${face()}<span><b>${name}</b>Let’s find out and fix it.</span></div></div>${h1}${p}${cta}`,
    15: () => `${h1}<div class="hr-list">${steps.map((t, i) => `<div style="--d:${i * 150}ms"><b>${i + 1}</b><i>${ic('play')}</i><span>${esc(t)}</span></div>`).join('')}</div>${p}${cta}`,
    16: () => `<div class="hr-edit"><div class="hr-view">${face()}<span class="hr-play">${ic('play')}</span></div><div class="hr-tracks" aria-hidden="true"><u></u>${[[30, 22, 40], [50, 45], [20, 30, 18, 26]].map(t => `<div>${t.map(w => `<i style="flex:${w}"></i>`).join('')}</div>`).join('')}</div></div>${h1}${p}${cta}`,
    17: () => `<div class="hr-story"><i></i><i></i><i></i></div><div class="hr-ring">${face()}</div><b class="hr-name">${name}</b>${h1}${kicker}${p}${cta}`,
    18: () => `${who}<div class="hr-chat"><div class="in">Hi! I want my channel to grow.</div><div class="out">${h1}</div><div class="in typing" aria-hidden="true"><i></i><i></i><i></i></div></div>${p}${cta}`,
    19: () => `<div class="hr-neon"><span class="hr-play">${ic('play')}</span></div>${h1}${kicker}${p}${cta}`,
    20: () => `${kicker}${h1}${proof ? `<a class="hr-proof" href="/portfolio/${encodeURIComponent(proof.id)}"><img src="${esc(proof.imageUrl)}" alt=""><span>${ic('eye')} ${esc(proof.title)}</span></a>` : ''}${p}${cta}`
  });
  return D[v] ? `<div class="hr hr${v}">${D[v]()}</div>` : `<div class="pa-glow pa-center">${kicker}${h1}${p}${cta}</div>`;
}
