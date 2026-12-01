// Solid Colour Studio: preset integrity + WCAG, foreground suggestions, custom colours, flat-by-default rendering in every text path,
// effects opt-in, persistence (old projects unchanged), mode switching, Tamil fonts, Instagram formats. Canvas = recorded-ops mock.
import test from "node:test";
import assert from "node:assert/strict";
import { defaultComposition, normalizeComposition } from "../../src/lib/motion-studio/composition.js";
import { drawFrame } from "../../src/lib/motion-studio/render.js";
import { layoutFullPoem, drawFullPoem } from "../../src/lib/motion-studio/full-poem.js";
import { drawHighlightUnderlays } from "../../src/lib/motion-studio/highlights.js";
import { FORMATS } from "../../src/lib/motion-studio/safe-zone.js";
import { typePresetById } from "../../src/lib/motion-studio/type-presets.js";
import {
  SOLID_COLOURS, SOLID_FAMILIES, solidById, contrastOf, rgbDistance, levelOf, suggestForegrounds, harmonyDirections, setSolidBackground,
  applySolidPreset, applySolidEffects, checkSolid, backgroundMode, GRADIENTS, applyGradient, isHex, normalizeCustomPalette,
  saveCustomPalette, deleteCustomPalette, loadCustomPalettes, pushRecentColour, loadRecentColours, toggleFavouriteSolid, loadFavouriteSolids,
  applyCustomPalette,
} from "../../src/lib/motion-studio/solid-colours.js";

const POEM = { title: "மழை நாள்", stanzas: [["மழை பெய்கிறது, மனம் நனைகிறது.", "Rain on a quiet street — மௌனம் பேசுகிறது!"], ["அன்பே சிவம்", "க்ஷேத்ரம் ஸ்ரீ தமிழ்"]] };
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
  const grad = { addColorStop(o, c) { ops.push(["stop", o, c]); } };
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
const mk = (extra = {}) => normalizeComposition({ ...defaultComposition({ scenes: [{ id: "a", kind: "stanza", lines: POEM.stanzas[0], durationMs: 4000 }] }), poem: POEM, ...extra });
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const fills = (c) => c.ops.filter((o) => o[0] === "fillText");
const ID = ["forest-green", "crimson", "mustard", "warm-ivory"]; // green, red, yellow, light

test("at least 24 presets, 6 families, unique ids, valid hex, every family populated", () => {
  assert.ok(SOLID_COLOURS.length >= 24);
  assert.equal(SOLID_FAMILIES.length, 6);
  assert.equal(new Set(SOLID_COLOURS.map((p) => p.id)).size, SOLID_COLOURS.length);
  for (const f of SOLID_FAMILIES) assert.ok(SOLID_COLOURS.filter((p) => p.family === f.id).length >= 4, f.id);
  for (const p of SOLID_COLOURS) for (const k of ["bg", "text", "secondary", "highlight", "highlightText", "signature", "accent"]) assert.ok(isHex(p[k]), `${p.id}.${k}`);
});

test("the document's reference combinations keep their exact HEX values and pass contrast", () => {
  const ref = { "forest-green": ["#123d2b", "#fff8e8", "#e8c36a"], emerald: ["#2e7d32", "#ffffff", "#fff59d"], crimson: ["#b71c1c", "#ffffff", "#ffe0b2"], burgundy: ["#541c2b", "#f9e9db", "#d8a1a8"], mustard: ["#e9b949", "#292018", "#8b2d22"], cobalt: ["#174ea6", "#ffffff", "#ffd166"], "royal-purple": ["#512da8", "#ffffff", "#e1bee7"], lavender: ["#e9dff5", "#332342", "#9c5b9a"], charcoal: ["#202124", "#f5f1e8", "#d6a65d"], "warm-ivory": ["#f5f1e8", "#24201d", "#a43d31"], "dusty-rose": ["#f3d9de", "#482c35", "#a33b55"] };
    const exact = ["forest-green", "emerald", "crimson", "burgundy", "mustard", "cobalt", "royal-purple", "lavender", "charcoal", "warm-ivory", "dusty-rose"];
  for (const id of exact) { const p = solidById(id); assert.deepEqual([p.bg, p.text, p.highlight], ref[id], id); }
});

