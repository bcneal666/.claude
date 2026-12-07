# Static design criteria

During diagnosis, score item by item with evidence (screenshot region or `file:line`). Every gap needs a fix with real numbers. When the project's own rules conflict with a criterion, the project rule wins; list the conflict in the report.

Two handling classes:

- **Auto-fix**: objective, measurable; fix directly (merged into the report's 「穩定性」).
- **Report-only**: taste or redesign; not changed automatically; listed in the report's 「設計建議（未套用）」.

## Typography

Auto-fix:

- At most 2 font families; ≤3 weights; no faux bold / italic.
- Body 16–20px, line-height 1.5–1.7, line length 45–75ch; headings line-height 1.0–1.25.
- `font-display: swap` with a metric-matched fallback (`size-adjust` and `*-override` generated from the font files, never guessed; no generator tool or framework font loader → 「未解決」, stress-mobile §4), so the swap does not shift layout; tabular numbers for aligned digits.
- CJK: dedicated CJK fallback, line-height ≥1.7, no mixed punctuation widths.
- Each type-scale step ≥1.25×; headings scale fluidly with `clamp()`.
- Latin display headings (≥ ~32px): letter-spacing ≈ -0.02em; CJK headings stay 0 (negative tracking crowds glyphs).

Report-only: whether the display / body pairing is intentional, not default system fonts.

## Whitespace

Auto-fix:

- Spacing sits on one 4/8px scale; section padding consistent; gutter / margin consistent.
- No crowded edges.

Report-only: whether section padding is generous enough (e.g. desktop 96–160px; at atmosphere density ≥7 (`system-drift.md` §4) expect tighter, 48–96px, and do not suggest more), whether whitespace looks deliberate or unfinished.

## Visual hierarchy

Report-only (all taste):

- One focal point per viewport; reading order matches importance.
- ≤3 emphasis levels; primary CTA recognizable at a glance, secondary clearly weaker.
- Nothing competes with the main visual.
- At atmosphere density ≥8, a data-first screen legitimately has several focal regions; judge reading order and emphasis levels, not the single-focal-point rule.

## Color

Auto-fix:

- Colors come from tokens, no hard-coded values (an exact-value swap is safe; evidence and non-exact cases: `system-drift.md` §2–3); if dark mode is supported, it is re-tuned, not inverted.
- Fade-out gradients (scroll edges, image overlays) show no visible band: add stops along an ease curve, not a 2-stop linear. Stops are alpha steps of the token color (`color-mix(in srgb, var(--token) 40%, transparent)`) or the fade is a `mask-image` gradient, never literal colors.

Report-only: ratio of 1 primary, 1 accent, neutrals (accent ≈10%); avoid default template palettes (white background with purple gradient).

## Responsive (375 / 768 / 1024 / 1440, plus 320 reflow)

Auto-fix:

- No horizontal scroll at any width (320px included); no clipped or overlapping content.
- Images crop per breakpoint; line length stays in range; fixed elements do not eat the viewport.

Report-only: whether the layout is rearranged by design or merely shrunk.

## Originality

Report-only:

- At least one distinctive idea a template cannot produce (layout, type treatment, illustration, interaction concept).
- Consistent visual language; not the common hero + three cards + footer layout.
- Originality must not cost readability, accessibility or AdSense policy.
