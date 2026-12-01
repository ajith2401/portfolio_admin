// Brand / signature presets. A preset is ONLY the signature block (text, colour, size, placement, opacity); applying one
// never touches the poem, scenes, fonts or background. Presets live in this browser (localStorage), up to MAX_PRESETS.
// Not implemented: a logo image (needs an asset-hosting path this app does not have) and a signature font (the signature
// is always drawn in the verified sans face, signature.js).
import { SIG_SIZE_MIN, SIG_SIZE_MAX, SIG_Y_MIN, SIG_Y_MAX } from "./signature.js";

export const BRAND_KEY = "pms.brand.presets";
export const MAX_PRESETS = 12;
const HEX = /^#[0-9a-fA-F]{6}$/;
const clamp = (v, lo, hi, d) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.min(hi, Math.max(lo, Number(v))) : d);
const text = (v, n) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n) : "");

/** Sanitise any input into a valid preset (or null when it has no usable name). */
export function normalizePreset(p) {
  if (!p || typeof p !== "object") return null;
  const name = text(p.name, 40);
  if (!name) return null;
  return {
    id: /^[a-z0-9][a-z0-9-]{0,39}$/.test(p.id || "") ? p.id : slug(name),
    name,
    authorName: text(p.authorName, 40),
    penName: text(p.penName, 40),
    handle: text(p.handle, 30).replace(/^@?/, (m) => (text(p.handle, 30) ? "@" : m)),
    copyright: text(p.copyright, 40),
    signatureText: text(p.signatureText, 60), // when set it wins over the composed text
    color: HEX.test(p.color || "") ? p.color.toLowerCase() : "#f1e9d8",
    size: Math.round(clamp(p.size, SIG_SIZE_MIN, SIG_SIZE_MAX, 40)),
    align: ["left", "center", "right"].includes(p.align) ? p.align : "center",
    yPct: p.yPct == null || p.yPct === "" ? null : clamp(p.yPct, SIG_Y_MIN, SIG_Y_MAX, null),
    opacity: clamp(p.opacity, 0.6, 1, 0.85),
  };
}
const slug = (s) => (s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "brand");

/** The text drawn on the poem: signatureText, else "pen name (or author) · @handle · © copyright", max 60 chars. */
export function composeSignature(p) {
  if (p.signatureText) return p.signatureText.slice(0, 60);
  const parts = [p.penName || p.authorName, p.handle, p.copyright && (/^[©(]/.test(p.copyright) ? p.copyright : `© ${p.copyright}`)].filter(Boolean);
  return parts.join(" · ").slice(0, 60);
}

/** Returns a new composition with only the branding block changed. */
export function applyBrandPreset(comp, preset) {
  const p = normalizePreset(preset);
  if (!p) return comp;
  const next = JSON.parse(JSON.stringify(comp));
  next.branding = { ...next.branding, show: true, signature: composeSignature(p), color: p.color, size: p.size, align: p.align, yPct: p.yPct, opacity: p.opacity };
  return next;
}

export function loadPresets(storage = globalThis.localStorage) {
  try { const a = JSON.parse(storage?.getItem(BRAND_KEY) || "[]"); return (Array.isArray(a) ? a : []).map(normalizePreset).filter(Boolean).slice(0, MAX_PRESETS); }
  catch { return []; }
}
/** Insert or replace by id; returns the new list (and persists it when storage is given). */
export function savePreset(list, preset, storage = globalThis.localStorage) {
  const p = normalizePreset(preset);
  if (!p) return list;
  const next = [...list.filter((x) => x.id !== p.id), p].slice(-MAX_PRESETS);
  try { storage?.setItem(BRAND_KEY, JSON.stringify(next)); } catch { /* quota / private mode: keep in memory only */ }
  return next;
}
export function deletePreset(list, id, storage = globalThis.localStorage) {
  const next = list.filter((x) => x.id !== id);
  try { storage?.setItem(BRAND_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}
