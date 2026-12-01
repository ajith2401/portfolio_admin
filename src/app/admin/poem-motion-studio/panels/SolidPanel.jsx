"use client";
// Solid Colour Studio: flat colour backgrounds with coordinated Tamil text colours. A solid is genuinely flat (no texture, grain,
// gradient, photo or hidden effect) unless you switch the optional effects on. Swatches show a live Tamil sample in the pair's
// own colours. Nothing here changes the poem text or font; the poem colour changes only when you choose a preset (one action,
// announced) and is otherwise only checked and reported.
import { useState } from "react";
import {
  SOLID_COLOURS, SOLID_FAMILIES, FX_RANGES, solidById, isHex, suggestForegrounds, harmonyDirections, setSolidBackground,
  applySolidPreset, applySolidEffects, applyCustomPalette, checkSolid, loadFavouriteSolids, toggleFavouriteSolid, loadRecentColours,
  pushRecentColour, loadCustomPalettes, saveCustomPalette, deleteCustomPalette,
} from "@/lib/motion-studio/solid-colours";
import { typePresetById } from "@/lib/motion-studio/type-presets";
import { Btn, Range } from "../studio-ui";
import { useStudio } from "../studio-context";

const SAMPLE = "அன்பே சிவம்";
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.min(255, Math.max(0, Math.round(Number(v) || 0))).toString(16).padStart(2, "0")).join("");
const ratioText = (r) => `${r.toFixed(1)}:1`;

function Swatch({ p, selected, fav, onPick, onFav }) {
  return (
    <div className="relative">
      <button type="button" aria-pressed={selected} onClick={() => onPick(p.id)} title={`${p.name} · ${p.bg} · ${p.mood}`}
        className="pms-card flex min-h-11 w-full flex-col items-stretch gap-1 p-1 text-left"
        style={{ outline: selected ? "2px solid var(--accent, #7c5cff)" : "none" }}>
        <span className="flex h-14 items-center justify-center rounded" style={{ background: p.bg, color: p.text, fontSize: 18, lineHeight: 1.3 }}>
          {SAMPLE.split(" ")[0]} <span style={{ color: p.highlight, marginLeft: 6 }}>{SAMPLE.split(" ")[1]}</span>
        </span>
        <span className="text-xs">{p.name}</span>
        <span className="text-[11px]" style={{ color: "var(--mute)" }}>{p.bg.toUpperCase()} · {ratioText(p.contrast)}{p.aaa ? " AAA" : " AA"}</span>
      </button>
      <button type="button" className="absolute right-1 top-1 min-h-8 min-w-8 rounded bg-black/40 text-white" aria-pressed={fav} aria-label={`${fav ? "Remove" : "Add"} ${p.name} favourite`} onClick={() => onFav(p.id)}>{fav ? "★" : "☆"}</button>
    </div>
  );
}

