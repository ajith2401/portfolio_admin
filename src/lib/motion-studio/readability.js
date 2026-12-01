// Readability Assistant: ADVICE about a composition, never a gate. Pure and synchronous (no canvas, no fonts, no clock), so it
// can run on every edit. Findings are { id, severity: "error" | "warning" | "suggestion", area, message, fix }:
//   error      something the reader will very likely be unable to read or that renders wrongly
//   warning    likely to hurt readability on a phone
//   suggestion a design improvement
// Nothing here blocks an export, and it never reports a taste preference as an error. WCAG contrast ratios are used as a
// REFERENCE for text on a plain background (the renderer's own model is fxBases(): every base the text can sit on); they
// are not a compliance claim, because poems sit on textures and gradients that no single ratio describes.
// The checks that need real glyph metrics (clipping, overflow, font coverage) live in route-checks.js / font-ready.js
// and run at export; this module reports the ones decidable from the composition alone.
import { fxBases } from "./fx/palette.js";
import { hexRgb, lum, ratio } from "./contrast.js";
import { FORMATS, MIN_TEXT_PX, phonePt, safeRect } from "./safe-zone.js";
import { graphemes } from "./graphemes.js";
import { accentColour, highlightsOf } from "./highlights.js";
import { signatureBox } from "./signature.js";

export const SEVERITIES = Object.freeze(["error", "warning", "suggestion"]);
const RANK = { error: 0, warning: 1, suggestion: 2 };

const worst = (comp, hex) => {
  const t = lum(...hexRgb(hex));
  return Math.min(...fxBases(comp).map((b) => ratio(t, lum(...b.rgb || b))));
};
const f = (id, severity, area, message, fix) => ({ id, severity, area, message, ...(fix ? { fix } : {}) });

// Tamil block: dependent vowel signs ா..ௌ, pulli ், au length mark ௗ
const COMBINING_START = /(^|[\s ])[ா-்ௗ]/;
const TAMIL = /[஀-௿]/;
const LATIN = /[A-Za-z]/;
const OTHER_SCRIPT = /[ऀ-෿฀-῿⺀-￯\u{1F300}-\u{1FAFF}]/u;
const JOINERS = /[‌‍]/;

/** Every text line of the poem with its scene (titles included). */
function poemLines(comp) {
  const out = [];
  for (const s of comp.scenes || []) for (const l of s.lines || []) out.push({ text: typeof l === "string" ? l : l?.text || "", scene: s });
  return out;
}

