// Poetry Studio background library: 39 curated, original, procedural backgrounds in five families. DATA + three pure
// helpers. Nothing here is an image file: every background is the renderer's own bg fill + a procedural texture / woven
// textile / material preset / Sky & Celestial preset (+ optional backdrop grading), so there is nothing to host, license or
// preload and preview == export. A background never touches the poem, the font, the highlights or the signature layout.
//
// Each entry: { id, name, category, tags, bg{kind,a,b}, text, material{...}, style{vignette,grain,overlay}, backdrop? }
//   text = the poem colour this background is checked against (>= 4.5:1 on every contrast base, asserted at import).
// applyBackground() keeps the author's own poem colour whenever it is already legible on the new background.
import { fxBases } from "./fx/palette.js";
import { hexRgb, lum, ratio } from "./contrast.js";
import { normalizeMaterial } from "./materials.js";
import { normalizeBackdrop } from "./backdrop.js";

export const BACKGROUND_CATEGORIES = Object.freeze([
  { id: "textile", label: "Textile & fabric", blurb: "woven cloth, indigo, handloom" },
  { id: "paper", label: "Paper & manuscript", blurb: "parchment, palm-leaf, letterpress" },
  { id: "nature", label: "Nature & atmosphere", blurb: "rain, forest, stone, sky" },
  { id: "cinema", label: "Cinematic & gradients", blurb: "film, twilight, spotlight" },
  { id: "art", label: "Experimental & artistic", blurb: "collage, print, ink, colour-field" },
]);

const G = (a, b) => ({ kind: "gradient", a, b });
const S = (a) => ({ kind: "solid", a, b: a });
const B = (id, name, category, tags, bg, text, material = {}, style = {}, backdrop = null) => ({ id, name, category, tags, bg, text, material, style, backdrop });
const tex = (texture, textureAmount = 0.6, extra = {}) => ({ texture, textureAmount, ...extra });

