# Design judgment

Contents: 1 Should it animate · 2 Easing and duration · 3 Component polish · 4 Interruptibility · 5 Springs and gestures · 6 Materials and depth · 7 Motion performance · 8 Reduced motion · 9 Static design

Judgment baseline for the whole up-design run: how to diagnose and fix static design, interaction polish and motion taste.
Read once at the start of the run; project rules and ux-rules outrank it.

It adds only what `ux-rules.md` and `criteria.md` lack; where they cover a point it says `see ux-rules §N`. Project tokens (easing, duration, radius, fonts) replace every default value here, being the user's explicit choice. Items tagged or listed under **[report-only]** are taste or redesign: list them in 設計建議（未套用） with a concrete alternative; don't edit code. Everything else is fix-eligible within up-design's boundaries (in-scope files, no new dependency or component).

## 1. Should it animate

Decide in order; stop at the first "no".

1. **Frequency.** High-frequency and keyboard-triggered actions: see ux-rules §12. Surfaces used tens of times a day (hover, list navigation): remove motion or cut it to a color/opacity change, because repetition turns any delay into friction. Keep delight for rare or first-time moments (onboarding, finishing setup).
2. **Purpose.** Keep motion only for spatial consistency (enter and exit along one path), state indication (a morph shows what changed), explanation, feedback (a press confirms input), or preventing a jarring jump. "Looks nice" on a frequent surface is a removal candidate.
3. **Easing**, then **duration** (section 2).

Match motion to the product (work tool: crisp and fast; playful consumer app: softer) and keep one mood app-wide; mixed styles read as unfinished.

**Atmosphere motion dial** (`system-drift.md` §4; user-stated or product-type default, never read from the current animation): at ≤3, adding motion needs a clearer purpose: keep to feedback and state changes, no entrances, no delight. It only raises the bar for adding; it never lowers the bar for removal.

## 2. Easing and duration

Concrete curves and durations: `motion-audit.md` §C (diagnosis), `motion-build.md` A5 (implementation), `motion-review.md` 3.2–3.3 (verification). Principles:

- Easing (curves: `motion-build.md` A5; built-in `ease-out` / `ease-in-out` keywords are too weak for deliberate motion, use the project token or the A5 curve): entering or exiting → the ease-out curve; moving or morphing on screen → the ease-in-out curve; hover and color → `ease`; constant motion (marquee, progress) → linear; unsure → the ease-out curve. `ease-in` on UI starts slow exactly when the user is watching, so it feels slower than ease-out at the same duration.
- Keep UI motion under 300ms except modals, drawers, sheets and toasts; shorter motion (and a faster spinner) makes the app feel faster at identical load time.
- Make exit faster than enter (e.g. 250ms in, 200ms out): the user has already decided to leave.
- Be slow where the user decides, fast where the system responds: hold-to-confirm: values in `motion-build.md` D8, behavior in ux-rules §7.

## 3. Component polish

Press scale, entrance from `scale(0.95)`, trigger `transform-origin`, tooltip groups, `transition: all`, blur-masked crossfade, percentage offsets, `clip-path` reveals and stagger: see `motion-build.md` A4, B and D1–D9.

## 4. Interruptibility

See `motion-build.md` A6 and `motion-review.md` 3.5.

## 5. Physical feel: springs and gestures

Use physical-feel motion only where the user's hand drives it (drag, swipe, sheet, fling, momentum carousel) or one element must feel alive; elsewhere use critically damped springs or ease-out.

**Restraint rule:** bounce only after a gesture that carried momentum. Overshoot on a flicked card feels right; on a menu that just opened it feels wrong, and a UI where everything overshoots feels toy-like and slow. Remove bounce with no fling before it.

**Scope:** up-design adds no dependency and hand-writes no gesture (ux-rules §7). Apply these values only when the project already ships a spring or gesture library, or to judge gesture code already in scope; a fix needing a library goes to 未解決. Gesture mechanics: `motion-build.md` C.

