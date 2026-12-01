// Highlights and accent colour in EVERY text path: scene (still), Ink Reveal / Typewriter, Full-Poem poster, Whole-Poem
// frames. Tamil is never split inside a grapheme; all 7 treatments draw; no highlights = no change.
import test from "node:test";
import assert from "node:assert/strict";
import { defaultComposition, normalizeComposition } from "../../src/lib/motion-studio/composition.js";
import { drawFrame } from "../../src/lib/motion-studio/render.js";
import { layoutFullPoem, drawFullPoem } from "../../src/lib/motion-studio/full-poem.js";
import { HIGHLIGHT_KIND_IDS } from "../../src/lib/motion-studio/highlights.js";

// representative Tamil lines (mixed Tamil + English, punctuation, multi-line); stanza 2 repeats a highlighted word
const POEM = {
  title: "மழை நாள்",
  stanzas: [
    ["மழை பெய்கிறது, மனம் நனைகிறது.", "Rain on a quiet street — மௌனம் பேசுகிறது!"],
    ["அன்பே சிவம்", "க்ஷேத்ரம் ஸ்ரீ தமிழ்"],
  ],
};
function recCtx() {
  const ops = [];
  let px = 40, font = "40px x", fill = "#000";
  const target = {
    get font() { return font; },
    set font(f) { font = f; px = Number(/([\d.]+)px/.exec(f)?.[1] || 40); },
    get fillStyle() { return fill; },
    set fillStyle(v) { fill = v; ops.push(["fillStyle", v]); },
    measureText: (t) => ({ width: Array.from(String(t)).length * px * 0.55 }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  const grad = { addColorStop() {} };
  return new Proxy(target, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === "ops") return ops;
      if (typeof k !== "string") return undefined;
      return (...a) => { ops.push([k, ...a.map((v) => (typeof v === "object" ? "obj" : v)), fill]); return /Gradient$/.test(k) ? grad : undefined; };
    },
    set(o, k, v) { if (k === "font") o.font = v; else if (k === "fillStyle") o.fillStyle = v; else o[k] = v; return true; },
  });
}
const mk = (extra = {}) =>
  normalizeComposition({ ...defaultComposition({ scenes: [{ id: "a", kind: "stanza", lines: POEM.stanzas[0], durationMs: 4000 }] }), poem: POEM, ...extra });
const COMBINING = /^[ா-ௌ்ௗ]/; // Tamil vowel signs / pulli can never start a drawn segment
const fills = (c) => c.ops.filter((o) => o[0] === "fillText");
const noSplit = (ops) => { for (const o of ops) assert.ok(!COMBINING.test(o[1]), `segment starts with a combining mark: ${o[1]}`); };

test("full-poem poster: accent word is drawn in its own colour, rows are never split mid-grapheme", () => {
  const comp = mk({ highlights: [{ kind: "accent", text: "மழை", color: "#d7a65b" }, { kind: "accent", text: "ஸ்ரீ", color: "#d7a65b" }] });
  const m = recCtx();
  const L = layoutFullPoem(m, comp, POEM, { preset: "balanced" });
  const c = recCtx();
  drawFullPoem(c, comp, L, {});
  noSplit(fills(c));
  const joined = fills(c).map((o) => o[1]).join("|");
  assert.ok(joined.includes("மழை"));
  const accentFills = fills(c).filter((o) => o[1] === "மழை" || o[1] === "ஸ்ரீ");
  assert.ok(accentFills.length >= 2);
  assert.ok(accentFills.every((o) => o[o.length - 1] !== comp.style.color), "accent segments use a different colour");
});

test("full-poem poster: no highlights draws exactly what it drew before (no extra ops)", () => {
  const plain = mk();
  const withEmpty = mk({ highlights: [] });
  const run = (comp) => { const m = recCtx(); const L = layoutFullPoem(m, comp, POEM, { preset: "balanced" }); const c = recCtx(); drawFullPoem(c, comp, L, {}); return JSON.stringify(c.ops); };
  assert.equal(run(plain), run(withEmpty));
});

test("all 7 highlight treatments draw on the full poem, the whole-poem frame and the ink-reveal frame without throwing", () => {
  assert.equal(HIGHLIGHT_KIND_IDS.length, 7);
  for (const kind of HIGHLIGHT_KIND_IDS) {
    const comp = mk({ highlights: [{ kind, text: "மழை" }, { kind, text: "Rain on a quiet" }, { kind, text: "அன்பே சிவம்" }] });
    const m = recCtx();
    const L = layoutFullPoem(m, comp, POEM, { preset: "balanced" });
    const c = recCtx();
    drawFullPoem(c, comp, L, {});
    noSplit(fills(c));
    // whole-poem frame = drawFullPoem with anim
    const w = recCtx();
    drawFullPoem(w, comp, L, { anim: { bgMs: 500, fxMs: 500, total: 4000, motionK: 1, textAlpha: 1 } });
    noSplit(fills(w));
    // ink reveal on a scene
    const ink = mk({ highlights: comp.highlights, motion: { ...comp.motion, writing: { mode: "ink" } } });
    const ic = recCtx();
    drawFrame(ic, ink, 3500, { w: 1080, h: 1920, still: false, scene: ink.scenes[0], assets: {} });
    noSplit(fills(ic));
  }
});

test("ink reveal: accent words are drawn in the accent colour, base words in the poem colour", () => {
  const ink = mk({ highlights: [{ kind: "accent", text: "மழை", color: "#d7a65b" }], motion: { writing: { mode: "ink" } } });
  const c = recCtx();
  drawFrame(c, ink, 3900, { w: 1080, h: 1920, still: false, scene: ink.scenes[0], assets: {} });
  const hit = fills(c).filter((o) => o[1] === "மழை");
  assert.ok(hit.length >= 1);
  assert.ok(hit.every((o) => o[o.length - 1] !== ink.style.color));
  assert.ok(fills(c).some((o) => o[o.length - 1] === ink.style.color), "base text still uses the ink colour");
});

test("multiple highlights, mixed Tamil-English and punctuation all resolve on whole words only", () => {
  const comp = mk({ highlights: [{ kind: "underline", text: "மழை" }, { kind: "accent", text: "Rain" }, { kind: "box", text: "மௌனம்" }] });
  const m = recCtx();
  const L = layoutFullPoem(m, comp, POEM, { preset: "compact" });
  const c = recCtx();
  drawFullPoem(c, comp, L, {});
  noSplit(fills(c));
  assert.ok(fills(c).length >= L.items.filter((i) => i.kind !== "rule").length);
});
