import fs from 'node:fs';
import path from 'node:path';
import { root } from './assets-lib.mjs';
// Dev-only preset preview page: hero + sample plots (1, 52, 84, 103) enhanced vs original.
const man = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/manifest.json'), 'utf8'));
const samples = [1, 40, 84, 103].map(n => man.plots.find(p => p.plotNumber === n)).filter(Boolean);
const preset = JSON.stringify(man.highlightPreset, null, 2);
const html = `<!doctype html><title>Highlight preset preview (dev)</title><body style="font-family:system-ui;background:#111;color:#eee;padding:16px">
<h1>Highlight preset preview — dev only</h1><pre>${preset}</pre><p>Base dim brightness: ${man.dimBrightness} · ID map ${man.idMap.width}x${man.idMap.height} (scale ${man.idMap.scale})</p>
${samples.map(p => `<h3>Plot ${p.plotNumber}</h3><div style="position:relative;width:900px"><img src="${man.hero.srcset[man.hero.srcset.length-1].url}" style="width:100%">
<img src="${p.enhancedAsset}" style="position:absolute;left:${p.crop.left / man.hero.width * 100}%;top:${p.crop.top / man.hero.height * 100}%;width:${p.crop.width / man.hero.width * 100}%"></div>`).join('')}
<p>Edit HIGHLIGHT_PRESET in scripts/assets-lib.mjs, run npm run assets:build, reload.</p></body>`;
fs.mkdirSync(path.join(root, 'generated-assets', 'previews'), { recursive: true });
const out = path.join(root, 'generated-assets', 'previews', 'highlight-preview.html');
fs.writeFileSync(out, html); console.log(out);