const RAW = [
  // ---- Textile & fabric
  B("indigo-woven-linen", "Dark indigo woven linen", "textile", ["indigo", "dark", "linen"], G("#0f2d4d", "#09243b"), "#f1e9d8", { textile: { id: "dark-indigo-woven" } }, { vignette: 0.35 }),
  B("vintage-denim", "Vintage denim blue", "textile", ["denim", "blue", "casual"], G("#2d527d", "#223f63"), "#f6f0e4", { textile: { id: "indigo-denim-twill" } }, { vignette: 0.25 }),
  B("khadi-cotton", "Natural khadi cotton", "textile", ["khadi", "cotton", "light", "handspun"], G("#eadfca", "#ddd0b6"), "#2b2118", { textile: { id: "soft-cotton-weave" } }, { vignette: 0.15 }),
  B("muted-maroon-cloth", "Muted maroon textile", "textile", ["maroon", "dark", "warm"], G("#4e1a25", "#3a1119"), "#f3e6df", { textile: { id: "charcoal-woven", tint: "#7d2b3a" } }, { vignette: 0.3 }),
  B("ikat-bands", "Ikat-inspired pattern", "textile", ["ikat", "pattern", "indigo", "traditional"], G("#173056", "#1f3f6e"), "#f4ecd8", tex("ikat", 0.9), { vignette: 0.25 }),
  B("deep-teal-weave", "Deep teal woven fabric", "textile", ["teal", "dark", "woven"], G("#0f3f3d", "#0a2f2e"), "#eaf0e6", { textile: { id: "dark-indigo-woven", tint: "#1f6f6b" } }, { vignette: 0.3 }),
  B("rustic-handloom", "Rustic handloom canvas", "textile", ["handloom", "canvas", "natural", "light"], G("#dccaa6", "#cdb98f"), "#2e2418", { textile: { id: "natural-linen", tint: "#c4a77d" } }, { vignette: 0.2 }),
  // ---- Paper & manuscript
  B("antique-parchment", "Antique parchment", "paper", ["parchment", "aged", "manuscript"], G("#e7d4a4", "#d5be89"), "#2d2217", { id: "aged-paper", ...tex("parchment", 0.6) }, { vignette: 0.35 }),
  B("ivory-handmade", "Handmade ivory paper", "paper", ["ivory", "light", "handmade"], S("#f4eee0"), "#2a241c", tex("cotton-rag", 0.6), { vignette: 0.12 }),
  B("palm-leaf", "Palm-leaf inspired", "paper", ["palm", "leaf", "manuscript", "tamil"], G("#d6c288", "#c4ae70"), "#2c2314", tex("wood", 0.55), { vignette: 0.3 }),
  B("vintage-newspaper", "Vintage newspaper", "paper", ["newsprint", "editorial", "grey"], S("#e4dcc6"), "#1b1812", tex("newsprint", 0.7), { vignette: 0.12 }),
  B("recycled-cotton", "Recycled cotton paper", "paper", ["recycled", "speckled", "light"], S("#ece6d6"), "#2b2a26", tex("speckled", 0.7), { vignette: 0.1 }),
  B("old-book-page", "Old literary book paper", "paper", ["book", "aged", "foxed"], G("#ead9ae", "#d6c08c"), "#3a2a1c", { id: "paper", ...tex("paper", 0.55) }, { vignette: 0.5 }),
  B("letter-paper", "Vintage letter paper", "paper", ["letter", "rice", "light"], S("#f4f0e6"), "#263447", tex("rice-paper", 0.6), { vignette: 0.1 }),
  B("letterpress", "Subtle letterpress", "paper", ["letterpress", "cold-press", "quiet"], S("#efe9dd"), "#2f2a24", tex("cold-press", 0.45), { vignette: 0.08 }),
  // ---- Nature & atmosphere
  B("monsoon-glass", "Monsoon rain on glass", "nature", ["rain", "monsoon", "teal", "longing"], G("#123f3e", "#0a2a2e"), "#eaf0e6", { id: "rain-glass", intensity: 0.6 }, { vignette: 0.35 }),
  B("misty-forest", "Misty forest", "nature", ["forest", "mist", "green"], G("#2d4b3f", "#1b2f2a"), "#eef2e6", tex("leaf-shadow", 0.5), { vignette: 0.4 }, { light: 0.25 }),
  B("wet-granite", "Wet granite stone", "nature", ["granite", "stone", "grey"], G("#3b3e43", "#2a2d31"), "#f1eee6", tex("granite", 0.75), { vignette: 0.3 }),
  B("desert-sand", "Warm desert sand", "nature", ["sand", "desert", "warm"], G("#e2c590", "#cba36d"), "#2c1f14", tex("sand-ripple", 0.65), { vignette: 0.2 }),
  B("ocean-dark", "Ocean darkness", "nature", ["ocean", "sea", "navy"], G("#123d58", "#071b2a"), "#f0e8d9", tex("watercolor", 0.4), { vignette: 0.4 }, { shadow: 0.3 }),
  B("twilight-sky", "Twilight sky", "nature", ["twilight", "sky", "dusk"], G("#3b2a55", "#1b1436"), "#f5ece4", { sky: { id: "romantic-twilight" } }, { vignette: 0.2 }),
  B("leaf-shadows", "Botanical leaf shadows", "nature", ["botanical", "leaf", "light", "sage"], G("#dfe5d2", "#cdd6c0"), "#2d3c31", tex("leaf-shadow", 0.7), { vignette: 0.12 }),
  B("cloudy-morning", "Cloudy morning", "nature", ["cloud", "morning", "light", "calm"], G("#d3dfe9", "#bccddc"), "#1f2d3a", tex("watercolor", 0.5), { vignette: 0.1 }, { light: 0.2, warmth: -0.1 }),
  // ---- Cinematic & gradients
  B("midnight-navy", "Midnight navy gradient", "cinema", ["navy", "midnight", "clean"], G("#0d1d3a", "#050b18"), "#f1efe8", {}, { vignette: 0.4 }),
  B("burgundy-cinema", "Burgundy cinematic", "cinema", ["burgundy", "film", "warm"], G("#4d1526", "#1f070f"), "#f5e7e2", { id: "film", intensity: 0.5 }, { vignette: 0.45 }, { warmth: 0.2 }),
  B("purple-twilight", "Purple twilight", "cinema", ["purple", "dusk", "dream"], G("#3f3361", "#1d1535"), "#f1edf9", {}, { vignette: 0.35 }, { light: 0.3 }),
  B("charcoal-film", "Dark charcoal film grain", "cinema", ["charcoal", "film", "grain"], S("#191b20"), "#f3ede2", { id: "film", intensity: 0.7 }, { vignette: 0.35, grain: 0.18 }),
  B("teal-cinema", "Deep teal cinematic", "cinema", ["teal", "night", "grain"], G("#0f4a4a", "#06201f"), "#eaf3ef", { id: "night-grain", intensity: 0.5 }, { vignette: 0.4 }),
  B("blue-hour", "Blue-hour atmosphere", "cinema", ["blue-hour", "sky", "calm"], G("#1d3a64", "#0e1f3d"), "#eef3fb", {}, { vignette: 0.3, grain: 0.06 }, { light: 0.4, warmth: -0.25 }),
  B("warm-lights", "Soft-focus warm lights", "cinema", ["bokeh", "warm", "glow"], G("#3d2518", "#150b08"), "#fbeed9", { id: "golden-haze", intensity: 0.6 }, { vignette: 0.4 }, { light: 0.3 }),
  B("spotlight", "Subtle spotlight", "cinema", ["spotlight", "stage", "grey"], G("#2c2f36", "#0d0e11"), "#f5f0e6", {}, { vignette: 0.5 }, { light: 0.55 }),
  // ---- Experimental & artistic
  B("torn-collage", "Torn-paper collage", "art", ["collage", "torn", "paper"], S("#e9ddc4"), "#2a2118", tex("torn-paper", 0.8), { vignette: 0.12 }),
  B("screen-print", "Vintage screen print", "art", ["print", "riso", "marigold"], G("#f1c24f", "#e8a838"), "#2b1620", tex("risograph", 0.7), { vignette: 0.1 }),
  B("halftone-pop", "Halftone pattern", "art", ["halftone", "pop", "light"], S("#efe7da"), "#1b1b1f", tex("halftone", 0.8), { vignette: 0.08 }),
  B("abstract-ink", "Abstract ink texture", "art", ["ink", "abstract", "light"], S("#efe9dc"), "#17161a", tex("ink-flow", 0.7), { vignette: 0.1 }),
  B("organic-brush", "Organic brush texture", "art", ["brush", "paint", "sage"], G("#dfe3d3", "#cdd4c0"), "#26302a", tex("brush", 0.65), { vignette: 0.1 }),
  B("layered-geometry", "Layered geometric composition", "art", ["geometric", "layers", "indigo"], G("#2b3c60", "#3e2b50"), "#f4eee3", tex("geometric", 0.8), { vignette: 0.2 }),
  B("frosted-glass", "Subtle frosted glass", "art", ["frosted", "glass", "blue"], G("#385575", "#213750"), "#f1f5fa", tex("frosted", 0.7), { vignette: 0.2 }, { light: 0.25 }),
  B("colour-field", "Abstract colour field", "art", ["colour-field", "rust", "bold"], G("#b44934", "#7a2a38"), "#fbeee3", tex("gouache", 0.4), { vignette: 0.25 }, { contrast: 0.2 }),
];

