"use client";
// Readability Assistant: advice only. Findings never disable an export button; they just say what to look at and how to fix it.
import { useMemo } from "react";
import { analyzeReadability, summarize } from "@/lib/motion-studio/readability";
import { useStudio } from "../studio-context";

const TONE = { error: "#b3261e", warning: "#8a5a00", suggestion: "#46605a" };
const LABEL = { error: "Fix", warning: "Check", suggestion: "Tip" };

export default function ReadabilityPanel() {
  const { comp } = useStudio();
  const items = useMemo(() => analyzeReadability(comp), [comp]);
  const n = summarize(items);
  return (
    <details className="pms-card p-2" aria-label="Readability assistant">
      <summary className="pms-lbl" style={{ minHeight: 44, cursor: "pointer" }}>
        Readability assistant{" "}
        <span style={{ fontWeight: 400 }}>
          {items.length === 0 ? "· nothing to flag" : `· ${n.error} to fix · ${n.warning} to check · ${n.suggestion} tips`}
        </span>
      </summary>
      <p className="pms-hint" style={{ margin: "4px 0 8px" }}>
        Advice only. It never blocks an export. Contrast numbers are a reference, not a compliance claim.
      </p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
        {items.map((i) => (
          <li key={i.id} style={{ borderLeft: `3px solid ${TONE[i.severity]}`, paddingLeft: 8 }}>
            <strong style={{ color: TONE[i.severity] }}>{LABEL[i.severity]}</strong>{" "}
            <span className="pms-hint">{i.area}</span>
            <div>{i.message}</div>
            {i.fix ? <div className="pms-hint">→ {i.fix}</div> : null}
          </li>
        ))}
      </ul>
    </details>
  );
}
