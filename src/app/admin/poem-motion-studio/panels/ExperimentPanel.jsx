"use client";
// Local A/B/C experiment log. Numbers are typed in by the author from Instagram Insights; nothing is fetched and nothing is live.
import { useState } from "react";
import { loadExperiments, saveExperiment, deleteExperiment, normalizeExperiment, rates, leader, toCsv, METRICS, FORMAT_IDS, DATA_LABEL } from "@/lib/motion-studio/experiments";
import { Btn, Field, download } from "../studio-ui";
import { useStudio } from "../studio-context";

const pct = (v) => (v == null ? "—" : `${(v * 100).toFixed(1)}%`);
const blank = () => ({ name: "", format: "reel", published: "", variants: ["A", "B", "C"].map((id) => ({ id })) });

export default function ExperimentPanel() {
  const { comp } = useStudio();
  const [list, setList] = useState(() => (typeof window === "undefined" ? [] : loadExperiments()));
  const [draft, setDraft] = useState(blank);
  const setVar = (i, patch) => setDraft((d) => ({ ...d, variants: d.variants.map((v, k) => (k === i ? { ...v, ...patch } : v)) }));
  const ready = normalizeExperiment(draft);
  const poemBg = comp?.backgroundId || "";
  return (
    <details className="pms-card p-2" aria-label="Post experiments">
      <summary className="pms-lbl" style={{ minHeight: 44, cursor: "pointer" }}>Post experiments (A/B/C) {list.length ? `· ${list.length} logged` : ""}</summary>
      <p className="pms-hint">{DATA_LABEL} Instagram Insights is not connected: that needs an approved Meta app, a professional account and the insights permission.</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label="Experiment name"><input aria-label="Experiment name" className="pms-field" maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
        <Field label="Format">
          <select aria-label="Experiment format" className="pms-field" value={draft.format} onChange={(e) => setDraft({ ...draft, format: e.target.value })}>
            {FORMAT_IDS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </Field>
        <Field label="Published on"><input aria-label="Published date" type="date" className="pms-field" value={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.value })} /></Field>
      </div>
      {draft.variants.map((v, i) => (
        <fieldset key={v.id} className="grid gap-2 sm:grid-cols-3" aria-label={`Variant ${v.id}`}>
          <legend className="pms-lbl">Variant {v.id}</legend>
          <Field label="Background"><input aria-label={`Variant ${v.id} background`} className="pms-field" maxLength={40} placeholder={poemBg} value={v.background || ""} onChange={(e) => setVar(i, { background: e.target.value })} /></Field>
          <Field label="Typography"><input aria-label={`Variant ${v.id} typography`} className="pms-field" maxLength={40} value={v.typography || ""} onChange={(e) => setVar(i, { typography: e.target.value })} /></Field>
          {METRICS.map((m) => (
            <Field key={m} label={m === "watchSeconds" ? "Avg watch time (s)" : m}>
              <input aria-label={`Variant ${v.id} ${m}`} inputMode="numeric" className="pms-field" value={v[m] ?? ""} onChange={(e) => setVar(i, { [m]: e.target.value })} />
            </Field>
          ))}
        </fieldset>
      ))}
      <Btn className="min-h-11" disabled={!ready} onClick={() => { setList(saveExperiment(list, ready)); setDraft(blank()); }}>Save experiment</Btn>
      <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "grid", gap: 8 }}>
        {list.slice().reverse().map((e) => (
          <li key={e.id} className="pms-card p-2">
            <strong>{e.name}</strong> <span className="pms-hint">{e.format} · {e.published || "no date"}</span>
            <table style={{ width: "100%", fontSize: 12 }}>
              <thead><tr><th align="left">Var</th><th>Reach</th><th>Shares/reach</th><th>Saves/reach</th></tr></thead>
              <tbody>{e.variants.map((v) => { const r = rates(v); return (
                <tr key={v.id}><td>{v.id}{leader(e) === v.id ? " ▲" : ""}</td><td align="center">{v.reach ?? "—"}</td><td align="center">{pct(r.sharesPerReach)}</td><td align="center">{pct(r.savesPerReach)}</td></tr>
              ); })}</tbody>
            </table>
            <Btn className="min-h-11" aria-label={`Delete ${e.name}`} onClick={() => setList(deleteExperiment(list, e.id))}>Delete</Btn>
          </li>
        ))}
      </ul>
      {list.length > 0 && <Btn className="min-h-11" onClick={() => download(new Blob([toCsv(list)], { type: "text/csv" }), "poem-experiments.csv")}>Export CSV</Btn>}
      <p className="pms-hint">▲ = highest saves/reach among variants with data. With small numbers it is a pointer, not proof.</p>
    </details>
  );
}
