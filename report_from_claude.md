
Here is the report. It covers only the Simple (Quick Create) screen, because I couldn't get past it. Advanced Studio, Shortcuts, every dropdown, the Tamil fonts and the five journeys are not inspected. A click on Advanced Studio failed again just now, and I suspect DevTools inspect mode is still on. I can finish the rest once that's off. Nothing was saved, created or changed.

## A. Executive summary

Provisional score for the Simple Quick Create flow only: **6/10**. I'm not scoring the product as a whole.

- **Strengths:**
  - The steps are numbered.
  - Each output is labelled by type (Video, Image, Set of images).
  - The copy "Your words are used exactly as written. Nothing is saved until you choose to" prevents errors well.
  - Touch targets are good. Of 83 visible interactive elements, only a 1×1 skip link and a 24×24 checkbox were under 44px.
  - There is no horizontal scroll.
- **Weaknesses:**
  - The flow is one very long form, about 5,144px tall.
  - The primary action is buried at the bottom.
  - The Look gallery takes most of the length with cards that don't help the choice.
  - I saw no live preview of the poem on this screen.

Environment: route `/admin/poem-motion-studio`, viewport 440×956 at 3×, iPhone iOS 18.5 Safari user agent, touch pointer. This is browser emulation, not a physical iPhone.

## B. Inventory inspected

- **Header:** the sticky "Admin CMS" bar (56px) with a hamburger.
- **Mode switcher:** Simple, Advanced Studio and Shortcuts, plus a theme select showing "System".
- **Start tiles:** Quick Create, Write a poem, Paste a poem, Import a file, Portfolio poem, Continue.
- **Step 1:** "Type or paste" and "From Portfolio" tabs, a title input and the poem textarea.
- **Step 2:** 10 output tiles.
- **Step 3:** search, All, Favourites and Recent filters, and 24 look cards in 6 groups.
- **Below the gallery:** Decoration select, Woven texture checkbox, Sky select and the disabled Create button.
- **Not opened:** the Decoration and Sky selects. I saw their option lists only in the page text (9 decorations, 15 skies). The theme select and the hamburger menu were also not opened.

## C. Mobile UX

- **Observed:** the first screen is mostly chrome. The mode tabs, theme select and six start tiles come before any poem field, so the textarea starts about 1,000px down.
- **Observed:** the Create button and its "Write or paste the poem first" notice are at the very bottom.
- **Observed:** I never saw a poem canvas on this screen, only tiny look thumbnails. Whether one exists in Advanced Studio is unverified.

## D. Dropdowns and interactions

I could not test open and close behaviour. Observed from the closed state only:

- **Decoration and Sky:** both are native selects with a chevron and clear labels. The Sky select has 15 options with no preview. That is a likely usability risk, and I have not tested it.
- **Collapsibles:** none are visible, and only one `aria-expanded` element exists on the page.

## E. Tamil typography

- **Verified:** the textarea placeholder "ஒரு வரி / அடுத்த வரி" renders legibly.
- **Not verifiable:** the thumbnail poem text is far too small to judge. Fonts, spacing and signature were not reached.
- **Needs a script-rendering test:** conjuncts, vowel signs and line breaks.

## F and G. Colour, background and visual design

- **Observed:** the app is dark with high-contrast white headings, and the selected tile is a clear white fill. That is a good selected state.
- **Needs verification:** I didn't measure the contrast of the grey helper text and the grey disabled Create button.
- **Not inspected:** colour pickers, gradients, textures and contrast feedback.

## H. Journeys

Only part of Journey 1 was reachable: poem, output, look. It is clear, but you can't see a result until Create at the bottom, and I didn't test what Create does.

## I. Prioritised findings

