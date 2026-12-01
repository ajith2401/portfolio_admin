// Backdrop: author controls that grade the background WITHOUT touching it. comp.backdrop is an independent layer record
// (the base colour/image, the texture and the material preset stay as they were), stored only when something is set so
// every older project and golden fixture normalizes and renders unchanged.
//
//   texScale 0.5..2   texture tile scale          texBlend normal|multiply|overlay|soft-light   texBlur 0..1 (0..6px)
//   brightness / contrast / saturation / warmth  -1..1       blur 0..1 (0..24px, background fill only)
//   grad { angle 0..360, opacity 0..1, color, color2 }  gradient overlay       light 0..1 soft top light   shadow 0..1
// (vignette, grain, overlay colour and overlay opacity already live in comp.style and are edited by the same panel.)
//
// Readability: every colour pass is drawn through fxPalette(comp).tint, the same contrast model every material and
// texture uses, so text contrast stays >= min(4.5, the template's own) at any slider position. Pure and seeded-free:
// nothing here reads a clock or Math.random, so preview and export draw the same pixels.
import { fxPalette, TINT_OVERLAP } from "./fx/palette.js";
import { hexRgb } from "./contrast.js";

export const TEX_BLENDS = Object.freeze(["normal", "multiply", "overlay", "soft-light"]);
const BLEND_OP = { normal: "source-over", multiply: "multiply", overlay: "overlay", "soft-light": "soft-light" };
export const BACKDROP_RANGES = Object.freeze({
  texScale: [0.5, 2, 1],
  texBlur: [0, 1, 0],
  brightness: [-1, 1, 0],
  contrast: [-1, 1, 0],
  saturation: [-1, 1, 0],
  warmth: [-1, 1, 0],
  blur: [0, 1, 0],
  light: [0, 1, 0],
  shadow: [0, 1, 0],
});
const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) && v !== "" && v !== null && typeof v !== "boolean" ? Math.min(hi, Math.max(lo, Number(v))) : d);
const r2 = (v) => Math.round(v * 100) / 100;
const hex = (v, d) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : d);

/** Whitelist + clamp. Returns null when nothing differs from the defaults (so nothing is stored). */
export function normalizeBackdrop(b) {
  if (!b || typeof b !== "object") return null;
  const o = {};
  for (const [k, [lo, hi, d]] of Object.entries(BACKDROP_RANGES)) {
    const v = r2(num(b[k], lo, hi, d));
    if (v !== d) o[k] = v;
  }
  if (TEX_BLENDS.includes(b.texBlend) && b.texBlend !== "normal") o.texBlend = b.texBlend;
  const g = b.grad;
  if (g && typeof g === "object" && num(g.opacity, 0, 1, 0) > 0)
    o.grad = {
      angle: Math.round(num(g.angle, 0, 360, 180)),
      opacity: r2(num(g.opacity, 0, 1, 0)),
      color: hex(g.color, "#000000"),
      color2: hex(g.color2, hex(g.color, "#000000")),
    };
  return Object.keys(o).length ? o : null;
}

export const backdropOf = (comp) => comp?.backdrop || null;
/** What textures.js reads: scale, canvas blend op and blur px of the texture layer (defaults = unchanged drawing). */
export function textureStyle(comp) {
  const b = comp?.backdrop;
  return {
    scale: b?.texScale ?? 1,
    op: BLEND_OP[b?.texBlend] || "source-over",
    blurPx: b?.texBlur ? Math.round(b.texBlur * 6 * 10) / 10 : 0,
  };
}
export const backgroundBlurPx = (comp) => (comp?.backdrop?.blur ? Math.round(comp.backdrop.blur * 24 * 10) / 10 : 0);

