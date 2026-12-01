// Art Director (theme_recommnedation.md §8): suggests THREE alternative Poetry Studio themes for a poem.
// Honest scope: this is a deterministic keyword heuristic, not a language model. It scores Tamil mood words as substrings
// (Tamil inflects, so stems match), maps the best moods to the palettes in studio-palettes.js and returns the themes that
// use them. Same poem => same three suggestions. Suggestions are advice; nothing is applied until the author picks one.
import { MOOD_PALETTE } from "./studio-palettes.js";
import { STUDIO_THEMES } from "./templates.js";
import { BACKGROUNDS, backgroundById, backgroundContrast, applyBackground } from "./backgrounds.js";
import { typePresetById } from "./type-presets.js";
import { graphemes } from "./graphemes.js";

export const MOOD_WORDS = Object.freeze({
  காதல்: ["காதல்", "அன்பு", "நேசம்", "முத்தம்", "இதயம்"],
  பிரிவு: ["பிரிவு", "பிரிந்", "விலகி", "மழை", "கண்ணீர்"],
  தனிமை: ["தனிமை", "தனியாக", "தனியே", "மௌனம்", "இருள்"],
  மகிழ்ச்சி: ["மகிழ்ச்சி", "மகிழ்", "சிரிப்பு", "சிரி", "கொண்டாட்ட"],
  தத்துவம்: ["வாழ்க்கை", "உண்மை", "மனிதன்", "காலம்", "மரணம்", "தத்துவ"],
  "சமூக அரசியல்": ["சமூக", "அரசு", "உரிமை", "போராட்ட", "சாதி", "அநீதி", "புரட்சி"],
  இயற்கை: ["மலர்", "பூ", "மரம்", "வானம்", "காற்று", "காடு", "நதி", "வயல்"],
  நினைவுகள்: ["நினைவு", "ஞாபக", "நேற்று", "பழைய", "கடந்த"],
  ஏக்கம்: ["ஏக்கம்", "ஆசை", "காத்திருப்", "தேடல்", "ஏங்க"],
  கனவு: ["கனவு", "நிலா", "நிலவு", "விண்மீன்", "நட்சத்திர", "இரவு"],
});

/** Mood scores for a poem's text: [{ mood, score }] sorted high to low (ties keep the table order). */
export function scoreMoods(text) {
  const t = String(text || "");
  return Object.entries(MOOD_WORDS)
    .map(([mood, words], order) => ({
      mood,
      order,
      score: words.reduce((n, w) => n + (t.split(w).length - 1), 0),
    }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ mood, score }) => ({ mood, score }));
}

/**
 * Three distinct themes. The strongest mood's palette contributes up to two themes, the next moods fill the rest; a poem
 * with no mood words gets a calm default spread. Returns [{ theme, mood, reason }].
 */
export function suggestThemes(text, count = 3) {
  const ranked = scoreMoods(text);
  const hit = ranked.filter((m) => m.score > 0);
  const order = hit.length ? hit : [{ mood: "தத்துவம்", score: 0 }, { mood: "இயற்கை", score: 0 }, { mood: "நினைவுகள்", score: 0 }];
  const out = [];
  const used = new Set();
  const take = (mood, limit, reason) => {
    for (const t of STUDIO_THEMES) {
      if (out.length >= count || limit <= 0) return;
      if (t.palette === MOOD_PALETTE[mood] && !used.has(t.id)) {
        used.add(t.id);
        out.push({ theme: t, mood, reason });
        limit--;
      }
    }
  };
  take(order[0].mood, 2, hit.length ? `matches the "${order[0].mood}" mood` : "a calm default for a poem without clear mood words");
  for (const m of order.slice(1)) take(m.mood, 1, `a different reading: "${m.mood}"`);
  for (const m of ranked) take(m.mood, 1, "another palette to compare");
  return out.slice(0, count);
}

// ---------------------------------------------------------------------------------------------------------------------
// Direction (second pass): reads the poem's shape, then pairs each suggested theme with a library background, a font that
// stays readable for this poem and a highlight treatment. STILL a deterministic heuristic (keyword moods, counts, punctuation);
// it is not a language model and it cannot judge meaning. Nothing is applied until the author picks a direction.

/** mood -> library backgrounds that suit it, most fitting first (every id is checked against the library by a test). */
export const MOOD_BACKGROUNDS = Object.freeze({
  காதல்: ["burgundy-cinema", "purple-twilight", "warm-lights", "ivory-handmade"],
  பிரிவு: ["monsoon-glass", "teal-cinema", "wet-granite", "cloudy-morning"],
  தனிமை: ["charcoal-film", "midnight-navy", "spotlight", "ocean-dark"],
  மகிழ்ச்சி: ["screen-print", "halftone-pop", "colour-field", "khadi-cotton"],
  தத்துவம்: ["indigo-woven-linen", "old-book-page", "antique-parchment", "deep-teal-weave"],
  "சமூக அரசியல்": ["vintage-newspaper", "letterpress", "torn-collage", "recycled-cotton"],
  இயற்கை: ["misty-forest", "leaf-shadows", "desert-sand", "palm-leaf"],
  நினைவுகள்: ["blue-hour", "ocean-dark", "letter-paper", "antique-parchment"],
  ஏக்கம்: ["ivory-handmade", "organic-brush", "twilight-sky", "frosted-glass"],
  கனவு: ["purple-twilight", "twilight-sky", "abstract-ink", "frosted-glass"],
});
const CHARACTER = Object.freeze({
  காதல்: "romantic", ஏக்கம்: "romantic", தத்துவம்: "philosophical", நினைவுகள்: "philosophical", தனிமை: "philosophical",
  "சமூக அரசியல்": "political", மகிழ்ச்சி: "humorous", இயற்கை: "literary", பிரிவு: "literary", கனவு: "literary",
});
/** Faces with a strong personality: lovely on a short poem, tiring over many lines. */
const DECORATIVE_FONTS = new Set(["kavivanar", "baloo-thambi-2", "arima", "pavanam"]);
const PLAIN_PRESET = { center: "hind-soft", left: "hind-left" };

