"use client";
// Poetry Studio: 20 ready-made themes, mood-based recommendations (studio-palettes.js) and the word/phrase highlight
// editor (highlights.js). Themes are applied through the same pickTemplate path as every other template.
import { useMemo, useState } from "react";
import { STUDIO_THEMES } from "@/lib/motion-studio/templates";
import { suggestThemes } from "@/lib/motion-studio/art-director";
import { studioPaletteById, MOOD_PALETTE } from "@/lib/motion-studio/studio-palettes";
import {
  HIGHLIGHT_KINDS,
  UNDERLINE_VARIANTS,
  MAX_HIGHLIGHTS,
  normalizeHighlight,
  squash,
} from "@/lib/motion-studio/highlights";
import { Btn, Range } from "../studio-ui";
import { useStudio } from "../studio-context";

const MOODS = Object.keys(MOOD_PALETTE);

export default function StudioPanel() {
  const { comp, update, pickTemplate } = useStudio();
  const [mood, setMood] = useState("");
  const [phrase, setPhrase] = useState("");
  const [kind, setKind] = useState("brush");
  const [color, setColor] = useState("#d7a65b");
  const [intensity, setIntensity] = useState(0.7);
  const [variant, setVariant] = useState("straight");

  const poemText = useMemo(
    () => comp.scenes.flatMap((x) => (x.lines || []).map((l) => (typeof l === "string" ? l : l?.text || ""))).join("\n"),
    [comp.scenes],
  );
  const [ideas, setIdeas] = useState([]);
  const recommended = mood ? MOOD_PALETTE[mood] : null;
  const words = useMemo(() => {
    const set = new Set();
    for (const s of comp.scenes)
      if (s.kind !== "title")
        for (const ln of s.lines) for (const w of squash(ln).split(" ")) if (w) set.add(w);
    return [...set].slice(0, 60);
  }, [comp.scenes]);
  const list = comp.highlights || [];
  const add = () => {
    const h = normalizeHighlight({ kind, text: phrase, color, intensity, variant }, list.length);
    if (!h || list.length >= MAX_HIGHLIGHTS) return;
    update((c) => ({ ...c, highlights: [...(c.highlights || []), h] }));
    setPhrase("");
  };
  const remove = (id) =>
    update((c) => {
      const next = (c.highlights || []).filter((h) => h.id !== id);
      const out = { ...c };
      if (next.length) out.highlights = next;
      else delete out.highlights;
      return out;
    });

  return (
    <fieldset>
      <legend className="pms-lbl">Poetry Studio</legend>
      <p className="pms-hint">
        Twenty complete looks (palette, type, surface and motion chosen together). Pick a mood to see the palette we
        suggest for it.
      </p>
      <label className="pms-lbl">
        Poem mood
        <select className="pms-in" value={mood} onChange={(e) => setMood(e.target.value)}>
          <option value="">Any</option>
          {MOODS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </label>
      <Btn onClick={() => setIdeas(suggestThemes(poemText))}>Suggest 3 looks for this poem</Btn>
      {ideas.length > 0 && (
        <ul aria-label="Suggested looks">
          {ideas.map((i) => (
            <li key={i.theme.id}>
              <Btn onClick={() => pickTemplate(i.theme.id)}>{i.theme.name}</Btn>{" "}
              <span className="pms-hint">{i.reason}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2" role="list" aria-label="Poetry Studio themes">
        {STUDIO_THEMES.map((t) => {
          const p = studioPaletteById(t.palette);
          const rec = recommended && t.palette === recommended;
          return (
            <Btn
              key={t.id}
              role="listitem"
              aria-pressed={comp.templateId === t.id}
              title={`${t.mood}${t.fontNote ? ` — ${t.fontNote}` : ""}`}
              onClick={() => pickTemplate(t.id)}
              style={rec ? { outline: "2px solid currentColor" } : undefined}
            >
              <span
                aria-hidden="true"
                style={{
                  display: "inline-block",
                  width: 14,
                  height: 14,
                  marginRight: 6,
                  borderRadius: 3,
                  background: p?.bg.a,
                  border: `2px solid ${p?.highlight}`,
                }}
              />
              {t.name}
              {rec ? " ★" : ""}
            </Btn>
          );
        })}
      </div>

      <h4 className="pms-lbl" style={{ marginTop: 12 }}>Highlight words</h4>
      <p className="pms-hint">
        Choose a word or type a phrase, pick a treatment, then add it. The poem itself never changes; the marker sits
        behind the text.
      </p>
      <div className="flex flex-wrap gap-1" aria-label="Words in the poem">
        {words.map((w) => (
          <Btn key={w} onClick={() => setPhrase((p) => squash(`${p} ${w}`))}>{w}</Btn>
        ))}
      </div>
      <input
        className="pms-in"
        aria-label="Word or phrase to highlight"
        value={phrase}
        placeholder="word or phrase"
        onChange={(e) => setPhrase(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {HIGHLIGHT_KINDS.map((k) => (
          <Btn key={k.id} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</Btn>
        ))}
      </div>
      {kind === "underline" && (
        <div className="flex gap-2">
          {UNDERLINE_VARIANTS.map((v) => (
            <Btn key={v} aria-pressed={variant === v} onClick={() => setVariant(v)}>{v}</Btn>
          ))}
        </div>
      )}
      <label className="pms-lbl">
        Colour
        <input type="color" aria-label="Highlight colour" value={color} onChange={(e) => setColor(e.target.value)} />
      </label>
      <Range label="Intensity" value={intensity} min={0.1} max={1} step={0.05} onChange={setIntensity} fmt={(v) => `${Math.round(v * 100)}%`} />
      <Btn primary disabled={!squash(phrase) || list.length >= MAX_HIGHLIGHTS} onClick={add}>
        Add highlight
      </Btn>
      <ul>
        {list.map((h) => (
          <li key={h.id} className="flex items-center gap-2">
            <span lang="ta">{h.text}</span>
            <span className="pms-hint">{HIGHLIGHT_KINDS.find((k) => k.id === h.kind)?.label}</span>
            <Btn aria-label={`Remove highlight ${h.text}`} onClick={() => remove(h.id)}>Remove</Btn>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
