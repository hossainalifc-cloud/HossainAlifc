const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const item of fs.readdirSync(root,{withFileTypes:true})){
  if(['api','dist','node_modules','.git','supabase','tests','docs','scripts','.env','.env.example','.gitignore'].includes(item.name)||['server.js','package.json','package-lock.json','start_windows.bat'].includes(item.name)||/\.md$/i.test(item.name)) continue; /* internal files are not published */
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
/* On Vercel, point search engines at the address that is actually shared. A custom domain in SITE_URL wins. */
if(env.VERCEL&&(!siteUrl||/\.vercel\.app$/.test(siteUrl)))siteUrl='https://hossain-a.vercel.app';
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
/* Give every page its own HTML file with its own title, description and structured data,
   and list every service, project and published article in the sitemap. */
const asData=file=>'data:text/javascript;charset=utf-8,'+encodeURIComponent(fs.readFileSync(path.join(root,file),'utf8').replace(/from\s*'\.\/([\w-]+\.js)[^']*'/g,(m,dep)=>"from '"+asData(dep).replace(/'/g,'%27')+"'")).replace(/'/g,'%27');
const load=file=>import(asData(file));
const attr=t=>String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
(async()=>{
  const {DEFAULT_SITE}=await load('site-data.js'),{PAGE_SEO,pageSeo,structuredData,itemsFor}=await load('seo-pages.js');
  let c=DEFAULT_SITE;
  if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY){const file=fs.readFileSync(path.join(root,'config.js'),'utf8');for(const k of ['SUPABASE_URL','SUPABASE_ANON_KEY'])cfg[k]=(file.match(new RegExp(k+'\\s*:\\s*"([^"]*)"'))||[])[1]||'';}
  if(cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY)try{
    const res=await fetch(cfg.SUPABASE_URL.replace(/\/+$/,'')+'/rest/v1/site_content?id=eq.main&select=content',{headers:{apikey:cfg.SUPABASE_ANON_KEY,Authorization:'Bearer '+cfg.SUPABASE_ANON_KEY},signal:AbortSignal.timeout(8000)});
    if(!res.ok)throw new Error('HTTP '+res.status);
    const live=(await res.json())[0]?.content;
    if(live)c={...DEFAULT_SITE,...live};
  }catch(e){console.warn('Using built-in content for search pages:',e.message);}
  if(!siteUrl){console.log('Static website built to dist/');return;}
  const items=['services','portfolio','blog'].flatMap(s=>itemsFor(c,s).filter(x=>/^[a-z0-9_-]+$/i.test(x.id)&&!x.parentId).map(x=>'/'+s+'/'+x.id));
  const template=fs.readFileSync(path.join(out,'index.html'),'utf8');
  const code=String(c.seo?.googleVerification||'').trim();
  const verify=/^[A-Za-z0-9_-]{10,100}$/.test(code)?'<meta name="google-site-verification" content="'+code+'">':'';
  for(const route of ['/',...Object.keys(PAGE_SEO).map(k=>'/'+k),...items]){
    const page=pageSeo(c,route),title=page?.title||c.seo?.title||c.brand.name,desc=page?.description||c.seo?.description||'',url=siteUrl+route;
    const set=(html,re,value)=>html.replace(re,(m,a,b)=>a+value+b);
    let html=set(template,/(<title>)[^<]*(<\/title>)/,attr(title));
    html=set(html,/(<meta name="description" content=")[^"]*(")/,attr(desc));
    html=set(html,/(<meta property="og:title" content=")[^"]*(")/,attr(title));
    html=set(html,/(<meta property="og:description" content=")[^"]*(")/,attr(desc));
    html=set(html,/(<meta property="og:url" content=")[^"]*(")/,attr(url));
    html=set(html,/(<link rel="canonical" href=")[^"]*(")/,attr(url));
    html=set(html,/(<script type="application\/ld\+json" id="site-schema">)[\s\S]*?(<\/script>)/,JSON.stringify(structuredData(c,route,siteUrl)).replace(/</g,'\\u003c'));
    if(verify)html=html.replace('</head>',()=>'  '+verify+'\n</head>');
    const dir=path.join(out,...route.split('/').filter(Boolean));fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),html);
  }
  const map=path.join(out,'sitemap.xml');
  fs.writeFileSync(map,fs.readFileSync(map,'utf8').replace('</urlset>',()=>items.map(p=>'  <url><loc>'+siteUrl+p+'</loc></url>\n').join('')+'</urlset>'));
  console.log('Search pages written; sitemap: added '+items.length+' pages.');
  console.log('Static website built to dist/');
})().catch(e=>{console.error(e);process.exit(1);});