| Interaction                     | Damping ratio      | Response (s) |
| ------------------------------- | ------------------ | ------------ |
| Default UI                      | 1.0 (no overshoot) | 0.3–0.4      |
| Move / reposition               | 1.0                | 0.4          |
| Rotation                        | 0.8                | 0.4          |
| Drawer / sheet released by drag | 0.8                | 0.3          |
| Settle after a flick            | ~0.8               | 0.3–0.4      |

- Response is not duration; settle time emerges from the parameters. In bounce/duration APIs default to `bounce: 0, duration: 0.4`; `bounce` 0.1–0.3 only after momentum or on a deliberately playful component (drag-release values: `motion-build.md` C). A physics `damping` coefficient is not the damping ratio; don't mix their numbers.
- Smooth decorative pointer tracking (cursor tilt, parallax) through a spring (e.g. stiffness 100, damping 10); raw 1:1 mapping feels mechanical. Functional data displays get no such motion.
- Run 2D motion as separate X and Y springs; one spring on the distance desyncs when axis velocities differ.

## 6. Materials and depth

Judge existing translucent surfaces; turning opaque chrome translucent is a redesign **[report-only]**.

- Glass belongs on floating chrome (nav bar, popover, sheet), not on content: `backdrop-filter` / `backdrop-blur` on cards, list rows or the page background is a finding. A few glass surfaces per view, never layered. Clear glass over bright media needs a dark dim layer behind it (about 35%).
- Don't stack a light translucent surface on another; legibility collapses. Solidify one layer.
- Text over blur: no flat mid-gray; raise contrast, slightly heavier weight, small letter-spacing bump (floor: ux-rules §13). Put color on a solid layer.
- Bigger surfaces read thicker (stronger blur, deeper shadow) than chips; shadow heavier over busy content, lighter over plain.
- Modal task → dim scrim, background pushed back. Non-blocking parallel panel → translucency or offset, no scrim, so flow isn't broken.
- Glass surfaces enter by animating blur and scale together, not opacity alone, so they read as material arriving (mind blur cost); under `prefers-reduced-motion` the entry is a plain fade with no blur, scale or depth (auto-fix: add the branch).
- Honor `prefers-reduced-transparency: reduce` (opaque background, no blur) and `prefers-contrast: more` (near-solid background, defined border); translucency is where these users lose legibility first. Grep `backdrop-filter` / `backdrop-blur` with no `prefers-reduced-transparency` branch: adding `@media (prefers-reduced-transparency: reduce)` with an existing surface token and `backdrop-filter: none` changes nothing for default users (auto-fix; no fitting token → suggestion). The `prefers-contrast` branch is report-only.
- Highlights and shadows on one page agree on a single light source from above; a shadow cast sideways or upward on one card is a finding **[report-only]**.
- Sticky header over scrolling content: a short fade or blur mask beats a 1px divider **[report-only]**.

## 7. Motion performance

See `motion-audit.md` §A and `motion-review.md` 3.7.

## 8. Reduced motion and comfort

- Reduced motion: see ux-rules §12 and §7. Gentler, not none.
- Avoid full-viewport moving backgrounds and slow loops near 0.2 Hz (one cycle per ~5s); both cause vestibular discomfort. Ease theme switches instead of jumping brightness.

## 9. Static design: intent over template

**Screen job.** For each in-scope route write one sentence: the screen's single job, and the most characteristic thing about it, from its code, screenshots and copy (the report's 「畫面任務」). Originality and hierarchy are judged against it. A fragment or wireframe that cannot show it → record that as a limit, not a gap; a screen whose job cannot be stated in one sentence is itself a hierarchy finding. Landing page, atmosphere density below 7: the first viewport (h1 plus lead) says what is offered and to whom, and holds one concrete fact (a price, place, number or date); a heading that is only a section label (「我們的服務」, "Our rooms") over marketing copy is a lead. Report-only.