| ID    | Pri | Where                        | Evidence (observed)                                                                                                                                  | Recommendation                                                                                                                                                                                 | Effort                   |
| ----- | --- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| UX-01 | P1  | Create button                | Disabled, grey, about 5,000px down; its reason sits just above it, far from the empty poem field                                                     | Sticky bottom bar with Create. When disabled, tapping it scrolls to the poem field and shows the error there                                                                                   | Low                      |
| UX-02 | P1  | Whole screen                 | The form is about 5,144px tall, with no preview and no collapsed steps                                                                               | Turn steps 1 to 3 into collapsible sections, each with a summary line (for example "Reel MP4 · Ink & Silence"). Add a compact preview of the chosen look that uses the user's own first lines | Medium                   |
| UX-03 | P2  | Look gallery                 | 24 cards in 6 groups, 3 columns, 4 per group, so one card is orphaned on its own row. Thumbnails are about 45px wide                                 | One horizontal-scroll rail per group, or a 2-column grid with larger thumbnails, with groups collapsible                                                                                       | Medium                   |
| UX-04 | P2  | Look cards                   | "Pending design review" appears on 20 of 24 cards, and the text in the thumbnails is unreadable                                                      | Replace the badge with a small dot or one global toggle. Render the thumbnail with the user's poem                                                                                             | Low                      |
| UX-05 | P2  | Top of page                  | Start tiles (Write, Paste, Portfolio) repeat the Step 1 tabs (Type or paste, From Portfolio). The mode tabs and theme select also wrap onto two rows | Merge the start tiles and the Step 1 tabs into one input selector. Move the theme select into the header menu                                                                                  | Medium                   |
| UX-06 | P2  | Woven texture                | Bare, unstyled white checkbox, misaligned with its label                                                                                             | Use the app's toggle component with an aligned label                                                                                                                                           | Low                      |
| UX-07 | P2  | Output tiles                 | 10 tiles with equal weight, and "Story frames" is orphaned                                                                                           | Group by Video, Image and Set. Mark a recommended default                                                                                                                                      | Low                      |
| UX-08 | P3  | Helper text, disabled button | Contrast not measured                                                                                                                                | Check against WCAG 2.2 AA (4.5:1)                                                                                                                                                              | Low (needs verification) |

## J. Proposed mobile information architecture (provisional)

1. Sticky top: the preview thumbnail and the poem title.
2. Accordion sections with chevrons: Poem, Output, Look, Extras (decoration, texture, sky).
3. Sticky bottom: Create.

I'd wait for Advanced Studio before proposing how Typography, Colours, Highlights and Export are grouped.

## K and L. Layouts and handoff order

1. UX-01 sticky Create bar.
2. UX-04 and UX-06 quick fixes.
3. UX-02 collapsible steps with summaries.
4. UX-03 and UX-07 gallery and tile layout.
5. UX-05 consolidate the start tiles.
6. UX-08 contrast audit.

## M. Limitations

- Advanced Studio and Shortcuts were not opened.
- No dropdown was opened.
- The Tamil fonts, highlights, colour tools, Art Director, Readability Assistant, branding, animation, carousel, experiment log and export were not inspected.
- The responsive widths from 320 to 1280 were not tested, and the 440px viewport was not changed.
- The screenshots were low resolution, so fine text and contrast were not judged.

To finish, turn off DevTools inspect mode (`Cmd+Shift+C`) and say "continue".



Clicks work now, but the Advanced Studio tab didn't reveal anything new, so I've stopped there.

**What I see now:**

- Advanced Studio is selected (highlighted), and the page is in light theme. The theme select shows "Light". I didn't change that, so you or the emulator must have.
- The content below is identical to Simple: the same six start tiles, then Step 1 (poem), and the same controls. There is no tab bar, canvas, font list, colour tools, highlights or export visible. A search for studio tabs (Text, Background, Typography, Export) found none.
- The Advanced Studio controls are probably only built after a project is started, which means typing a poem and tapping Create. The fonts, colours, highlights, Art Director, Readability and Export are all behind that step.

**Why I haven't gone further:** typing a poem and pressing Create may create a draft saved on the device, or autosave. Your rules for this audit forbid anything that could autosave or save a project, so I'd rather you decide.

**Options:**

1. **Open an existing project yourself.** Open a project or draft you don't mind me looking at, then say "continue". I'll inspect everything read-only. This is the safest.
2. **Let me create a throwaway draft.** I'd enter your first sample poem (யாருமற்ற தனிமையில்…) and press Create. I'd only inspect after that, and I couldn't guarantee nothing gets stored on the device. You'd need to delete the draft afterwards.
3. **Keep the report as is.** The Simple-screen report above stands.

Which would you like?


Update: a studio session is now open with your Portfolio poem "மரணத்தை தூதனுப்பு" (5 scenes, saved on this device). I'm inspecting the canvas and the bottom editing sheet (Look, Elements, Full poem, Export), read-only, without selecting anything.

Progress: Advanced Studio shows 11 tabs (Poem, Scenes, Look, Elements, Background, Audio, Story, Full poem, Feed poster, Project, Export) in a sideways-scrolling bar. I'm now reading the Poem, Scenes, Background, Audio and Project tabs, viewing only, and no export buttons are being pressed.

# Poem Motion Studio: UI/UX Audit (mobile emulation)

I inspected the app in both Simple and Advanced Studio modes, using your open poem "மரணத்தை தூதனுப்பு" (5 scenes). I changed nothing. I pressed no Export, Save, Remove or Create buttons, selected no looks, fonts or colours, and edited no text. I opened two collapsible sections to look at them and closed them again. I then returned the page to Simple mode, the Look tab and a collapsed sheet. Real taps were flaky, so I switched tabs and expanded sections with script clicks.

