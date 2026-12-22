# Asset guide

Source originals (read-only, never edited): `source-assets/`
- `Hero_section_image_horizontal.png` — canonical masterplan, 2720×1530.
- `output_plots_fullcanvas/plot_001.png` … `plot_103.png` — full-canvas transparent cutouts, same dimensions.
- `Images/` — 11 gallery/layout images. `1.LAYOUT.png` is a garden plan (different geometry) and is excluded from plot galleries.

Commands (Windows + macOS/Linux):
- `npm run assets:inspect` — dimensions/sizes/hashes report, no writes.
- `npm run assets:validate` — fails on dimension mismatches, missing/duplicated plots, stale manifest.
- `npm run assets:build` — regenerates everything below into `public/generated/` + `src/generated/manifest.json`. Content-hash filenames; replacing a compatible source file needs only this command.
- `npm run assets:preview` — dev-only HTML preview of the global highlight preset on sample plots.

Generated: hero WebP at 828/1242/1656/2208/2720w (+AVIF, +blurred placeholder), cropped enhanced WebP masks (crop = alpha bounds + 16px padding; exact `left/top` offsets stored in the manifest), offline ID map `idmap-<hash>-s3.bin` (Uint8, 907×510, alpha≥160, 923… plotted-pixel overlaps reported = 0), gallery WebP variants (828/1400/1920).

Highlight preset lives in `scripts/assets-lib.mjs` (`HIGHLIGHT_PRESET`) and `DIM_BRIGHTNESS` there (mirrored into the manifest and read by the app as `HIGHLIGHT.dimBrightness` = 0.80; set 0.65 for the stronger dim). Edit preset → `assets:build` → preview.

Plot inventory (availability, featured, area, facing…) is edited in `src/data/inventory.json` — no code edits, no mask regeneration. Area unit is square feet only (`areaSqFt`).

Replacing the hero with different dimensions/geometry: `assets:validate`/`build` will fail loudly — masks must be re-exported at the new canvas size first. CAD files are never copied to `public/`.