export default function SolidPanel() {
  const { comp, update } = useStudio();
  const [q, setQ] = useState("");
  const [family, setFamily] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [favs, setFavs] = useState(() => loadFavouriteSolids());
  const [recents, setRecents] = useState(() => loadRecentColours());
  const [customs, setCustoms] = useState(() => loadCustomPalettes());
  const [draft, setDraft] = useState("#123d2b");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  if (!comp) return null;
  const solid = comp.solid || null;
  const bg = solid ? comp.style.bg.a : null;
  const check = checkSolid(comp);
  const hex = isHex(draft) ? draft.toLowerCase() : null;
  const qq = q.trim().toLowerCase();
  const list = SOLID_COLOURS.filter((p) => (family === "all" || p.family === family) && (!favOnly || favs.includes(p.id)) && (!qq || `${p.name} ${p.mood} ${p.bg} ${p.family}`.toLowerCase().includes(qq)));
  const remember = (h) => setRecents((r) => pushRecentColour(r, h));

  const pick = (id) => { const p = solidById(id); update((c) => applySolidPreset(c, id)); remember(p.bg); setDraft(p.bg); setNote(`${p.name} applied: background ${p.bg.toUpperCase()}, poem ${p.text.toUpperCase()}, highlight ${p.highlight.toUpperCase()}, signature updated.`); };
  const chooseColour = (h) => { update((c) => setSolidBackground(c, h)); remember(h); setDraft(h); setNote("Background colour set. Your text colour was not changed; see the contrast check below."); };
  const applyDirection = (d) => { update((c) => { let n = setSolidBackground(c, d.bg); n = { ...n, style: { ...n.style, color: d.text } }; if (n.branding) n.branding = { ...n.branding, color: d.signature }; if (Array.isArray(n.highlights)) n.highlights = n.highlights.map((h) => ({ ...h, color: d.highlight })); const t = typePresetById(d.typePreset); if (t) n.style = { ...n.style, font: t.font, weight: t.weight, lineHeight: t.lineHeight, align: t.align, sizePx: t.sizePx }; return n; }); remember(d.bg); setNote(`${d.label} applied: background ${d.bg.toUpperCase()}, text ${d.text.toUpperCase()}, font ${typePresetById(d.typePreset)?.label || "unchanged"}.`); };
  const fx = solid?.fx || { on: false, grain: FX_RANGES.grain[2], vignette: FX_RANGES.vignette[2], tint: FX_RANGES.tint[2], spotlight: FX_RANGES.spotlight[2], border: false };
  const setFx = (patch) => update((c) => applySolidEffects(c, { ...fx, ...patch }));
  const [r, g, b] = hex ? hexToRgb(hex) : [0, 0, 0];

  return (
    <div className="grid gap-3">
      <p className="pms-hint">A solid colour is drawn exactly as chosen: no texture, grain, gradient or photo unless you turn effects on below.</p>
      {solid && (
        <div className="pms-card flex flex-wrap items-center gap-2 p-2" role="status">
          <span className="inline-block h-8 w-8 rounded border" style={{ background: bg }} aria-hidden="true" />
          <span className="text-sm">Current: <strong>{bg.toUpperCase()}</strong> · poem {comp.style.color.toUpperCase()} · {ratioText(check.ratio)} ({check.level})</span>
        </div>
      )}
      {check && !check.ok && (
        <div className="pms-card p-2" role="alert" style={{ borderColor: "#b45309" }}>
          <p className="text-sm"><strong>Hard to read:</strong> the poem colour {comp.style.color.toUpperCase()} on {bg.toUpperCase()} is {ratioText(check.ratio)}; small text needs at least 4.5:1. Your colour is unchanged. Try one of these:</p>
          <div className="mt-1 flex flex-wrap gap-2">{check.suggestions.map((s) => (
            <Btn key={s.hex} className="min-h-11" onClick={() => { update((c) => ({ ...c, style: { ...c.style, color: s.hex } })); setNote(`Poem colour changed to ${s.label} ${s.hex.toUpperCase()} at your request.`); }}>
              <span className="mr-1 inline-block h-4 w-4 rounded border align-middle" style={{ background: s.hex }} /> {s.label} {ratioText(s.ratio)} {s.level}
            </Btn>))}</div>
        </div>
      )}
      {check && check.ok && check.belowTarget && <p className="pms-hint">Passes 4.5:1 ({ratioText(check.ratio)}). For small Tamil text 7:1 reads best: {suggestForegrounds(bg, 2).map((s) => `${s.label} ${ratioText(s.ratio)}`).join(", ")}.</p>}
      {note && <p className="pms-hint" role="status">{note}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <input className="pms-field min-h-11 flex-1" type="search" aria-label="Search solid colours" placeholder="Search name, mood or HEX" value={q} onChange={(e) => setQ(e.target.value)} />
        <Btn aria-pressed={favOnly} onClick={() => setFavOnly((v) => !v)}>★ Favourites ({favs.length})</Btn>
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Colour family">
        <Btn aria-pressed={family === "all"} onClick={() => setFamily("all")}>All</Btn>
        {SOLID_FAMILIES.map((f) => <Btn key={f.id} aria-pressed={family === f.id} onClick={() => setFamily(f.id)} title={f.blurb}>{f.label}</Btn>)}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Solid colour presets">
        {list.map((p) => <Swatch key={p.id} p={p} selected={solid?.id === p.id} fav={favs.includes(p.id)} onPick={pick} onFav={(id) => setFavs((f) => toggleFavouriteSolid(f, id))} />)}
        {!list.length && <p className="pms-hint col-span-full">No solid colour matches. Clear the search or filter.</p>}
      </div>

      {recents.length > 0 && (
        <div><span className="pms-lbl">Recent colours</span>
          <div className="flex flex-wrap gap-1">{recents.map((h) => <button key={h} type="button" className="pms-card min-h-11 min-w-11" style={{ background: h }} aria-label={`Use ${h}`} title={h} onClick={() => chooseColour(h)} />)}</div>
        </div>
      )}

      <details className="pms-card p-2" open={!solid || solid.id === "custom"}>
        <summary className="pms-lbl" style={{ minHeight: 44 }}>Custom colour</summary>
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input type="color" aria-label="Pick a background colour" className="min-h-11 min-w-11" value={hex || "#000000"} onChange={(e) => setDraft(e.target.value)} />
            <input className="pms-field min-h-11 w-32" aria-label="HEX colour" value={draft} maxLength={7} onChange={(e) => setDraft(e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`)} aria-invalid={!hex} />
            {["R", "G", "B"].map((k, i) => <input key={k} className="pms-field min-h-11 w-16" type="number" min={0} max={255} aria-label={`${k} (0-255)`} value={[r, g, b][i]} disabled={!hex} onChange={(e) => { const v = [r, g, b]; v[i] = e.target.value; setDraft(rgbToHex(...v)); }} />)}
            <Btn primary disabled={!hex} onClick={() => chooseColour(hex)}>Use this colour</Btn>
          </div>
          {!hex && <p className="pms-hint" role="alert">Enter a 6-digit HEX such as #123D2B.</p>}
          {hex && <p className="pms-hint">{suggestForegrounds(hex, 3).map((s) => `${s.label} ${ratioText(s.ratio)} ${s.level}`).join(" · ")}</p>}
          {hex && (
            <div className="grid gap-2 sm:grid-cols-3">
              {harmonyDirections(hex).map((d) => (
                <div key={d.id} className="pms-card flex flex-col gap-1 p-2">
                  <span className="flex h-14 items-center justify-center rounded" style={{ background: d.bg, color: d.text, fontSize: 18 }}>{SAMPLE.split(" ")[0]} <span style={{ color: d.highlight, marginLeft: 6 }}>{SAMPLE.split(" ")[1]}</span></span>
                  <strong className="text-sm">{d.label}</strong>
                  <span className="text-xs">{d.bg.toUpperCase()} · text {d.text.toUpperCase()} {ratioText(d.ratio)} · highlight {d.highlight.toUpperCase()}</span>
                  <span className="text-xs">Font: {typePresetById(d.typePreset)?.label}</span>
                  <span className="text-xs" style={{ color: "var(--mute)" }}>{d.why}</span>
                  <Btn className="min-h-11" onClick={() => applyDirection(d)}>Apply</Btn>
                </div>))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input className="pms-field min-h-11 flex-1" aria-label="Palette name" placeholder="Name this palette" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
            <Btn disabled={!solid || !name.trim()} onClick={() => { setCustoms((c) => saveCustomPalette(c, { name, bg: comp.style.bg.a, text: comp.style.color, highlight: solid.highlight || (comp.highlights?.[0]?.color ?? "#d6a65d") })); setNote(`Saved "${name.trim()}" to this browser.`); }}>Save current as palette</Btn>
          </div>
          {customs.length > 0 && (
            <ul className="grid gap-1">{customs.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2">
                <span className="inline-block h-8 w-8 rounded border" style={{ background: p.bg, color: p.text }} aria-hidden="true" />
                <span className="flex-1 text-sm">{p.name} · {p.bg.toUpperCase()}</span>
                <Btn onClick={() => { update((c) => applyCustomPalette(c, p)); setDraft(p.bg); setNote(`Palette "${p.name}" applied.`); }}>Apply</Btn>
                <Btn onClick={() => { setName(p.name); setDraft(p.bg); setNote(`Editing "${p.name}": adjust the colours, apply, then Save current as palette with the same name to replace it.`); }}>Edit</Btn>
                <Btn onClick={() => setCustoms((c) => deleteCustomPalette(c, p.id))} aria-label={`Delete ${p.name}`}>Delete</Btn>
              </li>))}</ul>
          )}
        </div>
      </details>

      <details className="pms-card p-2" open={!!solid?.fx}>
        <summary className="pms-lbl" style={{ minHeight: 44 }}>Optional effects (off = perfectly flat)</summary>
        <div className="grid gap-2">
          <label className="pms-lbl flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!solid?.fx?.on} disabled={!solid} onChange={(e) => setFx({ on: e.target.checked })} /> Enable effects</label>
          {!solid && <p className="pms-hint">Choose a solid colour first.</p>}
          {solid?.fx?.on && (<>
            <Range label="Subtle grain / film noise" value={fx.grain} min={0} max={FX_RANGES.grain[1]} step={0.02} onChange={(v) => setFx({ grain: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
            <Range label="Vignette" value={fx.vignette} min={0} max={FX_RANGES.vignette[1]} step={0.05} onChange={(v) => setFx({ vignette: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
            <Range label="Gentle gradient tint" value={fx.tint} min={0} max={FX_RANGES.tint[1]} step={0.05} onChange={(v) => setFx({ tint: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
            <Range label="Soft spotlight" value={fx.spotlight} min={0} max={1} step={0.05} onChange={(v) => setFx({ spotlight: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
            <label className="pms-lbl flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!fx.border} onChange={(e) => setFx({ border: e.target.checked })} /> Thin border frame</label>
            <p className="pms-hint">Effects are applied on top of the exact colour and re-check poem contrast above.</p>
          </>)}
        </div>
      </details>
    </div>
  );
}