## A. Executive summary

**Score: 6.5/10 for the mobile experience.**

- **Strengths (4 of the 6.5):**
  - The feature depth is excellent and the copy is honest ("Your words are used exactly as written", "Saved on this device only").
  - The Tamil canvas renders cleanly, with high contrast and a safe-zone guide.
  - The font browser shows specimens in your own poem.
  - Touch targets are generally 44px or more.
- **Weaknesses (cost 3.5):**
  - Too many unrelated controls are packed into one bottom sheet.
  - The Look tab is a 7,377px scroll inside a 421px window.
  - Collapsible sections have no visible chevron.
  - Several controls duplicate or overlap each other.

It feels like a capable engineering tool more than a calm editorial studio. The structure, not the styling, needs the work.

## B. Inventory inspected

- **Page:**
  - header with "Admin CMS" and hamburger
  - Simple, Advanced Studio and Shortcuts switch
  - theme select (System, Light, Dark)
  - six start tiles
  - Quick Create form (poem, 10 output formats, 24 look cards, Decoration, Woven texture, Sky)
  - success banner
  - canvas with Whole poem or Scene by scene toggle
  - Play, Restart, Full screen
  - timeline
  - Instagram safe-zone toggle
  - Undo and Redo
- **Bottom sheet in Simple mode:** 4 tabs (Look, Elements, Full poem, Export).
- **Bottom sheet in Advanced Studio:** 11 tabs (Poem, Scenes, Look, Elements, Background, Audio, Story, Full poem, Feed poster, Project, Export). I fully read Poem, Scenes (partly), Look, Elements, Background, Audio, Project, Full poem and Export.
- **Look tab, in order:**
  - Format
  - Template cards
  - "More looks by family (18)" (collapsed)
  - Poetry Studio (mood select plus 20 look chips)
  - Highlight words
  - Backgrounds (39) (collapsed)
  - Readability assistant (collapsed)
  - Brand presets (collapsed)
  - Material (13)
  - Surface texture (about 36)
  - Sky and Celestial (14)
  - Woven textiles (9)
  - Film grain
  - Text animation style
  - Text animation (12)
  - Pace
  - Reduce motion
  - Font pairing (about 10)
  - Font select (13)
  - Title font
  - Weight
  - "Browse fonts by style" (collapsed)
  - Font size
  - Line height
  - Text width
  - Alignment
  - Vertical position
  - Text colour
  - Text appears
  - Background motion
  - Particles
  - Signature

## C. Mobile UX

- **Observed, canvas:** the sheet's top edge sits at about 535px of a 956px screen, so it takes about 56% of the height. The poem and signature stay visible, but the bottom of the canvas is hidden. A long poem or a lower decorative element would be hidden while you edit. The only alternative is a "Hide panel to see the full preview" toggle.
- **Observed, scroll depth:** the Look tab scroller is 421px tall with 7,377px of content, about 17 sheet-heights. In Simple mode it was 5,039px. Typography starts at about 5,000px down, so the controls most tied to Tamil poetry are the hardest to reach.
- **Observed, nested scroll:** the sheet scrolls inside the page, and horizontal rails (Material, Sky, Woven) sit inside the sheet. That is three scroll directions on one screen.
- **Observed, Advanced tab bar:** 11 tabs overflow the 440px width. Only the first five were fully visible at once. Export, the key action, is the last tab, and I saw no scroll hint.
- **Positive:** tabs, chips and buttons are 44px tall. The Create and Export flows warn clearly and use plain wording.

## D. Dropdown and interaction audit

| Control                                                                                  | Finding                                                                                             | Status                     |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------- |
| `details` sections (Backgrounds, Readability, Brand presets, Browse fonts, More looks) | Appear as empty bordered boxes with no chevron. I confirmed no icon inside "Browse fonts by style". | Confirmed                  |
| Font and Title font selects                                                              | Native selects with 13 plain names and no preview                                                   | Closed state only          |
| Weight, Alignment, Vertical position, Text appears, Background motion, Particles         | Native selects. Many stacked selects with separate labels.                                          | Closed state only          |
| Poem mood select                                                                         | Tamil mood labels, native select                                                                    | Closed state only          |
| Move… selects in Scenes                                                                 | The accessibility text lists the Move… options repeatedly per scene                                | Needs technical validation |
| Reduce motion, Woven texture                                                             | Bare, unstyled checkboxes with misaligned labels                                                    | Confirmed                  |
| Sheet tabs                                                                               | Selected state is a clear dark fill                                                                 | Positive                   |

I could not open native select popups, so clipping, option spacing and keyboard behaviour are not tested.

## E. Tamil typography

