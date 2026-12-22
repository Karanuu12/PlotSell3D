import { PLOTS, type Plot } from '@/config/project';

export interface Prefs { facing?: string; minArea?: number; maxArea?: number; corner?: boolean; minRoadWidth?: number; maxBudgetInr?: number }
export const WEIGHTS = { facing: 30, area: 25, budget: 20, corner: 10, roadWidth: 10, amenityProximity: 5 } as const;

const eligible = (p: Plot) => p.status === 'available';

/** Deterministic ranking. Unknown attributes never score. Developer featured is a tie-breaker only. */
export function rankPlots(prefs: Prefs): { id: string; tier: number; score: number; reasons: string[] }[] {
  const applicable: [keyof typeof WEIGHTS, boolean][] = [
    ['facing', !!prefs.facing], ['area', prefs.minArea != null || prefs.maxArea != null],
    ['budget', prefs.maxBudgetInr != null], ['corner', prefs.corner != null],
    ['roadWidth', prefs.minRoadWidth != null],
  ];
  const activeWeight = applicable.filter(([, on]) => on).reduce((s, [k]) => s + WEIGHTS[k], 0) || 1;
  const scored = PLOTS.filter(eligible).map(p => {
    let score = 0; const reasons: string[] = []; const hits = (w: number) => { score += (w / activeWeight) * 100; };
    if (prefs.facing) { if (p.primaryFacing === prefs.facing || p.additionalFacings.includes(prefs.facing)) { hits(WEIGHTS.facing); reasons.push(`Matches your preferred ${prefs.facing.toLowerCase()} facing`); } }
    if (prefs.minArea != null || prefs.maxArea != null) {
      if (p.areaSqFt != null && (prefs.minArea == null || p.areaSqFt >= prefs.minArea) && (prefs.maxArea == null || p.areaSqFt <= prefs.maxArea)) { hits(WEIGHTS.area); reasons.push('Within your preferred area range'); }
    }
    if (prefs.maxBudgetInr != null && p.priceInr != null && p.priceInr <= prefs.maxBudgetInr) { hits(WEIGHTS.budget); reasons.push('Within your budget'); }
    if (prefs.corner) { if (p.cornerPlot === true) { hits(WEIGHTS.corner); reasons.push('Corner plot'); } }
    if (prefs.minRoadWidth != null && p.roadWidthFt != null && p.roadWidthFt >= prefs.minRoadWidth) { hits(WEIGHTS.roadWidth); reasons.push('Wider road access'); }
    return { id: p.id, score: Math.round(score), reasons, featuredPriority: p.featuredPriority ?? 999 };
  }).filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score || a.featuredPriority - b.featuredPriority);
  // Tier 1: top matches (>=80% of max, max 12), Tier 2 next, Tier 3 subtle remainder.
  const max = scored[0]?.score ?? 0;
  return scored.map((r, i) => ({ id: r.id, reasons: r.reasons, score: r.score, tier: r.score >= max * 0.8 && i < 12 ? 1 : i < 24 ? 2 : 3 })).slice(0, 24);
}

/** Developer-featured available plots (separately labelled, never as buyer recommendations). */
export function featuredPlots() {
  return PLOTS.filter(p => p.featured && eligible(p)).sort((a, b) => (a.featuredPriority ?? 99) - (b.featuredPriority ?? 99));
}
