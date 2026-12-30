// Compare version numbers part by part.
export const parts = (v) => String(v).trim().replace(/^v(er(sion)?)?\.?\s*/i, '').split(/[.\-_ ]/).map((p) => (/^\d+$/.test(p) ? [Number(p), ''] : [parseInt(p, 10) || 0, p.replace(/^\d+/, '').toLowerCase()]));
export const cmp = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const p = x[i] || [0, ''], q = y[i] || [0, '']; if (p[0] !== q[0]) return p[0] - q[0]; if (p[1] !== q[1]) return p[1] < q[1] ? -1 : 1; } return 0; };
