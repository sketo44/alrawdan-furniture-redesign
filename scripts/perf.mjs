// Initial-load weight per resource type, LCP and CLS on a throttled mobile profile (Fast 4G, 4x CPU).
import { chromium } from '@playwright/test';
const base = process.argv[2] || 'http://localhost:4321';
const b = await chromium.launch();
for (const path of ['/ar/', '/ar/products/', '/ar/products/51/', '/en/quote/']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8 * 5, uploadThroughput: 750e3 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const sizes = {};
  cdp.on('Network.loadingFinished', e => { sizes[e.requestId] = e.encodedDataLength; });
  const types = {};
  cdp.on('Network.responseReceived', e => { types[e.requestId] = e.type; });
  await p.addInitScript(() => {
    window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await p.goto(base + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  const { lcp, cls } = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3) }));
  const byType = {};
  for (const [id, n] of Object.entries(sizes)) { const t = types[id] || 'Other'; byType[t] = (byType[t] || 0) + n; }
  const kb = Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, Math.round(v / 1024) + 'KB']));
  const total = Math.round(Object.values(byType).reduce((a, c) => a + c, 0) / 1024);
  console.log(path, JSON.stringify({ lcpMs: lcp, cls, totalKB: total, ...kb }));
  await ctx.close();
}
await b.close();
