// Word / phrase / line highlights (theme_recommnedation.md §5). Seven treatments that change how SELECTED Tamil words
// look without touching the poem's font, shaping or text:
//   brush      translucent marker stroke behind the words (irregular edge)
//   underline  hand-drawn underline: straight | curved | double
//   block      soft rectangular annotation behind the words
//   accent     the words drawn in a contrasting colour
//   cutout     the words on a slightly rotated piece of paper
//   glow       cinematic emphasis: a soft light behind the words
//   oversize   the phrase set very large and faint BEHIND the poem, as a design element
//
// Rules this module keeps (they are tested):
//  * Tamil is never altered. Matching is on WHOLE WORDS (whitespace boundaries); a coloured phrase is drawn as whole-word
//    segments, each one a single fillText, so shaping is untouched. No per-character transforms, no letter-spacing.
//  * Every decoration is a separate layer painted BEFORE the text, never over it.
//  * Readability: marker/block/glow/oversize alpha goes through the same contrast model as every material (fx/palette.js
//    fxPalette.tint), so the poem colour keeps its contrast; an accent colour is nudged until it reaches 4.5:1 on every
//    background the verifier models; paper is moved away from the poem colour until the poem reads at 4.5:1 on it.
//  * Deterministic: all irregularity comes from makeRng(seed, ...), so preview == export, frame to frame.
//  * Stored only when set (comp.highlights), so a project without highlights normalizes and renders byte-identically.
import { hexRgb, lum, ratio } from "./contrast.js";
import { makeRng, fxPalette, fxBases } from "./fx/palette.js";

export const HIGHLIGHT_KINDS = Object.freeze([
  { id: "brush", label: "Brush highlighter" },
  { id: "underline", label: "Hand-drawn underline" },
  { id: "block", label: "Highlight block" },
  { id: "accent", label: "Accent word colour" },
  { id: "cutout", label: "Paper cut-out" },
  { id: "glow", label: "Cinematic emphasis" },
  { id: "oversize", label: "Oversized word" },
]);
export const HIGHLIGHT_KIND_IDS = HIGHLIGHT_KINDS.map((k) => k.id);
export const UNDERLINE_VARIANTS = Object.freeze([
  "straight",
  "curved",
  "double",
]);
export const MAX_HIGHLIGHTS = 12;
export const MAX_PHRASE = 80;
export const DEFAULT_ACCENT = "#d7a65b";

