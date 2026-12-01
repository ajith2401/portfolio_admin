"use client";
import { createContext, useContext, useId, useState } from "react";
export const cx = (...a) => a.filter(Boolean).join(" ");
export const slug = (s) => (s || "poem").replace(/[^\w஀-௿-]+/g, "-");
export function download(blob, name) {
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob),
    download: name,
  });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
export const Btn = ({ primary, className, ...p }) => (
  <button
    type="button"
    {...p}
    className={cx("pms-btn", primary && "pms-primary", className)}
  />
);
export const Field = ({ label, children, hint }) => (
  <div>
    <label className="pms-lbl">
      {label}
      {children}
    </label>
    {hint && (
      <p className="text-xs" style={{ color: "var(--mute)" }}>
        {hint}
      </p>
    )}
  </div>
);
// A slider plus -/+ buttons for exact, one-step changes (sliders are hard to nudge precisely on a phone).
const roundTo = (v, step) => { const d = (String(step).split(".")[1] || "").length; return Number(v.toFixed(d)); };
export const Range = ({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  fmt = (v) => v,
}) => {
  const nudge = (dir) => onChange(roundTo(Math.min(max, Math.max(min, Number(value) + dir * step)), step));
  return (
    <div className="pms-lbl">
      <span>{label}: {fmt(value)}</span>
      <div className="flex items-center gap-1">
        <button type="button" className="pms-step" aria-label={`Decrease ${label}`} disabled={Number(value) <= min} onClick={() => nudge(-1)}>−</button>
        <input
          aria-label={label}
          type="range"
          className="w-full"
          style={{ minHeight: 44 }}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <button type="button" className="pms-step" aria-label={`Increase ${label}`} disabled={Number(value) >= max} onClick={() => nudge(1)}>+</button>
      </div>
    </div>
  );
};

// Accessible accordion (W3C APG): a real <button> header with aria-expanded/aria-controls, Enter/Space native, chevron
// indicator (never an X). Inside an AccordionGroup only one section is open at a time; a bare Section manages itself.
const AccCtx = createContext(null);
export function AccordionGroup({ defaultOpen = null, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return <AccCtx.Provider value={{ open, setOpen }}>{children}</AccCtx.Provider>;
}
export function Section({ id, title, summary, defaultOpen = false, children }) {
  const uid = useId();
  const group = useContext(AccCtx);
  const [own, setOwn] = useState(defaultOpen);
  const open = group ? group.open === id : own;
  const toggle = () => (group ? group.setOpen(open ? null : id) : setOwn(!open));
  const hid = `${uid}-h`, pid = `${uid}-p`;
  return (
    <section className="pms-acc" data-open={open ? "true" : "false"} data-section={id}>
      <h3 className="pms-acc-h">
        <button type="button" id={hid} className="pms-acc-btn" aria-expanded={open} aria-controls={pid} onClick={toggle}>
          <span className="pms-acc-t">{title}{summary ? <small>{summary}</small> : null}</span>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" className="pms-chev"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </h3>
      <div id={pid} role="region" aria-labelledby={hid} hidden={!open} className="pms-acc-p">{children}</div>
    </section>
  );
}
