import test from "node:test";
import assert from "node:assert/strict";
import { normalizeExperiment, rates, leader, loadExperiments, saveExperiment, deleteExperiment, toCsv, DATA_LABEL, MAX_EXPERIMENTS } from "../../src/lib/motion-studio/experiments.js";

const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const exp = (over = {}) => normalizeExperiment({ name: "Rain poem", format: "reel", published: "2026-11-02", variants: [
  { id: "A", background: "monsoon-glass", reach: 1000, shares: 20, saves: 50 },
  { id: "B", background: "midnight-navy", reach: 800, shares: 8, saves: 60 },
  { id: "C" }], ...over });

test("normalisation: bad numbers become null, bad dates empty, always A/B/C", () => {
  const e = normalizeExperiment({ name: "x", published: "tomorrow", variants: [{ id: "A", reach: -5, likes: "abc", saves: "12" }] });
  assert.deepEqual(e.variants.map((v) => v.id), ["A", "B", "C"]);
  assert.equal(e.published, "");
  assert.equal(e.variants[0].reach, null);
  assert.equal(e.variants[0].likes, null);
  assert.equal(e.variants[0].saves, 12);
  assert.equal(normalizeExperiment({ name: " " }), null);
});

test("rates and leader (saves/reach, then shares/reach); null without data", () => {
  const e = exp();
  assert.equal(rates(e.variants[0]).sharesPerReach, 0.02);
  assert.equal(rates(e.variants[2]).savesPerReach, null);
  assert.equal(leader(e), "B"); // 60/800 = 0.075 > 50/1000 = 0.05
  assert.equal(leader(exp({ variants: [{ id: "A", reach: 10, saves: 1 }] })), null);
});

test("history persists, caps, survives corrupt storage", () => {
  const s = store();
  let list = [];
  for (let i = 0; i < MAX_EXPERIMENTS + 2; i++) list = saveExperiment(list, { name: `e${i}`, id: `e${i}` }, s);
  assert.equal(list.length, MAX_EXPERIMENTS);
  assert.equal(loadExperiments(s).length, MAX_EXPERIMENTS);
  assert.equal(deleteExperiment(list, "e50", s).some((x) => x.id === "e50"), false);
  s.setItem("pms.experiments", "nope");
  assert.deepEqual(loadExperiments(s), []);
});

test("CSV is labelled as manual data, quoted, and neutralises formula injection", () => {
  const e = exp({ name: '=HYPERLINK("x"),"q"' });
  const csv = toCsv([e]);
  assert.ok(csv.startsWith(`# ${DATA_LABEL}`));
  assert.ok(csv.includes(`"'=HYPERLINK(""x""),""q"""`));
  assert.equal(csv.trim().split("\r\n").length, 1 + 1 + 3);
});