export function analyzeReadability(comp) {
  const items = [];
  const st = comp?.style || {};
  const fmt = FORMATS[comp?.format] || FORMATS.reel;
  const lines = poemLines(comp);
  const size = st.sizePx || 0;

  // ---- 1. Contrast (poem, highlights, signature)
  const c = worst(comp, st.color);
  if (c < 3) items.push(f("contrast-poem-low", "error", "Contrast", `The poem colour is hard to read on this background (about ${c.toFixed(1)}:1; 4.5:1 is the usual reference).`, "Pick a lighter or darker poem colour, or a different background."));
  else if (c < 4.5) items.push(f("contrast-poem", "warning", "Contrast", `Poem contrast is ${c.toFixed(1)}:1 on the weakest part of the background (4.5:1 is the usual reference).`, "Raise the overlay opacity or change the poem colour."));
  for (const h of highlightsOf(comp)) {
    if (h.kind !== "accent") continue;
    const raw = worst(comp, h.color);
    if (raw < 4.5 && accentColour(comp, h.color).toLowerCase() !== h.color.toLowerCase())
      items.push(f(`contrast-highlight-${h.id || h.text}`, "suggestion", "Contrast", `The accent colour for "${h.text}" is only ${raw.toFixed(1)}:1; it is drawn slightly adjusted so it stays legible.`, "Choose a stronger accent colour to get exactly the colour you picked."));
  }
  if (comp?.branding?.show && comp.branding.signature) {
    const sc = worst(comp, comp.branding.color);
    if (sc < 3) items.push(f("contrast-signature-low", "error", "Contrast", `The signature is almost invisible (${sc.toFixed(1)}:1).`, "Change the signature colour."));
    else if (sc < 4.5) items.push(f("contrast-signature", "warning", "Contrast", `The signature contrast is ${sc.toFixed(1)}:1.`, "Use a lighter or darker signature colour."));
  }

  // ---- 2. Typography
  const floor = MIN_TEXT_PX[comp?.format] ?? MIN_TEXT_PX.reel;
  if (size && size < floor) items.push(f("size-small", "warning", "Typography", `Text size ${size}px is about ${phonePt(size)}pt on a phone; ${floor}px is recommended for ${comp.format}.`, `Raise the size to ${floor}px or more.`));
  if (st.lineHeight && st.lineHeight < 1.4) items.push(f("line-height-tight", "warning", "Typography", `Line height ${st.lineHeight} is tight for Tamil: vowel signs above and below a line can touch the next one.`, "Use 1.5 or more."));
  if (st.lineHeight && st.lineHeight > 2.1) items.push(f("line-height-loose", "suggestion", "Typography", `Line height ${st.lineHeight} is very open; lines may read as separate sentences.`, "Try 1.6 – 1.9."));
  const usableW = fmt.w * (1 - 2 * (fmt.safe?.side ?? 0.06));
  const rowsNeeded = (text) => Math.max(1, Math.ceil((graphemes(text).length * size * 0.56) / usableW));
  const longest = lines.reduce((m, l) => Math.max(m, graphemes(l.text).length), 0);
  const wraps = size ? lines.filter((l) => rowsNeeded(l.text) > 1).length : 0;
  if (wraps) items.push(f("line-wraps", "suggestion", "Typography", `${wraps} line${wraps > 1 ? "s" : ""} will wrap onto a second row (longest line ${longest} characters). Wrapped lines break the poem's rhythm.`, "Shorten the line, split it in the editor, or lower the font size slightly."));
  const r = safeRect(fmt.w, fmt.h, fmt.safe);
  const lh = (st.lineHeight || 1.7) * size;
  for (const s of comp?.scenes || []) {
    const rows = (s.lines || []).reduce((n, l) => n + rowsNeeded(typeof l === "string" ? l : l?.text || ""), 0);
    if (size && rows * lh > r.h * 0.96) {
      items.push(f(`overflow-${s.id}`, "warning", "Typography", `A scene with ${rows} rows may not fit the safe area at ${size}px (estimate; the exact fit is checked at export).`, "Use \"Fit scenes\", split the scene or reduce the size."));
      break;
    }
  }
  const dense = (comp?.scenes || []).find((s) => s.kind !== "title" && (s.lines || []).length > 8);
  if (dense) items.push(f("density", "suggestion", "Typography", `A scene has ${dense.lines.length} lines. More than 6 – 8 lines on one screen is hard to read at phone size.`, "Split it into two scenes."));
  if (st.align === "center" && lines.length > 14) items.push(f("alignment-long", "suggestion", "Typography", "Long poems read more easily left-aligned.", "Try left alignment for the body text."));

  // ---- 3. Tamil script
  const all = lines.map((l) => l.text);
  const joined = all.join("\n");
  if (all.some((t) => COMBINING_START.test(t))) items.push(f("tamil-broken-sign", "error", "Tamil script", "A vowel sign or pulli sits at the start of a word with no letter before it, so it will render as a dotted circle or detached mark.", "Check the highlighted word in the editor: the consonant before the sign is missing."));
  if (OTHER_SCRIPT.test(joined)) items.push(f("script-fallback", "warning", "Tamil script", "The poem has characters outside Tamil and Latin (another script or emoji). The chosen Tamil font probably lacks them, so a different font will be used for those characters.", "Remove them or accept the fallback look."));
  if (TAMIL.test(joined) && LATIN.test(joined)) items.push(f("mixed-script", "suggestion", "Tamil script", "The poem mixes Tamil and English. The English letters use the same font, which may look different in weight from the Tamil.", "Check the preview, or choose a font with good Latin letters (Noto Sans, Hind Madurai)."));
  if (JOINERS.test(joined)) items.push(f("joiners", "suggestion", "Tamil script", "The text contains invisible joiner characters (ZWJ/ZWNJ). They are kept, but may change how a letter joins.", "Remove them unless you typed them on purpose."));

  // ---- 4. Instagram composition
  const key = comp?.format;
  if (comp?.branding?.show && comp.branding.signature) {
    const sg = signatureBox(comp, fmt, null);
    if (sg && (key === "reel" || key === "story") && sg.bottom > fmt.h * (1 - FORMATS.reel.safe.bottom)) {
      items.push(f("ig-ui-zone", "warning", "Instagram", "The signature sits in the bottom area where Instagram draws the caption, the username and the buttons.", "Move the signature up (it is clear of the app overlay above 65% of the height)."));
    }
    if (sg && (sg.left < fmt.w * 0.04 || sg.right > fmt.w * 0.96)) items.push(f("ig-edge", "warning", "Instagram", "The signature is very close to the edge and may be cropped on some phones.", "Shorten it, reduce its size or centre it."));
  }
  if (key === "reel") items.push(f("ig-cover", "suggestion", "Instagram", "Reels are cropped to a centred 3:4 area on the profile grid. Keep the title and the main lines in the middle of the frame.", "Check the reel cover export."));
  if (key === "story" && st.vAlign === "bottom") items.push(f("ig-story-bottom", "warning", "Instagram", "Text aligned to the bottom is covered by the Story reply bar.", "Use centre alignment."));

  return items.sort((a, b) => RANK[a.severity] - RANK[b.severity]);
}

export const summarize = (items) => ({
  error: items.filter((i) => i.severity === "error").length,
  warning: items.filter((i) => i.severity === "warning").length,
  suggestion: items.filter((i) => i.severity === "suggestion").length,
});
/** Always false: readability findings are advice. (Export blockers are produced only by route-checks.js / font-ready.js.) */
export const blocksExport = () => false;
