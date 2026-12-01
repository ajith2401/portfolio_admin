// Local A/B/C experiment log for Instagram posts. EVERY number here is typed in by the author after reading it in Instagram
// Insights; nothing is fetched. There is no Meta integration (it needs an approved Meta app, an Instagram professional
// account linked to a Facebook Page, and the instagram_basic / instagram_manage_insights permissions via Instagram Graph API
// OAuth, a server-side token store and app review); none of that exists in this project, so none is simulated.
// Stored in this browser only (localStorage), up to MAX_EXPERIMENTS.
export const EXPERIMENT_KEY = "pms.experiments";
export const MAX_EXPERIMENTS = 100;
export const VARIANT_IDS = Object.freeze(["A", "B", "C"]);
export const FORMAT_IDS = Object.freeze(["reel", "story", "poster", "square", "carousel"]);
export const METRICS = Object.freeze(["reach", "likes", "comments", "shares", "saves", "watchSeconds"]);
export const DATA_LABEL = "Manually entered numbers, not live Instagram data.";

const count = (v) => (v === "" || v == null || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Math.round(Number(v)));
const text = (v, n) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n) : "");
const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") && !Number.isNaN(Date.parse(v)) ? v : "");

export function normalizeVariant(id, v = {}) {
  return {
    id,
    background: text(v.background, 40),
    typography: text(v.typography, 40),
    note: text(v.note, 200),
    ...Object.fromEntries(METRICS.map((m) => [m, count(v[m])])),
  };
}
export function normalizeExperiment(e) {
  if (!e || typeof e !== "object") return null;
  const name = text(e.name, 60);
  if (!name) return null;
  const fmt = FORMAT_IDS.includes(e.format) ? e.format : "reel";
  const vs = Array.isArray(e.variants) ? e.variants : VARIANT_IDS.map((id) => ({ id }));
  return {
    id: /^[a-z0-9][a-z0-9-]{0,39}$/.test(e.id || "") ? e.id : `x-${Math.abs(hash(name + (e.published || ""))).toString(36)}`,
    name, format: fmt, published: day(e.published),
    variants: VARIANT_IDS.map((id) => normalizeVariant(id, vs.find((v) => v?.id === id) || {})),
  };
}
const hash = (s) => { let h = 0; for (const ch of s) h = (Math.imul(h, 31) + ch.codePointAt(0)) | 0; return h; };

/** shares/reach and saves/reach as fractions (null when reach is missing or 0 or the numerator was not entered). */
export const rates = (v) => ({
  sharesPerReach: v.reach > 0 && v.shares != null ? v.shares / v.reach : null,
  savesPerReach: v.reach > 0 && v.saves != null ? v.saves / v.reach : null,
});
/** Variant with the highest saves/reach (ties: shares/reach, then order A,B,C); null when nothing is comparable. A pointer, not a verdict: tiny samples are noise. */
export function leader(exp) {
  const rows = exp.variants.map((v) => ({ id: v.id, ...rates(v) })).filter((r) => r.savesPerReach != null);
  if (rows.length < 2) return null;
  rows.sort((a, b) => b.savesPerReach - a.savesPerReach || (b.sharesPerReach ?? -1) - (a.sharesPerReach ?? -1));
  return rows[0].id;
}

export function loadExperiments(storage = globalThis.localStorage) {
  try { const a = JSON.parse(storage?.getItem(EXPERIMENT_KEY) || "[]"); return (Array.isArray(a) ? a : []).map(normalizeExperiment).filter(Boolean).slice(-MAX_EXPERIMENTS); }
  catch { return []; }
}
export function saveExperiment(list, exp, storage = globalThis.localStorage) {
  const e = normalizeExperiment(exp);
  if (!e) return list;
  const next = [...list.filter((x) => x.id !== e.id), e].slice(-MAX_EXPERIMENTS);
  try { storage?.setItem(EXPERIMENT_KEY, JSON.stringify(next)); } catch { /* private mode: in-memory only */ }
  return next;
}
export function deleteExperiment(list, id, storage = globalThis.localStorage) {
  const next = list.filter((x) => x.id !== id);
  try { storage?.setItem(EXPERIMENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

const cell = (v) => {
  const s = v == null ? "" : String(v);
  // quote for CSV, and neutralise spreadsheet formula injection (=,+,-,@ at the start of a text cell)
  const safe = /^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export function toCsv(list) {
  const head = ["experiment", "format", "published", "variant", "background", "typography", ...METRICS, "shares_per_reach", "saves_per_reach", "note"];
  const rows = [];
  for (const e of list) for (const v of e.variants) {
    const r = rates(v);
    rows.push([e.name, e.format, e.published, v.id, v.background, v.typography, ...METRICS.map((m) => v[m]),
      r.sharesPerReach == null ? "" : r.sharesPerReach.toFixed(4), r.savesPerReach == null ? "" : r.savesPerReach.toFixed(4), v.note]);
  }
  return `# ${DATA_LABEL}\r\n` + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
