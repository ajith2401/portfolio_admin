# Poem Motion Studio — release notes, budgets, rollback

Route: `/admin/poem-motion-studio` (Admin only). All rendering/encoding runs in the browser (WebCodecs + mediabunny, lazy-loaded
inside the route). Vercel never encodes video. Collection `motionprojects` is additive and separate from `writings`.

## Measured (desktop Chrome, local production build, 11 s Reel) — not a device claim
| Metric | Result |
| --- | --- |
| Editor ready | ~0.3 s |
| Preview | ~61 fps |
| Reel export 1080x1920 30 fps | ~2.3 s (≈5x realtime) |
| Longest main-thread stall during export | 12 ms (yields every 6 frames) |
| JS heap after export | ~11 MB (+ final MP4 buffer) |
Worker/OffscreenCanvas: **not adopted** — export is already off the critical path and the editor stays responsive. Revisit only if
real phones show >100 ms stalls. Budgets: export ≤ 2x realtime, stall ≤ 50 ms, decoded photo ≤ 2048 px.

## Safety properties
- Writing records are never modified. Projects keep `sourceWritingId`, `sourceHash`, `sourceVersion`.
- Photos stay on the device unless explicitly saved (existing `/api/upload-image`, Cloudinary). Audio is never uploaded.
- Editors can edit/delete only their own projects; admins any (`createdBy`).
- No MP4 in MongoDB. Devices without H.264 get an image-sequence ZIP, never a WebM named .mp4.

## Rollback
1. Vercel dashboard → `portfolio-admin-dashboard` → Deployments → promote the previous production deployment (instant), or
2. `git revert -m 1 <merge commit>` on `main` and push (no force-push).
The `motionprojects` collection may be left in place (unused, harmless) or dropped by the owner.

## Not verified
Real iPhone Safari / Android Chrome devices; Preview/production runs against real data; real AAC on devices lacking an AAC encoder.

## 2.1 — creation, storage and full-poem poster

- **Start routes** (none needs a Writing record): write, paste (clipboard button + native paste), import `.txt`/`.md` (`poem-input.js`), read-only Portfolio poem, continue.
- **Storage tiers**: temporary (React state) → *Saved on this device* (IndexedDB, `drafts.js`, listable/clearable, never synced) → explicit *Save project to Admin* (disclosure dialog; manual poems are stored as `composition.poem` snapshot with `sourceKind:"manual"`). Nothing is written to `writings`; no autosave to MongoDB before the explicit save.
- **Full-poem vertical poster** (`full-poem.js`, `renderFullPoem`): whole poem on one image; presets Elegant/Balanced/Compact/Expressive; shows font size and readability; never below 40 px; when it does not fit 1080×1920 export is blocked and the author may choose an extended-height single image (≤ 1080×5400) or Compact; coverage check blocks export if any line is missing. 2× export only when it fits mobile canvas limits.
- **Fix**: scene cap raised 60 → 400 (long poems were silently truncated).
- **Reel cover**: `renderReelCover` (separate from the poster).

## Poetry Studio upgrade (theme_recommnedation.md)

Added, all layered on the existing renderer (preview = export, deterministic, Tamil letterSpacing 0):

- `studio-palettes.js`: 12 palettes, every colour that carries text checked at >= 4.5:1 at import; mood -> palette table.
- `studio-themes-data.js` + `STUDIO_THEMES` (templates.js): 20 themes, validated by the same route/material/animation gate as the library.
- Type presets: kavi-poem, pavanam-calm, arima-soft, baloo-bold, serif-night (verified fonts only).
- `highlights.js`: 7 word/phrase treatments, whole-word segmentation (never per-character), stored in `comp.highlights`, absent when unused so saved designs and golden fixtures are unchanged.
- `art-director.js`: three theme suggestions per poem. A deterministic Tamil keyword heuristic, not a language model.
- UI: `panels/StudioPanel.jsx` in the Look tab (themes, mood picker, suggestions, highlight editor).

## Studio completion (backgrounds, readability, brand, experiments)

Implemented and unit-tested (`npm test`-style: `node --test tests/security/motion-studio-*.test.mjs`):

- **Background library** (`backgrounds.js`): 39 backgrounds in 5 categories (textile 7, paper 8, nature 8, cinema 8, art 8). Each is a recipe over existing
  textiles/materials plus 8 new procedural textures (`textures.js`: ikat, geometric, torn-paper, leaf-shadow, granite, sand-ripple, ink-flow, frosted); all are
  generated locally, no image assets. Load-time checks: unique ids, >= 30 entries, poem colour >= 4.5:1 on every base. Panel: search, tone filter, favourites
  (localStorage), category sections, hover preview, thumbnails drawn by the real renderer. `applyBackground` changes only the look, never the poem, font or highlights;
  the id is stored as `comp.backgroundId` (optional, so old projects and golden fixtures are unchanged).
