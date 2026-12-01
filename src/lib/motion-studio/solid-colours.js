// Solid Colour Studio: flat, honest colour backgrounds with coordinated Tamil text colours. DATA + pure helpers.
//
// A solid background is the renderer's own bg fill (kind "solid") and NOTHING else: applying one clears texture/material,
// sky, backdrop grading, grain, vignette, overlay, particles, geometry and any background photo, so what you pick is exactly
// what is drawn (preview and export use the same code). Effects are strictly opt-in via applySolidEffects().
//
// Each preset is a complete harmony: bg, text, secondary, highlight, highlightText, signature, accent. Every pair that carries
// text is asserted at import (poem text >= 4.5:1 on the bg; highlightText >= 4.5:1 on the highlight block; signature >= 4.5:1;
// highlight and accent >= 3:1 as large/decorative marks). WCAG ratios are a reference, not a compliance claim; 7:1 is the
// design target for small Tamil text and `aaa` records which presets reach it. Red-on-green style pairings are never used.
import { hexRgb, lum, ratio } from "./contrast.js";
import { mixHex, legibleOn } from "./studio-palettes.js";
import { normalizeMaterial } from "./materials.js";
import { typePresetById } from "./type-presets.js";

export const SOLID_MIN = 4.5, SOLID_LARGE_MIN = 3, SOLID_TARGET = 7;
const HEX = /^#[0-9a-fA-F]{6}$/;
export const isHex = (v) => typeof v === "string" && HEX.test(v);
export const contrastOf = (fg, bg) => ratio(lum(...hexRgb(fg)), lum(...hexRgb(bg)));
const bestOn = (bg, cands) => cands.reduce((b, c) => (contrastOf(c, bg) > contrastOf(b, bg) ? c : b));

export const SOLID_FAMILIES = Object.freeze([
  { id: "green", label: "Green", blurb: "forest, emerald, sage" },
  { id: "red", label: "Red", blurb: "crimson, burgundy, rust" },
  { id: "blue", label: "Blue", blurb: "royal, cobalt, midnight" },
  { id: "gold", label: "Yellow & gold", blurb: "mustard, saffron, gold" },
  { id: "purple", label: "Purple & pink", blurb: "plum, lavender, rose" },
  { id: "earth", label: "Earth & neutral", blurb: "terracotta, charcoal, ivory" },
]);