- **Verified visually:** the title, signature and body render correctly at this resolution, and conjuncts such as த்தை and ப்பு look intact. The highlight word chips (உள்ளேறிய, போதை, and so on) are readable.
- **Positive:** "Browse fonts by style" has "My poem" and "Tamil test text" modes, a specimen size slider, and big specimens grouped by style. Each font has Use and Title buttons and a status tag such as "Approved".
- **Issues:**
  - The specimen browser is hidden behind an unmarked box. The primary Font select has no preview.
  - Pairing chips like "Panai title + Noto Serif" are meaningless without a preview.
  - Comparing fonts means scrolling through large specimen cards, with no side-by-side view.
  - Font size has four controls for one value (slider, minus and plus, number box, 14 to 64 chips).
  - The Look tab says font size 64px while the Full poem tab says 50px (probably different outputs, but unexplained).
- **Needs script-rendering tests:** correct shaping for all four of your test phrases, and long Tamil lines.
- **Signature:** "Ajithkumar R." looks small and dim on the canvas. The contrast was not measured.

## F. Colour and background

- The Background tab holds only a collapsed "Backgrounds (39)" box (82px high), and the same item also appears in Look.
- Text colour is a bare colour bar. I saw no HEX or RGB input, no recently used colours, no contrast feedback and no gradient controls in the places I looked. They may exist inside the collapsed Backgrounds or Readability sections, which I did not open.
- Readability status ("0 to fix, 1 to check, 1 tips") is useful but buried in a collapsed row.
- The Elements library thumbnails use a checkerboard background, and names truncate ("Watercolour wash: couple…").

## G. Visual design

- Dark theme with white selected states, consistent 44px controls and good copy. The page also appeared in light theme late in the session, and the sheet stayed readable.
- The look and feel is a stack of identical bordered boxes. Headings and helper text are small and low in contrast (not measured).
- "Pending design review" and "(experimental, off)" labels add noise to the main choice lists.

## H. Journeys (safe parts only)

1. **Basic poster:** a good three-step start, but you can't see the result until Create, and the Create button sits at the bottom of a long page.
2. **Artistic design:** textured background, handwriting font and highlight are all in one 7,377px tab. There are about 8 section jumps and no way to jump between them.
3. **Instagram-ready:** the Format chips (Reel, Story, Poster, Square) are clear. The sizes in Full poem (1080×1920) are clear. Export is the last tab.
4. **Change typography:** possible, but the specimens are hidden in a collapsed box and you need long scrolling to compare.
5. **Customise colours:** text colour exists as a bar. I did not find HEX or contrast feedback, so this is not fully assessed.

## I. Prioritised recommendations

| ID    | Pri | Where                                                        | Evidence                                                                                                                                       | Fix                                                                                                                                           | Effort | Status                   |
| ----- | --- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------ |
| UX-01 | P1  | Look tab                                                     | 7,377px in a 421px sheet, typography at about 5,000px                                                                                          | Split into Look (template, looks), Type, Colour and Surface, Motion, Signature. Add a sticky section chip row.                                | Medium | Confirmed                |
| UX-02 | P1  | Bottom sheet                                                 | Covers 56% of the screen, no snap points                                                                                                       | Three snap heights (peek, half, full) and a pinned mini preview                                                                               | Medium | Confirmed                |
| UX-03 | P1  | Advanced tab bar                                             | 11 tabs overflow. Export is last.                                                                                                              | Group into 4 or 5 tabs and add a fixed Export button                                                                                          | Medium | Confirmed                |
| UX-04 | P1  | Collapsibles                                                 | No chevron, large empty boxes                                                                                                                  | Add chevrons, with state shown (collapsed or open) and a short summary line                                                                   | Low    | Confirmed                |
| UX-05 | P2  | Animation                                                    | Text animation style, Text animation, Text appears, Background motion all overlap, with repeated names (Line by line, Word by word, Soft fade) | One "Text motion" list with a preview, plus a separate "Background motion"                                                                    | Medium | Confirmed                |
| UX-06 | P2  | Fonts                                                        | Native select, specimens hidden, 4 size controls                                                                                               | Make the specimen browser the primary full-screen picker with a pinned preview. Show pairings with sample Tamil. Keep slider plus chips only. | Medium | Confirmed                |
| UX-07 | P2  | Background tab                                               | Near empty, duplicates Look                                                                                                                    | Merge or fill the tab                                                                                                                         | Low    | Confirmed                |
| UX-08 | P2  | Looks                                                        | Templates, 20 look chips and "More looks by family (18)" overlap                                                                               | One look picker with real thumbnails                                                                                                          | Medium | Confirmed                |
| UX-09 | P2  | Readability                                                  | Hidden in a collapsed row                                                                                                                      | Show a status badge on the Type or Colour tab and a sticky chip                                                                               | Low    | Confirmed                |
| UX-10 | P2  | Elements                                                     | Truncated names, checkerboard thumbnails                                                                                                       | Wrap names to 2 lines or show a label sheet. Use neutral thumbnail backgrounds.                                                               | Low    | Confirmed                |
| UX-11 | P2  | Scenes                                                       | 2,992px for 5 scenes, Remove next to Duplicate                                                                                                 | Collapse each scene to a summary. Confirm or undo destructive actions.                                                                        | Medium | Confirm Remove behaviour |
| UX-12 | P2  | Checkboxes                                                   | Bare, misaligned                                                                                                                               | Use the app's toggle component                                                                                                                | Low    | Confirmed                |
| UX-13 | P3  | "Write by Hand (experimental, off)", "Pending design review" | Visual noise                                                                                                                                   | Hide unavailable options, replace badges with one filter                                                                                      | Low    | Confirmed                |
| UX-14 | P3  | Full poem                                                    | "Balanced" selected, caption says "Compact typography"                                                                                         | Verify the logic                                                                                                                              | Low    | Needs validation         |
| UX-15 | P3  | Signature, helper text                                       | Small and dim                                                                                                                                  | Measure against 4.5:1 and raise the size                                                                                                      | Low    | Needs validation         |

