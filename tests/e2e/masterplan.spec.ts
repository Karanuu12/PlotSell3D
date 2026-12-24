import { test, expect } from '@playwright/test';

// Geometry is verified against the real offline ID map via the viewer's test handle.
async function waitReady(page: any) {
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__plotsell3d?.idMapReady(), null, { timeout: 30000 });
  await page.waitForTimeout(300);
}
const pointFor = (page: any, id: string) => page.evaluate((i: string) => (window as any).__plotsell3d.screenPointForPlot(i), id);

test.beforeEach(async ({ page }) => { await waitReady(page); });

for (const id of ['plot-001', 'plot-024', 'plot-052', 'plot-084', 'plot-103']) {
  test(`hit-test ${id} at its centroid`, async ({ page }) => {
    const p = await pointFor(page, id);
    const hit = await page.evaluate(([x, y]: number[]) => (window as any).__plotsell3d.hitAt(x, y), [p.x, p.y]);
    expect(hit).toBe(id);
  });
}

test('non-plot area (top-left fields) hits nothing', async ({ page }) => {
  const hit = await page.evaluate(() => (window as any).__plotsell3d.hitAt(20, 20));
  expect(hit).toBeNull();
});

test('desktop hover highlights, click opens plot page', async ({ page, browserName }) => {
  test.skip(page.viewportSize()!.width < 900, 'desktop only');
  const p = await pointFor(page, 'plot-024');
  await page.mouse.move(p.x, p.y);
  await expect(page.getByText('Plot 24').first()).toBeVisible();
  await page.screenshot({ path: `test-results/hover-${browserName}.png` });
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(700); // zoom only — PiP preview, still on masterplan
  expect(page.url()).toContain('localhost');
  const pip = page.getByRole('button', { name: /View Plot 24 details/ });
  await expect(pip).toBeVisible();
  await page.screenshot({ path: `test-results/selected-${browserName}.png` });
  await pip.click();
  await page.waitForURL('**/plot/24', { timeout: 8000 });
  await expect(page.getByRole('link', { name: /Enquire on WhatsApp/ })).toBeVisible();
});

