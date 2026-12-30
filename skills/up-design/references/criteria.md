# Static design criteria

Score item by item with evidence (screenshot region or `file:line`); every gap needs a fix with real numbers. A conflicting project rule wins; list the conflict in the report.

Two handling classes:

- **Auto-fix**: objective, measurable; fix directly (merged into the report's 「穩定性」).
- **Report-only**: taste or redesign; not changed automatically; listed in the report's 「設計建議（未套用）」.

## Typography

Auto-fix:

- At most 2 font families; ≤3 weights; no faux bold / italic: a weight or italic the page uses but never loads is synthesized by the browser, so load it or set `font-synthesis: none` (auto-fix only when the face is confirmed missing). `font-variant: small-caps` or shrunken capitals on a font without a real `smcp` face is fake small caps (report-only).
- Body 16–20px, line-height 1.5–1.7, line length 45–75ch; headings line-height 1.0–1.25. At atmosphere density ≥7 (`system-drift.md` §4) body size and line length are report-only (a 14px dashboard is a choice; the 16px touch input rule, ux-rules §5, still holds). Latin display text ≥ 80px with tighter leading or tracking is not a gap.
- `font-display: swap` with a metric-matched fallback (`size-adjust` and `*-override` generated from the font files, never guessed; no generator tool or framework font loader → 「未解決」, stress-mobile §4), so the swap does not shift layout. `font-display: block` (invisible text, then a jump) → `swap`.
- CJK: dedicated CJK fallback, line-height ≥1.7, no mixed punctuation widths.
- Latin display headings (≥ ~32px): letter-spacing ≈ -0.02em; CJK headings stay 0 (negative tracking crowds glyphs). Text ≤12px never gets negative tracking: reset it to 0 (small text wants 0 to slightly positive). Skip manual tracking when the family is `system-ui`, `-apple-system` or SF (the OS already tracks by size); a variable font with an `opsz` axis wants `font-optical-sizing: auto` instead (report-only).

Report-only: headings at one fixed size that could scale fluidly with `clamp()` (it changes their size on some widths); type-scale steps closer than 1.25× (probe `heading_scale`); an h1 over 3 lines below 768px or over 2 from 768px, or an h2 over 2 lines from 1024px (probe `heading_lines`); more than 3 font sizes on one screen or section (per screen; project-wide count: `system-drift.md` §2; try weight, color, case or spacing before another size), or one text role (title, body, label, value, action, metadata) styled differently in different places; whether the display / body pairing is intentional, not default system fonts; a number split from its unit, a shortcut (`⌘ K`) or a multi-word brand name split across a line break (use `&nbsp;`); a last line holding one short word (suggest `text-wrap: pretty`; multi-line headings `text-wrap: balance`; not auto-fix because it changes line breaks the step 4.3 screenshots compare).

## Whitespace

Auto-fix:

- Spacing on one 4/8px scale: an exact-value token swap only (`system-drift.md` §3); a value off the scale (`13px`) moves pixels, so it is report-only. Section padding consistent; gutter / margin consistent.
- No crowded edges.

Report-only: gaps inside a group not clearly tighter than the gaps between groups (grouping by proximity fails); whether section padding is generous enough (e.g. desktop 96–160px; at atmosphere density ≥7 (`system-drift.md` §4) expect tighter, 48–96px, and do not suggest more), whether whitespace looks deliberate or unfinished.

## Visual hierarchy

Report-only (all taste):

- One focal point per viewport, nothing competing with the main visual; supporting items (dividers, quiet backgrounds, metadata) sit visibly quieter than primary ones; reading order matches importance.
- ≤3 emphasis levels; primary CTA recognizable at a glance, secondary clearly weaker; at most 1–2 primary-styled buttons per view (the probe's `consistency.buttons.groups` shows the looks; read which is primary). Action weight matches consequence: the forward step is strongest, a destructive action is set apart and never wears the primary style.
- Nested radii: an inner element's radius = outer radius − the gap between them (not below ~6px for visible corners); equal radii on both look loose.
- Optical correction: an icon in a circle, a play triangle or a button label that is mathematically centered but looks off needs an eye-tuned offset.
- At atmosphere density ≥8, a data-first screen legitimately has several focal regions; judge reading order and emphasis levels, not the single-focal-point rule.

## Subtraction

Report-only (removing text or elements changes content, never auto-fix):

- Taglines, helper text and secondary labels that restate what the control, heading or value already says. If the screen only makes sense with them, the fix is the layout (grouping, order, a clearer primary label), not more words. Name each one with `file:line` and what to delete or restructure.
- Skip text that carries information the UI cannot: a format hint on an input, a unit, an error cause, a consequence of a destructive action (ux-rules §6, §11).

## Color

Auto-fix:

- Colors come from tokens, no hard-coded values (an exact-value swap is safe; evidence and non-exact cases: `system-drift.md` §2–3); if dark mode is supported, it is re-tuned, not inverted. A literal palette class with no `dark:` pair in such a project (`bg-white`, `text-gray-900`) swaps to the matching semantic token (`bg-background`, `text-foreground`) only when that token resolves to the same light-mode value (no pixel changes, `system-drift.md` §3); otherwise report it.
- Fade-out gradients (scroll edges, image overlays) show no visible band: add stops along an ease curve, not a 2-stop linear. Stops are alpha steps of the token color (`color-mix(in srgb, var(--token) 40%, transparent)`) or the fade is a `mask-image` gradient, never literal colors.

Report-only: ratio of 1 primary, 1 accent, neutrals (accent ≈10%); avoid default template palettes (white background with purple gradient); in dark mode a popover, dialog or card surface that is not lighter than `--background` and has no border (depth disappears); white-background logos, screenshots or PNGs shown unchanged under a dark theme glare: suggest a dark `<picture>` source (`media="(prefers-color-scheme: dark)"`) or a slight dimming (pixels change, so no probe key); photographs on one page whose color temperature or lighting visibly clash (suggest one grade, or replacing the outlier); one color, one meaning (the accent or link color also styling non-interactive text, a status color used as decoration, so a user cannot tell what is clickable or what is an alert).

## Responsive (375 / 768 / 1024 / 1440, plus 320 reflow)

Auto-fix:

- No horizontal scroll at any width (320px included); no clipped or overlapping content.
- Images crop per breakpoint; line length stays in range (density ≥7: see Typography); fixed elements do not eat the viewport.

Report-only: whether the layout is rearranged by design or merely shrunk; text on a photo, whose contrast and subject overlap are judged at 375, 768 and 1440 separately (each crop puts other pixels behind it; fix with `object-position`, a local gradient or text beside the picture, not a flat veil).

## Originality

Report-only:

- At least one distinctive idea a template cannot produce (layout, type treatment, illustration, interaction concept).
- Consistent visual language; not a template layout (`design-judgment.md` §6 template tells).
- Originality must not cost readability, accessibility or AdSense policy.
