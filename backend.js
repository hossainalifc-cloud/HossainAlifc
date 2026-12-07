let clientPromise;
export async function getSupabase() {
  const cfg = window.SITE_CONFIG || {};
  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) return null;
  if (!clientPromise) {
    clientPromise = import('https://esm.sh/@supabase/supabase-js@2.45.4').then(({createClient}) =>
      createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      })
    );
  }
  return clientPromise;
}

/* ---------- local (no-database) storage helpers ---------- */
const LS = { main:'ha_site_main', draft:'ha_site_draft', versions:'ha_site_versions', email:'ha_email_settings' };
const LOCAL_TABLES = { leads:'site_leads', bookings:'site_bookings', reviews:'site_reviews' };
function lsGet(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } }
function lsSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
function wantsPreview() { try { return new URLSearchParams(location.search).get('preview') === 'draft'; } catch { return false; } }

/* ---------- public site content ---------- */
export async function loadSiteContent(fallback) {
  const supabase = await getSupabase();
  if (!supabase) {
    const local = wantsPreview() ? (lsGet(LS.draft) || lsGet(LS.main)) : lsGet(LS.main);
    return {content: local || fallback, remote:false, draft: wantsPreview() && !!lsGet(LS.draft)};
  }
  if (wantsPreview()) {
    // Only a signed-in administrator can read the draft row (enforced by RLS); everyone else falls through to live content.
    const {data} = await supabase.from('site_content').select('content').eq('id','draft').maybeSingle();
    if (data?.content && Object.keys(data.content).length) return {content:data.content, remote:true, draft:true};
  }
  const {data,error} = await supabase.from('site_content').select('content').eq('id','main').maybeSingle();
  if (error) throw error;
  return {content:data?.content || fallback, remote:true};
}

/* ---------- admin: draft / publish / versions ---------- */
export async function loadAdminContent(fallback) {
  const supabase = await getSupabase();
  if (!supabase) {
    const live = lsGet(LS.main), draft = lsGet(LS.draft);
    return {live:live || fallback, draft:draft || live || fallback, remote:false};
  }
  const {data,error} = await supabase.from('site_content').select('id,content').in('id',['main','draft']);
  if (error) throw error;
  const live = data.find(r => r.id === 'main')?.content;
  const draft = data.find(r => r.id === 'draft')?.content;
  const has = c => c && Object.keys(c).length;
  return {live: has(live) ? live : fallback, draft: has(draft) ? draft : (has(live) ? live : fallback), remote:true};
}
export async function saveDraft(content) {
  const supabase = await getSupabase();
  if (!supabase) { if (!lsSet(LS.draft, content)) throw new Error('This browser has no free storage left for the local draft.'); return true; }
  const {error} = await supabase.from('site_content').upsert({id:'draft', content, updated_at:new Date().toISOString()});
  if (error) throw error;
  return true;
}
export async function publishSite(content, note='') {
  const supabase = await getSupabase();
  const entry = {note, created_at:new Date().toISOString()};
  if (!supabase) {
    lsSet(LS.main, content); lsSet(LS.draft, content);
    const versions = lsGet(LS.versions, []);
    versions.unshift({id:'local-' + Date.now(), ...entry, content});
    lsSet(LS.versions, versions.slice(0, 8));
    return true;
  }
  const now = new Date().toISOString();
  const {error} = await supabase.from('site_content').upsert([{id:'main', content, updated_at:now},{id:'draft', content, updated_at:now}]);
  if (error) throw error;
  await supabase.from('site_content_versions').insert({content, note});
  const {data:old} = await supabase.from('site_content_versions').select('id').order('created_at',{ascending:false}).range(30, 200);
  if (old?.length) await supabase.from('site_content_versions').delete().in('id', old.map(x => x.id));
  return true;
}
export async function listVersions() {
  const supabase = await getSupabase();
  if (!supabase) return lsGet(LS.versions, []).map(({content, ...rest}) => ({...rest, size:JSON.stringify(content).length}));
  const {data,error} = await supabase.from('site_content_versions').select('id,note,created_at').order('created_at',{ascending:false}).limit(30);
  if (error) throw error;
  return data;
}
export async function getVersion(id) {
  const supabase = await getSupabase();
  if (!supabase) return lsGet(LS.versions, []).find(v => v.id === id)?.content;
  const {data,error} = await supabase.from('site_content_versions').select('content').eq('id', id).maybeSingle();
  if (error) throw error;
  return data?.content;
}
// Kept for backward compatibility: writes straight to the live row.
export async function saveSiteContent(content) { return publishSite(content, 'Direct save'); }

/* ---------- media ---------- */
async function shrinkImage(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size < 250 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise(r => cv.toBlob(r, 'image/webp', .85));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', {type:blob.type}) : file;
  } catch { return file; }
}
export async function uploadMedia(file, folder='uploads') {
  file = await shrinkImage(file);
  const supabase = await getSupabase();
  if (!supabase) {
    if (file.size > 600 * 1024) throw new Error('Local preview mode keeps images inside this browser, so files must be under 600 KB. Connect Supabase for normal uploads.');
    return await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(new Error('Could not read the image.')); r.readAsDataURL(file); });
  }
  const bucket = window.SITE_CONFIG?.STORAGE_BUCKET || 'site-media';
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g,'-').toLowerCase();
  const path = `${folder}/${Date.now()}-${safeName}`;
  const {error} = await supabase.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type});
  if (error) throw error;
  const {data} = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

