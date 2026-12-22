# Missing information — please confirm/supply

Extracted from `RPSLP-26-26146_Validation_R0-Model.pdf` (text layer, cross-checked label vs area-statement table): **103/103 plot areas (sq m → sq ft ×10.7639) and front road widths (9 m / 12 m)**. Areas/road widths shown on the site come from this document. The following were **not** reliably present in the PDF extract and are hidden in the UI rather than invented:

1. **Per-plot dimensions** — dimension strings exist on the drawing but could not be unambiguously assigned plot-by-plot from the text layer. Supply the plot schedule (or confirm we should dimension-trace from the drawing).
2. **Facing direction per plot** — the drawing has a north arrow, but we could not verify each plot's frontage direction against the hero image orientation. Supply facing per plot (or confirm hero north = image up, with the road on the right being east).
3. **Prices / price visibility** — not in the PDF. Prices, if to be shown, need a rate per sq ft or per-plot prices.
4. **Real availability** — site currently shows seeded *sample* availability (86 Available / 11 Booked / 6 Sold, stable across reloads, `isDemoData: true` in `src/data/plots.json`). Supply the real inventory list to replace it; recommended plots are forced Available in sample mode.
5. **Corner classification beyond the recommended list** — the 18 recommended plots are marked corner; all others are unmarked (not asserted non-corner). Confirm if a full corner list is wanted.
6. **Amenity identification** — PDF names only "Amenity Space 01" (923.782 m²), "Amenity Space 02" (1218.220 m²), "Open Space" (2170.419 m²). We matched them to the three landscaped areas on the masterplan **by relative size** (small central garden = 01, upper-right = 02, lower-right = Open Space) and traced polygons visually. Please confirm this mapping and supply intended names/uses (e.g. play area, temple garden) if they should be labelled differently.
7. **Gallery image assignment** — `source-assets/Images` (10 garden images + 1 layout plan). We could not verify locations, so plot pages label them **"Nearby · Rendered visualisation"** and amenity pages use themed matches (playground/gym/temple-garden images). Please confirm per image: render vs photograph, and which amenity/view it depicts. Image `1.LAYOUT.png` is a garden plan with different geometry — excluded from galleries.
8. **RERA / registration number & link** — not in the PDF or supplied. The drawing's sanction reference (ADTP/TP/2022/1243 dated 29/03/2022, Tentative Approval) is shown as-is. Supply registration details if applicable.
9. **Project marketing name** — none found; site uses "Proposed Residential Layout — Gat No. 680/1, Akkalkot Gramin" (short: Akkalkot Gramin Project). Supply the launch name if different.
10. **Social media links** — none supplied; footer shows only phone/email/address/website from sanmitradevelopers.co.in.
11. **Second detailed project PDF** (`[ADD PATH HERE]` in the brief) — not provided yet; supply path for dimensions/facing/approvals extraction.
12. **Enquiry delivery** — site-visit form API needs `ENQUIRY_WEBHOOK_URL`; WhatsApp uses the published number +91 83088 34589.

Validation notes: label areas and area-statement table agree for all 103 plots; totals in PDF: plotable 10417.971 m², amenities 2142.002 m², open space 2170.419 m², total land 21400 m². No DWG was present to cross-check geometry.
