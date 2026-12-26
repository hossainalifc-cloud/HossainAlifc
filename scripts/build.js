const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const item of fs.readdirSync(root,{withFileTypes:true})){
  if(['dist','node_modules','.git','supabase','tests','docs','scripts','.env','.env.example','.gitignore'].includes(item.name)||['server.js','package.json','package-lock.json','start_windows.bat'].includes(item.name)||/\.md$/i.test(item.name)) continue; /* internal files are not published */
  const src=path.join(root,item.name),dest=path.join(out,item.name);
  fs.cpSync(src,dest,{recursive:true});
}
/* Optional: inject public Supabase settings from environment variables (e.g. Vercel project settings)
   so config.js never has to be edited or committed with real values. Only the public URL and anon key are used. */
const env=process.env, cfg={SUPABASE_URL:env.SUPABASE_URL||env.VITE_SUPABASE_URL||'',SUPABASE_ANON_KEY:env.SUPABASE_ANON_KEY||env.VITE_SUPABASE_ANON_KEY||'',STORAGE_BUCKET:env.STORAGE_BUCKET||'site-media'};
if(/service_role/i.test(cfg.SUPABASE_ANON_KEY)||(cfg.SUPABASE_ANON_KEY.split('.')[1]&&/service_role/.test(Buffer.from(cfg.SUPABASE_ANON_KEY.split('.')[1],'base64').toString()))){console.error('ERROR: SUPABASE_ANON_KEY looks like a service_role key. Never put a service-role key in a website. Use the anon/public key.');process.exit(1);}
if(cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY){fs.writeFileSync(path.join(out,'config.js'),'/* Generated at build time from environment variables. Public values only. */\nwindow.SITE_CONFIG = '+JSON.stringify(cfg,null,2)+';\n');console.log('config.js generated from environment variables.');}
else console.log('No SUPABASE_URL/SUPABASE_ANON_KEY env vars: using config.js as-is (local preview mode if empty).');
/* Public website address: makes sitemap.xml, robots.txt, canonical and social-preview links absolute.
   Set SITE_URL (e.g. https://yourname.com) in the hosting environment variables. */
let siteUrl=String(env.SITE_URL||'').trim().replace(/\/+$/,'');
if(!siteUrl&&env.VERCEL_PROJECT_PRODUCTION_URL)siteUrl='https://'+env.VERCEL_PROJECT_PRODUCTION_URL;
if(siteUrl&&!/^https:\/\/[^\s/]+$/.test(siteUrl)){console.error('ERROR: SITE_URL must look like https://yourdomain.com (https, no path, no trailing slash).');process.exit(1);}
const rw=(file,fn)=>{const f=path.join(out,file);if(!fs.existsSync(f))return;fs.writeFileSync(f,fn(fs.readFileSync(f,'utf8')));};
if(siteUrl){
  rw('sitemap.xml',t=>t.replace(/https:\/\/YOUR-DOMAIN\.example/g,siteUrl));
  rw('robots.txt',t=>t.replace(/https:\/\/YOUR-DOMAIN\.example/g,siteUrl));
  rw('index.html',t=>t.replace('<link rel="canonical" href="/">','<link rel="canonical" href="'+siteUrl+'/">').replace('<meta property="og:url" content="/">','<meta property="og:url" content="'+siteUrl+'/">').replace('<meta property="og:image" content="assets/hossain-ali-profile.webp">','<meta property="og:image" content="'+siteUrl+'/assets/hossain-ali-profile.webp">'));
  console.log('Public address set to '+siteUrl+' (sitemap, robots, canonical, social preview).');
}else{
  /* never publish a sitemap that points to the placeholder domain */
  fs.rmSync(path.join(out,'sitemap.xml'),{force:true});
  rw('robots.txt',t=>t.replace(/^Sitemap:.*\r?\n?/mi,''));
  console.warn('WARNING: SITE_URL is not set, so no sitemap.xml was published and social-preview links stay relative. Set SITE_URL=https://your-domain before going live.');
}
/* Add every service, project and published article to the sitemap, so search engines can find them. */
(async()=>{
  const map=path.join(out,'sitemap.xml');
  if(siteUrl&&cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY&&fs.existsSync(map))try{
    const res=await fetch(cfg.SUPABASE_URL.replace(/\/+$/,'')+'/rest/v1/site_content?id=eq.main&select=content',{headers:{apikey:cfg.SUPABASE_ANON_KEY,Authorization:'Bearer '+cfg.SUPABASE_ANON_KEY},signal:AbortSignal.timeout(8000)});
    if(!res.ok)throw new Error('HTTP '+res.status);
    const c=(await res.json())[0]?.content||{};
    const pages=[...(c.services||[]).filter(s=>s.published!==false&&!s.parentId).map(s=>'/services/'+encodeURIComponent(s.id)),...(c.portfolio||[]).filter(p=>p.status==='published').map(p=>'/portfolio/'+encodeURIComponent(p.id)),...(c.blog||[]).filter(p=>p.status==='published').map(p=>'/blog/'+encodeURIComponent(p.id))];
    fs.writeFileSync(map,fs.readFileSync(map,'utf8').replace('</urlset>',pages.map(p=>'  <url><loc>'+siteUrl+p+'</loc></url>\n').join('')+'</urlset>'));
    console.log('Sitemap: added '+pages.length+' pages.');
  }catch(e){console.warn('Sitemap kept without extra pages:',e.message);}
  console.log('Static website built to dist/');
})();
