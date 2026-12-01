// The twenty Poetry Studio themes (theme_recommnedation.md §6): DATA ONLY, built and validated by templates.js
// (assertTemplate throws at import on any illegible pairing, unverified font or tracking).
//
// palette = a studio palette id (studio-palettes.js); type = a type preset id; material = a material preset id (or
// omitted); look = extra surface: { texture, textureAmount, grain, textile:{id} } (textures.js / textiles.js).
// fontNote records where the document's named font is not available as a verified font and what stands in for it.
const T = (id, name, mood, palette, type, textIn, extra = {}) => ({
  id,
  name,
  mood,
  palette,
  type,
  textIn,
  ...extra,
});
export const STUDIO_THEME_SPECS = [
  T("st-indigo-thoughts", "Indigo Thoughts", "blue fabric, gold highlight", "blue-loom", "kavi-poem", "line-reveal", {
    look: { textile: { id: "dark-indigo-woven" } },
    fx: { vignette: 0.35, grain: 0.03 },
    pref: "calm",
  }),
  T("st-old-letters", "Old Letters", "manuscript aesthetic", "palm-leaf", "tiro-literary", "line-reveal", {
    material: "aged-paper",
    look: { texture: "parchment", textureAmount: 0.5 },
    fx: { vignette: 0.3, grain: 0.04 },
    pref: "calm",
  }),
  T("st-mazhai-neram", "Mazhai Neram", "monsoon atmosphere", "monsoon-teal", "kavi-poem", "soft-fade", {
    material: "rain-glass",
    fx: { vignette: 0.35 },
    pref: "calm",
  }),
  T("st-love-letters", "Love Letters", "romantic and soft", "rose-paper", "arima-soft", "soft-fade", {
    look: { texture: "cold-press", textureAmount: 0.45 },
    fx: { vignette: 0.15, grain: 0.03 },
    pref: "calm",
  }),
  T("st-last-page", "The Last Page", "literary, dark", "noir-copper", "tiro-literary", "word-reveal", {
    material: "night-grain",
    look: { grain: 0.3 },
    fx: { vignette: 0.5 },
    fontNote: "Tiro Tamil Italic is not available; regular Tiro Tamil is used.",
  }),
  T("st-tamil-zine", "Tamil Zine", "contemporary, experimental", "editorial-monochrome", "anek-warm", "line", {
    look: { texture: "risograph", textureAmount: 0.55 },
    fx: { vignette: 0, grain: 0.05 },
    pref: "expressive",
  }),
  T("st-earth-ink", "Earth & Ink", "raw and organic", "terracotta-earth", "kavi-poem", "gentle-rise", {
    look: { texture: "kraft", textureAmount: 0.55 },
    fx: { vignette: 0.2, grain: 0.05 },
  }),
  T("st-silent-morning", "Silent Morning", "minimal and peaceful", "sage-ink", "pavanam-calm", "soft-fade", {
    material: "paper",
    look: { texture: "rice-paper", textureAmount: 0.4 },
    fx: { vignette: 0.1 },
    pref: "calm",
  }),
  T("st-midnight-notes", "Midnight Notes", "quiet, philosophical", "blue-loom", "serif-night", "line-reveal", {
    material: "dust",
    fx: { vignette: 0.5, grain: 0.04 },
    pref: "calm",
  }),
  T("st-red-manifesto", "Red Manifesto", "social commentary", "editorial-monochrome", "anek-strong", "line", {
    look: { texture: "newsprint", textureAmount: 0.5 },
    fx: { vignette: 0, grain: 0.04 },
  }),
  T("st-golden-hour", "Golden Hour", "joy and nostalgia", "marigold-pop", "arima-soft", "gentle-rise", {
    material: "golden-haze",
    fx: { vignette: 0.15 },
  }),
  T("st-the-diary", "The Diary", "personal handwriting", "palm-leaf", "kavi-poem", "line-reveal", {
    look: { texture: "paper", textureAmount: 0.45 },
    fx: { vignette: 0.15, grain: 0.04 },
    pref: "calm",
  }),
  T("st-monochrome", "Monochrome", "editorial", "editorial-monochrome", "tiro-literary", "line-reveal", {
    look: { grain: 0.2 },
    fx: { vignette: 0.1 },
  }),
  T("st-blue-hour", "Blue Hour", "nostalgic twilight", "ocean-twilight", "serif-classic", "soft-fade", {
    material: "night-grain",
    fx: { vignette: 0.4 },
    pref: "calm",
  }),
  T("st-velvet-romance", "Velvet Romance", "intimate and elegant", "plum-rose", "arima-soft", "soft-fade", {
    material: "soft-glow",
    fx: { vignette: 0.45, grain: 0.04 },
    pref: "calm",
  }),
  T("st-palm-leaf", "Palm Leaf", "traditional", "palm-leaf", "tiro-left", "line-reveal", {
    look: { texture: "rice-paper", textureAmount: 0.55 },
    fx: { vignette: 0.25, grain: 0.05 },
    pref: "calm",
  }),
  T("st-paper-cuts", "Paper Cuts", "experimental collage", "sage-ink", "anek-warm", "line", {
    look: { texture: "cold-press", textureAmount: 0.5 },
    fx: { grain: 0.05 },
    pref: "expressive",
  }),
  T("st-film-roll", "The Film Roll", "cinematic", "noir-copper", "kavi-poem", "slow-zoom", {
    material: "film",
    fx: { vignette: 0.5 },
  }),
  T("st-wild-flowers", "Wild Flowers", "nature and happiness", "sage-ink", "pavanam-calm", "gentle-rise", {
    look: { texture: "watercolor", textureAmount: 0.45 },
    fx: { vignette: 0.1 },
    fontNote: "Meera Inimai is not a verified font; Pavanam is used.",
  }),
  T("st-electric-poetry", "Electric Poetry", "bold contemporary", "marigold-pop", "baloo-bold", "rise", {
    look: { texture: "halftone", textureAmount: 0.4 },
    fx: { grain: 0.03 },
    pref: "expressive",
    fontNote: "The cobalt-and-coral palette is not among the twelve; Marigold Pop is used.",
  }),
];
