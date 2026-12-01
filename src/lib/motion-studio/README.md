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

### Not done / known limits
- Instagram Insights and A/B tracking: needs Meta API access; not implemented.
- Real-device and mobile-performance checks were not run.
- Highlights are not applied in the full-poem and whole-poem routes; accent colour is not applied in the ink-reveal writing path.
- No Tiro Italic; `meera-inimai` is unverified and unused.
- Palettes and themes are machine-checked only (`needsAestheticReview: true`); no human design sign-off.
- The 30-40 background library, texture scale/contrast/blur controls, readability assistant, Instagram format presets and brand presets were not built in this pass; existing textures, textiles, sky and materials are unchanged.
- `npm run lint` and `next build` could not run here (node_modules tooling unavailable in the sandbox); JSX in StudioPanel.jsx is untested by a compiler.
