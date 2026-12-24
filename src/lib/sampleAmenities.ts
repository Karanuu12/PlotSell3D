// Sample nearby-amenity highlights for the prototype panel: Temple is always included (marked important),
// plus 2–3 others chosen deterministically per plot (stable across reloads). Replace with verified per-plot data later.
export interface SampleAmenity { label: string; emoji: string; important?: boolean }
export const AMENITY_POOL: SampleAmenity[] = [
  { label: 'Gym', emoji: '🏋️' },
  { label: 'Kids Park', emoji: '🛝' },
  { label: 'Parking', emoji: '🅿️' },
  { label: 'Swimming Pool', emoji: '🏊' },
  { label: 'Main Gate', emoji: '🚪' },
];
export const TEMPLE: SampleAmenity = { label: 'Mandir / Temple', emoji: '🛕', important: true };

const mulberry32 = (a: number) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function sampleAmenitiesForPlot(plotNumber: number): SampleAmenity[] {
  const rand = mulberry32(plotNumber * 2654435761);
  const pool = [...AMENITY_POOL];
  const picks: SampleAmenity[] = [];
  const count = rand() < 0.5 ? 2 : 3; // + Temple = 3–4 total
  for (let i = 0; i < count; i++) picks.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return [TEMPLE, ...picks];
}
