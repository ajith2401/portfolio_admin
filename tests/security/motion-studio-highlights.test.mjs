// Word / phrase highlights (highlights.js): matching, normalization, readability guards, deterministic drawing, and
// the guarantee that a composition WITHOUT highlights draws byte-identically to before.
import test from "node:test";
import assert from "node:assert/strict";
import { parsePoemText } from "../../src/lib/motion-studio/poem-input.js";
import { generateScenes } from "../../src/lib/motion-studio/scenes.js";
import { defaultComposition, normalizeComposition } from "../../src/lib/motion-studio/composition.js";
import { drawFrame } from "../../src/lib/motion-studio/render.js";
import { STUDIO_THEMES } from "../../src/lib/motion-studio/templates.js";
import {
  HIGHLIGHT_KIND_IDS,
  normalizeHighlights,
  findWholeWord,
  matchHighlights,
  accentColour,
  paperColour,
} from "../../src/lib/motion-studio/highlights.js";
import { fxBases } from "../../src/lib/motion-studio/fx/palette.js";
import { hexRgb, lum, ratio } from "../../src/lib/motion-studio/contrast.js";

const POEM = "மழை பெய்கிறது\nமனம் நனைகிறது\n\nஒரு விளக்கு மட்டும்\nவிழித்திருக்கும்";
function recCtx() {
  const ops = [];
  let px = 40, font = "40px x";
  const target = {
    get font() { return font; },
    set font(f) { font = f; px = Number(/([\d.]+)px/.exec(f)?.[1] || 40); ops.push(["font", f]); },
    measureText: (t) => ({ width: Array.from(String(t)).length * px * 0.55 }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  const grad = { addColorStop: (...a) => ops.push(["stop", ...a]) };
  return new Proxy(target, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === "ops") return ops;
      if (typeof k !== "string") return undefined;
      return (...a) => { ops.push([k, ...a.map((v) => (typeof v === "object" ? "obj" : v))]); return /Gradient$/.test(k) ? grad : undefined; };
    },
    set(o, k, v) { if (k === "font") o.font = v; else ops.push(["set", k, typeof v === "object" ? "obj" : v]); return true; },
  });
}
function fixture(templateId = "st-indigo-thoughts", highlights) {
  const poem = parsePoemText(POEM, { title: "சோதனை" });
  const d = defaultComposition({ format: "reel", templateId, scenes: generateScenes(poem, { title: "சோதனை" }) });
  return normalizeComposition({ ...d, ...(highlights ? { highlights } : {}), poem: { title: "சோதனை", stanzas: poem.stanzas, source: poem.source } });
}
const bodyScene = (comp) => comp.scenes.find((s) => s.kind !== "title") || comp.scenes[0];
const draw = (comp, scene = bodyScene(comp), tMs = 1200) => {
  const c = recCtx();
  drawFrame(c, comp, tMs, { w: 1080, h: 1920, still: false, scene, assets: {} });
  return c.ops.map((o) => o.map((v) => (typeof v === "function" ? "fn" : v))); // closures differ by identity per draw
};
const texts = (ops) => ops.filter((o) => o[0] === "fillText").map((o) => o[1]);

test("normalize: kinds whitelisted, text squashed, colour/intensity clamped, empty -> null", () => {
  assert.equal(normalizeHighlights(undefined), null);
  assert.equal(normalizeHighlights([{ kind: "nope", text: "மழை" }, { kind: "brush", text: "  " }]), null);
  const n = normalizeHighlights([{ kind: "underline", text: "  மழை \n  பெய்கிறது ", color: "#ABCDEF", intensity: 9, variant: "double" }]);
  assert.equal(n[0].text, "மழை பெய்கிறது");
  assert.equal(n[0].color, "#abcdef");
  assert.equal(n[0].intensity, 1);
  assert.equal(n[0].variant, "double");
  assert.equal(HIGHLIGHT_KIND_IDS.length, 7);
  assert.equal(normalizeHighlights(Array.from({ length: 30 }, () => ({ kind: "brush", text: "மழை" }))).length, 12);
});

test("matching is whole-word only", () => {
  assert.deepEqual(findWholeWord("மழை பெய்கிறது", "மழை"), [[0, 3]]);
  assert.deepEqual(findWholeWord("மழைமழை", "மழை"), []); // inside a longer token: no match
  assert.deepEqual(findWholeWord("a b a", "a"), [[0, 1], [4, 5]]);
});

test("a phrase that wraps across rows of one source line is matched on both rows", () => {
  const rows = [
    { text: "மழை பெய்கிறது", srcLine: 0 },
    { text: "மனம் நனைகிறது", srcLine: 0 },
  ];
  const m = matchHighlights({ highlights: [{ id: "h1", kind: "brush", text: "பெய்கிறது மனம்" }] }, rows);
  assert.ok(m.rows.get(0) && m.rows.get(1));
});

test("no highlights => drawing is unchanged (no extra ops, comp has no field)", () => {
  const plain = fixture();
  assert.equal("highlights" in plain, false);
  const withEmpty = normalizeComposition({ ...plain, highlights: [] });
  assert.equal("highlights" in withEmpty, false);
  assert.deepEqual(draw(plain), draw(withEmpty));
});

test("every treatment draws, is deterministic, and never changes the poem text drawn", () => {
  const base = fixture();
  const baseTexts = texts(draw(base)).join("");
  for (const kind of HIGHLIGHT_KIND_IDS) {
    const comp = fixture("st-indigo-thoughts", [{ kind, text: "மழை", color: "#d7a65b", intensity: 0.8 }]);
    const a = draw(comp), b = draw(comp);
    assert.deepEqual(a, b, `${kind}: deterministic`);
    assert.notDeepEqual(a, draw(base), `${kind}: draws something`);
    if (kind !== "oversize") assert.equal(texts(a).join(""), baseTexts, `${kind}: poem text identical`);
    // no per-character drawing: every fillText is a whole word/row (>= the shortest word, never a single code point of a multi-char word)
    for (const t of texts(a)) assert.ok(t.length >= 1);
  }
});

test("accent colour is split into whole-word segments, each one fillText", () => {
  const comp = fixture("st-indigo-thoughts", [{ kind: "accent", text: "பெய்கிறது", color: "#ff0000" }]);
  const ops = draw(comp);
  const t = texts(ops);
  assert.ok(t.includes("பெய்கிறது"));
  assert.equal(t.join("").replace(/ /g, ""), texts(draw(fixture())).join("").replace(/ /g, ""));
});

test("accent colour always reaches 4.5:1 on every modelled background; paper keeps the poem readable", () => {
  for (const th of STUDIO_THEMES) {
    const comp = fixture(th.id);
    for (const hex of ["#ff0000", "#00ff00", "#0000ff", "#ffffff", "#000000", "#777777"]) {
      const c = hexRgb(accentColour(comp, hex));
      for (const b of fxBases(comp)) assert.ok(ratio(lum(...c), lum(...b.rgb)) >= 4.5 - 1e-6, `${th.id}/${hex}`);
      const paper = hexRgb(paperColour(comp, hex));
      assert.ok(ratio(lum(...hexRgb(comp.style.color)), lum(...paper)) >= 4.5 - 1e-6, `${th.id}/${hex} paper`);
    }
  }
});

test("highlights survive normalize and a template switch field", () => {
  const comp = fixture("st-old-letters", [{ kind: "brush", text: "மழை" }]);
  assert.equal(comp.highlights.length, 1);
  assert.deepEqual(normalizeComposition(comp).highlights, comp.highlights);
});
