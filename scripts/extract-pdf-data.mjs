// Extract plot areas + front road widths from the layout PDF (text layer) into src/data/plots.json.
// Re-runnable: `npm i -D pdfjs-dist` (dev-only, for this extraction) then `node scripts/extract-pdf-data.mjs`.
// Availability is demo-seeded (mulberry32, fixed seed) so it is stable across reloads; recommended plots forced Available.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PDF = path.join(root, 'source-assets/RPSLP-26-26146_Validation_R0-Model.pdf');
const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');

const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(PDF)), useSystemFonts: true }).promise;
let text = '';
for (let p = 1; p <= doc.numPages; p++) {
  const page = await doc.getPage(p);
  const tc = await page.getTextContent();
  text += tc.items.map(i => i.str).join(' ') + '\n';
}
fs.mkdirSync(path.join(root, 'generated-assets'), { recursive: true });
fs.writeFileSync(path.join(root, 'generated-assets', 'pdf-text.txt'), text);

// 1) Labels: [NN] (AREA Sq.m)
const areas = new Map();
for (const m of text.matchAll(/\[(\d{1,3})\]\s*\(([\d.]+)\s*Sq\.m\)/g)) areas.set(+m[1], +m[2]);
// 2) Area statement rows: NN AREA 0.000 AREA - 1.849 ROADWIDTH ...
const roads = new Map();
for (const m of text.matchAll(/(?<!\d)(\d{1,3})\s+([\d.]+)\s+0\.000\s+([\d.]+)\s+-\s+1\.849\s+(9\.000|12\.000)/g)) {
  roads.set(+m[1], +m[4]);
  if (Math.abs(+(m[2]) - areas.get(+m[1])) > 0.01) console.warn(`area mismatch label vs table plot ${m[1]}`);
}
const amen = (name) => { const calc = text.slice(text.indexOf('CALCULATION')); const m = calc.match(new RegExp(name + `\\s+([\\d.]+)`)); return m ? +m[1] : null; };
const RECOMMENDED = [1, 5, 6, 10, 11, 15, 16, 20, 21, 25, 26, 30, 31, 35, 36, 40, 61, 64, 65, 68, 69, 72, 73, 94, 95, 103];
// Client-provided facing by gate side (supersedes derived frontage). Dual frontage = corner plots.
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const FACING_RANGES = {
  West: [...range(1, 4), ...range(11, 14), ...range(21, 24), ...range(31, 34), ...range(41, 44), ...range(51, 54), ...range(66, 68)],
  East: [...range(7, 10), ...range(17, 20), ...range(27, 30), ...range(37, 40), ...range(47, 50), ...range(57, 63), ...range(69, 71)],
  North: [...range(74, 80), ...range(83, 102)],
};
const DUAL = {
  'West+South': [5, 15, 25, 35, 45, 55, 65],
  'East+South': [6, 16, 26, 36, 46, 56, 64, 72],
  'North+West': [81, 103],
  'North+East': [73, 82],
};
const FACING_MAP = new Map();
for (const [dir, nums] of Object.entries(FACING_RANGES)) for (const n of nums) FACING_MAP.set(n, { primary: dir, additional: [] });
for (const [key, nums] of Object.entries(DUAL)) { const [p, a] = key.split('+'); for (const n of nums) FACING_MAP.set(n, { primary: p, additional: [a] }); }
const CORNER_DUAL = new Set(Object.values(DUAL).flat());
const SQM_TO_SQFT = 10.7639;
const mulberry32 = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rand = mulberry32(20261222);
// Demo statuses are only Recommended / Available / Booked: 18 plots Booked (reserved), chosen by seeded shuffle over non-recommended plots. No Sold in demo data.
const demoNumbers = Array.from({ length: 103 }, (_, i) => i + 1).filter(n => !RECOMMENDED.includes(n));
for (let i = demoNumbers.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [demoNumbers[i], demoNumbers[j]] = [demoNumbers[j], demoNumbers[i]]; }
const DEMO_BOOKED = new Set(demoNumbers.slice(0, 18));
const plots = [];
const missing = [];
for (let n = 1; n <= 103; n++) {
  const sqm = areas.get(n);
  if (sqm == null) { missing.push(n); continue; }
  let status = DEMO_BOOKED.has(n) ? 'reserved' : 'available';
  const recommended = RECOMMENDED.includes(n);
  if (recommended) status = 'available'; // demo rule: recommended never Sold
  plots.push({
    id: `plot-${String(n).padStart(3, '0')}`, plotNumber: n,
    areaSqFt: Math.round(sqm * SQM_TO_SQFT), areaSqMSource: sqm,
    dimensions: null, facing: FACING_MAP.get(n)?.primary ?? null, additionalFacings: FACING_MAP.get(n)?.additional ?? [],
    roadWidthFt: roads.get(n) ? Math.round(roads.get(n) * 3.28084) : null, roadWidthMSource: roads.get(n) ?? null,
    isCornerPlot: CORNER_DUAL.has(n),
    recommended, featured: recommended, featuredPriority: recommended ? RECOMMENDED.indexOf(n) + 1 : null,
    featuredReason: recommended ? 'Developer’s priority corner plot' : null,
    availability: status, availabilityDemo: true,
    ownerSurname: null,
    nearbyAmenities: [], images: [], verificationStatus: 'pdf-text-layer; facing/corner client-provided',
  });
}
console.log(`plots extracted: ${plots.length}/103 missing: ${missing.join(', ') || 'none'}`);
console.log(`amenities: 01=${amen('AMINITY SPACE 01')} 02=${amen('AMINITY SPACE 02')} open=${amen('OPEN SPACE')}`);
const existingAmen = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'src/data/amenities.json'), 'utf8')); } catch { return null; } })();
const mkAmen = (id, name, sqm, prev, commercial = false) => ({
  id, name, areaSqM: sqm, areaSqFt: sqm ? Math.round(sqm * SQM_TO_SQFT) : null,
  use: commercial ? 'Commercial' : 'Open space',
  description: commercial
    ? `${name} — designated for commercial use, as shown in the proposed residential layout (Final Sanction Layout No. ADTP/TP/2022/1243, dated 29/03/2022).`
    : `${name} as shown in the proposed residential layout (Final Sanction Layout No. ADTP/TP/2022/1243, dated 29/03/2022).`,
  polygon: prev?.polygon ?? null, images: prev?.images ?? [], crop: prev?.crop ?? null, cutout: prev?.cutout ?? null, centroid: prev?.centroid ?? null, verificationStatus: 'pdf-text-layer',
});
const amenitiesOut = [
  mkAmen('amenity-01', 'Amenity Space 01', amen('AMINITY SPACE 01'), existingAmen?.find?.(a => a.id === 'amenity-01'), true),
  mkAmen('amenity-02', 'Amenity Space 02', amen('AMINITY SPACE 02'), existingAmen?.find?.(a => a.id === 'amenity-02'), true),
  mkAmen('open-space', 'Open Space', amen('OPEN SPACE'), existingAmen?.find?.(a => a.id === 'open-space')),
];
fs.writeFileSync(path.join(root, 'src/data/plots.json'), JSON.stringify({ _generatedFrom: 'RPSLP-26-26146_Validation_R0-Model.pdf (text layer); regenerate with scripts/extract-pdf-data.mjs', isDemoData: true, recommendedPlotNumbers: RECOMMENDED, plots }, null, 1));
fs.writeFileSync(path.join(root, 'src/data/amenities.json'), JSON.stringify(amenitiesOut, null, 1));
fs.writeFileSync(path.join(root, 'generated-assets', 'extraction-report.json'), JSON.stringify({ extracted: plots.length, missing, amenities: amenitiesOut.map(a => ({ id: a.id, areaSqM: a.areaSqM })) }, null, 2));
console.log('wrote src/data/plots.json + amenities.json');
