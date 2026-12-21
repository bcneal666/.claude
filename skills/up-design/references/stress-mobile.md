# Stress, mobile, toast and layout-shift checks

Contents: §1 Worst-case data · §2 Mobile · §3 Sonner · §4 Layout shift

This file is for DIAGNOSIS only: list each finding with `file:line` and its fix; edit nothing.
Fixing mid-diagnosis breaks the fix order up-design relies on (stability → removal → performance → motion); fixes are applied in step 3.

Serves Diagnose steps 2.5–2.7 (§4 also measures at Screen verification and step 4.3). A skipped section gets one line in the report saying why. A finding that repeats a step 2.2 ux-rules gap is listed once, under that section.

## 1. Worst-case data stress (step 2.5)

Skip when no in-scope component renders data (lists, tables, cards, profiles, counts, badges).

Demo data is picked to make the design look good: names that fit, counts without separators, every optional field filled. Use values a real user could produce or the real schema limit; `aaaa…` × 5,000 gets dismissed as "never happens". Don't stop at long text: the breaks that ship are the short name, the missing avatar, "1 members", the empty list.

1. **Map the surface.** Per component, list every rendered value with source, type, limit and whether it is optional. Include header counts, relative times, badge text, labels from data, tooltips, avatars and the list length.
2. **Find limits** in Zod/Yup/Valibot schemas, migrations, API types, `maxLength`. No limit, or a frontend limit shorter than the backend column (longer values arrive by import or API) → Fragile.
3. **Try each case below that applies**, mixed across rows as real data is. Reference values: `bartholomew.fitzgerald@northwind-industries-holdings.example.com`, `Aleksandra Wiśniewska-Kowalczyk`, `Christopher Alexander Montgomery III`, `Benachrichtigungseinstellungen`, `Invitation expired 12 days ago`.
4. **Check at** the real container width (a sidebar list is not a full-page list), 320px, the widest layout and 200% zoom, plus dark mode and `dir="rtl"` if supported (only when the project ships `dir="rtl"` or an ar/he/fa locale: back/next arrows, progress and slider direction must mirror; logos, check marks, clocks and the digit order inside a number must not; report only, no project-wide `ml-` → `ms-` rewrite). Use step 2.1 screenshots where they show the case, else reason from markup and CSS; mark each finding verified or inferred. Adding fixtures or mocks to try a case is an edit, so don't.

`§N` in this table means ux-rules §N.

