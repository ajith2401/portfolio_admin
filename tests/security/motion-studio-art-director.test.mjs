import test from "node:test";
import assert from "node:assert/strict";
import { scoreMoods, suggestThemes, MOOD_WORDS } from "../../src/lib/motion-studio/art-director.js";
import { MOOD_PALETTE } from "../../src/lib/motion-studio/studio-palettes.js";

test("every mood word table entry has a palette", () => {
  for (const m of Object.keys(MOOD_WORDS)) assert.ok(MOOD_PALETTE[m], m);
});
test("mood scoring finds the obvious mood and is deterministic", () => {
  const poem = "கனவு காண்கிறேன்\nநிலா வானில் கனவு";
  const a = scoreMoods(poem);
  assert.equal(a[0].mood, "கனவு");
  assert.deepEqual(a, scoreMoods(poem));
});
test("three distinct suggestions; the first uses the strongest mood's palette", () => {
  const s = suggestThemes("காதல் காதல் அன்பு மழை");
  assert.equal(s.length, 3);
  assert.equal(new Set(s.map((x) => x.theme.id)).size, 3);
  assert.equal(s[0].theme.palette, MOOD_PALETTE["காதல்"]);
});
test("a poem with no mood words still gets three suggestions", () => {
  const s = suggestThemes("abc");
  assert.equal(s.length, 3);
});
