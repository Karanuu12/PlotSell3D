# Akkalkot Gramin plot site
- Ready site: `dist/index.html` (one file, works offline). On Vercel, deploy the `dist` folder as a static site.
- Project details, WhatsApp number, site location, RERA, sample-data flag: `src/config.js`
- Plot availability: `status` in `src/layout.json` (Available / Booked / Sold)
- After editing: `npm install` then `node build.mjs`
- `data.py` records how layout.json was made from the DWG (converted drawing not included). Running it again would overwrite manual status edits.