| Case                                  | What breaks                             | Fix                                             |
| ------------------------------------- | --------------------------------------- | ----------------------------------------------- |
| Long name, title or role              | Overflows instead of wrapping           | `min-width: 0` on text; grid `minmax(0, 1fr)`   |
| Long text beside avatar or •••        | Avatar squished; action pushed off      | `flex-shrink: 0` on avatar, icon, action        |
| Name wraps to three lines             | Centered avatar looks adrift            | `align-items: flex-start`                       |
| Email, URL, filename (no spaces)      | Runs past the edge, shoves siblings     | `overflow-wrap: anywhere`, not `break-all`      |
| Values differing at the end           | End truncation makes them identical     | Middle truncation (§4)                          |
| Long status badge; every enum value   | Badge wraps or squeezes the name        | `white-space: nowrap; flex-shrink: 0`           |
| Translated label (~30% longer)        | Fixed-width button or tab overflows     | Content width + `min-width`; no fixed `width`   |
| 12 tags; one very long tag            | Tag wall; tag wider than container      | A few, then `+8`; cap width, add `title`        |
| `… Montgomery III`, `de la Cruz`      | Initials `CI`, `Md`                     | First + last word, skip Jr/Sr/II/III            |
| `dana`; leading or repeated spaces    | Lowercase or empty-word initials        | Trim, split on whitespace runs, uppercase       |
| `🦊 Fox`, `👩🏽‍💻 Priya`, `王秀英`        | `charAt(0)` → `�`; split emoji; 1 word  | Graphemes via `Intl.Segmenter`; fallback icon   |
| `Đặng Thị Ngọc Hân`, Thai             | Diacritics clipped                      | Looser `line-height`, no `overflow: hidden`     |
| Arabic or Hebrew name                 | Punctuation, icons on the wrong side    | `dir="auto"` on user text                       |
| `Jo`, `J`, `a@b.test`                 | Empty-looking column; tiny link         | Hit area on the row, not the text               |
| Missing name or field; blank title    | Orphan `—`, blank or zero-height row    | Fall back (name → email); omit or reserve line  |
| `<script>`, `&amp;`, `**bold**`       | Raw markup or double escaping           | Escape once; no `dangerouslySetInnerHTML`       |
| Newline in one-line field; 2k chars   | Row doubles or drops text; card grows   | Decide per field; `line-clamp-2` + full view    |
| `0`, `1`                              | "0 members", ÷ 0; "1 members"           | Zero state, safe division, `Intl.PluralRules`   |
| `1284`, `12345678.9` money, `de-DE`   | Missing or hardcoded separators         | `Intl.NumberFormat` (§4); never truncate        |
| `1000000` in a count badge            | Badge width blows out                   | Compact `1M`; unread `99+` (§9)                 |
| `-42.5`, `0.1 + 0.2`, `null`, `NaN`   | Sign/color logic; `0.30000000000000004` | Test negatives; always format; guard null       |
| `142%`, `-3%`                         | Bar or meter past its bounds            | Clamp bar to 0–100%, show real number           |
| Live `99 → 100`                       | Width jumps, columns jitter             | `font-variant-numeric: tabular-nums`            |
| 0, 1, page size, page size + 1 items  | No empty state; lone card; empty page 2 | §4; view the grid with one card                 |
| 1,000+ rows, unpaginated              | Scroll stutter, slow render             | Paginate or virtualize; new dep → 「未解決」    |
| One item 10× others; same names       | Row stretches; items indistinguishable  | Clamp content; show a second field              |
| Now, 12 days ago, future date         | "0 seconds ago"; "-3 days ago"          | `Intl.RelativeTimeFormat`, "just now" (§4)      |
| `1970-01-01`, `-08:00`, `1,284 hours` | Epoch as a date; wrong day; no roll-up  | Treat 0 as missing; project TZ (§11); roll up   |
| Avatar 404s; no avatar                | Broken-image icon; odd fallback size    | `onError` → initials at real avatar size        |
| 4000×200 image; slow image; dark logo | Distorted; layout shift; logo invisible | `object-fit: cover`, `aspect-ratio`; logo plate |
| All-white, all-black or no hero image | Overlaid text unreadable; empty hole    | Scrim or plate behind text; fallback (report)   |
| API error; partial data               | Raw `TypeError`; misaligned rows        | Error with retry (§9); same row structure       |
| No permission; current user in list   | Layout shifts; self-actions offered     | Same layout; "You" label, hide self-actions     |

Wrap, truncate or clamp per field: ux-rules §4.

**Report.** **Broken** (unreadable, action unreachable, wrong data) = high, **Ugly** (readable, visibly wrong) = medium, **Fragile** (no limit, no fallback) = low. Each finding: field, value, effect, fix, `file:line`, verified or inferred. Where more than one answer is right (wrap or truncate, paginate or virtualize), pick one and give the reason in a line, since up-design does not stop to ask. List the cases that held up as pass evidence, so step 3 knows what not to touch.

## 2. Mobile (step 2.6, only when `mobile` is true)

ux-rules §1, §5, §7 and §8 already cover target size, keyboards, `dvh`/`svh`, safe-area padding and inner `overscroll-behavior: contain`; record those gaps there. Below: the grep per symptom, plus only what ux-rules lacks. Apply a fix only where its reason holds: `user-select: none` is right on a button and a defect on body text.

