// Poetry Studio palettes (theme_recommnedation.md §3): twelve coordinated colour systems. DATA + two pure helpers.
//
// Each palette keeps the design document's own hex values EXACTLY:
//   bg        background          text       poem colour
//   highlight decorative accent   secondary  quiet second colour (rules, blocks, washes: never used for text)
// and derives two more so every colour that carries Tamil text is legible:
//   accent    = highlight, nudged toward the poem colour only as far as needed to reach 4.5:1 on the background
//               (identical to `highlight` when the document colour already passes). Used for coloured WORDS.
//   signature = the poem colour softened toward the background ("subdued"), kept at >= 4.5:1.
// `highlight` is for strokes, underlines, blocks and ornaments, where a lower contrast is a design choice; the highlight
// engine (highlights.js) separately caps any marker so the text over it stays >= 4.5:1.
//
// Every palette is run through assertPalette (palettes.js) at import: text, accent and signature >= 4.5:1 on the
// background, or the module throws and nothing ships. needsAestheticReview:true = machine-checked only.
import { hexRgb, lum, ratio } from "./contrast.js";
import { assertPalette, PALETTE_CONTRAST_MIN } from "./palettes.js";

const toHex = (rgb) =>
  "#" +
  rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
/** Linear mix of two hex colours (k = share of b). */
export const mixHex = (a, b, k) => {
  const x = hexRgb(a),
    y = hexRgb(b);
  return toHex(x.map((v, i) => v * (1 - k) + y[i] * k));
};
const contrastOn = (fg, bg) => ratio(lum(...hexRgb(fg)), lum(...hexRgb(bg)));
/**
 * `fg` moved toward `toward` in 2% steps until it reaches `min`:1 on `bg`. Returns `fg` itself when it already passes.
 * Pure and deterministic, so the shipped colour is reproducible from the document colour.
 */
export function legibleOn(fg, bg, toward, min = PALETTE_CONTRAST_MIN) {
  if (contrastOn(fg, bg) >= min) return fg.toLowerCase();
  for (let k = 0.02; k <= 1.0001; k += 0.02) {
    const c = mixHex(fg, toward, k);
    if (contrastOn(c, bg) >= min) return c;
  }
  return toward.toLowerCase();
}

/** [id, label, tamil mood words, english moods, bg, text, highlight, secondary, texture hint (background id), note] */
const ROWS = [
  [
    "blue-loom",
    "Blue Loom",
    ["தத்துவம்"],
    ["philosophical", "literary"],
    "#09243B",
    "#F1E9D8",
    "#D7A65B",
    "#1D4967",
    "indigo-woven-linen",
    "Woven indigo linen",
  ],
  [
    "palm-leaf",
    "Palm Leaf",
    [],
    ["classical", "reflective"],
    "#E9D7AA",
    "#30261C",
    "#9A4A32",
    "#C9AE7E",
    "palm-leaf-paper",
    "Aged handmade paper",
  ],
  [
    "monsoon-teal",
    "Monsoon Teal",
    ["பிரிவு"],
    ["longing", "solitude"],
    "#103C3B",
    "#EAF0E6",
    "#B9C8A5",
    "#285C56",
    "rain-on-glass",
    "Rain glass / cloudy grain",
  ],
  [
    "terracotta-earth",
    "Terracotta Earth",
    [],
    ["love", "human relationships"],
    "#EBD2B5",
    "#3A241E",
    "#B44934",
    "#C68C67",
    "clay-raw-paper",
    "Clay / raw paper",
  ],
  [
    "plum-rose",
    "Plum & Rose",
    ["காதல்"],
    ["romantic", "intimate"],
    "#352239",
    "#F5E7E8",
    "#D79AAE",
    "#704A63",
    "velvet-plum",
    "Velvet / soft grain",
  ],
  [
    "sage-ink",
    "Sage & Ink",
    ["இயற்கை"],
    ["peace", "happiness", "nature"],
    "#DDE3D0",
    "#2D3C31",
    "#9A6846",
    "#A9B7A0",
    "botanical-paper",
    "Botanical paper",
  ],
  [
    "noir-copper",
    "Noir & Copper",
    ["தனிமை"],
    ["intense", "existential"],
    "#191B20",
    "#F3EDE2",
    "#C18A57",
    "#414047",
    "charcoal-film-grain",
    "Charcoal / film grain",
  ],
  [
    "ocean-twilight",
    "Ocean Twilight",
    ["நினைவுகள்"],
    ["memory", "nostalgia"],
    "#173C57",
    "#F0E8D9",
    "#87B7C2",
    "#34647A",
    "ocean-darkness",
    "Ocean haze / cinematic gradient",
  ],
  [
    "rose-paper",
    "Rose Paper",
    ["ஏக்கம்"],
    ["tenderness", "affection"],
    "#F0D6D0",
    "#482D34",
    "#A94D66",
    "#D5A5A8",
    "soft-watercolour-paper",
    "Watercolour / cotton paper",
  ],
  [
    "marigold-pop",
    "Marigold Pop",
    ["மகிழ்ச்சி"],
    ["joy", "playfulness"],
    "#F4C64A",
    "#331B28",
    "#BA3C2D",
    "#EF9147",
    "screen-print-marigold",
    "Vintage screen print",
  ],
  [
    "editorial-monochrome",
    "Editorial Monochrome",
    ["சமூக அரசியல்"],
    ["social commentary", "sharp ideas"],
    "#F5F1E8",
    "#161616",
    "#B62F2F",
    "#88827A",
    "newspaper-photocopy",
    "Newspaper / photocopy",
  ],
  [
    "lavender-night",
    "Lavender Night",
    ["கனவு"],
    ["dreams", "imagination"],
    "#3C3159",
    "#F1EDF9",
    "#D3A2CC",
    "#77658E",
    "lavender-star-grain",
    "Soft gradient / star grain",
  ],
];

