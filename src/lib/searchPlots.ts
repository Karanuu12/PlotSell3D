import { PLOTS, STATUS_LABEL, type Plot } from '@/config/project';

/** Exact plot-number match (e.g. "24" -> Plot 24), or null. */
export function exactPlotNumber(q: string): Plot | null {
  const t = q.trim();
  if (!/^\d+$/.test(t)) return null;
  return PLOTS.find(p => p.plotNumber === parseInt(t, 10)) ?? null;
}

/** Similar-results search for non-numeric (or partial) queries: matches number, area, facing, status and keywords. */
export function searchPlots(q: string, limit = 8): Plot[] {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const scored: { p: Plot; s: number }[] = [];
  for (const p of PLOTS) {
    let s = 0;
    const num = String(p.plotNumber);
    if (num === t) s += 100;
    else if (num.startsWith(t)) s += 60;
    else if (num.includes(t)) s += 40;
    if (p.areaSqFt && String(p.areaSqFt).replace(/[^\d]/g, '').includes(t)) s += 15;
    if (p.primaryFacing?.toLowerCase().includes(t)) s += 50;
    if (STATUS_LABEL[p.status].toLowerCase().includes(t)) s += 45;
    if ((t.includes('corner') || t.includes('recommend')) && p.recommended) s += 55;
    if (t.includes('available') && p.status === 'available') s += 45;
    if ((t.includes('booked') || t.includes('reserved')) && p.status === 'reserved') s += 45;
    if (t.includes('sold') && p.status === 'sold') s += 45;
    if (t.includes('east') && p.primaryFacing === 'East') s += 50;
    if (t.includes('north') && p.primaryFacing === 'North') s += 50;
    if (t.includes('south') && p.primaryFacing === 'South') s += 50;
    if (t.includes('west') && p.primaryFacing === 'West') s += 50;
    if (s > 0) scored.push({ p, s });
  }
  return scored.sort((a, b) => b.s - a.s || a.p.plotNumber - b.p.plotNumber).slice(0, limit).map(x => x.p);
}
