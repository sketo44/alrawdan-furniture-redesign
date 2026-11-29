// Lighthouse summary: node scripts/lh.mjs <baseUrl> <label> [mobile|desktop] [paths...]
// Uses the free lighthouse CLI and the locally installed Chrome. Reports land in docs/perf/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [base, label = 'run', form = 'mobile', ...paths] = process.argv.slice(2);
const list = paths.length ? paths : ['ar/', 'ar/products/', 'ar/products/51/', 'ar/quote/'];
fs.mkdirSync('docs/perf', { recursive: true });
const rows = [];
for (const p of list) {
  const out = `docs/perf/${label}-${form}-${p.replace(/\//g, '_') || 'root'}.json`;
  const args = ['-y', 'lighthouse@12', `${base.replace(/\/$/, '')}/${p}`, '--quiet', '--chrome-flags=--headless=new', '--output=json', `--output-path=${out}`];
  if (form === 'desktop') args.push('--preset=desktop');
  try { execFileSync('npx', args, { stdio: 'ignore', shell: true }); } catch { }
  const r = JSON.parse(fs.readFileSync(out, 'utf8'));
  const s = Object.fromEntries(Object.entries(r.categories).map(([k, v]) => [k, Math.round(v.score * 100)]));
  rows.push({ page: p, ...s, LCP: r.audits['largest-contentful-paint'].displayValue, TBT: r.audits['total-blocking-time'].displayValue, CLS: r.audits['cumulative-layout-shift'].displayValue });
}
console.table(rows);
fs.writeFileSync(`docs/perf/${label}-${form}-summary.json`, JSON.stringify(rows, null, 1));