const HEX = /^#[0-9a-f]{6}$/i;
const num = (v, lo, hi, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
/** Collapse any run of whitespace (incl. tabs / NBSP) to one space and trim. Selection text and poem text are compared this way. */
export const squash = (s) =>
  String(s ?? "")
    .replace(/[\s ]+/g, " ")
    .trim();

/** One highlight, validated, or null. */
export function normalizeHighlight(h, i = 0) {
  if (!h || typeof h !== "object") return null;
  const text = squash(h.text).slice(0, MAX_PHRASE);
  if (!text || !HIGHLIGHT_KIND_IDS.includes(h.kind)) return null;
  return {
    id:
      typeof h.id === "string" && /^[a-z0-9-]{1,24}$/.test(h.id)
        ? h.id
        : `h${i + 1}`,
    kind: h.kind,
    text,
    color: HEX.test(h.color || "") ? h.color.toLowerCase() : DEFAULT_ACCENT,
    intensity: Math.round(num(h.intensity, 0.1, 1, 0.7) * 100) / 100,
    ...(h.kind === "underline"
      ? {
          variant: UNDERLINE_VARIANTS.includes(h.variant)
            ? h.variant
            : "straight",
        }
      : {}),
  };
}
/** The list (<= MAX_HIGHLIGHTS) or null when nothing valid is set (so the field is omitted). */
export function normalizeHighlights(list) {
  if (!Array.isArray(list)) return null;
  const out = [];
  const seen = new Set();
  for (const h of list) {
    const n = normalizeHighlight(h, out.length);
    if (!n) continue;
    while (seen.has(n.id)) n.id = `${n.id}x`;
    seen.add(n.id);
    out.push(n);
    if (out.length >= MAX_HIGHLIGHTS) break;
  }
  return out.length ? out : null;
}
export const highlightsOf = (comp) =>
  Array.isArray(comp?.highlights) && comp.highlights.length
    ? comp.highlights
    : [];

// ---------------------------------------------------------------- matching (whole words only)
const isSpace = (ch) => ch === undefined || /\s/.test(ch);
/** Every [start, end) range in `hay` where `needle` occurs on whole-word boundaries. */
export function findWholeWord(hay, needle) {
  const out = [];
  if (!needle) return out;
  let from = 0;
  for (;;) {
    const at = hay.indexOf(needle, from);
    if (at < 0) break;
    const end = at + needle.length;
    if (isSpace(hay[at - 1]) && isSpace(hay[end])) out.push([at, end]);
    from = at + 1;
  }
  return out;
}

/**
 * Spans for a scene's rows. rows = layoutScene rows (text, srcLine, gap). A phrase may wrap across rows of the SAME
 * source line, so each source line is searched as one string (rows joined by one space) and the hits mapped back onto
 * rows. Returns { rows: Map(rowIndex -> [{s,e,h}]), hits: [{h, text}] } (null when nothing matches).
 */
export function matchHighlights(comp, rows) {
  const list = highlightsOf(comp);
  if (!list.length) return null;
  const byLine = new Map();
  rows.forEach((r, i) => {
    if (r.gap) return;
    if (!byLine.has(r.srcLine)) byLine.set(r.srcLine, []);
    byLine.get(r.srcLine).push(i);
  });
  const perRow = new Map();
  const hits = [];
  for (const idxs of byLine.values()) {
    let joined = "";
    const starts = idxs.map((i) => {
      if (joined) joined += " ";
      const at = joined.length;
      joined += rows[i].text;
      return at;
    });
    for (const h of list) {
      for (const [a, b] of findWholeWord(joined, h.text)) {
        hits.push({ h, text: joined.slice(a, b) });
        idxs.forEach((ri, k) => {
          const rs = starts[k],
            re = rs + rows[ri].text.length;
          const s = Math.max(a, rs),
            e = Math.min(b, re);
          if (e > s) {
            if (!perRow.has(ri)) perRow.set(ri, []);
            perRow.get(ri).push({ s: s - rs, e: e - rs, h });
          }
        });
      }
    }
  }
  return hits.length ? { rows: perRow, hits } : null;
}

// ---------------------------------------------------------------- colour safety
const mixRgb = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k);
const toHex = (rgb) =>
  "#" +
  rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const worstOn = (rgb, bases) =>
  Math.min(...bases.map((b) => ratio(lum(...rgb), lum(...b.rgb))));
/**
 * `hex` moved toward the poem colour (2% steps) until it reaches 4.5:1 on EVERY background the verifier models. Returns
 * the colour unchanged when it already passes. Deterministic, so preview and export agree.
 */
export function accentColour(comp, hex) {
  const bases = fxBases(comp);
  let rgb = hexRgb(hex);
  if (worstOn(rgb, bases) >= 4.5) return toHex(rgb);
  const toward = hexRgb(comp.style.color);
  for (let k = 0.02; k <= 1.0001; k += 0.02) {
    const hx = toHex(mixRgb(rgb, toward, k));
    if (worstOn(hexRgb(hx), bases) >= 4.5) return hx;
  }
  return toHex(toward);
}
/** Paper colour moved away from the poem colour until the poem reads at >= 4.5:1 on it. */
export function paperColour(comp, hex) {
  const text = hexRgb(comp.style.color),
    tl = lum(...text);
  const away = tl > 0.4 ? [0, 0, 0] : [255, 255, 255];
  let rgb = hexRgb(hex);
  for (let k = 0; k <= 1.0001; k += 0.02) {
    const hx = toHex(mixRgb(rgb, away, k));
    if (ratio(tl, lum(...hexRgb(hx))) >= 4.5) return hx;
  }
  return toHex(away);
}

