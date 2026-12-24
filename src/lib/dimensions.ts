import layout from '@/data/layout3d.json';

/** Frontage × depth in feet, measured from the layout drawing. */
export function drawingDimensionsForPlot(plotNumber: number): string | null {
  const p = layout.plots[plotNumber - 1];
  if (!p) return null;
  const sides = p.sides as unknown as Record<string, [string, number] | undefined>;
  const depth = p.front === 'E' || p.front === 'W' ? ['N', 'S'] : ['E', 'W'];
  const front = sides[p.front]?.[1], deep = Math.max(...depth.map(d => sides[d]?.[1] ?? 0));
  return front && deep ? `${(front * 3.28084).toFixed(1)} × ${(deep * 3.28084).toFixed(1)} ft` : null;
}
