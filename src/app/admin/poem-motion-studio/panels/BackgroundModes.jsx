"use client";
// Four background modes: Solid Colours, Gradients, Textures (the 39-background library) and Image. Each mode is its own
// panel; switching modes never edits the poem, font or highlights. The starting tab follows what the project already uses.
import { useState } from "react";
import { GRADIENTS, applyGradient, backgroundMode, contrastOf } from "@/lib/motion-studio/solid-colours";
import { Btn } from "../studio-ui";
import { useStudio } from "../studio-context";
import SolidPanel from "./SolidPanel";
import BackgroundPanel from "./BackgroundPanel";

const MODES = [["solid", "Solid colours"], ["gradient", "Gradients"], ["texture", "Textures"], ["image", "Image"]];
const startMode = (c) => { const m = backgroundMode(c); return m === "solid-bare" ? "solid" : m; };

function GradientPanel() {
  const { comp, update } = useStudio();
  return (
    <div className="grid gap-2">
      <p className="pms-hint">Two-colour gradients with no texture. The poem colour is set to one that reads on both ends.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {GRADIENTS.map((g) => (
          <button key={g.id} type="button" className="pms-card min-h-11 p-1 text-left" aria-pressed={comp.style.bg.kind === "gradient" && comp.style.bg.a === g.a && comp.style.bg.b === g.b} onClick={() => update((c) => applyGradient(c, g.id))}>
            <span className="flex h-14 items-center justify-center rounded" style={{ background: `linear-gradient(160deg, ${g.a}, ${g.b})`, color: g.text, fontSize: 18 }}>அன்பே சிவம்</span>
            <span className="text-xs">{g.name} · {Math.min(contrastOf(g.text, g.a), contrastOf(g.text, g.b)).toFixed(1)}:1</span>
          </button>))}
      </div>
    </div>
  );
}

function ImagePanel() {
  const { comp, update, onBgFile } = useStudio();
  const has = !!comp.style.bg.image;
  return (
    <div className="grid gap-2">
      <p className="pms-hint">Use your own photo or artwork as the background. It stays on this device unless you save it to the library. A readability scrim is added automatically so Tamil stays legible.</p>
      <label className="pms-lbl">Choose an image<input className="pms-field min-h-11" type="file" accept="image/*" onChange={(e) => onBgFile?.(e.target.files?.[0])} /></label>
      {has && <Btn onClick={() => update((c) => { const bg = { ...c.style.bg }; delete bg.image; return { ...c, style: { ...c.style, bg } }; })}>Remove image</Btn>}
    </div>
  );
}

export default function BackgroundModes() {
  const { comp } = useStudio();
  const [mode, setMode] = useState(() => (comp ? startMode(comp) : "solid"));
  if (!comp) return null;
  return (
    <details className="pms-card p-2" open>
      <summary className="pms-lbl" style={{ minHeight: 44 }}>Background</summary>
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Background type">
          {MODES.map(([id, label]) => <Btn key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</Btn>)}
        </div>
        {mode === "solid" && <SolidPanel />}
        {mode === "gradient" && <GradientPanel />}
        {mode === "texture" && <BackgroundPanel />}
        {mode === "image" && <ImagePanel />}
      </div>
    </details>
  );
}