// ---------------------------------------------------------------- drawing
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const rgbaOf = (rgb, a) =>
  `rgba(${rgb.map((v) => Math.round(v)).join(",")},${clamp01(a).toFixed(4)})`;

function brushPath(ctx, x0, x1, yTop, yBot, rng) {
  const h = yBot - yTop,
    n = Math.max(3, Math.round((x1 - x0) / 38));
  ctx.beginPath();
  ctx.moveTo(x0 + rng() * h * 0.2, yTop + rng() * h * 0.18);
  for (let i = 1; i <= n; i++)
    ctx.lineTo(x0 + ((x1 - x0) * i) / n, yTop + (rng() - 0.5) * h * 0.22);
  ctx.lineTo(x1 + rng() * h * 0.25, yTop + h * 0.5);
  for (let i = n; i >= 0; i--)
    ctx.lineTo(x0 + ((x1 - x0) * i) / n, yBot + (rng() - 0.5) * h * 0.22);
  ctx.lineTo(x0 - rng() * h * 0.2, yTop + h * 0.5);
  ctx.closePath();
}

/**
 * Paint every decoration for the matched spans (BEFORE any poem text). boxes = rowBoxes(rows,...) (left/top/h), size =
 * the poem font size, family/weight come from the ctx font the caller already set for measuring.
 */