/** [id, name, family, mood, bg, text, highlight, tint] — tint = the muted second colour, derived from the text if omitted. */
const ROWS = [
  ["forest-green", "Forest Green", "green", "literary, philosophical", "#123D2B", "#FFF8E8", "#E8C36A"],
  ["deep-green", "Deep Green", "green", "calm, rooted", "#0B2E1F", "#F1F5E9", "#C9DB8A"],
  ["emerald", "Emerald", "green", "fresh, expressive", "#2E7D32", "#FFFFFF", "#FFF59D"],
  ["jade", "Jade", "green", "serene, modern", "#0F6B57", "#F4FFF9", "#BDEBD8"],
  ["olive", "Olive", "green", "earthy, grounded", "#4A4F1E", "#F6F2DC", "#D9C77A"],
  ["sage", "Sage", "green", "peaceful, reflective", "#C9D4BF", "#1F2B22", "#7A4B2A"],
  ["mint", "Mint", "green", "light, hopeful", "#D6EFE0", "#123524", "#1E7A52"],
  ["crimson", "Crimson", "red", "passionate, powerful", "#B71C1C", "#FFFFFF", "#FFE0B2"],
  ["scarlet", "Scarlet", "red", "bold, contemporary", "#C62D1F", "#FFFFFF", "#FFE9B8"],
  ["burgundy", "Burgundy", "red", "romantic, intimate", "#541C2B", "#F9E9DB", "#D8A1A8"],
  ["wine-red", "Wine Red", "red", "dramatic, literary", "#6E1A33", "#F8E8E0", "#E3B27A"],
  ["deep-maroon", "Deep Maroon", "red", "solemn, classical", "#3B0F14", "#F6E7DC", "#D9A66C"],
  ["rust-red", "Rust Red", "red", "warm, weathered", "#9A3412", "#FFF4E6", "#FFD9A0"],
  ["royal-blue", "Royal Blue", "blue", "stately, bright", "#2F44C4", "#FFFFFF", "#FFD166"],
  ["cobalt", "Cobalt", "blue", "strong, thoughtful", "#174EA6", "#FFFFFF", "#FFD166"],
  ["midnight-blue", "Midnight Blue", "blue", "nocturnal, quiet", "#0B1B3A", "#EAF0FA", "#F2C879"],
  ["deep-ocean", "Deep Ocean Blue", "blue", "deep, memory", "#0E3B5C", "#F0F6F8", "#8FD0D8"],
  ["slate-blue", "Slate Blue", "blue", "muted, introspective", "#3E4C7A", "#F3F4FA", "#F0D58A"],
  ["mustard", "Mustard", "gold", "warm, joyful", "#E9B949", "#292018", "#8B2D22"],
  ["saffron", "Saffron", "gold", "energetic, cultural", "#E8871E", "#1F120A", "#6E1F10"],
  ["marigold", "Marigold", "gold", "bright, festive", "#F8D45B", "#2B1B14", "#9C2F20"],
  ["antique-gold", "Antique Gold", "gold", "regal, aged", "#B8913A", "#1E1608", "#4A1710"],
  ["royal-purple", "Royal Purple", "purple", "dreamlike, expressive", "#512DA8", "#FFFFFF", "#E1BEE7"],
  ["plum", "Plum", "purple", "velvet, sensual", "#4B1F44", "#F8E9F1", "#E8B4D0"],
  ["lavender", "Lavender", "purple", "soft, tender", "#E9DFF5", "#332342", "#9C5B9A"],
  ["dusty-rose", "Dusty Rose", "purple", "tender, romantic", "#F3D9DE", "#482C35", "#A33B55"],
  ["muted-pink", "Muted Pink", "purple", "gentle, nostalgic", "#E3B1BF", "#33182A", "#7E1F40"],
  ["deep-magenta", "Deep Magenta", "purple", "vivid, defiant", "#8E1B5C", "#FFF1F8", "#FFD0E6"],
  ["terracotta", "Terracotta", "earth", "warm, human", "#A8482F", "#FFF6EE", "#FFE0B8"],
  ["burnt-orange", "Burnt Orange", "earth", "autumnal, lively", "#D1590C", "#1F0E04", "#FFF0D0"],
  ["charcoal", "Charcoal", "earth", "minimal, existential", "#202124", "#F5F1E8", "#D6A65D"],
  ["black", "Black", "earth", "stark, elegant", "#050505", "#F7F7F2", "#E6C27A"],
  ["warm-ivory", "Warm Ivory", "earth", "classical, literary", "#F5F1E8", "#24201D", "#A43D31"],
  ["antique-white", "Antique White", "earth", "archival, quiet", "#EBDFC6", "#2B2118", "#8A3B2A"],
  ["warm-beige", "Warm Beige", "earth", "soft, natural", "#D9C4A3", "#2C2118", "#7E2F24"],
];

const fail = [];
const build = ([id, name, family, mood, bg, text, highlight]) => {
  const secondary = legibleOn(mixHex(text, bg, 0.22), bg, text, SOLID_MIN);
  const signature = legibleOn(mixHex(text, bg, 0.3), bg, text, SOLID_MIN);
  const hlText = bestOn(highlight, [text, bg, "#FFFFFF", "#111111"]);
  const accent = legibleOn(highlight, bg, text, SOLID_LARGE_MIN);
  const p = { id, name, family, mood, bg: bg.toLowerCase(), text: text.toLowerCase(), secondary, highlight: highlight.toLowerCase(), highlightText: hlText.toLowerCase(), signature, accent,
    contrast: Math.round(contrastOf(text, bg) * 100) / 100 };
  p.aaa = p.contrast >= SOLID_TARGET;
  const need = [["text", p.text, p.bg, SOLID_MIN], ["secondary", p.secondary, p.bg, SOLID_MIN], ["signature", p.signature, p.bg, SOLID_MIN],
    ["highlightText", p.highlightText, p.highlight, SOLID_MIN], ["highlight", p.highlight, p.bg, SOLID_LARGE_MIN]];
  for (const [k, f, b, min] of need) if (contrastOf(f, b) < min) fail.push(`${id}.${k} ${contrastOf(f, b).toFixed(2)} < ${min}`);
  return Object.freeze(p);
};
export const SOLID_COLOURS = Object.freeze(ROWS.map(build));
if (fail.length) throw new Error(`solid colours below contrast: ${fail.join("; ")}`);
if (new Set(SOLID_COLOURS.map((p) => p.id)).size !== SOLID_COLOURS.length) throw new Error("solid colours: duplicate id");
if (SOLID_COLOURS.length < 24) throw new Error("solid colours: fewer than 24 presets");
export const solidById = (id) => SOLID_COLOURS.find((p) => p.id === id) || null;

