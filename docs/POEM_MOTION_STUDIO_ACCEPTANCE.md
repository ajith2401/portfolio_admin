# Poem Motion Studio — Acceptance Report

Production: https://admin.ajithkumarr.com/admin/poem-motion-studio
Studio 2.1: main `933e74e` (Vercel `HpouPBVBRZ5WVRbNEBH6WzhtdpkU`)
Studio 2.2 (this report): main `1aa5f4d` (Preview build: success, GfxrXmiVyLx3ZZKzFyZYvqesYtaP)

Deployment success is NOT acceptance. Each item is classified:
**1** implemented and independently verified · **2** implemented, verification incomplete · **3** not implemented · **4** blocked by external access/device.

## Classification

| #    | Item                                                                                                                                                                                                  | Class | Evidence                                                                                                                                                       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P2-A | Template previews: real-renderer thumbnails, hover/focus peek, Preview button, accessible dialog (focus trap, Esc, restore), Tamil sample, typography/background/animation info, reduced-motion still | 1     | spec 13 (thumbnail pixels, focus, axe on dialog, reduced motion); screenshot of Monsoon dialog                                                                 |
| P2-B | Mobile bottom sheet (collapsed by default, safe area, follows visualViewport keyboard, preview stays reachable)                                                                                       | 2     | spec 13 at 390px with _simulated_ keyboard; real-phone keyboard not tested (see P7)                                                                            |
| P2-C | Desktop 3-pane (poem+scenes / preview / controls), same panel components, falls back to tabs when narrow                                                                                              | 1     | spec 13 (no overlap, axe light+dark, fallback at 1100px)                                                                                                       |
| P3   | Visual QA of real exports: 7 poem types, standard 1080×1920 PNG/JPEG, extended poster (1080×5160, 1080×3690), Reel MP4, cover, Feed poster                                                            | 1     | spec 14 + files opened and inspected by eye: Tamil shaping, mixed script, punctuation, Tamil digits, wrapping, blank-line stanzas, signature, no clipping      |
| P3-R | Reel: H.264 High, 1080×1920, 30 fps, yuv420p, 15.7 s, 1.2 MB, export 3.2 s                                                                                                                            | 1     | ffprobe in spec 14. Silent (no audio track) in this run; audio path covered by spec 11                                                                         |
| P5   | Performance measurement                                                                                                                                                                               | 2     | spec 11 BENCH + export 3.2 s here (desktop Chromium only). No Web Worker added: main thread stays responsive via per-6-frame yield. Phone numbers not measured |
| P6   | Responsive/a11y: 390 + 1440 + 1100 exercised, axe wcag2a/aa/22aa light+dark on start, Full poem, 3-pane, dialog                                                                                       | 2     | 360/430/820/1024 not individually swept; system-theme and contrast sweep not done beyond axe                                                                   |
| P8   | Branch, regression tests, lint, build                                                                                                                                                                 | 1     | `feature/poem-studio-2-2`; unit 222 pass/0 fail; e2e 67 passed; eslint 0 errors; `next build` OK                                                               |
| P9   | Preview verified then fast-forward to main; no force-push                                                                                                                                             | 2     | Preview build success; main fast-forwarded to `1aa5f4d`; production deploy status recorded below                                                               |
| P1   | Authenticated production audit in Chrome                                                                                                                                                              | 4     | Chrome extension not connected; user login required                                                                                                            |
| P4   | Production end-to-end smoke tests A–F                                                                                                                                                                 | 4     | needs Chrome + user login; equivalent flows are covered locally by specs 11–14 against a throwaway DB                                                          |
| P7   | Real iPhone Safari / Android Chrome                                                                                                                                                                   | 4     | no device; emulation is NOT claimed as device acceptance                                                                                                       |

## Four outputs (kept separate)

1. **Standard 9:16** — 1080×1920 full-poem poster; refuses to export if it cannot fit at readable size (min 40 px).
2. **Extended single image** — 1080 × up to 5400; used when the poem is too long. Instagram may crop, letterbox or recompress very tall images: treat it as a share/download format, not a guaranteed Instagram layout.
3. **Multi-frame Story** — one frame per scene.
4. **4:5 Feed poster** — 1080×1350.

## Known limits

- Instagram's own handling of tall images is outside this app's control.
- iOS canvas ceiling (~16.7 MP) limits the 2× high-res export to posters ≤ 1080×~4000 (`maxScale`).
- On a phone with the sheet open the preview is 34 dvh; the author scrolls to see it above the sheet.

## To finish acceptance (user)

1. Reconnect the Chrome extension and log in → run P1/P4 on production.
2. Open on a real iPhone and Android phone: type Tamil into the poem box with the keyboard up, open the sheet, preview a template, export poster and Reel → report.

## Studio completion — status (implemented / tested / not done)

| Area | Implemented | Tested | Notes |
|---|---|---|---|
| 39 backgrounds, 5 categories, favourites, search, advanced controls | yes | unit | no human design review |
| Highlights in scene, ink-reveal, full-poem, whole-poem | yes | unit (all 7 kinds, Tamil, mixed, multi-line) | |
| Readability Assistant | yes (static advice) | unit | never blocks export |
| Brand presets + signature opacity | yes | unit | no logo, no signature font |
| Art Director directions | yes (heuristic) | unit | not an AI model |
| Experiment log + CSV | yes (manual data) | unit | Meta Insights NOT connected |
| Instagram formats, carousel ZIP, cover, export validation, font readiness | pre-existing, audited | pre-existing suites | no guide toggle / free dimensions added |
| Real-device and signed-in browser checks | no | no | blocked: admin login |

Automated results at the time of writing: motion-studio suite 494/494, `npm run lint` 0 errors (existing warnings only), `npm run build` succeeds.

## Solid Colour Studio (status)

| Item | Status |
|---|---|
| 24+ contrast-verified solid presets with full harmony | Done (35, 6 families), unit-tested |
| Four background modes, custom colour, favourites, recents, custom palettes | Done in UI code; build and lint pass |
| Flat-by-default, optional effects, persistence, old projects unchanged | Done, unit-tested on a mock canvas |
| Real PNG / MP4 export of solids, signed-in browser check | NOT verified: needs a signed-in browser; login not available to the agent |
