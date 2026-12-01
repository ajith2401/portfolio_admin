// Art Director (theme_recommnedation.md §8): suggests THREE alternative Poetry Studio themes for a poem.
// Honest scope: this is a deterministic keyword heuristic, not a language model. It scores Tamil mood words as substrings
// (Tamil inflects, so stems match), maps the best moods to the palettes in studio-palettes.js and returns the themes that
// use them. Same poem => same three suggestions. Suggestions are advice; nothing is applied until the author picks one.
import { MOOD_PALETTE } from "./studio-palettes.js";
import { STUDIO_THEMES } from "./templates.js";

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