- **Sticky hover after tap.** Grep `:hover` outside `@media (hover`, and a Tailwind v3 config without `future.hoverOnlyWhenSupported` (v4 `hover:` is already gated). Gate with `@media (hover: hover) and (pointer: fine)`; `pointer: fine` also excludes touchscreens that claim hover with a coarse pointer (some Android).
- **Tap flash.** No hit for `tap-highlight` → `html { -webkit-tap-highlight-color: transparent; }`; each tappable then needs its own `:active`.
- **Wrong height.** Grep `100vh`, `h-screen`, `min-h-screen` (ux-rules §8). Also `100dvh` on a marketing hero → `100svh`: `dvh` resizes as the URL bar collapses and shifts layout mid-scroll.
- **Input zoom.** Grep `maximum-scale`, `user-scalable`, and form fields at `text-xs`/`text-sm` or under 16px (ux-rules §5). iOS does not zoom back out on blur; fix the font size, not the zoom.
- **300ms tap delay.** No hit for `touch-action`/`touch-manipulation` → `touch-action: manipulation` on `button, a, [role="button"]`, so `click` fires without waiting for a double-tap.
- **Feedback on release.** Pressed state set in `onClick` or a `click` listener → `:active`, or `pointerdown` in JS; `click` fires when the finger lifts.
- **Pull-to-refresh hijack.** App-like UI (own scroll containers, draggable drawer, canvas) with no root `overscroll` → `html, body { overscroll-behavior: none; }`; leave it off a scrolling document where pull-to-refresh is welcome. `none` also disables scroll chaining and native swipe navigation (ux-rules §8 has the desktop-only `@media (pointer: fine)` form). Grep `touchmove` with `preventDefault` or `passive: false`: it blocks scrolling and makes the listener non-passive, costing frames; use `overscroll-behavior` instead.
- **Notch and home indicator.** Grep `safe-area-inset` against `viewport-fit=cover`: without the meta tag every `env()` inset is `0px`. Check `fixed bottom-0`, `sticky bottom-0`, fixed headers, tab bars, toasts and sheets. Inside `calc` add a fallback: `calc(1rem + env(safe-area-inset-bottom, 0px))`.
- **Long-press selects control text.** Grep `select-none`/`user-select`; on `body` it is a gap. Hand-written CSS also needs `-webkit-user-select: none` for Safari; links and images used as controls get `-webkit-touch-callout: none`.
- **Carousel drags the page.** A horizontal JS gesture without `touch-action`, or `touch-action: none` on content users scroll past. The value names what the browser keeps: horizontal carousel `pan-y`, vertical sheet handle `pan-x`, `none` only on a surface that owns every axis. A native-scroll carousel uses `scroll-snap-type: x mandatory` + `scroll-snap-align: start` and needs no `touch-action`.
- **Status bar color.** Grep `theme-color`/`themeColor`. Absent or one value → one `<meta name="theme-color" media="(prefers-color-scheme: …)">` per scheme plus `<meta name="color-scheme" content="light dark">`, matching the header's top color, not the brand. Next.js: `viewport` export `themeColor: [{ media, color }]`. Class-based theme toggle → update the tag in JS. PWA → manifest `theme_color`/`background_color`.
- **Landscape text inflation.** No hit for `text-size-adjust` → `html { -webkit-text-size-adjust: 100%; }`.

Code shows whether a declaration exists, not whether it works. Sticky hover, tap flash, URL bar vs `vh`, input zoom, tap delay, overscroll, safe areas and the soft keyboard don't reproduce in emulation: mark their behavior 「未驗證」, never pass. Report hand-off: dev server on `0.0.0.0` opened by LAN IP, Safari Web Inspector or `chrome://inspect`, keyboard open.

## 3. Sonner (step 2.7, only when `uses_sonner` is true)

shadcn/ui's toast wraps Sonner, so Toaster props may sit in that wrapper. Grep `<Toaster`, `from 'sonner'`, `toast(`, `toast.`.

