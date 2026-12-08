# Rendered-page checks

What the code cannot show: the computed result in a real browser. One probe script measures it; the agent judges and routes the findings. Diagnosis only; step 3 applies the fixes in section 4.

## Contents

1. Run the probe
2. What it reports and how to read it
3. Resource budget
4. Handling: fix, report, unresolved
5. Fallback without a browser

## 1. Run the probe

At "Screen verification", after the screenshots at 375 and 1440 (same page state, `prefers-reduced-motion: reduce`), per in-scope route:

```bash
agent-browser eval --stdin < <skill-dir>/assets/probe.js > <scratchpad>/probe-<route>-<width>.json
```

Step 2 results are the baseline; step 4.3 reruns the identical command and compares finding counts per section. A count that rose, or a new selector, is a regression (fix once, then list as 「未解決」). The probe changes nothing in the page.

Findings are leads. The scan is heuristic (a gradient hides a backdrop, an intentional variant looks like drift): open each `selector` and `box` in the screenshot or code before it becomes a gap. Never report a probe line without having looked.

Quick mode: probe only routes that contain in-scope files. A route the quick scope does not touch keeps its last result; do not claim it was checked.

## 2. What it reports and how to read it

`consistency`

| Key                      | Flag when                                       | Note                                                                                                                                                                                                                      |
| ------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `buttons`                | `looks` > 3, or `row_height_mismatch` non-empty | Look = background, border, radius, height, font size. Variants chosen by the design system (primary, secondary, ghost, destructive) are 3 or fewer; more means drift. A row of buttons at two heights is always a finding |
| `text_links`             | `looks` ≥ 3                                     | Inline links in running text: color, underline, weight                                                                                                                                                                    |
| `heading_scale`          | any entry                                       | Adjacent heading levels closer than 1.25× (criteria.md Typography)                                                                                                                                                        |
| `misaligned_lists`       | any entry                                       | Stacked siblings whose left edges differ by 1–8px: a sub-grid mistake, not a design choice                                                                                                                                |
| `nested_boxes`           | any entry                                       | A bordered / shadowed / filled box inside two others (card in card in card)                                                                                                                                               |
| `caption_touching_image` | any entry                                       | Caption under 4px from its picture. A gap of 3–4px from the inline-image baseline is the usual cause                                                                                                                      |
| `low_contrast`           | any entry                                       | Text under 4.5:1 (3:1 large) against its opaque backdrop. Text over images or gradients is skipped, not passed: check it by eye                                                                                           |
| `small_tap_targets`      | any entry at width < 768                        | Under 44×44; inline text links are exempt; ux-rules §5 holds the spacing rule                                                                                                                                             |
| `small_text`             | any entry                                       | Text under 12px, or weight ≤300 under 18px (thin strokes break up at small sizes). Report-only: changing a size changes the layout                                                                                        |
| `low_contrast_ui`        | any entry                                       | Non-text contrast (WCAG 1.4.11). `FAIL`: a text field whose border and fill both sit under 3:1 against its surroundings. `WARN`: a borderless button fill under 1.3:1. Focus rings are not measured here (ux-rules §13)  |

`leftovers`: `lorem`, `placeholder_brackets`, `template_tokens`, `todo_markers`, `markdown_residue`, `chat_residue`, `broken_images`. Any hit is a finding.

`links`: `dead_hash` (`href="#"`), `missing_anchor` (`#id` with no target), `javascript_void`, `vague_text` (a link whose whole text is 「點這裡」「更多」, "here", "read more", so it says nothing out of context; button-styled links belong to the copy check).

`resources` and `copy`: sections 3 and `ux-rules.md` §11.

## 3. Resource budget

Thresholds adapted from a published landing-page budget; WARN above the first number, FAIL above the second. Counts are exact on any build; bytes only mean something on a production build or preview (`verdicts.bytes` reads 「未驗證（dev build）」 when the probe sees a dev server: no compression, no tree-shaking).

| Check                                             | WARN      | FAIL      |
| ------------------------------------------------- | --------- | --------- |
| Requests                                          | 60        | 110       |
| Font families / font files                        | 2 / 4     | 3 / 6     |
| Oversized images (natural width over 2.2× shown)  | 1         | 4         |
| Images without `width`/`height` or `aspect-ratio` | 1         | 4         |
| Upscaled images (shown × DPR over 1.33× natural)  | 1         | 4         |
| Largest single image (KiB)                        | 350       | 700       |
| Font bytes (KiB)                                  | 160       | 320       |
| JS / CSS (KiB, transferred)                       | 450 / 120 | 900 / 250 |
| Images total (KiB)                                | 1200      | 2400      |
| Total transfer (KiB)                              | 1500      | 3000      |

