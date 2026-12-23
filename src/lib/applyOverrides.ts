'use client';
import { PLOT_BY_STR_ID } from '@/config/project';

export function applyOverrides(list: any[]) {
  for (const o of list) {
    const p: any = PLOT_BY_STR_ID.get(o.id);
    if (!p) continue;
    if (o.status) p.status = o.status;
    if ('availability' in o && o.availability) p.status = o.availability;
    if ('areaSqFt' in o) p.areaSqFt = o.areaSqFt;
    if ('dimensions' in o) p.dimensions = o.dimensions;
    if ('facing' in o) { p.primaryFacing = o.facing; p.facing = o.facing; }
    if ('additionalFacings' in o && Array.isArray(o.additionalFacings)) p.additionalFacings = o.additionalFacings;
    if ('roadWidthFt' in o) p.roadWidthFt = o.roadWidthFt;
    if ('cornerPlot' in o) { p.cornerPlot = o.cornerPlot; p.isCornerPlot = o.cornerPlot; }
    if ('recommended' in o) { p.recommended = o.recommended; p.featured = o.recommended; }
    if ('priceInr' in o) p.priceInr = o.priceInr;
    if ('ownerSurname' in o) p.ownerSurname = o.ownerSurname;
  }
  window.dispatchEvent(new Event('plots-updated'));
}

let cachedPromise: Promise<void> | null = null;
let cachedAt = 0;

export async function loadOverridesFromServer(force = false) {
  // Single-flight + 60s in-memory cache: navigating between pages doesn't refetch plot data every time.
  if (!force && cachedPromise && Date.now() - cachedAt < 60_000) return cachedPromise;
  cachedAt = Date.now();
  cachedPromise = (async () => {
    try {
      const res = await fetch('/api/plots');
      if (!res.ok) return;
      const { plots } = await res.json();
      if (Array.isArray(plots)) applyOverrides(plots);
    } catch { /* offline/static fallback: bundled plots.json already loaded */ }
  })();
  return cachedPromise;
}