## J. Proposed mobile information architecture

1. **Poem and Scenes** (collapsed by default after creation)
2. **Look** (template and mood, Background, Texture and Sky)
3. **Type** (Font, size, spacing, alignment, colour, Highlights, Readability)
4. **Motion** (Text motion, Background motion, Audio)
5. **Output** (Format, Export, Project, Save)

Use chevrons for expandable sections and X only for closing sheets.

## K. Proposed layouts

- **Mobile:** a pinned canvas of about 40% height, a sheet with 3 snap points, a 5-tab row, and a fixed bottom bar with Preview and Export.
- **Tablet and desktop:** a left canvas and a right panel with the same 5 tabs, with no bottom sheet.

## L. Implementation handoff (in order)

1. Add chevrons and state to every collapsible (UX-04).
2. Fix the checkboxes and truncated names (UX-10, UX-12).
3. Merge the Background tab and expose the Readability badge (UX-07, UX-09).
4. Split the Look tab and add a section chip row (UX-01).
5. Regroup the Advanced tabs to 5 and add a fixed Export button (UX-03).
6. Add sheet snap points and a pinned preview (UX-02).
7. Redesign the font picker (UX-06).
8. Unify the motion controls (UX-05) and the look picker (UX-08).
9. Collapse the Scenes cards (UX-11).
10. Run a contrast pass (UX-14, UX-15).

## M. Limitations

- Not inspected: the Story and Feed poster tabs, the content inside the collapsed Backgrounds, Readability and Brand presets sections, native select popups, and the Shortcuts mode.
- The responsive widths (320 to 1280px) were not tested. I did not resize the window, to avoid changing your emulation.
- Contrast was not measured. The screenshots were low resolution.
- Clicks were done by script after real taps failed repeatedly.
- This is browser emulation, not a physical iPhone.

If you want, I can finish the uninspected areas next, or turn this into a handoff document.


Working on it: I'm now opening each collapsed section (Backgrounds, Advanced background controls, Readability, Brand presets, Font browser) in Advanced Studio to read what is inside, then I'll go through Story, Feed poster, Scenes and Shortcuts, the select option lists, contrast, and finally responsive widths. All view-only.

# Poem Motion Studio: full UI/UX audit (mobile emulation, updated)

This report replaces my earlier one. Since then I've inspected both Simple and Advanced Studio, every Advanced tab, the collapsed sections, the Shortcuts dialog, every select's option list, measured contrast and checked accessibility attributes.

I changed nothing in your project. I did not press Export, Render, Save, Reset grading, Remove, Record or Upload. I opened and closed collapsed sections and switched tabs and modes, and I've returned the page to Simple mode, Look tab, sheet collapsed. The page is in Light theme, which I didn't set. I used script clicks, because real taps were unreliable.

## A. Executive summary

**Score: 6/10** (I lowered my earlier 6.5). The product's capability is strong, but the mobile structure works against it.

- **Works well:**
  - The canvas renders Tamil cleanly.
  - The copy is honest ("Saved on this device only", "Advice only, never blocks an export").
  - The font browser shows specimens in your own poem.
  - Targets are mostly 44px or taller, the tab list and dialog are properly labelled, and the page never scrolls sideways.
- **Holds it back:**
  - One bottom sheet holds around 100 controls in a 421px window.
  - The Look tab scrolls 7,377px, and a single opened section is 4,582px.
  - Collapsible sections have no visible indicator.
  - Several controls overlap or are fragmented.
  - There is no way to type a HEX colour.

