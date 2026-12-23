import { chromium } from '@playwright/test';
const b = await chromium.launch();
const results = {};
async function measure(name, url, setup) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const t0 = Date.now();
  await p.goto(url, { waitUntil: 'commit' });
  const tCommit = Date.now() - t0;
  await p.waitForLoadState('load').catch(() => {});
  const tLoad = Date.now() - t0;
  let extra = {};
  if (setup) extra = await setup(p, t0);
  const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return n ? { domContentLoaded: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), responseEnd: Math.round(n.responseEnd) } : null; }).catch(() => null);
  const resources = await p.evaluate(() => performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0)).catch(() => 0);
  results[name] = { commitMs: tCommit, loadMs: tLoad, nav, transferKB: Math.round(resources / 1024), ...extra };
  await ctx.close();
}
await measure('home', 'http://localhost:3100/', async (p, t0) => {
  await p.waitForFunction(() => window.__plotsell3d?.idMapReady(), null, { timeout: 30000 }).catch(() => {});
  return { idMapReadyMs: Date.now() - t0 };
});
await measure('plot24', 'http://localhost:3100/plot/24');
await measure('amenity02', 'http://localhost:3100/amenity/amenity-02');
await measure('admin', 'http://localhost:3100/admin');
console.log(JSON.stringify(results, null, 1));
await b.close();
