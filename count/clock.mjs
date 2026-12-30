// For every checked case: which day did the failed fix come out, which day the complete one? Public version history of WordPress.org only.
// Usage: node clock.mjs marks.json   -> table.json. Answers stay in cache/.
import fs from 'fs';
import crypto from 'crypto';
import { cmp } from './versions.mjs';
const cand = Object.fromEntries(JSON.parse(fs.readFileSync('candidates.json', 'utf8')).map((x) => [x.id, x]));
const marks = JSON.parse(fs.readFileSync(process.argv[2] || 'marks.json', 'utf8'));
const found = fs.existsSync('slugs.json') ? JSON.parse(fs.readFileSync('slugs.json', 'utf8')) : {}; // names looked up by resolve.mjs
const byHand = fs.existsSync('by-hand.json') ? JSON.parse(fs.readFileSync('by-hand.json', 'utf8')) : {}; // corrections with their reason and source
const wait = (ms) => new Promise((s) => setTimeout(s, ms));
async function cached(kind, key, url, opt = {}) {
  const f = `cache/${kind}-${crypto.createHash('sha1').update(key).digest('hex').slice(0, 16)}.txt`;
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  for (let n = 0; n < 4; n++) {
    const r = await fetch(url, { ...opt, headers: { 'User-Agent': 'public-register-research/1.0', ...opt.headers }, signal: AbortSignal.timeout(55000) }).catch(() => null);
    if (r && (r.ok || r.status === 404)) { const t = r.status === 404 ? 'NOT FOUND' : await r.text(); fs.writeFileSync(f, t); await wait(400); return t; }
    await wait(1500 * (n + 1));
  }
  throw new Error('no answer ' + url);
}
const isVersion = (t) => /^v?\d+([.\-_]\d+)*[a-z]?$/i.test(t);
const cve = async (id) => { const t = await cached('cve', id, 'https://cveawg.mitre.org/api/cve/' + id); return t === 'NOT FOUND' ? null : JSON.parse(t); };
// Last open version (inclusive) or first repaired version, as the record states it.
function range(rec) {
  const out = []; for (const a of rec?.containers?.cna?.affected || []) for (const v of a.versions || []) {
    if (v.status && v.status !== 'affected') continue;
    const at = (v.changes || []).find((c) => c.status === 'unaffected')?.at;
    if (at) out.push({ fixed: at }); else if (v.lessThan) out.push({ fixed: v.lessThan }); else if (v.lessThanOrEqual) out.push({ last: v.lessThanOrEqual });
    else { const m = String(v.version).match(/^(<=?)\s*v?([\d][\w.\-]*)/); if (m) out.push(m[1] === '<' ? { fixed: m[2] } : { last: m[2] }); else if (/(?:-|to|through)\s*v?(\d[\w.]*)$/.test(v.version)) out.push({ last: v.version.match(/v?(\d[\w.]*)$/)[1] }); else if (isVersion(v.version)) out.push({ last: v.version }); }
  }
  const ok = out.filter((o) => isVersion(o.fixed || o.last || '')); if (!ok.length) return {};
  return ok.sort((a, b) => cmp(a.fixed || a.last, b.fixed || b.last)).at(-1);
}
const slugIn = (text) => {
  const t = decodeURIComponent(text.replace(/%(?![0-9a-f]{2})/gi, '%25'));
  for (const [r, k] of [[/plugins\.trac\.wordpress\.org\/browser\/([a-z0-9_-]+)/i, 'plugin'], [/plugins\.svn\.wordpress\.org\/([a-z0-9_-]+)/i, 'plugin'], [/plugins\.trac\.wordpress\.org\/changeset[^\s"]*?(?:old_path=|new_path=|\/changeset\/\d+(?:\/|@))\/?([a-z0-9_-]+)/i, 'plugin'], [/wordpress\.org\/plugins\/([a-z0-9_-]+)/i, 'plugin'], [/threat-intel\/vulnerabilities\/wordpress-plugins\/([a-z0-9_-]+)/i, 'plugin'], [/patchstack\.com\/database\/(?:wordpress\/plugin|vulnerability)\/([a-z0-9_-]+)/i, 'plugin'], [/themes\.(?:trac|svn)\.wordpress\.org\/(?:browser\/)?([a-z0-9_-]+)/i, 'theme'], [/wordpress\.org\/themes\/([a-z0-9_-]+)/i, 'theme']]) { const m = t.match(r); if (m && !['changeset', 'browser', 'id'].includes(m[1])) return { slug: m[1].toLowerCase(), type: k }; }
  return {};
};
const base = (type, slug) => (type === 'theme' ? ['https://themes.svn.wordpress.org', `/${slug}/`] : type === 'core' ? ['https://core.svn.wordpress.org', '/tags/'] : ['https://plugins.svn.wordpress.org', `/${slug}/tags/`]);
async function tags(type, slug) {
  const [h, p] = base(type, slug);
  const t = await cached('tags', type + '/' + slug, h + p, { method: 'PROPFIND', headers: { Depth: '1', 'Content-Type': 'text/xml' }, body: '<?xml version="1.0"?><propfind xmlns="DAV:"><prop><creationdate/><version-name/></prop></propfind>' });
  if (t === 'NOT FOUND') return null;
  return t.split('<D:response').slice(1).map((r) => ({ v: decodeURIComponent(r.match(/<D:href>[^<]*?([^/<]+)\/<\/D:href>/)?.[1] || ''), rev: r.match(/version-name>(\d+)/)?.[1], changed: r.match(/creationdate>([^<]+)/)?.[1]?.slice(0, 10) })).filter((x) => isVersion(x.v) && x.rev).sort((a, b) => cmp(a.v, b.v));
}
// The folder's own date is its last change. The true release day is the first entry of its history.
async function born(type, slug, tag) {
  const [h, p] = base(type, slug); const path = p + encodeURIComponent(tag.v);
  const t = await cached('born', type + path + '@' + tag.rev, `${h}/!svn/rvr/${tag.rev}${path}`, { method: 'REPORT', headers: { Depth: '1', 'Content-Type': 'text/xml' }, body: `<?xml version="1.0"?><S:log-report xmlns:S="svn:"><S:start-revision>1</S:start-revision><S:end-revision>${tag.rev}</S:end-revision><S:limit>1</S:limit><S:strict-node-history/><S:revprop>svn:date</S:revprop><S:path></S:path></S:log-report>` });
  return t.match(/<S:date>([^<]+)/)?.[1]?.slice(0, 10) || null;
}
const after = (list, r) => (r.fixed ? list.find((t) => cmp(t.v, r.fixed) >= 0) : r.last ? list.find((t) => cmp(t.v, r.last) > 0) : null);
async function one(m) {
  const c = cand[m.id]; const rec = await cve(m.id); const old = m.kind === 'A' && m.earlier ? await cve(m.earlier) : null;
  const blob = c.refs.join('\n') + '\n' + JSON.stringify(rec || ''); let { slug, type } = found[m.id] || slugIn(blob);
  if (!slug && old) ({ slug, type } = slugIn(JSON.stringify(old)));
  type = m.type === 'core' ? 'core' : type || m.type || 'plugin'; if (type === 'core') slug = 'wordpress';
  const row = { id: m.id, kind: m.kind, earlier: m.earlier || '', type, slug: slug || '', product: rec?.containers?.cna?.affected?.[0]?.product || '', published: c.published, earlierPublished: old?.cveMetadata?.datePublished?.slice(0, 10) || '', register: rec?.cveMetadata?.assignerShortName || '', vector: c.vector || (rec?.containers?.cna?.metrics || []).map((q) => (q.cvssV3_1 || q.cvssV3_0)?.vectorString).find(Boolean) || '', cause: m.cause || '' };
  row.noLogin = /PR:N/.test(row.vector);
  const fix = byHand[m.id] || {}; const end = fix.complete ? { fixed: fix.complete } : m.lastOpen ? { last: m.lastOpen } : range(rec); const start = fix.failed ? { fixed: fix.failed } : m.failedFix ? { fixed: m.failedFix } : old ? range(old) : {};
  if (m.kind === 'B' && start.fixed && (end.last || end.fixed) && (end.last ? cmp(end.last, start.fixed) < 0 : cmp(end.fixed, start.fixed) <= 0)) { delete end.fixed; end.last = start.fixed; row.rangeMoved = true; } // rule 4
  row.failedAfter = start.last || ''; row.failedFixSaid = start.fixed || ''; row.openUntil = end.last || ''; row.completeSaid = end.fixed || '';
  if (!slug) return { ...row, why: 'no address on WordPress.org' };
  const list = await tags(type, slug); if (!list?.length) return { ...row, why: 'no version history on WordPress.org' };
  row.newest = list.at(-1).v;
  let a = after(list, start), b = after(list, end);
  if (m.kind === 'B' && start.fixed && a && cmp(a.v, start.fixed) !== 0) return { ...row, why: `version ${start.fixed} has no folder` };
  if (!start.fixed && !start.last) return { ...row, why: 'failed fix not stated' }; if (!end.fixed && !end.last) return { ...row, why: 'last open version not stated' };
  if (a) { row.v1 = a.v; row.d1 = await born(type, slug, a); } if (!a) return { ...row, why: 'no version after the first hole' };
  if (!b) return { ...row, why: 'no complete fix in the version history' };
  row.v2 = b.v; row.d2 = await born(type, slug, b);
  if (row.d1 && row.d2) row.days = Math.round((new Date(row.d2) - new Date(row.d1)) / 864e5);
  // Makers sometimes delete old versions. A day is only certain if the named version itself, or the last open one just before it, is still in the history.
  const sure = (r, t) => (r.fixed ? cmp(t.v, r.fixed) === 0 : list.some((q) => cmp(q.v, r.last) === 0));
  if (!sure(start, a)) row.doubt = `first: said ${start.fixed || 'after ' + start.last}, found ${a.v}`; if (!sure(end, b)) row.doubt = (row.doubt ? row.doubt + '; ' : '') + `second: said ${end.fixed || 'after ' + end.last}, found ${b.v}`;
  if (cmp(a.v, b.v) === 0) { row.why = 'both fixes are the same version'; delete row.days; } else if (row.days < 0) { row.why = 'complete fix dated before the failed one'; delete row.days; }
  return row;
}
const todo = marks.filter((m) => m.kind === 'A' || m.kind === 'B'), out = []; let i = 0;
await Promise.all([0, 1].map(async () => { while (i < todo.length) { const m = todo[i++]; out.push(await one(m).catch((e) => ({ id: m.id, kind: m.kind, why: 'ERROR ' + e.message }))); } }));
out.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
fs.writeFileSync('table.json', JSON.stringify(out, null, 1));
const w = {}; out.forEach((r) => { const k = r.kind + ' ' + (r.days != null ? 'with days' : (r.why || '?').replace(/version \S+ has/, 'version has')); w[k] = (w[k] || 0) + 1; }); console.table(w);
