import test from "node:test";
import assert from "node:assert/strict";
import { defaultComposition, normalizeComposition } from "../../src/lib/motion-studio/composition.js";
import { normalizePreset, composeSignature, applyBrandPreset, loadPresets, savePreset, deletePreset, MAX_PRESETS } from "../../src/lib/motion-studio/brand.js";

const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const base = () => normalizeComposition(defaultComposition({ scenes: [{ id: "a", kind: "stanza", lines: ["மழை"], durationMs: 3000 }] }));

test("preset sanitising and signature composition", () => {
  assert.equal(normalizePreset({ name: " " }), null);
  const p = normalizePreset({ name: "Main", penName: "அருணா", handle: "arunaa", copyright: "2026", color: "nope", size: 999, opacity: 0.1 });
  assert.equal(p.handle, "@arunaa");
  assert.equal(p.color, "#f1e9d8");
  assert.equal(p.size, 64);
  assert.equal(p.opacity, 0.6);
  assert.equal(composeSignature(p), "அருணா · @arunaa · © 2026");
  assert.equal(composeSignature({ ...p, signatureText: "— அருணா" }), "— அருணா");
});

test("applying a preset changes only branding; poem and design untouched; result normalises", () => {
  const c = base();
  const out = applyBrandPreset(c, { name: "A", penName: "Pen", opacity: 0.7, align: "left", yPct: 0.5 });
  assert.equal(out.branding.signature, "Pen");
  assert.equal(out.branding.opacity, 0.7);
  assert.deepEqual({ ...out, branding: 0 }, { ...JSON.parse(JSON.stringify(c)), branding: 0 });
  assert.equal(normalizeComposition(out).branding.opacity, 0.7);
  assert.equal(normalizeComposition(out).branding.align, "left");
});

test("opacity is optional: absent stays absent (old projects unchanged), clamped when present", () => {
  assert.ok(!("opacity" in base().branding));
  const c = base(); c.branding.opacity = 0.1;
  assert.equal(normalizeComposition(c).branding.opacity, 0.6);
});

test("presets persist, replace by id, cap at MAX_PRESETS, tolerate corrupt storage", () => {
  const s = store();
  let list = loadPresets(s);
  for (let i = 0; i < MAX_PRESETS + 3; i++) list = savePreset(list, { name: `P${i}`, id: `p${i}` }, s);
  assert.equal(list.length, MAX_PRESETS);
  assert.equal(loadPresets(s).length, MAX_PRESETS);
  list = savePreset(list, { name: "Renamed", id: "p5" }, s);
  assert.equal(list.filter((x) => x.id === "p5").length, 1);
  assert.equal(deletePreset(list, "p5", s).some((x) => x.id === "p5"), false);
  s.setItem("pms.brand.presets", "{bad");
  assert.deepEqual(loadPresets(s), []);
});