/** The ordered colour passes a backdrop asks for: [{ id, kind, op, rgb|stops, alpha, ... }]. Pure; [] = nothing. */
export function backdropPasses(comp) {
  const b = comp?.backdrop;
  if (!b) return [];
  const out = [];
  const bg = comp.style.bg || {};
  const a = hexRgb(bg.a || "#222222"), c = hexRgb(bg.kind === "solid" ? bg.a || "#222222" : bg.b || bg.a || "#222222");
  if (b.brightness) out.push({ id: "brightness", op: "source-over", rgb: b.brightness > 0 ? [255, 255, 255] : [0, 0, 0], alpha: Math.abs(b.brightness) * 0.5 });
  if (b.contrast > 0) out.push({ id: "contrast+", op: "overlay", stops: [a, c], alpha: b.contrast * 0.6 });
  if (b.contrast < 0) out.push({ id: "contrast-", op: "source-over", rgb: [128, 128, 128], alpha: -b.contrast * 0.45 });
  if (b.saturation > 0) out.push({ id: "saturation+", op: "soft-light", stops: [a, c], alpha: b.saturation * 0.7 });
  if (b.saturation < 0) out.push({ id: "saturation-", op: "saturation", rgb: [128, 128, 128], alpha: -b.saturation * 0.9 });
  if (b.warmth) out.push({ id: "warmth", op: "source-over", rgb: b.warmth > 0 ? [255, 170, 90] : [90, 150, 255], alpha: Math.abs(b.warmth) * 0.3 });
  if (b.grad) out.push({ id: "gradient", op: "source-over", grad: b.grad, alpha: b.grad.opacity });
  if (b.light) out.push({ id: "light", op: "source-over", rgb: [255, 238, 205], alpha: b.light * 0.45, radial: "top" });
  if (b.shadow) out.push({ id: "shadow", op: "source-over", rgb: [0, 0, 0], alpha: b.shadow * 0.55, radial: "bottom" });
  return out;
}

/** Paint the backdrop passes over background + textures (material layer, after textures). Returns the passes drawn. */
export function paintBackdrop(ctx, env) {
  const passes = backdropPasses(env.comp);
  if (!passes.length) return 0;
  const pal = fxPalette(env.comp);
  const share = Math.max(1, passes.length / (TINT_OVERLAP / 2));
  const { W, H } = env;
  for (const p of passes) {
    const mk = (rgb, a) => pal.tint(rgb, a, share);
    ctx.save();
    ctx.globalCompositeOperation = p.op;
    let fill;
    if (p.stops) {
      const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
      g.addColorStop(0, mk(p.stops[0], p.alpha));
      g.addColorStop(1, mk(p.stops[1], p.alpha));
      fill = g;
    } else if (p.grad) {
      const t = (p.grad.angle * Math.PI) / 180, dx = Math.sin(t), dy = -Math.cos(t), r = (Math.abs(dx) * W + Math.abs(dy) * H) / 2;
      const g = ctx.createLinearGradient(W / 2 - dx * r, H / 2 - dy * r, W / 2 + dx * r, H / 2 + dy * r);
      g.addColorStop(0, mk(hexRgb(p.grad.color), p.alpha));
      g.addColorStop(1, mk(hexRgb(p.grad.color2), p.grad.color2 === p.grad.color ? 0 : p.alpha));
      fill = g;
    } else if (p.radial) {
      const cy = p.radial === "top" ? H * 0.12 : H * 0.98;
      const g = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, Math.max(W, H) * 0.7);
      g.addColorStop(0, mk(p.rgb, p.alpha));
      g.addColorStop(1, mk(p.rgb, 0));
      fill = g;
    } else fill = mk(p.rgb, p.alpha);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    env.fxTrace?.push({ fx: `backdrop:${p.id}`, layer: "material", bbox: [0, 0, W, H], alpha: Math.min(1, p.alpha), paint: { rgb: p.rgb || p.stops?.[0] || hexRgb(p.grad.color), a: 1 }, tf: { tx: 0, ty: 0, sx: 1, sy: 1 } });
  }
  return passes.length;
}