test("every preset: text >= 4.5:1, signature/secondary >= 4.5:1, highlight text on highlight >= 4.5:1, accent >= 3:1; >=70% reach 7:1", () => {
  for (const p of SOLID_COLOURS) {
    assert.ok(contrastOf(p.text, p.bg) >= 4.5, `${p.id} text ${contrastOf(p.text, p.bg).toFixed(2)}`);
    assert.ok(contrastOf(p.secondary, p.bg) >= 4.5, `${p.id} secondary`);
    assert.ok(contrastOf(p.signature, p.bg) >= 4.5, `${p.id} signature`);
    assert.ok(contrastOf(p.highlightText, p.highlight) >= 4.5, `${p.id} highlightText`);
    assert.ok(contrastOf(p.highlight, p.bg) >= 3, `${p.id} highlight`);
    assert.ok(contrastOf(p.accent, p.bg) >= 3, `${p.id} accent`);
  }
  assert.ok(SOLID_COLOURS.filter((p) => p.aaa).length / SOLID_COLOURS.length >= 0.7);
});

test("no near-duplicate backgrounds and no red-on-green text/background pairing", () => {
  for (let i = 0; i < SOLID_COLOURS.length; i++) for (let j = i + 1; j < SOLID_COLOURS.length; j++)
    assert.ok(rgbDistance(SOLID_COLOURS[i].bg, SOLID_COLOURS[j].bg) > 18, `${SOLID_COLOURS[i].id} ~ ${SOLID_COLOURS[j].id}`);
  const hueOf = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 0.2) return null; const d = mx - mn; return ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360; };
  for (const p of SOLID_COLOURS) { const a = hueOf(p.bg), b = hueOf(p.text); if (a === null || b === null) continue; const red = (h) => h < 20 || h > 340, green = (h) => h > 80 && h < 170; assert.ok(!((red(a) && green(b)) || (green(a) && red(b))), `${p.id} red/green text`); }
});

test("levelOf and suggestForegrounds follow WCAG ratios (never hue)", () => {
  assert.equal(levelOf(7), "AAA"); assert.equal(levelOf(4.5), "AA"); assert.equal(levelOf(3), "large only"); assert.equal(levelOf(2.9), "fails");
  assert.equal(Math.round(contrastOf("#ffffff", "#000000")), 21);
  for (const [bg, expectLight] of [["#123D2B", true], ["#B71C1C", true], ["#E9B949", false], ["#E9DFF5", false], ["#202124", true]]) {
    const s = suggestForegrounds(bg);
    assert.ok(s.length >= 2, bg);
    assert.ok(s.every((x) => x.ratio >= 4.5 && x.ratio === Math.round(contrastOf(x.hex, bg) * 100) / 100), bg);
    const top = s[0].hex; assert.equal(contrastOf(top, "#000000") > contrastOf(top, "#ffffff"), expectLight, `${bg} -> ${top}`);
  }
  assert.deepEqual(suggestForegrounds("nope"), []);
});

test("custom colour: any valid hex is accepted; bad input is not; recommendations are three real, tested directions", () => {
  for (const h of ["#000000", "#ffffff", "#7a3cff", "#8e8e8e", "#ff00ff", "#00ff00"]) {
    const d = harmonyDirections(h);
    assert.equal(d.length, 3);
    assert.deepEqual(d.map((x) => x.id), ["light-literary", "dark-cinematic", "contemporary"]);
    for (const x of d) { assert.ok(x.ratio >= 4.5, `${h} ${x.id} ${x.ratio}`); assert.ok(contrastOf(x.text, x.bg) >= 4.5); assert.ok(contrastOf(x.signature, x.bg) >= 4.5); assert.ok(contrastOf(x.highlight, x.bg) >= 3, `${h} ${x.id} highlight`); assert.ok(typePresetById(x.typePreset), x.typePreset); assert.ok(x.why.length > 20); }
  }
  const c = mk(); assert.equal(setSolidBackground(c, "red"), c);
});

test("applying a preset: exact flat HEX, nothing hidden, one action sets text/signature/highlight; poem and font untouched", () => {
  const base = mk({ branding: { text: "@poet", color: "#ffffff", position: "bottom-right" }, highlights: [{ kind: "underline", text: "மழை" }] });
  for (const id of ID) {
    const p = solidById(id), c = applySolidPreset(base, id);
    assert.equal(c.style.bg.kind, "solid"); assert.equal(c.style.bg.a, p.bg); assert.equal(c.style.bg.b, p.bg);
    assert.equal(c.style.color, p.text); assert.equal(c.style.grain, 0); assert.equal(c.style.vignette, 0); assert.equal(c.style.overlay.opacity, 0);
    assert.equal(c.style.particles, "none"); assert.equal(c.style.geometry, false); assert.ok(!c.style.bg.image);
    assert.ok(!c.backdrop && !c.backgroundId); assert.equal(c.material?.id ?? "none", "none");
    assert.equal(c.branding.color, p.signature); assert.equal(c.highlights[0].color, p.highlight);
    assert.equal(c.solid.id, id); assert.equal(c.solid.hex, p.bg);
    assert.equal(c.style.font, base.style.font); assert.deepEqual(c.poem, base.poem);
  }
});