test('recommended plots glow on initial load; Recommended chip strengthens it', async ({ page }) => {
  await expect(page.getByLabel(/3D view of the plot layout/)).toBeVisible();
  // legend/sample note are hidden only on short landscape screens (decluttered layout)
  if (page.viewportSize()!.height > 520) await expect(page.getByText('Booked').first()).toBeVisible();
  await page.screenshot({ path: `test-results/default-${page.viewportSize()!.width}.png` });
  const chip = page.getByRole('button', { name: 'Recommended', exact: true });
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/recommended-only-${page.viewportSize()!.width}.png` });
});

test('amenity tap highlights then opens amenity page', async ({ page }) => {
  await page.evaluate(() => (window as any).__plotsell3d.showAll()); // phones open zoomed in
  const p = await page.evaluate(() => (window as any).__plotsell3d.screenPointForAmenity('amenity-02'));
  const hit = await page.evaluate(([x, y]: number[]) => (window as any).__plotsell3d.hitAt(x, y), [p.x, p.y]);
  expect(hit).toBe('amenity-02');
  await page.mouse.click(p.x, p.y);
  await page.waitForURL('**/amenity/amenity-02', { timeout: 8000 });
  await expect(page.getByText('Amenity Space 02').first()).toBeVisible();
});

test('plot page shows PDF area in sq ft and WhatsApp link', async ({ page }) => {
  await page.goto('/plot/21');
  await expect(page.getByText('1,067 sq ft').first()).toBeVisible();
  const wa = page.getByRole('link', { name: /Enquire on WhatsApp/ });
  await expect(wa).toBeVisible();
  expect(await wa.getAttribute('href')).toContain('wa.me/918308834589');
  await page.screenshot({ path: `test-results/plot21-${page.viewportSize()!.width}.png` });
});

test('mobile first tap selects (zoom+panel), second tap opens photos', async ({ page }) => {
  test.skip(page.viewportSize()!.width > 900, 'mobile only');
  await page.evaluate(() => (window as any).__plotsell3d.showAll()); // phones open zoomed in
  const p = await pointFor(page, 'plot-052');
  await page.touchscreen.tap(p.x, p.y);
  const pip = page.getByRole('button', { name: /View Plot 52 details/ });
  await expect(pip).toBeVisible({ timeout: 8000 });
  await expect.poll(() => page.getByText('NEARBY HIGHLIGHTS').evaluateAll(els => els.some(e => (e as HTMLElement).offsetParent !== null))).toBeTruthy();
  await page.waitForTimeout(700); // let focus zoom settle
  const p2 = await pointFor(page, 'plot-052');
  await page.touchscreen.tap(p2.x, p2.y);
  await page.waitForURL('**/plot/52', { timeout: 8000 });
  await expect(page.getByRole('link', { name: /Enquire on WhatsApp/ })).toBeVisible();
  await page.screenshot({ path: `test-results/mobile-selected-${page.viewportSize()!.width}.png` });
});

test('admin login + bulk edit saves and resets', async ({ page }) => {
  await page.goto('/admin');
  await page.fill('#adm-user', 'admin');
  await page.fill('#adm-pass', 'admin123');
  await page.getByRole('button', { name: /Login/ }).click();
  await expect(page.getByText('Plot control')).toBeVisible();
  await page.getByLabel('Select plot 24').check();
  await page.fill('#e-surname', 'Testkar');
  await page.getByRole('button', { name: /Save/ }).click();
  await expect(page.getByText(/Saved 1 plot/)).toBeVisible();
  page.once('dialog', d => d.accept());
  await page.getByRole('button', { name: /Reset all data/ }).click();
  await expect(page.getByText('Demo data restored')).toBeVisible();
});

test('header minimizes only in short landscape after map touch', async ({ page }) => {
  test.skip(page.viewportSize()!.width > 900, 'touch devices only');
  const shortLandscape = page.viewportSize()!.width > page.viewportSize()!.height && page.viewportSize()!.height <= 520;
  await expect(page.getByRole('link', { name: 'WhatsApp enquiry' }).first()).toBeVisible();
  const p = await pointFor(page, 'plot-052');
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(900);
  if (shortLandscape) {
    // header gone, mini pill (WhatsApp + Maps) shown, filter chips vanished
    await expect(page.getByRole('button', { name: 'Recommended', exact: true })).toBeHidden();
    await page.screenshot({ path: 'test-results/landscape-minimized.png' });
    await page.getByRole('button', { name: 'Show header' }).click();
    await expect(page.getByRole('button', { name: 'Recommended', exact: true })).toBeVisible();
  } else {
    await expect(page.getByRole('link', { name: 'WhatsApp enquiry' }).first()).toBeVisible();
  }
});

test('fullscreen button toggles full screen', async ({ page }) => {
  const btn = page.getByRole('button', { name: 'Enter full screen' });
  await expect(btn).toBeVisible();
  await btn.click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBeTruthy();
  await page.getByRole('button', { name: 'Exit full screen' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBeFalsy();
});

test('search exact number opens plot page; text shows suggestions', async ({ page }) => {
  await page.getByRole('button', { name: /Search \/ Filter|Search and filter/i }).first().click();
  await page.fill('#f-num', 'east');
  await expect(page.getByText('East facing').first()).toBeVisible();
  await page.fill('#f-num', '24');
  await page.getByRole('button', { name: /Open Plot 24 photos/ }).click();
  await page.waitForURL('**/plot/24', { timeout: 8000 });
});

test('deep link selects plot', async ({ page }) => {
  await page.goto('/?plot=plot-084');
  await page.waitForFunction(() => (window as any).__plotsell3d?.idMapReady(), null, { timeout: 30000 });
  await expect(page.getByText('Plot 84').first()).toBeVisible({ timeout: 10000 });
  await page.goto('/plot/84');
  await expect(page.getByRole('link', { name: /Enquire on WhatsApp/ })).toBeVisible();
});

test('filters sheet opens and shows count', async ({ page }) => {
  await page.getByRole('button', { name: /Search and filter/i }).click();
  await expect(page.getByRole('dialog', { name: 'Search & filters' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Show 103 plots/ })).toBeVisible();
});

test('no horizontal overflow', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