Probe `resources` also reports two leads with no threshold. `hero_no_fetchpriority`: the largest image starting in the first viewport has no `fetchpriority="high"`. `fonts_failed`: a family that visible text asks for first, declared with `@font-face`, none of whose faces loaded (404, wrong path, blocked); system fonts never appear here. The byte rows (largest image, fonts) follow `verdicts.bytes`: 「未驗證（dev build）」 off a production build. Upscaled images are judged at the probe's `viewport.dpr`; a 1× file at DPR 2 is blurry too, so say which DPR the run used.

`size_unknown_requests` > 0 means cross-origin files without `Timing-Allow-Origin`: the byte totals undercount, say so. `below_fold_not_lazy` and `above_fold_lazy` feed the ux-rules §9 image rules (below the fold lazy, the hero not).

Layout shift is not in the probe; it stays in `stress-mobile.md` §4. Animation cost stays in `motion-audit.md` §A. This section is page weight only.

Record the counts and verdicts in the report's 「渲染實測」 table and the resource counts in `perf-baseline.md`, with the build type (dev or production) as part of the method: dev and production numbers are never compared.

## 4. Handling: fix, report, unresolved

**Auto-fix (「穩定性」), in-scope files, no new dependency:**

- Image with no size: add `width` and `height` of the real file, or `aspect-ratio` on its box. The attributes fix the height, so without `height: auto; max-width: 100%` (a CSS reset or Tailwind preflight) the picture squashes in a narrower container: check for it. A global reset is out of scope in quick mode, so put `height: auto` on the element's own in-scope class, or report it when there is none. Below the fold without `loading="lazy"`: add it; above the fold with it: remove it.
- Low contrast where a project token with enough contrast already exists for that role (text on that surface): swap to that token. No suitable token → suggestion, not a new color.
- `href="#"` used as a button: make it a `<button type="button">`. `javascript:void(0)`: same.
- `#id` with no target when exactly one element obviously matches (a section titled the same, an id differing by case or a dash): point the link at it.
- Tap target under 44px: enlarge the hit area with padding, `pointer-coarse:`, or an invisible `::before` hitbox (`position: absolute; inset: -Npx`, which leaves layout and the visual size untouched; ux-rules §5).
- `low_contrast_ui` where a project token with enough contrast exists for that role (border, input edge): swap to it. No suitable token → suggestion, not a new color.
- Hero image without `fetchpriority="high"` (and not `loading="lazy"`): add the attribute.

**Report only (「設計建議（未套用）」):** button looks, text-link looks, heading scale, misaligned lists, nested boxes, caption gap (each with the target value and places), small text, vague link text, failed fonts (a path or file only the user can supply), and copy tells.

**Report only (「診斷」), never edit:** leftovers. Lorem, `[Company Name]`, TODO text and chat residue need real content only the user has; inventing it is worse than leaving it. A broken image needs an asset: list the `src`. So does an upscaled image: list `src`, shown size and the width a sharp version needs.

**「未解決」:** oversized images and font files over budget (need new assets), bundle weight (needs a build change), missing anchors with no obvious target, anything needing a new dependency.

## 5. Fallback without a browser

No dev server or no `agent-browser`: the consistency, contrast and resource sections are 「未驗證（無畫面）」, never pass. Leftovers and links still run from code:

```bash
grep -rnEi 'lorem ipsum|dolor sit amet|\{\{[^}]+\}\}|\[(company|brand|your|insert)[^]]*\]|TODO|TBD|待補|待填' <in-scope files>
grep -rnE 'href="#"|href=\{?"#"\}?|javascript:void' <in-scope files>
grep -rnP '<img(?![^>]*\bwidth=)' <in-scope files>
grep -rnP '<link(?=[^>]*rel=.preload)(?=[^>]*as=.font)(?![^>]*crossorigin)' <in-scope files>
grep -rnE 'font-display:\s*block' <in-scope files>
grep -rnP '<iframe(?![^>]*(width=|style=|class=))' <in-scope files>
```

Code-level results are leads for the same handling, marked 「來源：程式碼」.
