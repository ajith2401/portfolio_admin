// Source-contract tests for the mobile accordion. NOT rendered-DOM tests: they read the component and CSS source.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const d = "src/app/admin/poem-motion-studio/";
const ui = readFileSync(d + "studio-ui.jsx", "utf8");
const look = readFileSync(d + "panels/LookPanel.jsx", "utf8");
const css = readFileSync(d + "MotionStudio.jsx", "utf8");

test("Section header is a real button with aria-expanded and aria-controls", () => {
  assert.match(ui, /<button type="button"[^>]*aria-expanded=\{open\}[^>]*aria-controls=\{pid\}/);
  assert.match(ui, /role="region"[^>]*aria-labelledby=\{hid\}/);
  assert.match(ui, /hidden=\{!open\}/);
});
test("expansion indicator is a chevron, never an X", () => {
  assert.match(ui, /M5 8l5 5 5-5/);
  const sec = ui.slice(ui.indexOf("export function Section"));
  assert.doesNotMatch(sec, /×|✕|close/i);
});
test("accordion header and mobile steppers meet the 44-48px touch target", () => {
  assert.match(css, /\.pms-acc-btn\{[^}]*min-height:48px/);
  assert.match(css, /pointer:coarse\)\{\.pms-step\{width:44px;height:44px\}/);
});
test("Look tab groups its controls into named sections with one open at a time", () => {
  assert.match(look, /<AccordionGroup defaultOpen="format">/);
  for (const t of ["Format & Template", "Looks & Palettes", "Background & Colours", "Readability", "Branding", "Word & Phrase Highlights", "Animation & Motion", "Tamil Fonts, Alignment & Signature"])
    assert.ok(look.includes(`title="${t}"`), t);
});
test("reduced motion disables the chevron transition; tab strip scrolls horizontally", () => {
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.pms-chev\{transition:none\}/);
  assert.match(css, /\.pms-tabs\{scroll-snap-type/);
});