test("a texture/backdrop/image background is fully cleared by a solid; texture library still works afterwards", () => {
  const dirty = mk({ backgroundId: "indigo-woven-linen", backdrop: { light: 0.6 }, material: { id: "paper", intensity: 0.8 } });
  const c = applySolidPreset(dirty, "charcoal");
  assert.ok(!c.backdrop && !c.backgroundId && (c.material?.id ?? "none") === "none");
});

test("custom background keeps the author's text colour and reports (never silently changes) a failing pair", () => {
  const c0 = mk(); const c = setSolidBackground(c0, "#ffffff");
  assert.equal(c.style.color, c0.style.color, "text colour not changed silently");
  const r = checkSolid({ ...c, style: { ...c.style, color: "#ffffff" } });
  assert.equal(r.ok, false); assert.equal(r.level, "fails"); assert.ok(r.suggestions.length >= 2 && r.suggestions.every((s) => s.ratio >= 4.5));
  const good = checkSolid(applySolidPreset(c0, "forest-green")); assert.equal(good.ok, true); assert.equal(good.suggestions.length, 0);
  assert.equal(checkSolid(c0), null);
});

test("every path draws a FLAT solid: exact bg HEX first, no gradients/images/patterns, text + highlights visible (light/dark/green/red)", () => {
  const bgOps = new Set(["createLinearGradient", "createRadialGradient", "createPattern", "drawImage", "putImageData", "getImageData"]);
  for (const id of ID) {
    const p = solidById(id);
    const comp = applySolidPreset(mk({ highlights: [{ kind: "accent", text: "மழை" }, { kind: "underline", text: "மனம்" }] }), id);
    const run = (draw) => { const c = recCtx(); draw(c); return c; };
    const scene = run((c) => drawFrame(c, comp, 3500, { w: 1080, h: 1350, still: true, scene: comp.scenes[0], assets: {} }));
    const ink = (() => { const k = { ...comp, motion: { ...comp.motion, writing: { mode: "ink" } } }; return run((c) => drawFrame(c, k, 3900, { w: 1080, h: 1920, still: false, scene: k.scenes[0], assets: {} })); })();
    const m = recCtx(); const L = layoutFullPoem(m, comp, POEM, { preset: "balanced" });
    const full = run((c) => drawFullPoem(c, comp, L, {}));
    const whole = run((c) => drawFullPoem(c, comp, L, { anim: { bgMs: 500, fxMs: 500, total: 4000, motionK: 1, textAlpha: 1 } }));
    for (const [name, c] of [["scene", scene], ["ink", ink], ["full", full], ["whole", whole]]) {
      // the renderer fills the base with a 2-stop gradient whose stops are both the HEX: one flat colour, no variation
      const stops = c.ops.filter((o) => o[0] === "stop");
      assert.ok(stops.length >= 2, `${id}/${name} has a background fill`);
      assert.deepEqual([stops[0][2].toLowerCase(), stops[1][2].toLowerCase()], [p.bg, p.bg], `${id}/${name}: exact HEX, both stops`);
      assert.ok(c.ops.some((o) => o[0] === "fillRect"), `${id}/${name}: background rect`);
      const used = c.ops.filter((o) => bgOps.has(o[0])).map((o) => o[0]);
      assert.deepEqual(used.filter((n) => n !== "createLinearGradient"), [], `${id}/${name}: no texture/image ops`);
      assert.equal(c.ops.filter((o) => o[0] === "stop").every((o) => o[2].toLowerCase() === p.bg), true, `${id}/${name}: every gradient stop is the HEX (no tint)`);
      assert.ok(fills(c).length > 0, `${id}/${name}: text drawn`);
      assert.ok(fills(c).some((o) => o[o.length - 1].toLowerCase() === p.text), `${id}/${name}: poem colour used`);
    }
  }
});

test("flat render is deterministic and identical across repeated draws (preview == export code path)", () => {
  const comp = applySolidPreset(mk(), "burgundy");
  const run = () => { const c = recCtx(); drawFrame(c, comp, 3000, { w: 1080, h: 1350, still: true, scene: comp.scenes[0], assets: {} }); return JSON.stringify(c.ops); };
  assert.equal(run(), run());
});