- **Mounts.** Exactly one `<Toaster />`, near the root (Next.js `layout.tsx`; fine in server components). None → toasts never show; per-page or conditional → lost on unmount; layout and page both → every toast twice. A second Toaster needs its own `id` and calls that pass `toasterId`; untargeted toasts render only in the Toaster without an `id`.
- **Position.** Default `bottom-right`; compare with ux-rules §3 (bottom-left on desktop and tablet, bottom-center on mobile, 16px sides clear of the safe area) and record any mismatch. `mobileOffset` (<600px, default 16px) takes numbers, CSS strings or per-side objects. Swipe direction follows `position` (`swipeDirections` overrides), keeping ux-rules §7's exit direction.
- **Behind a modal or clipped.** Toaster inside a dialog or portal, under an ancestor with `transform`, `filter` or `overflow`, or out-z-indexed by an overlay → move it to the document root.
- **Client only.** `toast()` in a server action or server component does nothing; return the result and toast on the client. `toast()` in `useEffect` fires twice under StrictMode in dev; call it from the handler or pass a stable `id`.
- **`toast.promise`.** The first argument must be a promise (or a function returning one) that settles, or loading never ends; give `loading`, `success` and `error` (error text per ux-rules §6). A hand-managed `toast.loading` must end with `toast.success` or `toast.error` on the same `id`, or the spinner stays or a second toast appears.
- **Dark mode.** `theme` defaults to `'light'` and ignores the OS → `theme="system"`, or `<Toaster theme={resolvedTheme} />` from `next-themes`.
- **Tailwind classes ignored.** Sonner's injected styles win, so classes in `className`/`toastOptions.classNames` need `!important` (`!text-red-900`). More than a few → headless `toast.custom()` behind a project `toast()` wrapper; that is a new component, so 「未解決」.
- **Fully unstyled.** Stylesheet lost (Astro, view transitions) → `import 'sonner/dist/styles.css'` in a layout. Inside Shadow DOM → copy the style tag containing `[data-sonner-toaster]` into the shadow root.
- **Durations.** Check against ux-rules §9: no hardcoded values, error and undo toasts last longer, the result also shows on the page. `duration: Infinity` needs `closeButton` or an action.
- **Close callbacks.** `onDismiss` fires on close button, swipe and `toast.dismiss()`; `onAutoClose` on timeout. An undo commit or cleanup in only one of them misses the other path.
- **Minor.** `containerAriaLabel` defaults to English `'Notifications'`; set it in the UI language. Gray success and error is the default; `richColors` only if the design wants color.

## 4. Layout shift (step 2.5; measured at Screen verification)

Skip when no UI file is in scope.

Content that moves when the user did not move it. Fix the cause: make the final size known before the content arrives (reserved space, explicit dimensions, matched font metrics, fixed-width numbers, a same-size skeleton). Never hide, fade or delay content to mask a jump: a fade on moving content is a slower jump, and a `min-height: 100vh` wrapper hides it.

- **Expected is not a shift.** Movement the user just asked for (opening an accordion, adding an item) is the UI responding. Data arriving, a font swapping, a banner appearing, or a result landing a second after the click is a shift.
- **Find the cause, not the mover.** The moved element is usually pushed by something above or beside it that changed size. Group by cause: twelve shifted rows are often one `<Avatar>` without dimensions, fixed once in the shared component.
- **Severity.** Mis-tap (a tappable element moves) = high, Jump (visible content moves unprompted) = medium, Jitter (small or repeated: a digit changes width, a 1px hover border) = low.
- **Covered elsewhere; record there.** Image and video dimensions, skeleton matching real content, keeping old content, "N 筆新資料" (ux-rules §9); `scrollbar-gutter`, `svh`/`dvh`, `scroll-margin` (ux-rules §8, §2 above); `tabular-nums` (stress-mobile §1 table); animated layout properties (motion-audit §A); frozen `value=` inputs without `onChange` (ux-rules §6).

