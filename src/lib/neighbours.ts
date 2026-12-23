import { PLOT_BY_ID, type Plot } from '@/config/project';

const SURNAMES = ['Patil', 'Deshmukh', 'Kulkarni', 'Sharma', 'Joshi', 'Pawar', 'Shinde', 'Mane', 'Jadhav', 'Chavan', 'Kadam', 'Sawant', 'Bhosale', 'More', 'Nikam', 'Salunkhe'];
const mulberry32 = (a: number) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Sample owner surname for a booked neighbour: admin-set value wins, else seeded sample (stable per plot). */
export function ownerSurnameFor(p: Plot | undefined): string | null {
  if (!p || p.status !== 'reserved') return null;
  if ((p as any).ownerSurname) return (p as any).ownerSurname;
  const rand = mulberry32(p.plotNumber * 7919 + 13);
  return SURNAMES[Math.floor(rand() * SURNAMES.length)];
}

export interface Neighbour { plot: Plot; ownerSurname: string | null }
/** Consecutive plots on both sides: n-2, n-1, n+1, n+2 (within 1..103). */
export function neighboursOf(plotNumber: number): Neighbour[] {
  return [plotNumber - 2, plotNumber - 1, plotNumber + 1, plotNumber + 2]
    .map(n => PLOT_BY_ID.get(n)).filter(Boolean).map(p => ({ plot: p!, ownerSurname: ownerSurnameFor(p) }));
}