/* ---------- public form submissions ---------- */
export async function submitLead(payload) {
  const supabase = await getSupabase();
  if (!supabase) { appendLocal('site_leads',payload); return {local:true}; }
  const {error} = await supabase.from('leads').insert(payload);
  if (error) throw error;
  return {local:false};
}
export async function submitBooking(payload) {
  const supabase = await getSupabase();
  if (!supabase) { appendLocal('site_bookings',payload); return {local:true}; }
  const {error} = await supabase.from('bookings').insert(payload);
  if (error) throw error;
  return {local:false};
}
export async function submitReview(payload) {
  const supabase = await getSupabase();
  if (!supabase) { appendLocal('site_reviews',payload); return {local:true}; }
  const {error} = await supabase.from('reviews').insert({...payload,status:'pending'});
  if (error) throw error;
  return {local:false};
}
/* Local preview mode (no Supabase): reviews approved in the admin inbox of this browser */
export function localApprovedReviews() {
  return lsGet('site_reviews', []).filter(r => r && r.status === 'approved').map(r => ({id: r.id, client: r.client, project: r.project, rating: r.rating, text: r.text, created_at: r.created_at}))
    .sort((a, c) => String(c.created_at).localeCompare(String(a.created_at)));
}
export async function getConfirmedSlots(date) {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const {data,error} = await supabase.rpc('public_confirmed_booking_slots',{p_date:date});
  if (error) return [];
  return (data || []).map(row=>row.booking_time?.slice(0,5));
}
export async function appendLocal(key,value) {
  const all = JSON.parse(localStorage.getItem(key) || '[]');
  const defaultStatus = key === 'site_bookings' ? 'pending' : key === 'site_reviews' ? 'pending' : 'new';
  const now = new Date().toISOString();
  all.push({id:'local-' + Date.now() + '-' + Math.random().toString(36).slice(2,7), status:defaultStatus, created_at:now, ...value, local_created_at:now});
  localStorage.setItem(key,JSON.stringify(all));
}

/* ---------- admin: inbox data layer (works with Supabase or local preview) ---------- */
export async function listRows(table) {
  const supabase = await getSupabase();
  if (!supabase) return lsGet(LOCAL_TABLES[table], []).slice().sort((a,b) => String(b.created_at).localeCompare(String(a.created_at)));
  const {data,error} = await supabase.from(table).select('*').order('created_at',{ascending:false}).limit(1000);
  if (error) throw error;
  return data;
}
export async function updateRow(table, id, patch) {
  const supabase = await getSupabase();
  if (!supabase) {
    const rows = lsGet(LOCAL_TABLES[table], []);
    const row = rows.find(r => r.id === id);
    if (row) Object.assign(row, patch);
    lsSet(LOCAL_TABLES[table], rows); return true;
  }
  const {error} = await supabase.from(table).update(patch).eq('id', id);
  if (error) throw error;
  return true;
}
export async function deleteRow(table, id) {
  const supabase = await getSupabase();
  if (!supabase) { lsSet(LOCAL_TABLES[table], lsGet(LOCAL_TABLES[table], []).filter(r => r.id !== id)); return true; }
  const {error} = await supabase.from(table).delete().eq('id', id);
  if (error) throw error;
  return true;
}

/* ---------- admin: email notification settings ---------- */
export async function loadEmailSettings() {
  const supabase = await getSupabase();
  if (!supabase) return lsGet(LS.email, null);
  const {data,error} = await supabase.from('email_settings').select('settings').eq('id','main').maybeSingle();
  if (error) throw error;
  return data?.settings && Object.keys(data.settings).length ? data.settings : null;
}
export async function saveEmailSettings(settings) {
  const supabase = await getSupabase();
  if (!supabase) { lsSet(LS.email, settings); return true; }
  const {error} = await supabase.from('email_settings').upsert({id:'main', settings, updated_at:new Date().toISOString()});
  if (error) throw error;
  return true;
}
export async function sendTestEmail(to) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error('Test emails need a connected Supabase project with the notify function deployed.');
  const {data,error} = await supabase.functions.invoke('notify', {body:{test:true, to}});
  if (error) throw new Error(error.message || 'The notify function could not be reached. Deploy it first (see Email Notifications → setup).');
  if (data?.error) throw new Error(data.error);
  return data;
}

/* ---------- admin auth ---------- */
export async function adminSignIn(email,password) {
  const supabase = await getSupabase();
  if (!supabase) throw new Error('Supabase is not configured yet. See README → Supabase setup.');
  const {data,error} = await supabase.auth.signInWithPassword({email,password});
  if (error) throw error;
  const {data:admin,error:adminError} = await supabase.from('admin_users').select('user_id').eq('user_id',data.user.id).maybeSingle();
  if (adminError || !admin) { await supabase.auth.signOut(); throw new Error('This account is not authorized as a website administrator.'); }
  return data.user;
}
export async function getAdminSession() {
  const supabase = await getSupabase();
  if (!supabase) return {supabase:null,user:null};
  const {data:{session}} = await supabase.auth.getSession();
  if (!session?.user) return {supabase,user:null};
  const {data:admin,error} = await supabase.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle();
  if (error || !admin) { await supabase.auth.signOut(); return {supabase,user:null}; }
  return {supabase,user:session.user};
}
export async function adminSignOut() {
  const supabase = await getSupabase();
  if (supabase) await supabase.auth.signOut();
}
