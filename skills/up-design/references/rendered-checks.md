# Rendered-page checks

What the code cannot show: the computed result in a real browser. One probe script measures it; the agent judges and routes the findings. Diagnosis only; step 3 applies the fixes in section 4.

## Contents

0. Screen verification procedure
1. Run the probe
2. What it reports and how to read it
3. Resource budget
4. Handling: fix, report, unresolved
5. Fallback without a browser

## 0. Screen verification procedure

Run at step 2 (baseline) and step 4 (final) with the same method so the two compare. Use the `agent-browser` CLI; run `agent-browser skills get core` once first for its current usage.

1. Detect the dev command and port (`package.json` scripts), start it in the background, open the page.
2. Capture full-page at 375 / 768 / 1024 / 1440px with `prefers-reduced-motion: reduce` emulated (or wait for animation to stop), so no shot is mid-animation. Check 320px has no horizontal scroll (screenshot only on failure).
3. Before the 375 and 1440 captures, read each in-scope route's layout shift score per `stress-mobile.md` §4 (unthrottled lower bound).
4. After the 375 and 1440 captures, run the probe (§1) on each in-scope route and save the JSON; with a dark theme, a second pass under `prefers-color-scheme: dark`.
5. At 375px open each overlay type the project has (Select, DropdownMenu, Dialog/AlertDialog, date, Popover, filter, notification, sidebar) and capture one each.
6. Save screenshots to the scratchpad. The dev server cannot start or an overlay will not open → fall back to code only and mark affected items 「未驗證（無畫面）」 (§5).

## 1. Run the probe

At "Screen verification", after the screenshots at 375 and 1440 (same page state, `prefers-reduced-motion: reduce`), per in-scope route:

```bash
agent-browser eval --stdin < <skill-dir>/assets/probe.js > <scratchpad>/probe-<route>-<width>.json
```

Project has a dark theme (`color-scheme`, `prefers-color-scheme` or a `.dark` class in code) → rerun the probe at 375 and 1440 with `prefers-color-scheme: dark` emulated (or the theme switch), save as `probe-<route>-<width>-dark.json`, compare `low_contrast`, `low_contrast_ui`, `placeholder_contrast` with the light run: a pair passing in light and failing in dark is the usual miss. No dark theme → 「無深色主題，略過」.

Step 2 results are the baseline; step 4.3 reruns the identical command and compares finding counts per section. A count that rose, or a new selector, is a regression (fix once, then list as 「未解決」). The probe changes nothing in the page.

Findings are leads. The scan is heuristic (a gradient hides a backdrop, an intentional variant looks like drift): open each `selector` and `box` in the screenshot or code before it becomes a gap. Never report a probe line without having looked.

Quick mode: probe only routes that contain in-scope files. A route the quick scope does not touch keeps its last result; do not claim it was checked.

## 2. What it reports and how to read it

`consistency`