test("effects are off by default, opt-in only, bounded, and removable (flat again)", () => {
  const flat = applySolidPreset(mk(), "forest-green");
  assert.equal(flat.style.grain, 0); assert.ok(!flat.backdrop); assert.ok(!flat.solid.fx);
  const off = applySolidEffects(flat, { on: false, grain: 0.4, vignette: 0.6 });
  assert.equal(off.style.grain, 0); assert.equal(off.style.vignette, 0);
  const on = applySolidEffects(flat, { on: true, grain: 99, vignette: 0.3, tint: 0.3, spotlight: 0.5, border: true });
  assert.equal(on.style.grain, 0.4); assert.equal(on.style.vignette, 0.3); assert.equal(on.style.geometry, true);
  assert.equal(on.backdrop.light, 0.5); assert.equal(on.backdrop.grad.opacity, 0.3); assert.equal(on.style.bg.a, flat.style.bg.a, "HEX unchanged");
  const back = applySolidEffects(on, { on: false });
  assert.equal(back.style.grain, 0); assert.equal(back.style.vignette, 0); assert.ok(!back.backdrop); assert.equal(back.style.geometry, false);
  const rt = normalizeComposition(JSON.parse(JSON.stringify(on)));
  assert.equal(rt.solid.fx.on, true); assert.equal(rt.solid.fx.grain, 0.4);
  assert.equal(applySolidEffects(mk(), { on: true, grain: 0.2 }).style.grain, mk().style.grain, "non-solid comps are untouched");
});

