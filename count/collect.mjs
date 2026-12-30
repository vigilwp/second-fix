// Collect every register entry that might describe a WordPress security fix that did not hold. Answers are kept in cache/, a second run downloads nothing.
import fs from 'fs';
import crypto from 'crypto';
const PH = ['incomplete fix', 'incomplete patch', 'incomplete', 'partially patched', 'partially fixed', 'partially addressed', 'partial fix', 'partial patch', 'insufficient fix', 'insufficient patch', 'bypass fix CVE', 'patch bypass', 'not fully patched', 'not fully fixed', 'did not fully', 'incomplete remediation', 'fix of CVE', 'fix for CVE', 'patch for CVE', 'previous fix', 'regression', 'reintroduced', 'CVE'];
const UA = { 'User-Agent': 'public-register-research/1.0' };
export async function cached(kind, key, get) {
  const f = `cache/${kind}-${crypto.createHash('sha1').update(key).digest('hex').slice(0, 16)}.txt`;
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  const t = await get(); fs.writeFileSync(f, t); return t;
}
const all = {}, log = [];
for (const p of PH) for (let start = 0; ;) {
  const u = `https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=${encodeURIComponent('WordPress ' + p)}&resultsPerPage=500&startIndex=${start}`;
  const t = await cached('nvd', u, async () => {
    for (let n = 0; n < 8; n++) { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(60000) }).catch(() => null); await new Promise((s) => setTimeout(s, 6500)); if (r?.ok) return r.text(); }
    throw new Error(`no answer: ${p} ${start}`);
  });
  const j = JSON.parse(t); let fresh = 0;
  for (const { cve: c } of j.vulnerabilities) {
    if (c.published < '2024-01-01' || c.published >= '2026-12-31') continue;
    if (!all[c.id]) fresh++;
    all[c.id] = { id: c.id, published: c.published.slice(0, 10), status: c.vulnStatus, text: c.descriptions.find((x) => x.lang === 'en')?.value || '', refs: c.references.map((x) => x.url), vector: (c.metrics?.cvssMetricV31 || c.metrics?.cvssMetricV30 || [])[0]?.cvssData.vectorString || '' };
  }
  log.push(`${p} | ${j.totalResults} | new ${fresh}`);
  start += j.resultsPerPage; if (!j.resultsPerPage || start >= j.totalResults) break;
}
console.log(log.slice(-2).join('\n'));
// Wide on purpose: the readers decide, not this pattern.
const W = [
  /partial(ly)?[ -](patched|fixed|addressed|mitigated|resolved|remediated|fix|patch|remediation|mitigation)/i,
  /(incomplete|insufficient|inadequate|incorrect|flawed|ineffective|improper)(ly)?[ -](security )?(fix|patch|remediat|mitigat|correction|resolution)/i,
  /(fix|patch|remediation|mitigation|update)\b[^.]{0,120}\b(incomplete|insufficient|inadequate|ineffective|did(n't| not) (fully|completely|properly|adequately|address|cover|fix)|(was|is|were) not (fully|completely|sufficient|applied|properly)|fail(s|ed) to|only (applied|covers|covered|addressed|protects))/i,
  /not (fully|completely|properly|adequately|sufficiently) (fixed|patched|addressed|remediated|mitigated|resolved)/i,
  /bypass(es|ed|ing)?( of| for| to)?( the| a)?( previous| earlier| prior| original| initial| existing| vendor)?('s)? (fix|patch|CVE)/i,
  /(previous|earlier|prior|original|initial) (security )?(fix|patch|remediation|mitigation)/i,
  /(regression|re-?introduc|resurfac|still (vulnerable|exploitable|possible))/i,
  /(fix|patch|remediation|variant|bypass)[^.]{0,60}CVE-\d{4}-\d+/i,
  /partial (mitigation|protection|validation) (introduced|added)/i,
  /(fix|patch|change|check)[^.]{0,60}(was|were|been|got) (reverted|undone|removed|lost)|reverted fix/i,
  /(introduced|added|shipped) (in|by|with|as part of) (the )?(fix|patch|version|security)/i,
  /patched in[^.]{0,80}(bypass|remain|still|again|however|but )/i,
];
// Everything that names another entry goes to the readers too, unless the text only says "duplicate".
const names = (x) => /CVE-\d{4}-\d{4,}/.test(x.text.replaceAll(x.id, '')) && !(/duplicate/i.test(x.text) && !/fix|patch|incomplete|bypass of/i.test(x.text.replace(/[^.]*duplicate[^.]*\.?/gi, '')));
const rows = Object.values(all).filter((x) => /wordpress/i.test(x.text + x.refs.join(' ')) && (W.some((r) => r.test(x.text)) || names(x))).map((x) => ({ ...x, named: [...new Set([...x.text.matchAll(/CVE-\d{4}-\d{4,}/g)].map((m) => m[0]).filter((i) => i !== x.id))] })).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
fs.writeFileSync('candidates.json', JSON.stringify(rows, null, 1));
const y = {}; rows.forEach((r) => { y[r.published.slice(0, 4)] = (y[r.published.slice(0, 4)] || 0) + 1; });
console.log(`entries looked at ${Object.keys(all).length}, candidates ${rows.length}`, y, 'rejected at the register', rows.filter((r) => /reject/i.test(r.status)).length, 'longest text', Math.max(...rows.map((r) => r.text.length)));
