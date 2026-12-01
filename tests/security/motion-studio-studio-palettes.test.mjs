import test from "node:test";
import assert from "node:assert/strict";
import {
  STUDIO_PALETTES,
  MOOD_PALETTE,
  paletteForMood,
  studioPaletteById,
  legibleOn,
} from "../../src/lib/motion-studio/studio-palettes.js";
import { paletteContrast } from "../../src/lib/motion-studio/palettes.js";

test("twelve studio palettes, unique ids, all legible (>=4.5:1)", () => {
  assert.equal(STUDIO_PALETTES.length, 12);
  assert.equal(new Set(STUDIO_PALETTES.map((p) => p.id)).size, 12);
  for (const p of STUDIO_PALETTES) {
    const c = paletteContrast(p);
    assert.ok(c.text >= 4.5 && c.accent >= 4.5 && c.signature >= 4.5, p.id);
    assert.equal(p.overlay.opacity, 0);
  }
});

test("document colours are kept exactly; accent only moves when it must", () => {
  const bl = studioPaletteById("blue-loom");
  assert.equal(bl.bg.a, "#09243b");
  assert.equal(bl.highlight, "#d7a65b");
  assert.equal(bl.accent, "#d7a65b"); // already passes
  const pl = studioPaletteById("palm-leaf");
  assert.equal(pl.highlight, "#9a4a32"); // decorative colour untouched
  assert.notEqual(pl.accent, pl.highlight); // text accent nudged to pass
});

test("every mood maps to a real palette", () => {
  for (const [mood, id] of Object.entries(MOOD_PALETTE)) {
    assert.equal(paletteForMood(mood).id, id);
  }
  assert.equal(paletteForMood("nope"), null);
});

test("legibleOn is deterministic and returns passing input unchanged", () => {
  assert.equal(legibleOn("#ffffff", "#000000", "#ffffff"), "#ffffff");
  assert.equal(legibleOn("#9a4a32", "#e9d7aa", "#30261c"), legibleOn("#9a4a32", "#e9d7aa", "#30261c"));
});
