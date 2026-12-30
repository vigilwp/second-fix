// The true release day (rule 7): the first commit after which the plugin's main description file names the version as stable. Reads table.json, writes releases.json.
import fs from 'fs';
import crypto from 'crypto';
import { cmp } from './versions.mjs';
const H = 'https://plugins.svn.wordpress.org', UA = { 'User-Agent': 'public-register-research/1.0' }; let asked = 0;
async function cached(kind, key, url, opt = {}) {
  const f = `cache/${kind}-${crypto.createHash('sha1').update(key).digest('hex').slice(0, 16)}.txt`; if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  for (let n = 0; n < 4; n++) { asked++; const r = await fetch(url, { ...opt, headers: { ...UA, ...opt.headers }, signal: AbortSignal.timeout(45000) }).catch(() => null); if (r && (r.ok || r.status === 404)) { const t = r.status === 404 ? 'NOT FOUND' : await r.text(); fs.writeFileSync(f, t); await new Promise((s) => setTimeout(s, 400)); return t; } await new Promise((s) => setTimeout(s, 1500 * (n + 1))); }
  throw new Error('no answer ' + url);
}
async function commits(slug) {
  const p = await cached('trunk', slug, `${H}/${slug}/trunk`, { method: 'PROPFIND', headers: { Depth: '0', 'Content-Type': 'text/xml' }, body: '<?xml version="1.0"?><propfind xmlns="DAV:"><prop><version-name/></prop></propfind>' });
  const rev = p.match(/version-name>(\d+)/)?.[1]; if (!rev) return [];
  const t = await cached('log', slug + rev, `${H}/!svn/rvr/${rev}/${slug}/trunk`, { method: 'REPORT', headers: { Depth: '1', 'Content-Type': 'text/xml' }, body: `<?xml version="1.0"?><S:log-report xmlns:S="svn:"><S:start-revision>1</S:start-revision><S:end-revision>${rev}</S:end-revision><S:revprop>svn:date</S:revprop><S:path></S:path></S:log-report>` });
  const all = await cached('logall', slug + rev, `${H}/!svn/rvr/${rev}/${slug}`, { method: 'REPORT', headers: { Depth: '1', 'Content-Type': 'text/xml' }, body: `<?xml version="1.0"?><S:log-report xmlns:S="svn:"><S:start-revision>1</S:start-revision><S:end-revision>${rev}</S:end-revision><S:revprop>svn:date</S:revprop><S:path></S:path></S:log-report>` });
  const read = (x) => [...x.matchAll(/<S:log-item>[\s\S]*?version-name>(\d+)<[\s\S]*?<S:date>([^<]+)</g)].map((m) => ({ rev: Number(m[1]), day: m[2].slice(0, 10) })).sort((a, b) => a.rev - b.rev);
  // The server's history of the trunk folder leaves some commits out (found on December 30, 2026); the history of the whole plugin has them. The first list finds the neighbourhood, the second one the commit.
  const list = read(t); list.all = read(all); return list;
}
const NAMES = ['readme.txt', 'README.txt', 'Readme.txt', 'ReadMe.txt'];
async function stable(slug, rev) {
  for (const n of NAMES) { const t = await cached('stable', `${slug}@${rev}/${n}`, `${H}/!svn/bc/${rev}/${slug}/trunk/${n}`, { headers: { Range: 'bytes=0-6000' } }); if (t !== 'NOT FOUND') return (t.match(/^[ \t*]*stable[ _-]?tag[ \t]*:?\**[ \t]*:?[ \t]*v?([^\s*]+)/im)?.[1] || '').trim(); }
  return '';
}
const real = (v) => /^\d+([.\-_]\d+)*[a-z]?$/i.test(v);
// First commit whose stable version satisfies ok(); versions only go up, so halving is enough. The commit before it is checked too.
async function first(slug, list, ok) {
  let lo = 0, hi = list.length - 1; const at = async (i) => { for (let k = i; k < Math.min(i + 4, list.length); k++) { const v = await stable(slug, list[k].rev); if (real(v)) return v; if (/trunk/i.test(v)) return 'trunk'; } return ''; };
  const end = await at(hi); if (!real(end)) return { why: end === 'trunk' ? 'description file says trunk' : 'no stable version named' }; if (!ok(end)) return { why: 'not released', newest: end };
  while (lo < hi) { const m = (lo + hi) >> 1, v = await at(m); if (real(v) && ok(v)) hi = m; else lo = m + 1; }
  if (list.all) { const A = list.all, below = lo ? list[lo - 1].rev : 0; const near = A.filter((c) => c.rev > below && c.rev <= list[lo].rev); if (!near.length || near[near.length - 1].rev !== list[lo].rev) return { why: 'ERROR histories differ' }; let a = 0, b = near.length - 1; while (a < b) { const m = (a + b) >> 1, v = await stable(slug, near[m].rev); if (real(v) && ok(v)) b = m; else a = m + 1; }
    const hit = near[a], v = await stable(slug, hit.rev), k = A.findIndex((c) => c.rev === hit.rev); return { version: v, day: hit.day, rev: hit.rev, before: k ? await stable(slug, A[k - 1].rev) : '', trunkSaid: hit.rev === list[lo].rev ? undefined : list[lo].day }; }
  const v = await stable(slug, list[lo].rev), before = lo ? await stable(slug, list[lo - 1].rev) : ''; return { version: v, day: list[lo].day, rev: list[lo].rev, before };
}
const t = JSON.parse(fs.readFileSync('table.json', 'utf8')).filter((r) => r.type === 'plugin' && r.slug && !/no version history/.test(r.why || '')); const out = {}; let i = 0;
await Promise.all([0, 1].map(async () => { while (i < t.length) { const r = t[i++]; try { const c = await commits(r.slug); if (!c.length) { out[r.id] = { why: 'no history' }; continue; }
  const rule = (last, fixed) => (fixed ? (v) => cmp(v, fixed) >= 0 : (v) => cmp(v, last) > 0);
  const o = { commits: c.length }; if (r.failedAfter || r.failedFixSaid) o.one = await first(r.slug, c, rule(r.failedAfter, r.failedFixSaid)); if (r.openUntil || r.completeSaid) o.two = await first(r.slug, c, rule(r.openUntil, r.completeSaid)); out[r.id] = o; } catch (e) { out[r.id] = { why: 'ERROR ' + e.message }; } } }));
fs.writeFileSync('releases.json', JSON.stringify(out, null, 1)); console.log('cases', Object.keys(out).length, 'questions', asked, 'errors', Object.values(out).filter((x) => /ERROR/.test(x.why || '')).length);
