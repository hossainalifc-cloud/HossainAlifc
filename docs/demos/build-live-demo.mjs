/* Regenerates the single-file, self-contained live demo from your current site-data.js + config.js.
   Run: node docs/demos/build-live-demo.mjs */
import fs from 'node:fs';
import path from 'node:path';
import {DEFAULT_SITE} from '../../site-data.js';

const dir = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(dir, '../..');
const tpl = fs.readFileSync(path.join(dir, 'live-demo.template.html'), 'utf8');
const cfgSrc = fs.readFileSync(path.join(root, 'config.js'), 'utf8');
const cfg = {
  SUPABASE_URL: (cfgSrc.match(/SUPABASE_URL\s*:\s*"([^"]*)"/) || [])[1] || '',
  SUPABASE_ANON_KEY: (cfgSrc.match(/SUPABASE_ANON_KEY\s*:\s*"([^"]*)"/) || [])[1] || ''
};
const safe = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
const out = tpl.replace('__SITE_DATA__', safe(DEFAULT_SITE)).replace('__SITE_CONFIG__', safe(cfg));
fs.writeFileSync(path.join(dir, 'live-demo.html'), out);
fs.writeFileSync(path.join(dir, 'লাইভ ডেমো.html'), out);
console.log('লাইভ ডেমো.html generated (' + (out.length / 1024).toFixed(1) + ' KB) from site-data.js');