const hexOf = (c) => (typeof c === "string" ? c.toLowerCase() : c);
const MIN = 4.5;
/** Worst contrast of `textHex` over every contrast base the renderer's model assigns to this background. */
export function backgroundContrast(entry, textHex = entry.text) {
  const comp = { style: { color: textHex, bg: entry.bg, overlay: { opacity: 0, color: "#000000" } }, material: normalizeMaterial(entry.material) };
  const t = lum(...hexRgb(textHex));
  return Math.min(...fxBases(comp).map((b) => ratio(t, lum(...b.rgb))));
}

export const BACKGROUNDS = Object.freeze(
  RAW.map((e) => {
    if (backgroundContrast(e) < MIN) throw new Error(`background ${e.id}: poem colour ${e.text} is below ${MIN}:1`);
    return Object.freeze({ ...e, bg: Object.freeze({ ...e.bg, a: hexOf(e.bg.a), b: hexOf(e.bg.b) }), tags: Object.freeze([...e.tags]) });
  }),
);
if (new Set(BACKGROUNDS.map((b) => b.id)).size !== BACKGROUNDS.length) throw new Error("backgrounds: duplicate id");
if (BACKGROUNDS.length < 30) throw new Error("backgrounds: fewer than 30");

export const backgroundById = (id) => BACKGROUNDS.find((b) => b.id === id) || null;

