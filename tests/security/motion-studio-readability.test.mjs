import test from "node:test";
import assert from "node:assert/strict";
import { defaultComposition, normalizeComposition } from "../../src/lib/motion-studio/composition.js";
import { analyzeReadability, summarize, blocksExport, SEVERITIES } from "../../src/lib/motion-studio/readability.js";

const mk = (lines, style = {}, extra = {}) => {
  const base = defaultComposition({ scenes: [{ id: "a", kind: "stanza", lines, durationMs: 4000 }], signature: "— கவிஞர்" });
  return normalizeComposition({ ...base, style: { ...base.style, ...style }, ...extra });
};
const ids = (items) => items.map((i) => i.id);

test("items are well-formed, sorted by severity, and never block export", () => {
  const items = analyzeReadability(mk(["மழை பெய்கிறது", "Rain — மௌனம்"]));
  const rank = { error: 0, warning: 1, suggestion: 2 };
  for (const i of items) { assert.ok(SEVERITIES.includes(i.severity)); assert.ok(i.id && i.area && i.message); }
  for (let k = 1; k < items.length; k++) assert.ok(rank[items[k - 1].severity] <= rank[items[k].severity]);
  assert.equal(blocksExport(items), false);
  assert.deepEqual(Object.keys(summarize(items)), ["error", "warning", "suggestion"]);
});

test("a low-contrast poem colour is an error; a legible one is not", () => {
  const bad = mk(["மழை"], { color: "#222222", bg: { kind: "solid", a: "#1f1f1f", b: "#1f1f1f" } });
  assert.ok(ids(analyzeReadability(bad)).includes("contrast-poem-low"));
  const good = mk(["மழை"], { color: "#f5f5f5", bg: { kind: "solid", a: "#101010", b: "#101010" } });
  assert.ok(!ids(analyzeReadability(good)).some((i) => i.startsWith("contrast-poem")));
});

test("Tamil: stray vowel sign and tracking are flagged; mixed script is a suggestion", () => {
  const items = analyzeReadability(mk(["மழை ாபெய்", "Rain மழை"]));
  const broken = items.find((i) => i.id === "tamil-broken-sign");
  assert.equal(broken?.severity, "error");
  assert.equal(items.find((i) => i.id === "mixed-script")?.severity, "suggestion");
  assert.ok(!ids(analyzeReadability(mk(["மழை பெய்கிறது"]))).includes("tamil-broken-sign"));
});

test("typography: very long lines and dense scenes are reported with a fix", () => {
  const long = "அன்பே சிவம் ".repeat(12);
  const items = analyzeReadability(mk([long, "ok"]));
  const w = items.find((i) => i.id === "line-wraps");
  assert.ok(w && w.fix);
  const dense = analyzeReadability(mk(Array.from({ length: 10 }, (_, i) => `வரி ${i}`)));
  assert.ok(ids(dense).includes("density"));
});

test("deterministic and pure: same input, same output, input not mutated", () => {
  const c = mk(["மழை பெய்கிறது"]);
  const before = JSON.stringify(c);
  assert.equal(JSON.stringify(analyzeReadability(c)), JSON.stringify(analyzeReadability(c)));
  assert.equal(JSON.stringify(c), before);
});