/** Distance between two colours (Euclidean RGB). Used by the tests to prove no two presets are near-identical. */
export const rgbDistance = (a, b) => Math.hypot(...hexRgb(a).map((v, i) => v - hexRgb(b)[i]));

/** WCAG level label for a ratio: "AAA" (>=7), "AA" (>=4.5), "large only" (>=3) or "fails". */
export const levelOf = (r) => (r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "large only" : "fails");

// ---- foreground suggestions -------------------------------------------------------------------------------------------
const NEUTRALS = [["White", "#FFFFFF"], ["Warm ivory", "#FFF8E8"], ["Soft cream", "#F5F1E8"], ["Charcoal", "#24201D"], ["Deep brown", "#292018"], ["Near black", "#14110F"]];
/** Text colours that read on `bg`, best first: neutrals plus tints of the background itself. Every entry is >= 4.5:1. */
export function suggestForegrounds(bg, limit = 6) {
  if (!isHex(bg)) return [];
  const c = [...NEUTRALS, ["Light tint of the colour", mixHex(bg, "#FFFFFF", 0.9)], ["Dark shade of the colour", mixHex(bg, "#000000", 0.82)]];
  return c.map(([label, hex]) => ({ label, hex: hex.toLowerCase(), ratio: Math.round(contrastOf(hex, bg) * 100) / 100 }))
    .filter((x) => x.ratio >= SOLID_MIN)
    .sort((a, b) => b.ratio - a.ratio).slice(0, limit)
    .map((x) => ({ ...x, level: levelOf(x.ratio) }));
}
const GOLDS = ["#E8C36A", "#FFD166", "#D6A65D", "#F2C879", "#FFE0B2", "#D8A1A8", "#E1BEE7", "#8B2D22", "#A43D31", "#7A4B2A", "#1E7A52", "#9C5B9A"];
/** A highlight colour for (bg, text): the first curated accent that is >= 3:1 on the bg and not the text colour; else a nudged one. */
export function suggestHighlight(bg, text) {
  const ok = GOLDS.find((g) => contrastOf(g, bg) >= SOLID_LARGE_MIN && contrastOf(g, bg) >= 3.5 && g.toLowerCase() !== text.toLowerCase() && rgbDistance(g, text) > 40);
  return (ok || legibleOn("#D6A65D", bg, text, SOLID_LARGE_MIN)).toLowerCase();
}

/** Three coordinated directions for ANY background colour. Every text colour is checked (>= 4.5:1), nothing is guessed. */
export function harmonyDirections(bg) {
  if (!isHex(bg)) return [];
  const mk = (id, label, why, b, t, font) => {
    const text = legibleOn(t, b, contrastOf("#000000", b) > contrastOf("#FFFFFF", b) ? "#000000" : "#FFFFFF", SOLID_MIN);
    const highlight = suggestHighlight(b, text);
    const signature = legibleOn(mixHex(text, b, 0.3), b, text, SOLID_MIN);
    return { id, label, why, bg: b.toLowerCase(), text: text.toLowerCase(), highlight, signature, typePreset: font, ratio: Math.round(contrastOf(text, b) * 100) / 100 };
  };
  return [
    mk("light-literary", "Light literary", "A pale tint of your colour with a deep shade of it for the letters: quiet, book-like.", mixHex(bg, "#FFFFFF", 0.86), mixHex(bg, "#000000", 0.82), "tiro-literary"),
    mk("dark-cinematic", "Dark cinematic", "Your colour pulled down to a deep ground with warm ivory letters and a gold accent.", mixHex(bg, "#000000", 0.72), "#F5EBDD", "serif-night"),
    mk("contemporary", "Contemporary expressive", "Your colour as it is, with the best-reading neutral for the letters.", bg, suggestForegrounds(bg, 1)[0]?.hex || bestOn(bg, ["#FFFFFF", "#14110F"]), "anek-warm"),
  ];
}