## B. Inventory inspected

- **Environment:** 440×956 at 3×, iPhone iOS 18.5 UA, touch. The page is 5,144px tall before a poem is open and the top-level document is 1,737px with the studio open.
- **Modes:** Simple (4 sheet tabs), Advanced Studio (11 tabs), Shortcuts (a keyboard-shortcuts dialog, not a workspace).
- **Advanced tabs:** Poem, Scenes, Look, Elements, Background, Audio, Story, Full poem, Feed poster, Project, Export.
- **Collapsed sections inside Look:** More looks by family (18), Backgrounds (39), Advanced background controls, Readability assistant, Brand presets, Browse fonts by style.
- **Controls counted in the open panel:** 11 selects, 26 sliders, 8 text inputs, 3 colour inputs, 5 checkboxes, 1 search field, 1 number input.

## C. Mobile UX

- **Observed, canvas:** the preview is 204×363px with the sheet open, about 46% of the screen width. It is a 9:16 preview, so it stays small beside the sheet. While editing, the sheet's tab row sits at about y475 of 956.
- **Observed, scroll depth:** Look is 7,377px inside a 421px window (about 17 sheet-heights). Typography starts around 5,000px. Opened, "Backgrounds (39)" is 4,582px and "Advanced background controls" is 1,519px (16 sliders).
- **Observed, tab bar:** 11 tabs fill 937px inside a 438px bar. Audio, Story, Full poem, Feed poster, Project and Export start off-screen. Tab buttons all have tabindex 0 (no roving focus), which is unverified for keyboard use.
- **Observed, fragmented actions:** export-type buttons are spread across four tabs (Story renders frames, Feed poster exports posters, Full poem exports posters, Export has Reel and bundles). Save to Admin is in Project, tab 10 of 11.
- **Positive:** no horizontal page scroll. Only the tab bar overflows. The Simple mode (4 tabs) is much calmer than Advanced.
- **Not testable:** the 320 to 1280px widths. Resizing the window did not change the emulated viewport (it stayed 440×956), so I restored the window. Use the DevTools device toolbar for those.

## D. Dropdown and interaction audit

| Control                  | Observed                                                                                                                                                           | Status                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| Collapsible sections (6) | `summary` elements contain no icon, and they render as empty boxes. Bundles of 300 to 4,582px hide behind them.                                                  | Confirmed              |
| Font select              | 13 plain names, no preview. Title font has 16 (adds Oi and Panai), so the two lists differ.                                                                        | Confirmed from options |
| Poem mood select         | 123×18px, far smaller than the 44px used elsewhere                                                                                                                | Confirmed              |
| Texture blending         | Options "normal, multiply, overlay, soft-light" (design jargon)                                                                                                    | Confirmed              |
| Weight select            | 4 options, 44px high                                                                                                                                               | Fine                   |
| Shortcuts dialog         | Proper `role=dialog`, `aria-modal`, labelled, closes with a text "Close" button. It is a keyboard cheat-sheet reachable as a top-level mode on a touch device. | Confirmed              |
| Reduce motion            | Two separate settings with similar names ("Reduce motion" in Look, "Reduce interface motion" in Shortcuts)                                                         | Confirmed              |
| Checkboxes (5)           | Bare browser checkboxes, misaligned to labels                                                                                                                      | Confirmed              |
| Native select popups     | Not opened, so clipping and option spacing are untested                                                                                                            | Not verified           |

## E. Tamil typography

- **Confirmed visually:** the title, body and signature render correctly at screenshot resolution. The highlight word chips are legible.
- **Positive:** the specimen browser ("My poem" and "Tamil test text", specimen size slider, grouped by style, Use and Title buttons, license and "Approved" status).
- **Issues:**
  - The specimen browser is hidden in an unmarked collapsed box, away from the font select.
  - The 10 pairing chips ("Panai title + Noto Serif") have no preview.
  - Font size has 4 controls for one value (slider, minus and plus, number box, 14 to 64 chips).
  - Look says 64px while Full poem says 50px.
  - One of the 5 Tamil text elements lacks a `lang="ta"` ancestor, and the page language is `en`.
- **Content note:** the poem ends with a lone "," line. It shows as a highlight chip and as a "4. ," stanza option in Feed poster. If that comma is unintentional, check the source writing.
- **Needs script-shaping tests:** all four of your test phrases, long lines and small sizes.

## F. Colour and background

