# Development plan — PlotSell3D clean restart

Branch: `restart-clean` (previous scaffold had no commits; `.audit/` scratch preserved untouched).

## Audit (Phase 00) — done
- Hero: `source-assets/Hero_section_image_horizontal.png` 2720×1530, 10.9 MB. All 103 full-canvas masks match exactly (2720×1530, alpha). 0 ID-map overlaps at 1/3 res.
- `Images/1.LAYOUT.png` (3844×1804) is a garden layout plan with different geometry — excluded from plot galleries (documented in manifest).
- 10 other gallery images (1672×941-ish). No plot schedule, areas, facing, availability, pricing, WhatsApp, logo, amenities, or image-location data found.
- North unverified → no compass shown. No DWG/DXF/PDF/SVG/data files present.

## Missing data (requested)
1. Confirm hero choice (only 2720×1530 hero present; is a vertical hero to be supplied? Same canonical image is used responsively — no AI-rotated variant is used.)
2. Plot-number convention: filenames `plot_001.png`…`plot_103.png` assumed = plot numbers 1–103. Confirm.
3. Are masks extracted from this exact hero? Dimensions match; pixel-alignment verified by ID-map hit tests at centroids (Playwright).
4. Have masks already been colour-enhanced? Originals treated as unenhanced; single global preset applied in pipeline (preview: `npm run assets:preview`).
5. Official area per plot (sq ft), dimensions, frontage, road width, corner status.
6. Verified facing per plot + north orientation.
7. Availability per plot (all currently `unknown`).
8. Developer-featured plot IDs + priority + reason.
9. Gallery image locations (x,y on masterplan or associated plot IDs), viewing direction, and render-vs-photo per image (all currently labelled unverified renders, general gallery).
10. Builder/project names, logo, WhatsApp number (env `NEXT_PUBLIC_WHATSAPP_NUMBER`), accent confirmation.
11. Registration (e.g. MahaRERA) number/link/QR if applicable — never fabricated.
12. Amenities (existing / in development / proposed), location + navigation link.
13. Public pricing visibility + prices.
14. Enquiry delivery: set `ENQUIRY_WEBHOOK_URL` (server env) — API returns 503 honestly until configured.

## Phases
- [x] 00 audit, 01 foundation/design system, 02 asset pipeline, 03 masterplan engine, 04 premium UI + details, 05 gallery, 06 search/filters/finder/recommendations, 07 shortlist/compare/share/enquiry, 08 visual refinement (tokens throughout), 09 QA (Playwright 3 viewports; see PERFORMANCE.md).

## Known limitations
- Unsupported filters (facing, corner, road width, budget) are hidden until verified data exists in `inventory.json`, then they appear automatically.
- Filter emphasis uses shape-accurate cutout glow + slight base dim (non-matching plots are not individually darkened, to avoid crushing the masterplan).
- Gallery images have no verified locations → all show in the labelled General Site Gallery, never as plot-specific surroundings.
- WhatsApp disabled until a real number is configured.