export function drawHighlightUnderlays(ctx, env, match, boxes, size, font) {
  const { comp } = env;
  const pal = fxPalette(comp);
  const seed = comp.material?.seed ?? 1;
  ctx.save();
  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (const [ri, spans] of match.rows) {
    const r = boxes[ri];
    if (!r || r.gap) continue;
    const mid = r.top + r.h / 2;
    spans.forEach((sp, si) => {
      const { h } = sp;
      const x0 = r.left + ctx.measureText(r.text.slice(0, sp.s)).width;
      const x1 = r.left + ctx.measureText(r.text.slice(0, sp.e)).width;
      const rng = makeRng(seed, "hl", h.id, ri, si);
      const k = h.intensity;
      const pad = size * 0.14;
      if (h.kind === "brush") {
        ctx.fillStyle = pal.tint(h.color, 0.55 * k);
        brushPath(
          ctx,
          x0 - pad,
          x1 + pad,
          mid - size * 0.5,
          mid + size * 0.42,
          rng,
        );
        ctx.fill();
      } else if (h.kind === "block") {
        ctx.fillStyle = pal.tint(h.color, 0.4 * k);
        const x = x0 - pad,
          y = mid - size * 0.55,
          w = x1 - x0 + 2 * pad,
          hh = size * 1.1,
          rad = size * 0.16;
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + w - rad, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
        ctx.lineTo(x + w, y + hh - rad);
        ctx.quadraticCurveTo(x + w, y + hh, x + w - rad, y + hh);
        ctx.lineTo(x + rad, y + hh);
        ctx.quadraticCurveTo(x, y + hh, x, y + hh - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
        ctx.fill();
      } else if (h.kind === "glow") {
        const cx = (x0 + x1) / 2,
          rx = (x1 - x0) / 2 + size * 0.9;
        ctx.save();
        ctx.translate(cx, mid);
        ctx.scale(1, (size * 1.2) / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, pal.tint(h.color, 0.55 * k));
        g.addColorStop(1, pal.tint(h.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (h.kind === "underline") {
        const y = mid + size * 0.56,
          lw = Math.max(2, size * 0.045);
        ctx.strokeStyle = rgbaOf(hexRgb(h.color), 0.9 * k + 0.1);
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        const line = (yy, amp) => {
          ctx.beginPath();
          const n = Math.max(2, Math.round((x1 - x0) / 60));
          ctx.moveTo(x0, yy + (rng() - 0.5) * amp);
          for (let i = 1; i <= n; i++) {
            const xa = x0 + ((x1 - x0) * (i - 0.5)) / n,
              xb = x0 + ((x1 - x0) * i) / n;
            const curve =
              h.variant === "curved" ? (i % 2 ? 1 : -1) * size * 0.07 : 0;
            ctx.quadraticCurveTo(
              xa,
              yy + curve + (rng() - 0.5) * amp,
              xb,
              yy + (rng() - 0.5) * amp,
            );
          }
          ctx.stroke();
        };
        line(y, size * 0.05);
        if (h.variant === "double") line(y + size * 0.1, size * 0.05);
      } else if (h.kind === "cutout") {
        const paper = hexRgb(paperColour(comp, h.color));
        const cx = (x0 + x1) / 2,
          w = x1 - x0 + 2 * pad * 1.6,
          hh = size * 1.25;
        const rot = ((rng() - 0.5) * 2 * 1.4 * Math.PI) / 180;
        ctx.save();
        ctx.translate(cx, mid);
        ctx.rotate(rot);
        ctx.fillStyle = rgbaOf([0, 0, 0], 0.16 * k);
        ctx.fillRect(-w / 2 + size * 0.05, -hh / 2 + size * 0.06, w, hh); // soft offset edge, no blur
        ctx.fillStyle = rgbaOf(paper, 0.95);
        ctx.fillRect(-w / 2, -hh / 2, w, hh);
        ctx.restore();
      }
    });
  }
  // oversized word: ONE per highlight, set whole behind the poem, faint
  for (const hit of match.hits) {
    if (hit.h.kind !== "oversize" || hit.done) continue;
    if (match.hits.find((x) => x.h === hit.h) !== hit) continue; // first hit of this highlight only
    const rect = env.rect;
    let sz = Math.min(rect.h * 0.5, size * 6);
    ctx.font = font.replace(/\d+(\.\d+)?px/, `${Math.round(sz)}px`);
    const w = ctx.measureText(hit.text).width;
    if (w > rect.w * 0.92) {
      sz = Math.floor((sz * rect.w * 0.92) / w);
      ctx.font = font.replace(/\d+(\.\d+)?px/, `${sz}px`);
    }
    ctx.textAlign = "center";
    ctx.fillStyle = pal.tint(hit.h.color, 0.14 * hit.h.intensity);
    ctx.fillText(hit.text, rect.x + rect.w / 2, rect.y + rect.h / 2);
  }
  ctx.restore();
}

/** Accent-colour spans per row: [{s,e,color}] (colour already nudged to be legible). */
export function accentSpans(comp, match, ri) {
  const sp = match?.rows.get(ri);
  if (!sp) return null;
  const out = sp
    .filter((x) => x.h.kind === "accent")
    .map((x) => ({ s: x.s, e: x.e, color: accentColour(comp, x.h.color) }))
    .sort((a, b) => a.s - b.s);
  return out.length ? out : null;
}

/**
 * Draw one shaped row with some whole-word ranges in other colours: each segment is ONE fillText (never per character).
 * (anchorX, y) are what the plain path passes to fillText; align is the ctx alignment that call would use. Leaves
 * textAlign as it found it.
 */
export function fillRowSegments(
  ctx,
  text,
  anchorX,
  y,
  align,
  spans,
  baseColor,
) {
  const total = ctx.measureText(text).width;
  const left =
    align === "left"
      ? anchorX
      : align === "right"
        ? anchorX - total
        : anchorX - total / 2;
  const keep = ctx.textAlign;
  ctx.textAlign = "left";
  let at = 0;
  const seg = (a, b, colour) => {
    if (b <= a) return;
    ctx.fillStyle = colour;
    ctx.fillText(
      text.slice(a, b),
      left + ctx.measureText(text.slice(0, a)).width,
      y,
    );
  };
  for (const sp of spans) {
    seg(at, sp.s, baseColor);
    seg(sp.s, sp.e, sp.color);
    at = sp.e;
  }
  seg(at, text.length, baseColor);
  ctx.textAlign = keep;
}