| Key                      | Flag when                                                         | Note                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `buttons`                | `looks` > 3, or `row_height_mismatch` non-empty                   | Look = background, border, radius, height, font size. Variants chosen by the design system (typically primary, secondary, ghost; destructive usually reuses primary's shape) are 3 or fewer; more means drift. A row of buttons at two heights is always a finding                                                                                                               |
| `text_links`             | `looks` ≥ 3                                                       | Inline links in running text: color, underline, weight                                                                                                                                                                                                                                                                                                                           |
| `heading_scale`          | any entry                                                         | Adjacent heading levels closer than 1.25× (criteria.md Typography)                                                                                                                                                                                                                                                                                                               |
| `heading_alignment`      | any entry                                                         | Three or more h2s where one or two differ in alignment from the rest (centered vs started): the minority ones are listed                                                                                                                                                                                                                                                         |
| `misaligned_lists`       | any entry                                                         | Stacked siblings whose left edges differ by 1–8px: a sub-grid mistake, not a design choice                                                                                                                                                                                                                                                                                       |
| `misaligned_rows`        | any entry                                                         | Side-by-side siblings of equal height whose tops differ by 1–8px: cards in a row that do not line up                                                                                                                                                                                                                                                                             |
| `nested_boxes`           | any entry                                                         | A bordered / shadowed / filled box inside two others (card in card in card)                                                                                                                                                                                                                                                                                                      |
| `stat_over_heading`      | any entry                                                         | A bare figure set at 1.08× the h2 or more. Landing-page lead: skip at atmosphere density ≥ 7 (a data-first screen sets figures large on purpose)                                                                                                                                                                                                                                 |
| `hero_actions`           | `flag` (more than 2 outside header and nav), or `twins` non-empty | Actions in the first viewport. `twins`: a header button with the same text or href as a first-viewport button; the header one steps aside while the hero is on screen (suggestion). Landing-page lead, skipped at density ≥ 7; one primary and one secondary is the usual ceiling                                                                                                |
| `icon_hues`              | any entry                                                         | Small icons (10–48px) or their tiles in one section spread over 3 or more hues, greys and brand logos in links excluded: a rainbow of icon tiles. Report-only; suggest one accent plus neutrals (see mixed icon sets in `system-drift.md` §2)                                                                                                                                    |
| `heading_lines`          | any entry                                                         | h1 over 3 lines at 375 or over 2 at 768 and up; h2 over 2 lines at 1024 and up. Report-only: shorten the text or set a smaller size; changing either moves layout                                                                                                                                                                                                                |
| `fixed_covers`           | any entry                                                         | A fixed element docked within 24px of the bottom, 32px or taller, taller than the page's bottom padding: it covers the last running text (`ux-rules.md` §8). Modals excluded                                                                                                                                                                                                     |
| `surface_colors`         | `flag` (more than 3)                                              | Distinct flat full-width section backgrounds. Base, surface and inverse make 3. Landing-page lead, skipped at density ≥ 7; check `groups` against the tokens before reporting                                                                                                                                                                                                    |
| `caption_touching_image` | any entry                                                         | Caption under 4px from its picture. A gap of 3–4px from the inline-image baseline is the usual cause                                                                                                                                                                                                                                                                             |
| `low_contrast`           | any entry                                                         | Text under 4.5:1 (3:1 large) against its opaque backdrop. Text over images or gradients is skipped, not passed: check it by eye. Ancestor `opacity` between the text and its opaque background is multiplied into the text alpha (`opacity-50` muted text reads as low contrast); an `opacity` above the background layer is not modelled                                        |
| `small_tap_targets`      | any entry                                                         | `min` 44 under 768px wide, 24 at 768 and up (the width split is a proxy: a `pointer: coarse` target under 44 stays a gap at any width, ux-rules §5; WCAG 2.5.8; its spacing exception is judged from the screenshot); inline text links are exempt; ux-rules §5 holds the spacing rule                                                                                           |
| `small_text`             | any entry                                                         | Text under 12px, or weight ≤300 under 18px (thin strokes break up at small sizes). Report-only: changing a size changes the layout                                                                                                                                                                                                                                               |
| `low_contrast_ui`        | any entry                                                         | Non-text contrast (WCAG 1.4.11). `FAIL`: a text field whose border and fill both sit under 3:1 against its surroundings. `WARN`: a borderless button fill under 1.3:1. Focus rings are not measured here (ux-rules §13)                                                                                                                                                          |
| `placeholder_contrast`   | any entry                                                         | `::placeholder` color (with its opacity) under 4.5:1 against the field background. The text walk never reaches placeholders; a label still must not be replaced by one (`ux-rules.md` §13)                                                                                                                                                                                       |
| `clipped_text`           | any entry with `lead: false`                                      | Text cut off by its own or an ancestor's `overflow: hidden`/`clip`. `lead: true` (ellipsis or `line-clamp`) is intended truncation: confirm the full text stays reachable (title, expand, detail page). Run at 375; at 320 only when the 320 overflow check failed                                                                                                               |
| `scroll_padding`         | any entry                                                         | A fixed or sticky bar at the top or bottom edge taller than the root `scroll-padding-*`, with no `scroll-margin-*` on the `#anchor` targets: keyboard focus and jumped-to elements scroll under the bar (WCAG 2.4.11; `ux-rules.md` §8). The probe reads styles and never moves focus: whether a given control ends up covered stays 「未驗證」 until tabbed through on a device |
| `sparse_sections`        | any entry                                                         | A `main > section` at least 60% of the viewport tall whose text and media span under half its height. Lead: at atmosphere density ≤ 3 airy sections are expected; the fix (merge with the neighbor, add its picture) is structural, so report-only                                                                                                                               |
| `content_edges`          | `flag` true                                                       | Three or more distinct left content lines (more than 8px apart) across header, sections and footer: blocks pushed off the page's shared container. Centered hero blocks make a lead, not a verdict; report-only                                                                                                                                                                  |
| `section_gaps`           | `flag` true                                                       | Padding plus margin between consecutive `main > section` blocks differs by more than 25% (and 8px): uneven vertical rhythm. A deliberate hero or footer gap is judged from the screenshot                                                                                                                                                                                        |

`meta`: the head as rendered. `fail`: `title-missing`, `description-same-as-title`. `warn`: `description-missing`, `og:title-missing`, `og:description-missing`, `og:image-missing`, `twitter:card-missing`, `icon-missing`. Fix a fail in the page's metadata source (framework metadata API or head component); a warn on a page that is never shared or indexed (an app behind login) is `N/A`.

`leftovers`: `lorem`, `placeholder_brackets`, `template_tokens`, `todo_markers`, `markdown_residue`, `chat_residue`, `placeholder_contact` (example.com, a phone number of one repeated digit, 555-01xx, 1234567, 「示意圖」, "stock photo", "for illustration", a price slot with only a dash such as `€ –`, `XX`, `000-000`), `broken_images`. Any hit is a finding, except: `todo_markers` also lists 敬請期待 and "coming soon", a finding unless the project has a real date or plan for it.

`links`: `dead_hash` (`href="#"`), `missing_anchor` (`#id` with no target), `javascript_void`, `vague_text` (a link whose whole text is 「點這裡」「更多」, "here", "read more", so it says nothing out of context; button-styled links belong to the copy check).

`resources` and `copy`: sections 3 and `ux-rules.md` §11.

## 3. Resource budget

Thresholds adapted from a published landing-page budget; WARN above the first number, FAIL above the second (oversized, unsized and upscaled image counts: at that number or more). Counts are exact on any build; bytes only mean something on a production build or preview (`verdicts.bytes` reads 「未驗證（dev build）」 when the probe sees a dev server: no compression, no tree-shaking).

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

Probe `resources` also reports leads with no threshold. `bg_image_below_fold`: a CSS `background-image` photo below the first screen, which cannot lazy-load (a real `<img loading="lazy">` can). `duplicate_images`: one large image URL shown two or more times. `hero_no_fetchpriority`: the largest image starting in the first viewport has no `fetchpriority="high"`. `fonts_failed`: a family that visible text asks for first, declared with `@font-face`, none of whose faces loaded (404, wrong path, blocked); system fonts never appear here. The byte rows (largest image, fonts) follow `verdicts.bytes`: 「未驗證（dev build）」 off a production build. Upscaled images are judged at the probe's `viewport.dpr`; a 1× file at DPR 2 is blurry too, so say which DPR the run used.

`cross_origin_no_preconnect`: a font or the hero image loads from another origin and the page has no `<link rel="preconnect|dns-prefetch|preload">` for it. The probe cannot see HTTP `Link` headers, so this is a lead: confirm in the HTML, then add `<link rel="preconnect" href="…">` in `<head>` (add `crossorigin` for fonts; at most 4 origins). Auto-fix, no pixel changes. `large_gif`: a visible `.gif` `<img>` of 40,000px² or more. The DOM cannot tell animated from static, so confirm first; an animated one becomes `<video autoplay muted loop playsinline poster>`, which needs a new asset → 「未解決」.

`size_unknown_requests` > 0 means cross-origin files without `Timing-Allow-Origin`: the byte totals undercount, say so. `below_fold_not_lazy` and `above_fold_lazy` feed the ux-rules §9 image rules (below the fold lazy, the hero not).

Layout shift is not in the probe; it stays in `stress-mobile.md` §4. Animation cost stays in `motion-audit.md` §A. This section is page weight only.

Record the counts and verdicts in the report's 「渲染實測」 table and the resource counts in `perf-baseline.md`, with the build type (dev or production) as part of the method: dev and production numbers are never compared.

## 4. Handling: fix, report, unresolved

**Auto-fix (「穩定性」), in-scope files, no new dependency:**

- Image with no size: add `width` and `height` of the real file, or `aspect-ratio` on its box. The attributes fix the height, so without `height: auto; max-width: 100%` (a CSS reset or Tailwind preflight) the picture squashes in a narrower container: check for it. A global reset is out of scope in quick mode, so put `height: auto` on the element's own in-scope class, or report it when there is none. Below the fold without `loading="lazy"`: add it; above the fold with it: remove it.
- Low contrast where a project token with enough contrast already exists for that role (text on that surface): swap to that token. No suitable token → suggestion, not a new color.
- `href="#"` used as a button: make it a `<button type="button">`. `javascript:void(0)`: same.
- `#id` with no target when exactly one element obviously matches (a section titled the same, an id differing by case or a dash): point the link at it.
- Tap target under 44px (touch widths, and any width with a coarse pointer; at 768 and up with a fine pointer the 24px finding is report-only): enlarge the hit area with padding, `pointer-coarse:`, or an invisible `::before` hitbox (`position: absolute; inset: -Npx`, which leaves layout and the visual size untouched; ux-rules §5).
- `low_contrast_ui` where a project token with enough contrast exists for that role (border, input edge): swap to it. No suitable token → suggestion, not a new color.
- Hero image without `fetchpriority="high"` (and not `loading="lazy"`): add the attribute.

**Report only (「設計建議（未套用）」):** button looks, text-link looks, heading scale, misaligned lists and rows, mixed heading alignment, oversized figures, hero actions, surface colors, nested boxes, icon hues, heading lines, fixed bars over text, caption gap (each with the target value and places), small text, desktop targets under 24px, vague link text, failed fonts (a path or file only the user can supply), and copy tells.

**Report only (「診斷」), never edit:** leftovers. Lorem, placeholder contact details, `[Company Name]`, TODO text and chat residue need real content only the user has; inventing it is worse than leaving it. A broken image needs an asset: list the `src`. So does an upscaled image: list `src`, shown size and the width a sharp version needs.

**「未解決」:** a CSS background photo below the fold (needs an `<img>` or a component change), a duplicated large image when the page needs two crops, oversized images and font files over budget (need new assets), bundle weight (needs a build change), missing anchors with no obvious target, anything needing a new dependency.

## 5. Fallback without a browser

No dev server or no `agent-browser`: the consistency, contrast and resource sections are 「未驗證（無畫面）」, never pass. Leftovers and links still run from code:

```bash
grep -rnEi 'lorem ipsum|dolor sit amet|\{\{[^}]+\}\}|\[(company|brand|your|insert)[^]]*\]|TODO|TBD|待補|待填' <in-scope files>
grep -rnE 'href="#"|href=\{?"#"\}?|javascript:void' <in-scope files>
grep -rnP '<img(?![^>]*(?<![\w-])width=)' <in-scope files>
grep -rnP '<link(?=[^>]*rel=.preload)(?=[^>]*as=.font)(?![^>]*crossorigin)' <in-scope files>
grep -rnE 'font-display:\s*block' <in-scope files>
grep -rnE 'outline:\s*(none|0)\b|focus(-visible)?:outline-none' <in-scope files>   # a lead only when the same rule or class adds no ring, border or shadow
grep -rnP '<iframe(?![^>]*(?<![\w-])(width|style|class|className)=)' <in-scope files>
```

Code-level results are leads for the same handling, marked 「來源：程式碼」.