// ---- applying -----------------------------------------------------------------------------------------------------------
/** The look of "nothing": no texture, sky, backdrop, grain, vignette, overlay, particles, geometry or photo. */
function flat(comp, hex) {
  const keep = comp.material || {};
  const style = { ...comp.style, bg: { kind: "solid", a: hex.toLowerCase(), b: hex.toLowerCase() }, overlay: { color: "#000000", opacity: 0 }, vignette: 0, grain: 0, particles: "none", geometry: false };
  const next = { ...comp, style, material: normalizeMaterial({ id: "none", intensity: 0.6, seed: keep.seed ?? 1, reduce: keep.reduce === true }) };
  delete next.backdrop; delete next.backgroundId; delete next.solid;
  return next;
}
/** A custom (or preset) background colour ONLY: the author's text colour is kept. Use checkSolid() to see if it still reads. */
export function setSolidBackground(comp, hex) {
  if (!isHex(hex)) return comp;
  const next = flat(comp, hex);
  next.solid = { id: "custom", hex: hex.toLowerCase() };
  return next;
}
/** One-click harmony: background + poem + signature + decorative accent, and the colour of existing highlights. Fonts/poem untouched. */
export function applySolidPreset(comp, preset) {
  const p = typeof preset === "string" ? solidById(preset) : preset;
  if (!p || !isHex(p.bg)) return comp;
  const next = flat(comp, p.bg);
  next.style.color = p.text;
  if (next.branding) next.branding = { ...next.branding, color: p.signature };
  if (Array.isArray(next.highlights)) next.highlights = next.highlights.map((h) => ({ ...h, color: p.highlight }));
  next.solid = { id: p.id, hex: p.bg, accent: p.accent, secondary: p.secondary, highlight: p.highlight, highlightText: p.highlightText };
  return next;
}
/** Report for the current solid background: the poem's contrast, whether it passes, and replacement suggestions (never applied silently). */
export function checkSolid(comp) {
  const bg = comp?.style?.bg?.a;
  if (!comp?.solid || !isHex(bg)) return null;
  const r = Math.round(contrastOf(comp.style.color, bg) * 100) / 100;
  return { ratio: r, level: levelOf(r), ok: r >= SOLID_MIN, belowTarget: r < SOLID_TARGET, suggestions: r >= SOLID_MIN ? [] : suggestForegrounds(bg, 4) };
}
export const FX_RANGES = Object.freeze({ grain: [0, 0.4, 0.12], vignette: [0, 0.6, 0.25], tint: [0, 0.5, 0.2], spotlight: [0, 1, 0.5] });
const clampN = (v, [lo, hi, d]) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
/**
 * Optional effects on a solid background. `on:false` removes them all (the flat default). Grain/vignette use the standard style
 * fields, tint = a soft gradient toward the text-opposite colour, spotlight = the backdrop light, border = the existing frame.
 * Effects are contrast-capped by the renderer's own fx model.
 */
export function applySolidEffects(comp, fx = {}) {
  if (!comp?.solid) return comp;
  const on = fx.on === true;
  const v = { grain: on ? clampN(fx.grain, FX_RANGES.grain) : 0, vignette: on ? clampN(fx.vignette, FX_RANGES.vignette) : 0, tint: on ? clampN(fx.tint, FX_RANGES.tint) : 0, spotlight: on ? clampN(fx.spotlight, FX_RANGES.spotlight) : 0, border: on && fx.border === true };
  const next = { ...comp, style: { ...comp.style, grain: v.grain, vignette: v.vignette, geometry: v.border } };
  const bd = {};
  if (v.tint > 0) bd.grad = { angle: 160, opacity: v.tint, color: mixHex(comp.style.bg.a, comp.style.color, 0.5), color2: comp.style.bg.a };
  if (v.spotlight > 0) bd.light = v.spotlight;
  if (Object.keys(bd).length) next.backdrop = bd; else delete next.backdrop;
  next.solid = { ...comp.solid, fx: on ? { on: true, ...v } : undefined };
  if (!on) delete next.solid.fx;
  return next;
}

/** Which of the four background modes a composition is in (derived, so old projects classify correctly). */
export function backgroundMode(comp) {
  if (comp?.solid) return "solid";
  if (comp?.style?.bg?.image) return "image";
  if (comp?.backgroundId || (comp?.material && comp.material.id && comp.material.id !== "none")) return "texture";
  return comp?.style?.bg?.kind === "gradient" ? "gradient" : comp?.style?.bg?.kind === "solid" ? "solid-bare" : "texture";
}

