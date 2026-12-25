# ABC Developers — 3D plotting-site PROTOTYPE

Demo/prototype build of the 3D interactive plot site (branch `3D`), used to show builders what we can make for their projects. Branding is **ABC Developers** (contact +91 99238 45003); the Akkalkot Gramin layout/sizes/statuses are kept as-is as demo data (`isDemoData:true`, sample-availability label shown). This is **not** a live Sanmitra Developers site — all Sanmitra name/logo/contact details have been removed.

- **Language:** Marathi is the default on launch; the header toggle (EN / मराठी) switches to English. Choice is remembered (`localStorage['abc-lang']`). Strings live in `src/i18n.js`.
- **Prototype banner + ad:** the dark pill under the header ("…want a site like this for your project?") and the button in the About sheet open our pamphlet (`src/pamphlet.jpg`, embedded by `build.mjs`) in a full-screen lightbox.
- Ready site: `dist/index.html` (one file; ~1.1 MB with fonts + pamphlet). On Vercel, deploy the `dist` folder as a static site.
- Project details, WhatsApp number, site location, RERA, sample-data flag: `src/config.js`
- Plot availability: `status` in `src/layout.json` (Available / Booked / Sold) — demo data in prototype.
- After editing: `npm install` then `node build.mjs`
- Imagery: Esri World Imagery tiles (see `.env.example` for the optional API key); `?align` mode calibrates imagery placement.
- `data.py` records how layout.json was made from the DWG (converted drawing not included). Running it again would overwrite manual status edits.
