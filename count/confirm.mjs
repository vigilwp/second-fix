// Does the address really belong to the entry? Reads the name in the description file of the version in question.
import fs from 'fs';
import crypto from 'crypto';
const s = JSON.parse(fs.readFileSync('slugs.json', 'utf8')), marks = Object.fromEntries(JSON.parse(fs.readFileSync('marks.json', 'utf8')).map((m) => [m.id, m])), cand = Object.fromEntries(JSON.parse(fs.readFileSync('candidates.json', 'utf8')).map((m) => [m.id, m]));
// Wrong product under the same name, and plugins that were renamed since (address known from their page on WordPress.org)
delete s['CVE-2024-3807'];
const hand = { 'CVE-2024-1538': 'wp-file-manager', 'CVE-2024-5309': 'form-vibes', 'CVE-2024-9946': 'super-socializer', 'CVE-2024-10326': 'rometheme-for-elementor', 'CVE-2025-10162': 'admin-and-client-message-after-order-for-woocommerce', 'CVE-2025-11924': 'ninja-forms', 'CVE-2026-16253': 'boldgrid-backup', 'CVE-2026-110808': 'essential-addons-for-elementor-lite', 'CVE-2024-8943': 'latepoint' };
for (const [id, slug] of Object.entries(hand)) s[id] = { slug, type: 'plugin', how: 'by hand', product: '' };
const get = async (u) => { const f = `cache/readme-${crypto.createHash('sha1').update(u).digest('hex').slice(0, 16)}.txt`; if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8'); const r = await fetch(u, { headers: { 'User-Agent': 'public-register-research/1.0', Range: 'bytes=0-1500' }, signal: AbortSignal.timeout(20000) }).catch(() => null); const t = r?.ok ? await r.text() : ''; if (r) fs.writeFileSync(f, t.slice(0, 1500)); return t; };
const ids = Object.keys(s); let i = 0; const lines = [];
await Promise.all([0, 1, 2, 3, 4].map(async () => { while (i < ids.length) { const id = ids[i++], v = marks[id].failedFix || marks[id].lastOpen; let t = ''; if (v) for (const n of ['readme.txt', 'README.txt', 'Readme.txt']) if (!t) t = await get(`https://plugins.svn.wordpress.org/${s[id].slug}/tags/${v}/${n}`); if (!t) t = '(trunk) ' + await get(`https://plugins.svn.wordpress.org/${s[id].slug}/trunk/readme.txt`); lines.push(`${id} | ${cand[id].text.replace(/\s+/g, ' ').slice(0, 75)} | ${s[id].slug} ${v || '-'} | ${(t.match(/={2,}\s*(.+?)\s*={2,}/)?.[1] || t.slice(0, 60)).slice(0, 80)} ${t.startsWith('(trunk)') ? '(newest)' : ''}`); } }));
fs.writeFileSync('slugs.json', JSON.stringify(s, null, 1)); console.log(lines.sort().join('\n'));