| You see                                                                              | Cause                                                                                                                                                    | Fix                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text reflows once early in the load                                                  | Web font swaps over a fallback with other metrics                                                                                                        | Fallback `@font-face` with `size-adjust` + `ascent/descent/line-gap-override`, generated from the font files, never guessed (see below)                                                                                                                                    |
| Headings or bold/italic jump apart from body                                         | Late display font; synthesized weights swap                                                                                                              | Preload the 1–2 fonts used above the fold as `<link rel="preload" as="font" type="font/woff2" crossorigin>` (without `crossorigin` the browser ignores the preload and fetches the font again); one variable file for all weights                                          |
| Icons show as letters or squares, then pop                                           | Icon font                                                                                                                                                | Inline SVG with `width`/`height`                                                                                                                                                                                                                                           |
| Inline SVG huge, then shrinks                                                        | No `width`/`height`: 300×150 or full width until CSS                                                                                                     | `width` and `height` attributes on every inline SVG                                                                                                                                                                                                                        |
| Avatar slot 0×0, then 32×32                                                          | Size only on the loaded `<img>`                                                                                                                          | Size the wrapper; the initials or icon fallback fills the same box                                                                                                                                                                                                         |
| `fill` image collapses                                                               | Parent has no size                                                                                                                                       | Explicit size or `aspect-ratio` on the parent                                                                                                                                                                                                                              |
| Embed or carousel grows in steps                                                     | Late script injects content; slides differ in height                                                                                                     | Wrapper `min-height` at the typical rendered height; carousel at the tallest slide or `aspect-ratio`                                                                                                                                                                       |
| User or CMS images jump                                                              | Dimensions unknown at render                                                                                                                             | Store width and height at upload: schema change → 「未解決」                                                                                                                                                                                                               |
| Mis-tap: a result arrives late and is inserted, or a button changes under the finger | Result inserted after the click, at a size unknown until it lands                                                                                        | Show the pending state at its final size at once (same-size skeleton or reserved box), then fill it                                                                                                                                                                        |
| Block appears between existing ones                                                  | Conditional section ("3 pending invites", upsell)                                                                                                        | Reserve its space, move it where it pushes nothing (end of page, overlay), or render it on the server                                                                                                                                                                      |
| Filter, sort or page collapses the list                                              | Data cleared while refetching                                                                                                                            | Keep previous data with a quiet pending indicator (TanStack Query `placeholderData: keepPreviousData`, SWR `keepPreviousData`)                                                                                                                                             |
| Content pops in from nothing                                                         | `Suspense fallback={null}`; lazy chunk, no fallback                                                                                                      | Fallback at the content's size; do not lazy-load above the fold                                                                                                                                                                                                            |
| Table columns re-flow as rows arrive                                                 | Auto table layout                                                                                                                                        | `table-layout: fixed` with explicit column widths                                                                                                                                                                                                                          |
| Rows change size when the skeleton is replaced                                       | Bar sized to `font-size`; fixed 3 rows; optional line missing                                                                                            | Bars inside a box of the full `line-height`; row count from page size; every line the typical item has; render the real component in a loading state (`<Row loading />`) so the skeleton cannot drift                                                                      |
| Button resizes: Save → Saving…, Copy → 已複製, spinner                               | Width comes from the current label                                                                                                                       | `display: inline-grid`, every label in `grid-area: 1 / 1`, inactive ones `visibility: hidden`; the spinner shares that cell or sits inside the widest label's width (ux-rules §9)                                                                                          |
| Tab or link shifts on hover or select                                                | Bold is wider; border exists only in that state                                                                                                          | Hidden bold copy (see below); transparent border in every state, or `box-shadow`/`outline`                                                                                                                                                                                 |
| Text reflows while it animates or on hover                                           | `transition` or keyframe on `font-weight` / `font-variation-settings`: the glyphs widen                                                                  | Record under motion-audit §A (animated layout property); there: animate something width-neutral (color, underline, `opacity`), or reserve the bold width with the hidden bold copy below; `font-display: block` shows the late font as a jump too (criteria.md Typography) |
| Count 9 → 10, "9m" → "10m" pushes neighbors                                          | The string grows; a count renders only once loaded                                                                                                       | `min-width` in `ch` for the realistic maximum, or put it where growth pushes nothing; reserve the count's width                                                                                                                                                            |
| Submit button moves down when an error appears                                       | Error rendered into the flow under the input                                                                                                             | Reserve one line per input, or a summary above the form                                                                                                                                                                                                                    |
| "Saved" or "Copied" label next to a button                                           | Inline status inserted in the flow                                                                                                                       | Reserve its space, or tooltip or toast; toasts are always fixed overlays                                                                                                                                                                                                   |
| Page shifts ~15px when a dialog opens                                                | Scroll lock removes the scrollbar                                                                                                                        | `scrollbar-gutter: stable` (ux-rules §8), or `padding-right` equal to the scrollbar width, fixed headers included                                                                                                                                                          |
| Cookie, announcement or "new version" bar pushes the page; chat or feedback widget   | Inserted in the flow after load                                                                                                                          | Render on the server so it is there at first paint, or a fixed overlay                                                                                                                                                                                                     |
| Ad slot collapses or resizes                                                         | Size unknown until filled                                                                                                                                | `min-height` for the most common size; never collapse an empty slot after load; do not move or disguise ad blocks                                                                                                                                                          |
| Sticky header changes height                                                         | Shrinks or grows on scroll                                                                                                                               | Constant in-flow height; scale its contents with `transform`                                                                                                                                                                                                               |
| Header shows "Sign in", then the avatar                                              | Auth read only on the client                                                                                                                             | Placeholder at the signed-in layout's size; reading the session on the server is structural → 「未解決」                                                                                                                                                                   |
| Sidebar or theme-dependent layout swaps                                              | State in `localStorage`; theme resolved on the client                                                                                                    | Cookie for the state (server read → 「未解決」); blocking inline script in `<head>` sets `data-theme` before paint                                                                                                                                                         |
| Mobile layout, then desktop; component appears late                                  | `useMediaQuery` default on the server; `if (!mounted) return null`                                                                                       | CSS media queries for layout, JS only for behavior; render the same size, not nothing                                                                                                                                                                                      |
| Dates or numbers change length; unstyled flash                                       | Locale or time zone differs server vs client; CSS arrives after HTML                                                                                     | Pass locale and time zone to the server, or a fixed-width placeholder; critical CSS in `<head>`                                                                                                                                                                            |
| Text flashes or changes after load (React + SSR/SSG only: Next.js, Remix)            | Server HTML differs from the first client render: `new Date()`, `Date.now()`, `Math.random()`, `toLocale*String()` or a `typeof window` branch in render | Render it on the client only (after mount) or fix locale and time zone on both sides; restructuring → 「未解決」. `suppressHydrationWarning` belongs on one element only (the `<html>` theme script, a `<time>`); wide use hides real mismatches (report-only)             |
| Content being read moves when something loads above                                  | Items, images or ads inserted above the viewport                                                                                                         | Do not insert above the reader ("N 筆新資料" pill, ux-rules §9); `overflow-anchor` is not supported everywhere (check Safari)                                                                                                                                              |
| Loading older messages jumps the view                                                | Prepended without keeping position                                                                                                                       | Measure `scrollHeight` before inserting, add the difference to `scrollTop` after                                                                                                                                                                                           |
| Back navigation restores the wrong position                                          | List not loaded yet when restored                                                                                                                        | Restore after the data is ready, or cache the list                                                                                                                                                                                                                         |

