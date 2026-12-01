"use client";
// Brand presets: save the current signature block under a name, apply it to any project. Applying changes only the
// signature (text, colour, size, placement, opacity); the poem and the design are never touched. Stored in this browser.
import { useState } from "react";
import { normalizePreset, composeSignature, applyBrandPreset, loadPresets, savePreset, deletePreset } from "@/lib/motion-studio/brand";
import { Btn, Field, Range } from "../studio-ui";
import { useStudio } from "../studio-context";

const EMPTY = { name: "", authorName: "", penName: "", handle: "", copyright: "", signatureText: "" };

export default function BrandPanel() {
  const { comp, update } = useStudio();
  const [list, setList] = useState(() => (typeof window === "undefined" ? [] : loadPresets()));
  const [form, setForm] = useState(EMPTY);
  const b = comp.branding;
  const draft = normalizePreset({ ...form, id: undefined, color: b.color, size: b.size, align: b.align, yPct: b.yPct, opacity: b.opacity });
  const field = (key, label, max) => (
    <Field label={label}>
      <input aria-label={label} className="pms-field" maxLength={max} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </Field>
  );
  return (
    <details className="pms-card p-2" aria-label="Brand presets">
      <summary className="pms-lbl" style={{ minHeight: 44, cursor: "pointer" }}>Brand presets {list.length ? `· ${list.length} saved` : ""}</summary>
      <Range
        label="Signature opacity"
        value={Math.round((b.opacity ?? 0.85) * 100)}
        min={60}
        max={100}
        step={5}
        fmt={(v) => `${v}%`}
        onChange={(v) => update((c) => { c.branding.opacity = v / 100; return c; }, "sig-op")}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        {field("name", "Preset name", 40)}
        {field("penName", "Pen name", 40)}
        {field("authorName", "Author name", 40)}
        {field("handle", "Instagram handle", 30)}
        {field("copyright", "Copyright (year or holder)", 40)}
        {field("signatureText", "Or exact signature text (overrides the above)", 60)}
      </div>
      <p className="pms-hint">{draft ? `Signature will read: ${composeSignature(draft) || "(empty)"}` : "Give the preset a name to save it."}</p>
      <p className="pms-hint">Colour, size, placement and opacity are taken from the signature controls above. Logos are not supported.</p>
      <Btn className="min-h-11" disabled={!draft} onClick={() => { setList(savePreset(list, draft)); setForm(EMPTY); }}>Save preset</Btn>
      <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "grid", gap: 6 }}>
        {list.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2">
            <span style={{ flex: 1, minWidth: 120 }}>{p.name} <span className="pms-hint">{composeSignature(p)}</span></span>
            <Btn className="min-h-11" aria-label={`Apply ${p.name}`} onClick={() => update((c) => applyBrandPreset(c, p))}>Apply</Btn>
            <Btn className="min-h-11" aria-label={`Delete ${p.name}`} onClick={() => setList(deletePreset(list, p.id))}>Delete</Btn>
          </li>
        ))}
      </ul>
    </details>
  );
}
