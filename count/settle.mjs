// Puts the readings together: agreement of reader 1 and 2, the third reading where they differ, and the final marks.
import fs from 'fs';
const t = fs.readFileSync(process.argv[2], 'utf8'); const j = JSON.parse(t.slice(t.indexOf('{')).replace(/^\{\s*"summary"/, '{"summary"')); let r = j.result ?? j; if (typeof r === 'string') r = JSON.parse(r);
fs.writeFileSync('readings.json', JSON.stringify(r, null, 1));
const cand = JSON.parse(fs.readFileSync('candidates.json', 'utf8')); const get = (k) => Object.fromEntries(r.flatMap((b) => b[k]).map((m) => [m.id, m])); const a = get('r1'), b = get('r2'), s = get('settled');
const cv = (v) => (v || '').replace(/^v/i, '').trim(); const out = [], m = { missing: [] }; let same = 0, caseSame = 0, both = 0, detail = 0; const pairs = {};
for (const c of cand) { const x = a[c.id], y = b[c.id]; if (!x || !y) m.missing.push(c.id); else { both++; if (x.kind === y.kind) same++; else pairs[[x.kind, y.kind].sort().join('/')] = (pairs[[x.kind, y.kind].sort().join('/')] || 0) + 1; if ((x.kind === 'N') === (y.kind === 'N')) caseSame++; }
  const f = s[c.id] || x || y; if (s[c.id] && x && y && x.kind === y.kind) detail++; if (f) out.push({ id: c.id, kind: f.kind, earlier: f.earlier.trim(), failedFix: cv(f.failedFix), lastOpen: cv(f.lastOpen), cause: f.cause, reason: f.reason, readers: x && y && x.kind === y.kind ? 'agree' : 'settled' }); }
const n = {}; out.forEach((o) => { n[o.kind] = (n[o.kind] || 0) + 1; });
// Cohen's kappa: agreement beyond chance
const ks = ['A', 'B', 'C', 'R', 'N'], share = (d, k) => cand.filter((c) => d[c.id]?.kind === k).length / both; const pe = ks.reduce((q, k) => q + share(a, k) * share(b, k), 0), po = same / both;
console.log(`entries ${cand.length}, read twice ${both}, missing ${m.missing.join(' ') || 'none'}\nsame mark ${same} (${(100 * po).toFixed(1)}%), kappa ${((po - pe) / (1 - pe)).toFixed(2)}, same on case or not ${caseSame} (${(100 * caseSame / both).toFixed(1)}%), only a detail differed ${detail}\ndifferent marks`, pairs, '\nfinal', n);
fs.writeFileSync('marks.json', JSON.stringify(out, null, 1));
for (const o of out.filter((o) => o.readers === 'settled')) console.log(o.id, a[o.id]?.kind, b[o.id]?.kind, '->', o.kind, '|', o.reason.slice(0, 230));