Hidden bold copy for tabs and nav links: `.tab::after { content: attr(data-text); font-weight: 600; visibility: hidden; display: block; height: 0; overflow: hidden; }`. Matched fallback: `@font-face { font-family: "X Fallback"; src: local("Arial"); size-adjust: …; ascent-override: …; descent-override: …; line-gap-override: …; }`, then `font-family: X, "X Fallback", system-ui`; a framework font loader does this itself, a generator tool is a new dependency → 「未解決」.

**Check after load** (grep plus screenshots; each item on every surface that has it): a form submitted with errors; every button whose label changes; counters, timers, prices and relative times updating; hover on every link and tab; every dialog and menu opened with scrollbars always visible (overlay scrollbars hide the bug); the end of every infinite list; toast, banner and cookie notice.

**Measure** (runtime, before the 375 and 1440 baseline screenshots, and again at step 4.3):

1. Per in-scope route and width: open it, wait 3s, run the snippet below via the browser tool's JS-evaluate command (entries are buffered).
2. `score` is the largest burst of shifts not caused by input (gaps under 1s, at most 5s long: how Chrome computes it); `total` is the plain sum, which overstates long pages. `moved` names each element by a path of up to 3 ancestors, with `interactive` (a tappable element moved = Mis-tap) and its box `x,y,width,height` before→after, so sideways shifts (a scrollbar appearing, a button changing width) show up too. Record per route and width in the report's 「畫面驗收」; after step 4.3, with no regression, update the layout shift row in `up-design/perf-baseline.md`.
3. Throttling: if the browser tool can send DevTools-protocol commands, disable the cache and set `Network.emulateNetworkConditions` (about 400 kbps down, 400 ms latency) plus `Emulation.setCPUThrottlingRate` 4 on mobile before loading, and record that in the report. Otherwise every number is an unthrottled lower bound, so a 0 is not a pass on a slow connection; keep the code findings.
4. The API misses `transform` movement, cross-origin iframes, an element that grows without moving anything, anything off-screen, and text changing width in place. Those come from the screenshots and code.
5. Shifts right after input: the snippet drops them (`hadRecentInput`), which is right for the score but hides a shift caused by the click itself (an error line, a label that resizes, a result inserted late). For each main flow (submit with errors, Save → Saving…, open a dialog, the end of an infinite list), run the snippet again with the `hadRecentInput` filter removed, do the action within the 3s window, and list shifts that start within 500ms of the input as `afterInput`. Judge each with the "Expected is not a shift" rule above; not part of `score`.
6. Regression at 4.3: a higher score, or a new moved element. No browser → 「未驗證（無畫面）」.

