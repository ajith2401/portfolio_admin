import test from "node:test";
import assert from "node:assert/strict";
import { applyDirection, directPoem, analyzePoem, MOOD_BACKGROUNDS, DIRECTOR_DISCLAIMER } from "../../src/lib/motion-studio/art-director.js";
import { defaultComposition, normalizeComposition } from "../../src/lib/motion-studio/composition.js";
import { backgroundById } from "../../src/lib/motion-studio/backgrounds.js";
import { typePresetById } from "../../src/lib/motion-studio/type-presets.js";
import { HIGHLIGHT_KIND_IDS } from "../../src/lib/motion-studio/highlights.js";

const LOVE = "காதல் என்னை அழைக்கிறது\nஅன்பே, உன் நினைவு என் இதயம்";
const LONG = Array.from({ length: 45 }, (_, i) => `வாழ்க்கை ஒரு காலம் ${i} உண்மை`).join("\n");

test("every mood maps only to backgrounds that exist in the library", () => {
  for (const [mood, ids] of Object.entries(MOOD_BACKGROUNDS)) for (const id of ids) assert.ok(backgroundById(id), `${mood} -> ${id}`);
});

test("analysis: character, length, line count and intensity are derived from the text", () => {
  const a = analyzePoem(LOVE);
  assert.equal(a.character, "romantic");
  assert.equal(a.length, "short");
  assert.equal(a.lineCount, 2);
  assert.ok(a.intensity >= 0 && a.intensity <= 1);
  assert.equal(analyzePoem(LONG).length, "long");
  assert.equal(analyzePoem("").character, "literary");
});

test("three distinct directions with reasons, valid ids, and no repeated background", () => {
  for (const text of [LOVE, LONG, "", "plain english words"]) {
    const d = directPoem(text, { format: "reel" });
    assert.equal(d.length, 3);
    assert.equal(new Set(d.map((x) => x.background)).size, 3);
    assert.equal(new Set(d.map((x) => x.theme.id)).size, 3);
    for (const x of d) {
      assert.ok(backgroundById(x.background));
      assert.ok(typePresetById(x.typePreset));
      assert.ok(HIGHLIGHT_KIND_IDS.includes(x.highlight.kind));
      assert.ok(x.notes.length >= 2 && x.reason);
    }
  }
});

test("a long poem never gets a decorative face, and is deterministic", () => {
  const d = directPoem(LONG);
  for (const x of d) assert.ok(!["kavivanar", "baloo-thambi-2", "arima", "pavanam"].includes(typePresetById(x.typePreset).font));
  assert.equal(JSON.stringify(directPoem(LONG)), JSON.stringify(d));
  assert.match(DIRECTOR_DISCLAIMER, /not an AI/);
});

test("applyDirection sets font + background only, keeps the poem and highlights, and normalises", () => {
  const c = normalizeComposition({ ...defaultComposition({ scenes: [{ id: "a", kind: "stanza", lines: ["மழை"], durationMs: 3000 }] }), highlights: [{ kind: "accent", text: "மழை" }] });
  const d = directPoem(LOVE)[0];
  const out = normalizeComposition(applyDirection(c, d));
  const preset = typePresetById(d.typePreset);
  assert.equal(out.style.font, preset.font);
  assert.equal(out.backgroundId, d.background);
  assert.deepEqual(out.scenes, c.scenes);
  assert.equal(out.highlights.length, 1);
});
