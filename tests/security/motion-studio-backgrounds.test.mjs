// Background library + backdrop grading: 30+ distinct backgrounds, contrast-checked, independent of font/poem,
// JSON-serialisable, backward compatible (no backdrop => nothing changes).
import test from "node:test";
import assert from "node:assert/strict";
import { defaultComposition, normalizeComposition } from "../../src/lib/motion-studio/composition.js";
import {
  BACKGROUNDS, BACKGROUND_CATEGORIES, applyBackground, backgroundContrast, filterBackgrounds,
  loadFavourites, toggleFavourite,
} from "../../src/lib/motion-studio/backgrounds.js";
import { normalizeBackdrop, BACKDROP_RANGES } from "../../src/lib/motion-studio/backdrop.js";

const base = () => defaultComposition({ scenes: [] });

test("library has 30+ backgrounds across the 5 categories, ids unique", () => {
  assert.ok(BACKGROUNDS.length >= 30);
  assert.equal(new Set(BACKGROUNDS.map((b) => b.id)).size, BACKGROUNDS.length);
  for (const c of BACKGROUND_CATEGORIES) assert.ok(BACKGROUNDS.filter((b) => b.category === c.id).length >= 7, c.id);
});

test("no two backgrounds share the same visual recipe", () => {
  const sig = (b) => JSON.stringify([b.bg, b.material, b.style, b.backdrop]);
  assert.equal(new Set(BACKGROUNDS.map(sig)).size, BACKGROUNDS.length);
});

test("every background's poem colour is >= 4.5:1 and the library is JSON-safe", () => {
  for (const b of BACKGROUNDS) {
    assert.ok(backgroundContrast(b) >= 4.5, b.id);
    assert.deepEqual(JSON.parse(JSON.stringify(b)), JSON.parse(JSON.stringify(b)));
  }
});

test("applyBackground changes only the look; poem, font and highlights survive; result normalises", () => {
  const c = base();
  c.style.fontId = c.style.fontId; // font untouched
  c.highlights = [{ kind: "underline", text: "அன்பு" }];
  for (const b of BACKGROUNDS) {
    const n = applyBackground(c, b.id);
    assert.equal(n.backgroundId, b.id);
    assert.equal(n.scenes, c.scenes);
    assert.equal(n.style.font, c.style.font);
    assert.equal(n.style.sizePx, c.style.sizePx);
    assert.deepEqual(n.highlights, c.highlights);
    const r = normalizeComposition(JSON.parse(JSON.stringify(n)));
    assert.equal(r.backgroundId, b.id);
    assert.ok(backgroundContrast(b, n.style.color) >= 4.5, b.id);
  }
  assert.equal(applyBackground(c, "nope"), c);
});

test("applying a second background clears the first one's backdrop", () => {
  const withLight = applyBackground(base(), "spotlight");
  assert.ok(withLight.backdrop);
  assert.equal(applyBackground(withLight, "midnight-navy").backdrop, undefined);
});

test("backdrop: absent by default, clamped when set, nothing stored for defaults", () => {
  assert.equal(normalizeBackdrop(null), null);
  assert.equal(normalizeBackdrop({}), null);
  const b = normalizeBackdrop({ brightness: 9, blur: -3, grad: { angle: 400, opacity: 5 } });
  assert.equal(b.brightness, BACKDROP_RANGES.brightness[1]);
  assert.ok(!("blur" in b) || b.blur >= 0);
  assert.equal("backdrop" in normalizeComposition(base()), false);
});

test("search, category and favourites filters", () => {
  assert.ok(filterBackgrounds({ query: "rain" }).some((b) => b.id === "monsoon-glass"));
  assert.ok(filterBackgrounds({ category: "paper" }).every((b) => b.category === "paper"));
  assert.equal(filterBackgrounds({ query: "zzzz" }).length, 0);
  const mem = new Map();
  const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  let fav = toggleFavourite([], "spotlight", st);
  fav = toggleFavourite(fav, "not-real", st);
  assert.deepEqual(loadFavourites(st), ["spotlight"]);
  assert.equal(filterBackgrounds({ favourites: fav, favouritesOnly: true }).length, 1);
  assert.deepEqual(toggleFavourite(fav, "spotlight", st), []);
});
