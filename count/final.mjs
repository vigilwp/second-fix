// Puts the true release days and the first-day texts together: groups S, K and O (rules 8 and 14). Writes final.json and final.csv.
import fs from 'fs';
import { cmp } from './versions.mjs';
const R = (f) => JSON.parse(fs.readFileSync(f, 'utf8')); const TODAY = '2026-12-30';
const table = R('table.json'), rel = R('releases.json'), hist = R('cache/history.json'), hand = R('by-hand.json'), born = R('cve-days.json'), marks = Object.fromEntries(R('marks.json').map((m) => [m.id, m])), cand = Object.fromEntries(R('candidates.json').map((x) => [x.id, x]));
const SAYS = /partial|incomplete|insufficient(ly)? (fix|patch)|sufficiently patched|fully (patched|fixed|addressed)|bypass (for|of) the (fix|patch)|later improved|still (be )?(potentially )?(exploit|vulnerable)|wasn't until/i;
const reg = {}; for (const n of fs.readdirSync('cache').filter((n) => n.startsWith('nvd-'))) for (const { cve } of R('cache/' + n).vulnerabilities) reg[cve.id] = cve.descriptions.find((x) => x.lang === 'en')?.value || ''; const now = (id) => reg[id] || hand[id]?.text || '';
const d = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5); const out = [];
for (const r of table) {
  const m = marks[r.id]; if (!m || !'AB'.includes(m.kind)) continue; const h = hand[r.id] || {}, x = { ...(rel[r.id] || {}), ...(h.one ? { one: h.one } : {}), ...(h.two ? { two: h.two } : {}) }; const o = { ...r, kind: m.kind }; delete o.days; delete o.why; delete o.doubt; delete o.calledFixed;
  o.folder1 = r.d1 || ''; o.folder2 = r.d2 || ''; const notes = [];
  const side = (n) => { const q = x[n === 1 ? 'one' : 'two'], said = n === 1 ? r.failedFixSaid : r.completeSaid, fv = r['v' + n], fd = r['d' + n];
    if (q?.day) { if (said && cmp(q.version, said) !== 0) notes.push(`${n}: register says ${said}, first delivered was ${q.version}`); if (fd && fv && (cmp(fv, q.version) !== 0 || Math.abs(d(fd, q.day)) > 3)) notes.push(`${n}: folder ${fv} ${fd}, delivered ${q.version} ${q.day}`); return { v: q.version, d: q.day, how: 'delivered' }; }
    if (q?.why === 'not released') return { why: 'no complete version yet', newest: q.newest }; if (fd) { notes.push(`${n}: ${q?.why || 'no description file'}, folder day used`); return { v: fv, d: fd, how: 'folder' }; } return {}; };
  const a = side(1), b = h.never ? { why: 'no complete version yet' } : side(2); o.v1 = a.v || ''; o.d1 = a.d || ''; o.v2 = b.v || ''; o.d2 = b.d || ''; o.how = [a.how, b.how].join('/');
  // The day on which the hole was first announced: the publication day of the CVE record, of the older number if there is one (rules 12 and 13).
  const ann = m.kind === 'A' ? r.earlier : h.firstSeen || r.id; if (h.firstSeen) o.earlier = h.firstSeen; const ht = (hist[ann] || []).find((e) => e.x?.some((q) => q.nw)); o.announced = born[ann]?.published || ''; if (h.type) o.type = h.type;
  if (!hist[ann] && !now(ann)) throw new Error('no first text for ' + ann); if (!o.announced) throw new Error('no day for ' + ann); let text = ht?.x.find((q) => q.nw)?.nw; if (!text && !(hist[ann] || []).some((e) => e.x?.length)) { text = now(ann); if (text) notes.push('first-day text: the register keeps no change of the text, so today\'s text is used'); } o.firstTextSays = text ? SAYS.test(text) : null; o.firstText = text || '';
  if (h.off) o.why = 'off the clock: ' + h.off; else if (!r.slug) o.why = 'not on WordPress.org'; else if (!o.d1) o.why = 'first fix not found in the history'; else if (b.why) { o.never = true; o.openFor = d(o.d1, TODAY); } else if (!o.d2) o.why = 'complete fix not found in the history'; else { o.days = d(o.d1, o.d2); if (cmp(o.v1, o.v2) === 0) { o.why = 'both are the same version'; delete o.days; } else if (o.days < 0) { o.why = 'complete one came first'; delete o.days; } }
  if (o.announced && (o.days != null || o.never)) { o.group = o.firstTextSays == null ? '?' : o.firstTextSays || (o.d2 && o.d2 <= o.announced) ? 'K' : o.d1 > o.announced ? 'O' : 'S'; if (o.group === 'S') o.calledFixed = d(o.announced > o.d1 ? o.announced : o.d1, o.never ? TODAY : o.d2); }
  for (const k of ['why', 'never', 'note']) if (h[k]) notes.push('by hand: ' + h[k]); o.notes = notes.join(' || '); out.push(o);
}
fs.writeFileSync('final.json', JSON.stringify(out, null, 1));
const cols = ['id', 'kind', 'group', 'earlier', 'slug', 'product', 'announced', 'published', 'v1', 'd1', 'v2', 'd2', 'days', 'calledFixed', 'why', 'vector', 'cause', 'register', 'notes', 'reason'], esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/\s+/g, ' ')}"`;
fs.writeFileSync('final.csv', '\ufeff' + [cols.join(','), ...out.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\r\n'));
const n = {}; out.forEach((r) => { const k = `${r.kind} ${r.group || '-'} ${r.days != null ? 'days' : r.never ? 'still open' : (r.why || '').slice(0, 34)}`; n[k] = (n[k] || 0) + 1; }); console.table(n);
if (process.argv[2] === 'notes') for (const r of out.filter((r) => r.notes)) console.log(r.id, r.kind, r.slug, r.days ?? r.why?.slice(0, 40) ?? 'open', '|', r.notes.slice(0, 260));
