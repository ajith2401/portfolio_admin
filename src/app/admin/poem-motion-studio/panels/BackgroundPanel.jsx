"use client";
// Background library browser + advanced backdrop controls. Thumbnails are the real renderer (same drawFrame as export) so
// a card is exactly what will be exported. Selecting a background changes only the background look (applyBackground):
// the poem, font, highlights and signature are untouched. Favourites live in this browser (localStorage).
import { useEffect, useMemo, useRef, useState } from "react";
import { drawFrame } from "@/lib/motion-studio/render";
import { defaultComposition } from "@/lib/motion-studio/composition";
import {
  BACKGROUNDS,
  BACKGROUND_CATEGORIES,
  applyBackground,
  filterBackgrounds,
  loadFavourites,
  toggleFavourite,
} from "@/lib/motion-studio/backgrounds";
import { TEX_BLENDS, BACKDROP_RANGES } from "@/lib/motion-studio/backdrop";
import { Btn, Range } from "../studio-ui";
import { useStudio } from "../studio-context";

const SAMPLE = [{ id: "bg1", kind: "stanza", lines: ["அன்பே சிவம்", "அறமே துணை"], durationMs: 3000 }];

function BgThumb({ id, scenes, width }) {
  const ref = useRef(null);
  const height = Math.round((width * 5) / 4);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const comp = applyBackground(defaultComposition({ format: "portrait", scenes, signature: "" }), id);
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    try {
      drawFrame(ctx, comp, 0, { w: cv.width, h: cv.height, still: true, scene: comp.scenes[0], assets: {} });
    } catch {
      /* a thumbnail failure must never break the panel */
    }
  }, [id, scenes, width, height]);
  return <canvas ref={ref} width={width * 2} height={height * 2} style={{ width, height, borderRadius: 6, display: "block" }} aria-hidden="true" />;
}

const SLIDERS = [
  ["brightness", "Brightness"],
  ["contrast", "Contrast"],
  ["saturation", "Saturation"],
  ["warmth", "Warmth"],
];