**Specificity test** for every report-only item before it goes in the report: would the same sentence fit an unrelated product? Then it is a default, not a diagnosis. Rewrite it around this product's own element, content and value, or drop it. "Make the hero more distinctive" fails; "the hero shows a stock dashboard screenshot while the product's real differentiator, the live queue view at `QueueBoard.tsx`, sits below the fold" passes. For copy add the **rival-name test**: put a competitor's name into the h1, sub-line and section headings; if each still reads true it is generic, so rewrite it around this product's own content or list the question the user must answer.

**Subtraction test.** Against the screen job, ask of each element and line of copy: if it were removed, would the screen still do its job? Yes → candidate to remove. Cluster candidates by kind (decorative cards, repeated labels, badges, dividers, stat blocks) and report the cluster with `file:line` and the screen-job reason, not a percentage target. A fixed quota ("remove 75%") makes the judgment arbitrary. Report-only, because it changes content. Never a candidate: anything a ux-rules gap, an accessibility need or the preserve list protects. Text-level cases are in `criteria.md` › Subtraction.

Measurable checks live in `criteria.md`; this section judges intent. A trait the project's DESIGN.md or tokens deliberately choose is not a gap.

Fix-eligible:

- Inconsistent section spacing often comes from conflicting selector specificity (a section class and an element class both setting padding/margin). Fix the source; another override compounds it.
- Serif body text gets slightly more line-height than sans, within criteria.md ranges.
- Results reuse the action's verb (button "Publish" → toast "Published") so the vocabulary teaches the flow (ux-rules §11). Empty states point to the next action; errors say what happened and how to fix it, without apology (ux-rules §4, §6).

At atmosphere variance ≤3, skip the layout-originality and asymmetry suggestions below (they would contradict the intended calm); template-tell and decoration items still apply. At density ≥8, prefer dividers or whitespace over cards and tabular or mono digits; at density ≤3, generous section padding is expected.

**[report-only]**, each with a concrete alternative (element, value, location), never "make it more distinctive":

- Template tells (defaults, not choices): cream ~#F4F1EA + high-contrast serif + terracotta ~#D97757; near-black + one acid-green or vermilion accent; broadsheet hairlines, zero radius, dense columns; SaaS-card kit (identical rounded cards, one radius for every level, the same `rgba(0,0,0,.1)` shadow, gradient washes); template chrome (tracked all-caps eyebrow over each heading, `A · B · C` meta, `WORD — fragment` labels, #0B0B0B/#111 as black, monospace data labels, `→` appended to links and buttons; a callout with a colored left border plus rounded corners); a colored glow behind a card, device or screenshot (shadow blur ≥24px, or a radial blob; animated glow: `motion-audit.md` §B); an unchosen default face (Inter, Roboto, Open Sans, Lato, Montserrat, Poppins, Space Grotesk, Plus Jakarta Sans) or an accent near OKLCH hue 270–330 (the stock purple), unless `DESIGN.md` or the tokens name it.
- Borders used before space and surface color; group with spacing or a background tint first, and keep any remaining border as light as it can be.
- One word in a headline accented by italic, bold or color; all-caps labels (restating labels: `criteria.md` › Subtraction).
- Numbered markers (01 / 02 / 03) or other structural devices on content that isn't a sequence; borders, dividers, eyebrows and numbers should encode information, not decorate.
- Hero defaulting to big number + small label + stats + gradient accent; suggest opening with the subject's most characteristic thing (real content, live demo, image).
- Fade-and-slide-up on every section and hover transitions on every card read as generated; suggest one orchestrated moment per page. Remove in the removal phase only what fails section 1's frequency or purpose test.
- Typefaces not chosen for the subject (default faces: template tells above); two families should be clearly distinct; display type as an active design element.
- Boldness spread everywhere: suggest one memorable element with everything around it quiet; removal candidates come from the Subtraction test above.
- Labels named after system internals instead of what users manage ("webhook config" vs "notifications"); navigation items named for their content ("Library", "Invoices") rather than vague umbrellas ("Home", "Dashboard") when the screen holds one kind of thing.
- A screen that cannot answer where am I, where can I go, what is here and how do I get out (current-location marking, a visible way back or home, a title).

Verify changed motion at 2–5× slower playback or frame by frame. Touch gestures need a real device; without one, mark 未驗證.