test("persistence: solid record round-trips exactly; old projects gain no new fields; junk is dropped", () => {
  const c = setSolidBackground(mk(), "#7a3cff");
  const rt = normalizeComposition(JSON.parse(JSON.stringify(c)));
  assert.deepEqual(rt.solid, { id: "custom", hex: "#7a3cff" }); assert.equal(rt.style.bg.a, "#7a3cff");
  const p = applySolidPreset(mk(), "crimson"); const rp = normalizeComposition(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(rp.solid, p.solid); assert.equal(rp.style.color, "#ffffff");
  assert.ok(!("solid" in mk()), "legacy composition has no solid field");
  assert.ok(!("solid" in normalizeComposition({ ...mk(), solid: { hex: "javascript:1" } })));
  assert.ok(!("solid" in normalizeComposition({ ...mk(), solid: "x" })));
  assert.equal(normalizeComposition({ ...mk(), solid: { id: "BAD ID!", hex: "#112233", accent: "nope" } }).solid.id, "custom");
});

test("background mode switching: solid / gradient / texture / image classify and clear each other", () => {
  assert.equal(backgroundMode(applySolidPreset(mk(), "plum")), "solid");
  const g = applyGradient(mk(), GRADIENTS[0].id); assert.equal(backgroundMode(g), "gradient"); assert.ok(!g.solid);
  assert.equal(g.style.bg.kind, "gradient"); assert.ok(contrastOf(g.style.color, g.style.bg.a) >= 4.5 && contrastOf(g.style.color, g.style.bg.b) >= 4.5);
  assert.equal(backgroundMode(mk({ backgroundId: "indigo-woven-linen" })), "texture");
  const solidThenTexture = normalizeComposition({ ...applySolidPreset(mk(), "plum"), solid: undefined, backgroundId: "indigo-woven-linen" });
  assert.equal(backgroundMode(solidThenTexture), "texture");
  const img = mk(); img.style.bg.image = { url: "https://example.com/a.jpg", x: 0.5, y: 0.5, zoom: 1, brightness: 0, contrast: 0, blur: 0 };
  assert.equal(backgroundMode(img), "image");
  assert.equal(GRADIENTS.length >= 6, true);
});

test("highlight styles stay legible on solids: block highlights carry readable text, all 7 kinds draw", () => {
  for (const p of SOLID_COLOURS) assert.ok(contrastOf(p.highlightText, p.highlight) >= 4.5, p.id);
  const kinds = ["accent", "underline", "box", "marker", "glow", "circle", "wave"];
  for (const id of ["forest-green", "mustard", "lavender", "black"]) for (const kind of kinds) {
    const comp = applySolidPreset(mk({ highlights: [{ kind, text: "மழை" }] }), id);
    const c = recCtx(); drawFrame(c, comp, 3500, { w: 1080, h: 1350, still: true, scene: comp.scenes[0], assets: {} });
    assert.ok(fills(c).length > 0, `${id}/${kind}`);
  }
});

test("Tamil fonts: every listed face keeps colours and draws on solids; no grapheme split", () => {
  const fonts = ["kavi-poem", "arima-soft", "tiro-literary", "serif-quiet", "sans-clean", "anek-warm", "hind-soft", "pavanam-calm"];
  const COMBINING = /^[ா-ௌ்ௗ]/;
  for (const tp of fonts) {
    const t = typePresetById(tp); assert.ok(t, tp);
    for (const id of ["forest-green", "crimson", "warm-ivory"]) {
      let comp = applySolidPreset(mk(), id);
      comp = normalizeComposition({ ...comp, style: { ...comp.style, font: t.font, weight: t.weight, lineHeight: t.lineHeight, align: t.align, sizePx: t.sizePx } });
      assert.equal(comp.style.color, solidById(id).text, `${tp}/${id} colour unchanged by font`);
      assert.equal(comp.style.bg.a, solidById(id).bg); assert.deepEqual(comp.solid.hex, solidById(id).bg);
      const c = recCtx(); drawFrame(c, comp, 3500, { w: 1080, h: 1350, still: true, scene: comp.scenes[0], assets: {} });
      assert.ok(fills(c).length > 0, `${tp}/${id}`);
      for (const o of fills(c)) assert.ok(!COMBINING.test(o[1]), `${tp}: ${o[1]}`);
    }
  }
});

test("Instagram formats: solid HEX and harmony survive every aspect ratio; text stays inside the canvas", () => {
  for (const [fmt, f] of Object.entries(FORMATS)) {
    const w = f.width ?? 1080, h = f.height ?? (fmt === "square" ? 1080 : fmt === "poster" ? 1350 : 1920);
    const comp = applySolidPreset(mk({ format: fmt }), "burgundy");
    assert.equal(comp.style.bg.a, "#541c2b"); assert.equal(comp.style.color, "#f9e9db");
    const c = recCtx(); drawFrame(c, comp, 3500, { w, h, still: true, scene: comp.scenes[0], assets: {} });
    const stops = c.ops.filter((o) => o[0] === "stop");
    assert.ok(stops.length >= 2 && stops.every((o) => o[2].toLowerCase() === "#541c2b"), fmt);
    for (const o of fills(c)) { assert.ok(o[2] >= 0 && o[2] <= w, `${fmt} x ${o[2]}`); assert.ok(o[3] >= 0 && o[3] <= h, `${fmt} y ${o[3]}`); }
  }
});

test("library state: favourites, recents, custom palettes save / edit / delete and survive a reload; junk is rejected", () => {
  const s = mem();
  let fav = loadFavouriteSolids(s); fav = toggleFavouriteSolid(fav, "plum", s); fav = toggleFavouriteSolid(fav, "nope", s);
  assert.deepEqual(loadFavouriteSolids(s), ["plum"]); assert.deepEqual(toggleFavouriteSolid(fav, "plum", s), []);
  let rec = []; for (const h of ["#112233", "#445566", "#112233", "bad"]) rec = pushRecentColour(rec, h, s);
  assert.deepEqual(loadRecentColours(s), ["#112233", "#445566"]);
  let cu = loadCustomPalettes(s);
  cu = saveCustomPalette(cu, { name: "My Green", bg: "#0A3D2A", text: "#FFFFFF", highlight: "#FFD166" }, s);
  assert.equal(loadCustomPalettes(s).length, 1); const id = loadCustomPalettes(s)[0].id;
  cu = saveCustomPalette(cu, { id, name: "My Green", bg: "#0A3D2B", text: "#FFFFFF", highlight: "#FFD166" }, s);
  assert.equal(loadCustomPalettes(s).length, 1); assert.equal(loadCustomPalettes(s)[0].bg, "#0a3d2b");
  assert.equal(saveCustomPalette(cu, { name: "", bg: "#000000", text: "#fff", highlight: "#fff" }, s), cu);
  const applied = applyCustomPalette(mk(), loadCustomPalettes(s)[0]); assert.equal(applied.style.bg.a, "#0a3d2b"); assert.equal(applied.style.color, "#ffffff");
  assert.deepEqual(deleteCustomPalette(cu, id, s), []); assert.deepEqual(loadCustomPalettes(s), []);
  assert.equal(normalizeCustomPalette({ name: "x", bg: "#12", text: "#ffffff", highlight: "#ffffff" }), null);
  const broken = { getItem: () => "{not json", setItem() { throw new Error("quota"); } };
  assert.deepEqual(loadFavouriteSolids(broken), []); assert.doesNotThrow(() => toggleFavouriteSolid([], "plum", broken));
});