const build = ([
  id,
  label,
  tamil,
  moods,
  bg,
  text,
  highlight,
  secondary,
  texture,
  textureNote,
]) => {
  const accent = legibleOn(highlight, bg, text);
  const signature = legibleOn(mixHex(text, bg, 0.3), bg, text);
  const p = {
    id,
    label,
    family: "poetry-studio",
    tamilMoods: tamil,
    moods,
    bg: { kind: "solid", a: bg.toLowerCase(), b: bg.toLowerCase() },
    text: text.toLowerCase(),
    highlight: highlight.toLowerCase(),
    secondary: secondary.toLowerCase(),
    accent,
    signature,
    texture,
    textureNote,
    overlay: { color: "#000000", opacity: 0 },
    needsAestheticReview: true,
  };
  assertPalette(p);
  return p;
};
const freeze = (p) =>
  Object.freeze({
    ...p,
    tamilMoods: Object.freeze([...p.tamilMoods]),
    moods: Object.freeze([...p.moods]),
    bg: Object.freeze({ ...p.bg }),
    overlay: Object.freeze({ ...p.overlay }),
  });

export const STUDIO_PALETTES = Object.freeze(ROWS.map((r) => freeze(build(r))));
if (new Set(STUDIO_PALETTES.map((p) => p.id)).size !== STUDIO_PALETTES.length)
  throw new Error("studio palettes: duplicate id");

export const studioPaletteById = (id) =>
  STUDIO_PALETTES.find((p) => p.id === id) || null;

/** Poem mood -> suggested palette (the document's table). A recommendation, never a restriction. */
export const MOOD_PALETTE = Object.freeze({
  காதல்: "plum-rose",
  பிரிவு: "monsoon-teal",
  தனிமை: "noir-copper",
  மகிழ்ச்சி: "marigold-pop",
  தத்துவம்: "blue-loom",
  "சமூக அரசியல்": "editorial-monochrome",
  இயற்கை: "sage-ink",
  நினைவுகள்: "ocean-twilight",
  ஏக்கம்: "rose-paper",
  கனவு: "lavender-night",
});
export const paletteForMood = (mood) =>
  studioPaletteById(MOOD_PALETTE[mood]) || null;
for (const id of Object.values(MOOD_PALETTE))
  if (!studioPaletteById(id))
    throw new Error(`mood table names unknown palette ${id}`);
