# Performance

Asset sizes: run `npm run perf:measure` (writes `perf/asset-sizes.json`).

Design decisions affecting performance:
- First paint loads only the hero WebP (responsive `srcset`, `fetchPriority=high`) + fonts + UI. ID map (462,570 bytes, Uint8 at 1/3 resolution) loads idle after paint (`requestIdleCallback`).
- Only the active plot's cropped cutout is rendered/decoded on demand — never all 103 full-canvas masks. Cropped masks average ~110×110px, bounding decoded memory to a few hundred KB total if all were cached.
- Hit-testing is one Uint8Array lookup per pointer event (O(1)), coalesced via rAF; React state updates only when the active plot changes. Transform updates touch the stage element style directly.
- Gallery images lazy-load except the first two; variants are responsive WebP.
- Sheets/gallery use `next/dynamic` so their code loads on demand.

Measured (this machine, production build, Playwright Chromium):
- See test run output in the phase report for interaction timings. Lighthouse LCP/INP field targets (2.5s / 200ms / CLS 0.1) are **not** claimed from lab simulation; run Lighthouse with Moto G / Slow-4G throttling against the production build for lab numbers.

Known limits: hero is a single 2720px masterplan (2208w WebP served to phones) to preserve boundary sharpness at deep zoom; the blurred placeholder paints first.