/** What the heuristic can know about a poem: mood, intensity 0-1, length, line count, character. */
export function analyzePoem(text) {
  const t = String(text || "");
  const lines = t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const chars = graphemes(t.replace(/\s+/g, "")).length;
  const moods = scoreMoods(t);
  const top = moods[0]?.score > 0 ? moods[0].mood : null;
  const strong = (t.match(/[!?]/g) || []).length + (t.match(/[A-ZÀ-Ý]{3,}/g) || []).length;
  const hits = moods.reduce((n, m) => n + m.score, 0);
  const intensity = Math.min(1, Math.round((strong / Math.max(1, lines.length) * 0.6 + Math.min(1, hits / Math.max(4, lines.length)) * 0.5) * 100) / 100);
  return {
    mood: top, moods: moods.filter((m) => m.score > 0).slice(0, 3), intensity,
    length: chars < 120 ? "short" : chars < 450 ? "medium" : "long",
    lineCount: lines.length, chars,
    character: top ? CHARACTER[top] : "literary",
  };
}

/**
 * Three distinct directions for a poem. Each: { theme, mood, reason, background, typePreset, highlight, notes[], compatibility }.
 * Backgrounds are never repeated across the three; a font that tires on long poems is swapped for a plain preset with the
 * reason stated; the format only changes the notes (layout is recalculated by the renderer, not cropped).
 */
export function directPoem(text, { format = "reel" } = {}) {
  const facts = analyzePoem(text);
  const base = suggestThemes(text, 3);
  const usedBg = new Set(), usedPreset = new Set();
  return base.map((s) => {
    const notes = [s.reason];
    const textHex = s.theme.style?.color;
    const cands = [...(MOOD_BACKGROUNDS[s.mood] || []), ...BACKGROUNDS.map((b) => b.id)].filter((id) => !usedBg.has(id));
    const fits = cands.find((id) => textHex && backgroundContrast(backgroundById(id), textHex) >= 4.5);
    const bgId = fits || cands[0];
    usedBg.add(bgId);
    notes.push(fits ? `background "${backgroundById(bgId).name}" keeps the poem colour at 4.5:1 or better` : `background "${backgroundById(bgId).name}" will use its own text colour (the theme's colour would be too faint)`);

    let preset = typePresetById(s.theme.typePreset);
    const tiring = preset && DECORATIVE_FONTS.has(preset.font) && (facts.length === "long" || facts.lineCount > 12);
    if (tiring) {
      preset = typePresetById(PLAIN_PRESET[preset.align] || "hind-soft");
      notes.push("a plainer font is used because a decorative face is tiring over this many lines");
    }
    if (usedPreset.has(preset?.id) && preset) {
      const alt = typePresetById(preset.align === "left" ? "serif-left" : "serif-quiet");
      if (alt && !usedPreset.has(alt.id)) { preset = alt; notes.push("a different font so the three directions are comparable"); }
    }
    if (preset) usedPreset.add(preset.id);

    const highlight = facts.length === "long" || facts.intensity < 0.25
      ? { kind: "underline", reason: "a light underline keeps a long or quiet poem calm" }
      : { kind: "accent", reason: "an accent colour on the key word suits a short or intense poem" };
    if (format === "reel" || format === "story") notes.push("vertical format: the layout is recalculated for the safe area, text is not cropped");
    if (format === "poster" && facts.lineCount > 16) notes.push("long poem on a 4:5 poster: consider the Full Poem layout");
    return { theme: s.theme, mood: s.mood, reason: s.reason, background: bgId, typePreset: preset?.id ?? s.theme.typePreset, highlight, notes, character: facts.character, intensity: facts.intensity };
  });
}
export const DIRECTOR_DISCLAIMER = "Rule-based suggestions from keywords, length and punctuation. It is not an AI model and cannot judge meaning.";

/**
 * Second half of applying a direction: call it AFTER the direction's theme is applied (the theme comes from pickTemplate).
 * Sets the direction's font preset and background; the poem, highlights, signature and everything else are kept.
 */
export function applyDirection(comp, d) {
  const preset = typePresetById(d.typePreset);
  let next = applyBackground(comp, d.background);
  if (preset) {
    next = { ...next, style: { ...next.style, font: preset.font, weight: preset.weight, lineHeight: preset.lineHeight, align: preset.align,
      ...(next.style.sizeSet === true ? {} : { sizePx: preset.sizePx }) } };
  }
  return next;
}