/**
 * Apply a library background to a composition. Replaces ONLY the background look (bg fill, material/texture/textile/sky,
 * vignette/grain/overlay, backdrop); the poem, font, size, highlights, elements, motion and signature layout are kept.
 * The poem colour is kept when it is still >= 4.5:1; otherwise the background's own checked colour is used (and the
 * signature colour follows). Returns a new composition; unknown id returns the input.
 */
export function applyBackground(comp, id) {
  const e = backgroundById(id);
  if (!e) return comp;
  const keep = comp.material || {};
  const material = normalizeMaterial({
    id: e.material.id || "none",
    intensity: e.material.intensity ?? 0.6,
    seed: keep.seed ?? 1,
    reduce: keep.reduce === true,
    ...e.material,
  });
  const style = {
    ...comp.style,
    bg: { kind: e.bg.kind, a: e.bg.a, b: e.bg.b },
    overlay: { color: e.style.overlay?.color || "#000000", opacity: e.style.overlay?.opacity || 0 },
    vignette: e.style.vignette ?? 0,
    grain: e.style.grain ?? 0,
  };
  const fits = backgroundContrast(e, comp.style.color) >= MIN;
  style.color = fits ? comp.style.color : e.text;
  const next = { ...comp, style, material, backgroundId: e.id };
  const bd = normalizeBackdrop(e.backdrop);
  if (bd) next.backdrop = bd;
  else delete next.backdrop;
  if (next.branding && !fits) next.branding = { ...next.branding, color: e.text };
  return next;
}

/** Filter + search. query matches name, tags and category label; favourites = array of ids (favouritesOnly narrows). */
export function filterBackgrounds({ query = "", category = "all", favourites = [], favouritesOnly = false, tone = "all" } = {}) {
  const q = String(query).trim().toLowerCase();
  return BACKGROUNDS.filter((b) => {
    if (category !== "all" && b.category !== category) return false;
    if (favouritesOnly && !favourites.includes(b.id)) return false;
    if (tone !== "all" && (lum(...hexRgb(b.bg.a)) > 0.35 ? "light" : "dark") !== tone) return false;
    if (!q) return true;
    const cat = BACKGROUND_CATEGORIES.find((c) => c.id === b.category)?.label.toLowerCase() || "";
    return [b.name.toLowerCase(), cat, ...b.tags].some((t) => t.includes(q));
  });
}

// favourites live in the author's browser (a preference, not part of a project): a plain JSON array of ids
const FAV_KEY = "pms.bg.favourites";
export function loadFavourites(storage) {
  try {
    const v = JSON.parse(storage?.getItem(FAV_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string" && backgroundById(x)) : [];
  } catch {
    return [];
  }
}
export function toggleFavourite(list, id, storage) {
  const next = list.includes(id) ? list.filter((x) => x !== id) : backgroundById(id) ? [...list, id] : list;
  try {
    storage?.setItem(FAV_KEY, JSON.stringify(next));
  } catch {
    /* private mode / quota: the in-memory list still works for this session */
  }
  return next;
}
