// Derive probable facing from frontage: sample a ring around each plot's mask bounds in the
// hero image and find which side has the most dark-asphalt road pixels. Heuristic only —
// stored as verificationStatus 'derived-frontage-unverified'; confirm against builder schedule.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { root, HERO } from './assets-lib.mjs';

const plotsData = JSON.parse(fs.readFileSync(path.join(root, 'src/data/plots.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/manifest.json'), 'utf8'));
const { data, info } = await sharp(HERO).resize({ width: 1360 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const S = info.width / 2720; // work at half res
const roadAt = (x, y) => {
  const xi = Math.round(x * S), yi = Math.round(y * S);
  if (xi < 0 || yi < 0 || xi >= info.width || yi >= info.height) return false;
  const i = (yi * info.width + xi) * 4;
  const r = data[i], g = data[i + 1], b = data[i + 2];
  return r > 45 && r < 115 && Math.max(r, g, b) - Math.min(r, g, b) < 16;
};
const geo = new Map(manifest.plots.map(p => [p.plotNumber, p]));
const counts = {};
for (const p of plotsData.plots) {
  const g = geo.get(p.plotNumber); if (!g) continue;
  const { x, y, width: w, height: h } = g.bounds; const cx = g.centroid.x, cy = g.centroid.y;
  const sec = { North: 0, South: 0, East: 0, West: 0 };
  for (let d = 18; d <= 110; d += 8) {
    const step = 5;
    for (let px = x - d; px <= x + w + d; px += step) {
      if (roadAt(px, y - d)) sec.North++;
      if (roadAt(px, y + h + d)) sec.South++;
    }
    for (let py = y - d; py <= y + h + d; py += step) {
      if (roadAt(x - d, py)) sec.West++;
      if (roadAt(x + w + d, py)) sec.East++;
    }
  }
  const best = Object.entries(sec).sort((a, b) => b[1] - a[1])[0];
  p.facing = best[1] >= 60 ? best[0] : null;
  p.facingEvidence = sec;
  counts[p.facing ?? 'unknown'] = (counts[p.facing ?? 'unknown'] || 0) + 1;
}
fs.writeFileSync(path.join(root, 'src/data/plots.json'), JSON.stringify(plotsData, null, 1));
console.log('facing counts', counts);
for (const n of [1, 5, 21, 24, 52, 73, 84, 94, 103]) { const p = plotsData.plots.find(x => x.plotNumber === n); console.log(n, p.facing, p.facingEvidence); }
