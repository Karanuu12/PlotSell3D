# PlotSell3D — interactive plotted-development sales website

Premium mobile-first interactive masterplan for The Unbuilt Studios. Opens directly on the full-screen masterplan: hover/tap highlights a plot (rest dims, plot cutout stays lit), second tap / click zooms to it and opens details + immersive gallery, with shortlist, compare, share/deep-links, WhatsApp enquiry and site-visit requests.

## Run
```bash
npm install
npm run assets:build      # generate web derivatives + ID map (source-assets/ is read-only)
npm run assets:validate
npm run dev               # http://localhost:3000
```

## Commands
- `npm run build` / `npm run start` — production.
- `npm run typecheck`
- `npm run test:e2e` — Playwright (360–1920 class viewports in config; Chromium).
- `npm run perf:measure` — asset size report.

## Configuration
- Plot inventory (availability, featured, areaSqFt, facing…): `src/data/inventory.json` — no code changes needed. See DEVELOPMENT_PLAN.md for data still to be supplied by the builder.
- Highlight preset / dimming: `scripts/assets-lib.mjs` → `npm run assets:build` → `npm run assets:preview`.
- Env: `NEXT_PUBLIC_WHATSAPP_NUMBER` (real builder number; until set, WhatsApp actions are disabled rather than faked), `ENQUIRY_WEBHOOK_URL` (server-side delivery for site-visit form; API returns 503 honestly until set).

Docs: DEVELOPMENT_PLAN.md · ASSET_GUIDE.md · PERFORMANCE.md

## 3D masterplan
The home screen is a Three.js scene (`src/components/masterplan3d/`). Plot shapes come from the DWG drawing (`src/data/layout3d.json`); status, area and recommended flags still come from `plots.json` and the admin overrides. If WebGL is unavailable, the flat masterplan is shown instead. The surroundings (`public/3d/ground.webp`) and garden are artist's impressions, not a survey. Site coordinates are in `src/data/builder.json`.