- **Confirmed gap:** there are only three native `input[type=color]` pickers (highlight colour 50×27px, overlay colour, text colour). I found no HEX text field, RGB inputs, recent colours, saved palettes, solid-colour presets, gradient picker or contrast feedback tied to the chosen text colour. The 35 solid presets and 12 palettes from your brief are not visible as such.
- **Backgrounds:** 39 items, filtered by Tone (Light & dark, Light, Dark), Favourites and five category chips. There is no search field in this list.
- **Positive:** Advanced background controls are thorough (texture opacity and scale, blending, brightness, contrast, saturation, warmth, blur, vignette, grain, gradient overlay angle and opacity, soft light, edge shadow, Reset grading). They all sit in one 1,519px stack.
- **Readability assistant:** useful (it flagged characters outside Tamil and Latin, plus an Instagram crop tip), but it is hidden inside a collapsed row. The summary line "0 to fix, 1 to check" is the only visible hint.

## G. Visual design and contrast

- **Measured (Light theme):** the lowest text contrast on the page is 8.08:1, and the smallest text is 12px. So my earlier worry about low-contrast helper text is not supported in Light theme. Dark theme not measured, because switching it would change a saved preference.
- **Observed:** consistent 44px controls, a clear selected state, a coherent look. The weakness is density and repetition (everything is the same bordered box).
- **Likely risk, not confirmed:** the focused "Play" button showed `outline: none` with no box-shadow after a script focus. A real keyboard test is needed.

## H. User journeys

1. **Basic poster:** clear in Simple mode, but Create is at the bottom of a long form.
2. **Artistic design:** texture, font, highlight and signature are all in Look, spread over about 7,000px with no jump menu.
3. **Instagram-ready:** Format chips and the Full poem size info are clear, but Export is spread over four tabs.
4. **Change typography:** possible, but specimens are hidden and comparison needs long scrolling.
5. **Customise colours:** weakest journey. There is no HEX entry or contrast feedback near the text colour.

## I. Prioritised recommendations

| ID    | Pri | Where                        | Fix                                                                                                                                     | Effort | Status           |
| ----- | --- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------- |
| UX-01 | P1  | Look tab (7,377px)           | Split into Look, Type, Colour and Surface, Motion, Signature, with a sticky section chip row                                            | Medium | Confirmed        |
| UX-02 | P1  | Collapsibles                 | Add chevron, open or closed state and a one-line summary. Cap nested depth at one level.                                                | Low    | Confirmed        |
| UX-03 | P1  | Advanced tabs                | Cut 11 to 5 (Poem and Scenes, Look, Type, Motion and Audio, Output). Add a fixed Export button.                                         | Medium | Confirmed        |
| UX-04 | P1  | Sheet                        | Snap points (peek, half, full) with a pinned mini preview                                                                               | Medium | Confirmed        |
| UX-05 | P1  | Colour tools                 | Add HEX and RGB fields, recent colours, saved palettes and live contrast feedback for the text colour                                   | Medium | Confirmed gap    |
| UX-06 | P2  | Export                       | One Output tab for Reel, Story, Poster, Carousel. Remove the repeated export buttons from other tabs.                                   | Medium | Confirmed        |
| UX-07 | P2  | Animation                    | One "Text motion" list with preview (merge Text animation style, Text animation, Text appears) and a separate "Background motion"       | Medium | Confirmed        |
| UX-08 | P2  | Backgrounds                  | Add search, a 2-column preview grid and a larger tap area. Keep Tone and Favourites.                                                    | Medium | Confirmed        |
| UX-09 | P2  | Fonts                        | Make the specimen browser the primary picker, with pairing previews, one size control                                                   | Medium | Confirmed        |
| UX-10 | P2  | Readability                  | Move to a tab badge or sticky chip                                                                                                      | Low    | Confirmed        |
| UX-11 | P2  | Background tab               | Merge with Look or make it the real home for backgrounds                                                                                | Low    | Confirmed        |
| UX-12 | P2  | Looks                        | Merge templates, 20 look chips and "More looks by family (18)" into one picker with thumbnails                                          | Medium | Confirmed        |
| UX-13 | P2  | Elements                     | Wrap names, use neutral thumbnails (names truncate, checkerboard backgrounds)                                                           | Low    | Confirmed        |
| UX-14 | P2  | Scenes                       | Collapse each scene to a summary. Confirm destructive actions (Remove behaviour not tested).                                            | Medium | Needs validation |
| UX-15 | P2  | Small targets                | Poem mood select (18px high) and highlight colour swatch (27px high) to 44px                                                            | Low    | Confirmed        |
| UX-16 | P3  | Checkboxes, Reduce motion x2 | Use toggles, unify the two reduce-motion settings                                                                                       | Low    | Confirmed        |
| UX-17 | P3  | Shortcuts                    | Hide on touch devices or move into a menu                                                                                               | Low    | Confirmed        |
| UX-18 | P3  | Labels                       | Plain Tamil-friendly names instead of "multiply / soft-light", drop "Pending design review" badges and the "(experimental, off)" option | Low    | Confirmed        |
| UX-19 | P3  | Tabs and focus               | Use roving tabindex and a visible focus ring, set `lang="ta"` on all Tamil text                                                       | Low    | Needs validation |

