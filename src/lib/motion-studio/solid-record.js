// Normaliser for the persisted Solid Colour Studio record (kept dependency-free so composition.js can import it without a cycle).
const HEX = /^#[0-9a-fA-F]{6}$/;
const hx = (v) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : null);
const n = (v, lo, hi) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : 0);
/** { id, hex, accent?, secondary?, highlight?, highlightText?, fx? } or null. Unknown keys are dropped; bad colours drop the whole record. */
export function normalizeSolid(s) {
  if (!s || typeof s !== "object") return null;
  const hex = hx(s.hex);
  if (!hex) return null;
  const out = { id: typeof s.id === "string" && /^[a-z0-9-]{1,40}$/.test(s.id) ? s.id : "custom", hex };
  for (const k of ["accent", "secondary", "highlight", "highlightText"]) if (hx(s[k])) out[k] = hx(s[k]);
  if (s.fx && s.fx.on === true)
    out.fx = { on: true, grain: n(s.fx.grain, 0, 0.4), vignette: n(s.fx.vignette, 0, 0.6), tint: n(s.fx.tint, 0, 0.5), spotlight: n(s.fx.spotlight, 0, 1), border: s.fx.border === true };
  return out;
}