```js
new Promise((r) => {
  const got = [];
  const o = new PerformanceObserver((l) => got.push(...l.getEntries()));
  o.observe({ type: "layout-shift", buffered: true });
  const name = (n) => {
    const p = [];
    for (
      let e = n;
      e && e.nodeType === 1 && p.length < 3;
      e = e.parentElement
    ) {
      const c =
        typeof e.className === "string"
          ? e.className.split(/\s+/).filter(Boolean).slice(0, 3)
          : [];
      p.unshift(
        e.nodeName.toLowerCase() +
          (e.id ? "#" + e.id : "") +
          (c.length ? "." + c.join(".") : "") +
          (e.dataset && e.dataset.testid ? "[" + e.dataset.testid + "]" : ""),
      );
    }
    return p.join(" > ");
  };
  const R = (x) => [x.x, x.y, x.width, x.height].map(Math.round).join(",");
  setTimeout(() => {
    o.disconnect();
    const live = got.filter((e) => !e.hadRecentInput);
    let best = 0,
      cur = 0,
      first = 0,
      last = 0;
    for (const e of live) {
      if (cur && (e.startTime - last > 1000 || e.startTime - first > 5000))
        cur = 0;
      if (!cur) first = e.startTime;
      cur += e.value;
      last = e.startTime;
      best = Math.max(best, cur);
    }
    r(
      JSON.stringify({
        score: +best.toFixed(4),
        total: +live.reduce((a, e) => a + e.value, 0).toFixed(4),
        shifts: live.map((e) => ({
          t: Math.round(e.startTime),
          v: +e.value.toFixed(4),
          moved: (e.sources || []).map((s) =>
            s.node
              ? {
                  el: name(s.node),
                  interactive: !!(
                    s.node.nodeType === 1 ? s.node : s.node.parentElement
                  )?.closest(
                    "a,button,input,select,textarea,[role=button],[role=tab],[role=link]",
                  ),
                  from: R(s.previousRect),
                  to: R(s.currentRect),
                }
              : "removed",
          ),
        })),
      }),
    );
  }, 200);
});
```

**Report.** One row per cause, worst first: severity, where (route and width), what moved and by how much, cause, fix with `file:line`, verified or inferred. CSS-level and component-level fixes go to 「穩定性」; server, schema, generator-tool and new-component fixes go to 「未解決」 with the suggested approach.