- **Advanced controls** (`backdrop.js`, `comp.backdrop`, optional): texture scale/blend/blur, brightness, contrast, saturation, warmth, blur, light, shadow, gradient
  overlay (angle, opacity, colours). Colour passes are capped by the fx contrast model. Layer order: base, material/texture, backdrop, atmosphere, elements, text, surface, signature.
  Drawn by the same code for the scene path and for full-poem/whole-poem.
- **Highlights in every text path**: scene, ink reveal / typewriter (`writing.js` `paintRow`), full-poem and whole-poem (`full-poem.js`). Never split inside a grapheme.
- **Readability Assistant** (`readability.js`, `panels/ReadabilityPanel.jsx`): pure advice (error/warning/suggestion with a fix) on contrast (poem, accent, signature),
  size, line height, wrapping, density, Tamil stray vowel signs / mixed script / joiners, Instagram signature zone and cover crop. It never blocks export. It is a static estimate;
  exact fit/clipping is still enforced at export by `route-checks.js`, `font-ready.js` and `export.js`.
- **Brand presets** (`brand.js`, `panels/BrandPanel.jsx`): up to 12 named presets in localStorage (pen name, author, handle, copyright or exact text; colour, size, align, placement
  and new optional `branding.opacity` 60-100%). Applying changes only `comp.branding`. Per-project on/off is the existing signature toggle.
- **Art Director directions** (`art-director.js` `directPoem`, `applyDirection`): reads mood, intensity, length, line count and character (romantic / philosophical / political /
  humorous / literary), then pairs three distinct themes with a compatible library background (checked for contrast), a font that stays readable on long poems, and a highlight idea.
  Rule-based, not an AI model.
- **Experiment log** (`experiments.js`, `panels/ExperimentPanel.jsx`): A/B/C variants, manually entered reach/likes/comments/shares/saves/watch time, shares/reach and saves/reach,
  history and CSV export (labelled manual, formula-injection safe).
- Already present and audited, not duplicated: Instagram formats (`safe-zone.js` FORMATS: reel/story 1080x1920, poster 1080x1350, square 1080x1080; carousel ZIP, reel cover, story stills in
  `formats.js`), font readiness (`font-ready.js`), glyph coverage (`coverage.js`), export validation (`export.js`, `route-checks.js`).

### Not done / known limits
- **Instagram Insights is not connected.** It needs an approved Meta app, an Instagram professional account linked to a Facebook Page, the insights permission, app review and a server-side token store. None exists here.
- No logo upload (no asset-hosting path for user images) and no signature font choice (signature uses the verified sans face).
- No dedicated safe-area guide toggle or free-form dimension fields were added; formats are the four presets above.
- The Readability Assistant has no glyph metrics; it does not measure real text widths.
- Real-device checks and a signed-in browser pass were not run (the admin route needs a login).
- Art Director and the 39 backgrounds are machine-checked only (`needsAestheticReview`); no human design sign-off.
- Applying a theme resets `backdrop`/`backgroundId` (the theme rebuilds the look); highlights, material and signature are kept.
- No Tiro Italic; `meera-inimai` is unverified and unused.

## Solid Colour Studio

`solid-colours.js` (+ `solid-record.js` for the persisted record) and `panels/SolidPanel.jsx` / `panels/BackgroundModes.jsx`.

- Background modes in the Look panel: **Solid colours / Gradients / Textures (the 39-background library) / Image**.
- 35 curated solid presets in 6 families (green, red, blue, yellow & gold, purple & pink, earth & neutral). Each is a complete harmony: background, poem, secondary, highlight, highlight text, signature, accent. Every pair is asserted at import (text, secondary, signature >= 4.5:1; highlight text on highlight >= 4.5:1; highlight and accent >= 3:1). 26 of 35 reach 7:1.
- A solid is flat: `applySolidPreset` / `setSolidBackground` clear texture, sky, backdrop, grain, vignette, overlay, particles, frame and photo. The renderer fills it as a two-stop gradient whose stops are both the HEX (visually and numerically one colour; kept so the golden render logs stay unchanged).
- Custom colour: native picker, HEX, R/G/B inputs, recents, favourites and saved custom palettes (this browser's localStorage; save / edit / delete). A custom background keeps your text colour and reports contrast; suggestions are applied only on click.
- Three recommended directions for any colour (light literary, dark cinematic, contemporary), each with background, text, highlight, signature, a verified Tamil type preset and a reason, all contrast-tested.
- Optional effects (grain, vignette, gradient tint, spotlight, frame) are off by default and bounded; turning them off restores a flat colour.
- Persisted as the optional `solid` field (stored only when set), so older projects and golden fixtures are unchanged.
- Verified by `tests/security/motion-studio-solid-colours.test.mjs` (18 tests) on a recorded-ops canvas mock: scene, ink reveal, full poem and whole poem, four colours, all formats, eight Tamil type presets. This is not a real PNG/MP4 export test and not a signed-in browser check.