export default function BackgroundPanel() {
  const { comp, update } = useStudio();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [tone, setTone] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [favs, setFavs] = useState(() => (typeof window === "undefined" ? [] : loadFavourites(window.localStorage)));
  const [preview, setPreview] = useState(null);
  const scenes = useMemo(() => {
    const mine = (comp.scenes || []).filter((s) => s.kind !== "title" && s.lines?.length).slice(0, 1);
    return mine.length ? mine.map((s) => ({ ...s, durationMs: 3000 })) : SAMPLE;
  }, [comp.scenes]);
  const shown = filterBackgrounds({ query: q, category: cat, favourites: favs, favouritesOnly: favOnly, tone });
  const bd = comp.backdrop || {};
  const setBd = (patch) =>
    update((c) => {
      const next = { ...(c.backdrop || {}), ...patch };
      return { ...c, backdrop: next };
    });
  const resetBd = () => update((c) => { const n = { ...c }; delete n.backdrop; return n; });
  const val = (k) => bd[k] ?? BACKDROP_RANGES[k]?.[2] ?? 0;
  const st = comp.style || {};

  return (
    <details className="pms-card p-2" aria-label="Background library">
      <summary className="pms-lbl" style={{ minHeight: 44, cursor: "pointer" }}>
        Backgrounds ({BACKGROUNDS.length}){comp.backgroundId ? ` · ${BACKGROUNDS.find((b) => b.id === comp.backgroundId)?.name || ""}` : ""}
      </summary>
      <div className="mt-2 space-y-3">
        <div className="flex flex-wrap gap-2">
          <input
            aria-label="Search backgrounds"
            type="search"
            className="pms-field"
            placeholder="Search: rain, linen, parchment…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ flex: "1 1 160px", minHeight: 44 }}
          />
          <select aria-label="Tone" className="pms-field" value={tone} onChange={(e) => setTone(e.target.value)} style={{ minHeight: 44 }}>
            <option value="all">Light & dark</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <Btn aria-pressed={favOnly} onClick={() => setFavOnly((v) => !v)}>★ Favourites ({favs.length})</Btn>
        </div>
        <div className="pms-chips" role="group" aria-label="Background categories">
          <Btn aria-pressed={cat === "all"} onClick={() => setCat("all")}>All</Btn>
          {BACKGROUND_CATEGORIES.map((c) => (
            <Btn key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)} title={c.blurb}>{c.label}</Btn>
          ))}
        </div>
        {BACKGROUND_CATEGORIES.filter((c) => shown.some((b) => b.category === c.id)).map((c) => (
          <section key={c.id} aria-label={c.label}>
            <h3 className="mb-1 text-sm font-semibold">{c.label}</h3>
            <ul className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", listStyle: "none", padding: 0 }}>
              {shown.filter((b) => b.category === c.id).map((b) => (
                <li key={b.id} className="relative">
                  <button
                    type="button"
                    aria-pressed={comp.backgroundId === b.id}
                    aria-label={`${b.name}${comp.backgroundId === b.id ? " (selected)" : ""}`}
                    className="pms-btn w-full"
                    style={{ padding: 4, outline: comp.backgroundId === b.id ? "2px solid var(--accent, #d7a65b)" : undefined }}
                    onClick={() => update((x) => applyBackground(x, b.id))}
                    onMouseEnter={() => setPreview(b.id)}
                    onFocus={() => setPreview(b.id)}
                  >
                    <BgThumb id={b.id} scenes={scenes} width={96} />
                    <span className="mt-1 block text-xs" style={{ lineHeight: 1.2 }}>{b.name}</span>
                  </button>
                  <button
                    type="button"
                    className="pms-step"
                    aria-pressed={favs.includes(b.id)}
                    aria-label={`${favs.includes(b.id) ? "Remove" : "Add"} ${b.name} ${favs.includes(b.id) ? "from" : "to"} favourites`}
                    style={{ position: "absolute", top: 4, right: 4, minWidth: 32, minHeight: 32 }}
                    onClick={() => setFavs((f) => toggleFavourite(f, b.id, window.localStorage))}
                  >
                    {favs.includes(b.id) ? "★" : "☆"}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {shown.length === 0 && <p className="text-sm" style={{ color: "var(--mute)" }}>No background matches. Clear the search or filters.</p>}
        {preview && (
          <div className="flex items-center gap-3" aria-live="polite">
            <BgThumb id={preview} scenes={scenes} width={160} />
            <p className="text-xs" style={{ color: "var(--mute)" }}>
              Preview: {BACKGROUNDS.find((b) => b.id === preview)?.name}. Select a card to apply; your poem, font and highlights stay as they are.
            </p>
          </div>
        )}

        <details className="pms-card p-2">
          <summary className="pms-lbl" style={{ minHeight: 44, cursor: "pointer" }}>Advanced background controls</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Range label="Texture opacity" value={comp.material?.textureAmount ?? 0} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => update((c) => ({ ...c, material: { ...(c.material || {}), textureAmount: v } }))} />
            <Range label="Texture scale" value={val("texScale")} min={0.5} max={2} step={0.1} fmt={(v) => `${v}×`} onChange={(v) => setBd({ texScale: v })} />
            <label className="pms-lbl">Texture blending
              <select className="pms-field" aria-label="Texture blending" value={bd.texBlend || "normal"} onChange={(e) => setBd({ texBlend: e.target.value })} style={{ minHeight: 44 }}>
                {TEX_BLENDS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <Range label="Texture softness" value={val("texBlur")} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`} onChange={(v) => setBd({ texBlur: v })} />
            {SLIDERS.map(([k, label]) => (
              <Range key={k} label={label} value={val(k)} min={-1} max={1} step={0.05} fmt={(v) => v.toFixed(2)} onChange={(v) => setBd({ [k]: v })} />
            ))}
            <Range label="Background blur" value={val("blur")} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 24)}px`} onChange={(v) => setBd({ blur: v })} />
            <Range label="Vignette" value={st.vignette ?? 0} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => update((c) => ({ ...c, style: { ...c.style, vignette: v } }))} />
            <Range label="Grain" value={st.grain ?? 0} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => update((c) => ({ ...c, style: { ...c.style, grain: v } }))} />
            <Range label="Gradient overlay angle" value={bd.grad?.angle ?? 180} min={0} max={360} step={5} fmt={(v) => `${v}°`}
              onChange={(v) => setBd({ grad: { ...(bd.grad || { opacity: 0.25 }), angle: v } })} />
            <Range label="Gradient overlay opacity" value={bd.grad?.opacity ?? 0} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => setBd({ grad: { ...(bd.grad || { angle: 180 }), opacity: v } })} />
            <label className="pms-lbl">Overlay colour
              <input type="color" aria-label="Overlay colour" value={st.overlay?.color || "#000000"} onChange={(e) => update((c) => ({ ...c, style: { ...c.style, overlay: { ...(c.style.overlay || {}), color: e.target.value } } }))} style={{ minHeight: 44, width: "100%" }} />
            </label>
            <Range label="Overlay opacity" value={st.overlay?.opacity ?? 0} min={0} max={0.8} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => update((c) => ({ ...c, style: { ...c.style, overlay: { ...(c.style.overlay || { color: "#000000" }), opacity: v } } }))} />
            <Range label="Soft light" value={val("light")} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`} onChange={(v) => setBd({ light: v })} />
            <Range label="Edge shadow" value={val("shadow")} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`} onChange={(v) => setBd({ shadow: v })} />
          </div>
          <div className="mt-2 flex gap-2">
            <Btn onClick={resetBd}>Reset grading</Btn>
          </div>
          <p className="mt-1 text-xs" style={{ color: "var(--mute)" }}>
            Grading is applied beneath your text. Every colour change is capped so the poem stays readable, and the preview matches PNG and MP4 export.
          </p>
        </details>
      </div>
    </details>
  );
}
