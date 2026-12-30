// Some records give only a name. Look it up on WordPress.org and accept only an exact match of the whole name. Writes slugs.json; confirm.mjs then compares each address with the name in the plugin's description file.
import fs from 'fs';
import crypto from 'crypto';
const table = JSON.parse(fs.readFileSync('table.json', 'utf8')).filter((r) => r.why === 'no address on WordPress.org' && r.product);
const cand = Object.fromEntries(JSON.parse(fs.readFileSync('candidates.json', 'utf8')).map((x) => [x.id, x]));
const norm = (s) => s.replace(/&#8211;|&#x2013;|&ndash;|–|—/g, '-').replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&[^;\s]+;/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const out = fs.existsSync('slugs.json') ? JSON.parse(fs.readFileSync('slugs.json', 'utf8')) : {};
for (const r of table) {
  if (out[r.id]) continue;
  const type = / theme (for|is)/i.test(cand[r.id].text) ? 'theme' : 'plugin';
  const u = `https://api.wordpress.org/${type}s/info/1.2/?action=query_${type}s&request[search]=${encodeURIComponent(r.product)}&request[per_page]=20&request[fields][description]=0&request[fields][sections]=0&request[fields][icons]=0&request[fields][banners]=0&request[fields][screenshots]=0`;
  const f = `cache/find-${crypto.createHash('sha1').update(u).digest('hex').slice(0, 16)}.txt`;
  let t; if (fs.existsSync(f)) t = fs.readFileSync(f, 'utf8'); else { const q = await fetch(u, { headers: { 'User-Agent': 'public-register-research/1.0' }, signal: AbortSignal.timeout(30000) }).catch(() => null); if (!q?.ok) { console.log(r.id, 'no answer'); continue; } t = await q.text(); fs.writeFileSync(f, t); await new Promise((s) => setTimeout(s, 250)); }
  const list = JSON.parse(t)[type + 's'] || []; const want = norm(r.product);
  const hit = list.filter((p) => norm(p.name) === want || p.slug.replace(/-/g, ' ') === want);
  let slug = hit.length === 1 ? hit[0].slug : '', how = slug ? 'same name' : '';
  if (!slug) { // closed plugins are not in the search, but their history stays: try the name itself as the address
    const guess = want.replace(/ /g, '-'); const q = await fetch(`https://${type}s.svn.wordpress.org/${guess}/`, { headers: { 'User-Agent': 'public-register-research/1.0' }, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (q?.ok) { slug = guess; how = 'name is the address'; }
  }
  if (slug) out[r.id] = { slug, type, how, product: r.product };
  console.log(r.id, '|', r.product, '|', type, '|', slug || 'NOT FOUND, nearest: ' + list.slice(0, 2).map((p) => p.slug + ' "' + p.name.slice(0, 50) + '"').join(', '), '|', how);
}
fs.writeFileSync('slugs.json', JSON.stringify(out, null, 1));
