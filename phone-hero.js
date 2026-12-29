/* Phone home: the top box only. Admin → নাম, ছবি ও মেনু → "Phone top box design". '0' is the plain one. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[m]));
const I = {
  camera: '<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1"/>',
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

export const HERO_NAMES = ['সাধারণ', '১ ভিডিও স্ক্রিন', '২ সার্চ র‍্যাংকিং', '৩ গ্রোথ রিপোর্ট', '৪ নিয়ন প্লে', '৫ তিন প্ল্যাটফর্ম', '৬ ইনস্টা গ্রেডিয়েন্ট', '৭ ফেসবুক নীল', '৮ বোল্ড পোস্টার', '৯ প্লেলিস্ট', '১০ সোশ্যাল অরবিট'];

/* No photo here on purpose: the owner's picture lives in the header, this box is about the platforms. */
export function phoneHero(s, v) {
  const h = s.extras?.hero || {}, n = s.nav;
  const roles = String(h.byline || s.brand.tagline || '').split('·').map(x => x.trim()).filter(Boolean);
  const h1 = `<h1>${esc(h.title || '')} <em>${esc(h.titleAccent || '')}</em></h1>`;
  const p = `<p>${esc(String(h.lede || '').split('\n')[0])}</p>`;
  const cta = `<div class="pa-cta"><a class="pa-btn" href="/consultation">${esc(n.consultation || 'Free Consultation')}</a><a class="pa-btn line" href="/hire">${esc(n.hire || 'Hire Me')}</a></div>`;
  const chips = `<div class="hr-chips">${roles.map(r => `<span>${esc(r)}</span>`).join('')}</div>`;
  const words = (h.keywords || []).filter(Boolean), steps = (h.steps || []).filter(Boolean);
  const bars = `<div class="hr-bars" aria-hidden="true">${[18, 26, 22, 34, 31, 45, 41, 58, 66, 63, 82, 100].map((x, i) => `<i style="height:${x}%;--d:${i * 70}ms"></i>`).join('')}</div>`;
  const NET = [['play', 'YouTube', 'yt'], ['like', 'Facebook', 'fb'], ['camera', 'Instagram', 'ig']];
  const nets = `<div class="hr-nets">${NET.map(([k, t, c]) => `<span class="${c}"><i>${ic(k)}</i>${t}</span>`).join('')}</div>`;
  const D = {
    1: () => `<div class="hr-screen"><span class="hr-play">${ic('play')}</span>${h1}<div class="hr-line"><i></i></div><div class="hr-ctrl" aria-hidden="true">${ic('play')}${ic('like')}${ic('comment')}${ic('share')}${ic('bell')}</div></div>${chips}${p}${cta}`,
    2: () => `<div class="hr-search">${ic('search')}<span>${esc(words[0] || 'how to grow a youtube channel')}</span></div>${[1, 2, 3].map(i => `<div class="hr-rank r${i}"><b>#${i}</b><u>${ic('play')}</u><div>${i === 1 ? '<strong>Your Video</strong><small>Title · Thumbnail · Tags</small>' : '<i></i><i></i>'}</div></div>`).join('')}${h1}${p}${cta}`,
    3: () => `${chips}${h1}<div class="hr-chart">${bars}<span>${ic('up')} Organic Growth</span></div><div class="hr-studio">${[['eye', 'Views'], ['click', 'Click Rate'], ['clock', 'Watch Time']].map(([k, t]) => `<div>${ic(k)}<span>${t}</span><b>↑</b></div>`).join('')}</div>${p}${cta}`,
    4: () => `<div class="hr-neon"><span class="hr-play">${ic('play')}</span></div>${h1}${chips}${p}${cta}`,
    5: () => `${nets}${h1}${p}${chips}${cta}`,
    6: () => `<div class="hr-float" aria-hidden="true"><i>${ic('camera')}</i><i>${ic('heart')}</i><i>${ic('comment')}</i></div>${h1}${p}${chips}${cta}`,
    7: () => `<div class="hr-react" aria-hidden="true"><i>${ic('like')}</i><i>${ic('heart')}</i><i>${ic('share')}</i></div>${h1}${p}${chips}${cta}`,
    8: () => `<div class="hr-poster"><span>${ic('play')} YouTube Growth</span><h1><span>${esc(h.title || '')}</span><em>${esc(h.titleAccent || '')}</em></h1></div>${p}${chips}${cta}`,
    9: () => `${h1}<div class="hr-list">${steps.map((t, i) => `<div style="--d:${i * 150}ms"><b>${i + 1}</b><i>${ic('play')}</i><span>${esc(t)}</span></div>`).join('')}</div>${p}${cta}`,
    10: () => `<div class="hr-orbit"><span class="hr-play">${ic('play')}</span>${['camera', 'like', 'comment', 'share', 'bell', 'up'].map((k, i) => `<i style="--i:${i}">${ic(k)}</i>`).join('')}</div>${h1}${chips}${p}${cta}`
  };
  return D[v] ? `<div class="hr hr${v}">${D[v]()}</div>` : `<div class="pa-glow pa-center"><small class="pa-kicker">${roles.map(esc).join(' · ')}</small>${h1}${p}${cta}</div>`;
}