## J. Proposed mobile information architecture

1. **Poem and Scenes** (summary row once created)
2. **Look:** template and mood, Backgrounds, Texture and Sky, Elements
3. **Type:** Font, size, spacing, alignment, colour, Highlights, Signature, Readability badge
4. **Motion:** Text motion, Background motion, Audio
5. **Output:** formats, Export, Project, Save

Use chevrons for expandable sections, X only for closing sheets, and a fixed bottom bar with Preview and Export.

## K. Proposed layouts

- **Mobile:** pinned canvas about 40% of the height, a three-snap sheet, five tabs, and a section chip row inside Look and Type.
- **Tablet and desktop:** a left canvas with a right panel using the same five tabs, no bottom sheet.

## L. Implementation handoff (in order)

1. Collapsible indicators and summaries (UX-02).
2. Target sizes, checkboxes and label cleanup (UX-15, UX-16, UX-18).
3. Merge duplicates: Background tab, looks, Readability badge (UX-10, UX-11, UX-12).
4. Split Look and regroup tabs (UX-01, UX-03).
5. Sheet snap points and pinned preview (UX-04).
6. Colour tools (UX-05) and font picker (UX-09).
7. Unify motion and export (UX-06, UX-07).
8. Backgrounds search and grid (UX-08).
9. Accessibility pass (UX-19).

## M. Limitations

- Responsive widths 320 to 1280px were not testable here (resizing did not change the emulated viewport).
- Dark theme contrast, native select popups, real keyboard and screen-reader behaviour, and the Elements layer controls (no elements added) were not tested.
- I did not press destructive or output buttons, so Remove, Reset grading, Record, Upload, Save and all exports are unverified.
- The Audio tab was read as text only.
- This is browser emulation, not a physical iPhone.

I can turn this into a handoff document for your coding agent, or test the remaining widths if you use the DevTools device toolbar and tell me when each one is set.


Yes, I had already inspected Advanced Studio, but I've now gone back through all 11 tabs visually on the live page. I left it in Advanced Studio on the Elements tab, as you had it.

**The new findings from this pass:**

- **The tab bar jumps around (P1, measured).** The sheet resizes to fit each tab, so the tab row sits at a different height depending on the tab:

  | Tab                                                    | Tab row position |
  | ------------------------------------------------------ | ---------------- |
  | Scenes, Look, Elements, Full poem, Feed poster, Export | y475             |
  | Poem                                                   | y530             |
  | Project                                                | y710             |
  | Audio                                                  | y728             |
  | Story                                                  | y748             |
  | Background                                             | y814             |

  Tapping a short tab moves the whole tab bar down by up to 339px of a 956px screen. A thumb that just tapped Background then has to chase the bar to reach Look. Keep the tab row at a fixed position, or give the sheet a fixed height.
- **The canvas can be fully hidden.** At the top of the page, the open sheet and the poem header cover the preview entirely. You have to scroll the page to see the artwork. Pin a mini preview above the sheet.
- **Background tab (confirmed visually):** it contains one empty-looking box, "Backgrounds (39)", about 80px high. The same list opens to 4,582px inside the box, so the tab looks empty until you tap the box.
- **Project tab:** it has a name field and a full-width black "Save project to Admin" button, with the note "Not saved to Admin. A recovery copy is kept on this device only." It's clear, but it is tab 10 of 11 and off-screen at first. I did not press it.
- **Feed poster tab:** all four stanzas are pre-ticked, including "4. ,", a lone comma. The lone comma is from your poem text, so check the source writing. Stanza labels are truncated ("1. உள்ளேறிய …"), so you can't tell which stanza is which.
- **Poem tab:** the text is read-only (from your Portfolio) and shows the lone "," at the end too.
- **Story and Audio tabs:** both are short. Story has "Render PNG frames" and "Render JPEG frames", and Audio has "Upload audio" and "Record recitation". I did not press any of them.
- **Export, Full poem, Scenes, Elements:** these match my earlier report (Export buttons are repeated across Story, Feed poster, Full poem and Export).

My earlier report's scores and recommendations still hold. Add this to the P1 list:

| ID    | Pri | Fix                                                                                                                   | Effort |
| ----- | --- | --------------------------------------------------------------------------------------------------------------------- | ------ |
| UX-20 | P1  | Fixed tab-bar position (or fixed sheet height), a pinned mini preview, and a persistent canvas when the sheet is open | Medium |

I can fold this into a single handoff document for your coding agent if you'd like.