// ---- gradients (two coordinated colours, no texture) ---------------------------------------------------------------------
export const GRADIENTS = Object.freeze([
  ["dusk-plum", "Dusk Plum", "#2A1636", "#6B2C5C", "#F8E9F1"], ["forest-mist", "Forest Mist", "#0B2E1F", "#1F5B43", "#F1F5E9"],
  ["ember", "Ember", "#3B0F14", "#9A3412", "#FFF4E6"], ["ocean-night", "Ocean Night", "#0B1B3A", "#1D4F7A", "#EAF0FA"],
  ["rose-dawn", "Rose Dawn", "#F3D9DE", "#F6EBD0", "#482C35"], ["sage-light", "Sage Light", "#D6EFE0", "#EEF3D8", "#123524"],
  ["saffron-glow", "Saffron Glow", "#E8871E", "#F8D45B", "#1F120A"], ["charcoal-fade", "Charcoal Fade", "#14161A", "#34363D", "#F5F1E8"],
].map(([id, name, a, b, text]) => {
  const g = Object.freeze({ id, name, a, b, text });
  if (Math.min(contrastOf(text, a), contrastOf(text, b)) < SOLID_MIN) throw new Error(`gradient ${id} below ${SOLID_MIN}:1`);
  return g;
}));
export function applyGradient(comp, id) {
  const g = GRADIENTS.find((x) => x.id === id);
  if (!g) return comp;
  const next = flat(comp, g.a);
  next.style = { ...next.style, bg: { kind: "gradient", a: g.a, b: g.b }, color: g.text };
  return next;
}

// ---- persistence of library state (this browser only) ------------------------------------------------------------------
export const SOLID_STORE = Object.freeze({ favourites: "pms.solid.favourites", recents: "pms.solid.recents", customs: "pms.solid.customs" });
const readJson = (s, k, d) => { try { const v = JSON.parse(s?.getItem(k) || "null"); return v ?? d; } catch { return d; } };
const writeJson = (s, k, v) => { try { s?.setItem(k, JSON.stringify(v)); } catch { /* private mode: in memory only */ } };
export const loadFavouriteSolids = (s = globalThis.localStorage) => (readJson(s, SOLID_STORE.favourites, []) || []).filter((id) => typeof id === "string" && solidById(id));
export function toggleFavouriteSolid(list, id, s = globalThis.localStorage) { if (!solidById(id)) return list; const n = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]; writeJson(s, SOLID_STORE.favourites, n); return n; }
export const loadRecentColours = (s = globalThis.localStorage) => (readJson(s, SOLID_STORE.recents, []) || []).filter(isHex).slice(0, 12);
export function pushRecentColour(list, hex, s = globalThis.localStorage) { if (!isHex(hex)) return list; const n = [hex.toLowerCase(), ...list.filter((x) => x !== hex.toLowerCase())].slice(0, 12); writeJson(s, SOLID_STORE.recents, n); return n; }
/** A custom palette = a name + the colours chosen: { id, name, bg, text, highlight }. Max 20. */
export function normalizeCustomPalette(p) {
  if (!p || typeof p.name !== "string" || !p.name.trim() || ![p.bg, p.text, p.highlight].every(isHex)) return null;
  const name = p.name.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 40);
  return { id: /^c-[a-z0-9-]{1,36}$/.test(p.id || "") ? p.id : `c-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "palette"}`, name, bg: p.bg.toLowerCase(), text: p.text.toLowerCase(), highlight: p.highlight.toLowerCase() };
}
export const loadCustomPalettes = (s = globalThis.localStorage) => (readJson(s, SOLID_STORE.customs, []) || []).map(normalizeCustomPalette).filter(Boolean).slice(0, 20);
export function saveCustomPalette(list, p, s = globalThis.localStorage) { const n = normalizeCustomPalette(p); if (!n) return list; const out = [...list.filter((x) => x.id !== n.id), n].slice(-20); writeJson(s, SOLID_STORE.customs, out); return out; }
export function deleteCustomPalette(list, id, s = globalThis.localStorage) { const out = list.filter((x) => x.id !== id); writeJson(s, SOLID_STORE.customs, out); return out; }
/** Apply a saved custom palette as a full harmony (same path as a preset). */
export function applyCustomPalette(comp, p) {
  const n = normalizeCustomPalette(p);
  if (!n) return comp;
  return applySolidPreset(comp, { id: "custom", bg: n.bg, text: n.text, signature: legibleOn(mixHex(n.text, n.bg, 0.3), n.bg, n.text, SOLID_MIN), highlight: n.highlight, accent: legibleOn(n.highlight, n.bg, n.text, SOLID_LARGE_MIN), secondary: n.text, highlightText: bestOn(n.highlight, [n.text, n.bg, "#FFFFFF", "#111111"]) });
}
export const _typePresetExists = (id) => !!typePresetById(id);
