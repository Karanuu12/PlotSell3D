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

export async function loadOverridesFromServer() {
  try {
    const res = await fetch('/api/plots', { cache: 'no-store' });
    if (!res.ok) return;
    const { plots } = await res.json();
    if (Array.isArray(plots)) applyOverrides(plots);
  } catch { /* offline/static fallback: bundled plots.json already loaded */ }
}
