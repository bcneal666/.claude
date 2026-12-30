# UX rules

Contents: §1 Breakpoints · §2 Overlays · §3 Narrow layouts · §4 Data display · §5 Touch and input · §6 Forms · §7 Gestures · §8 Viewport and scrolling · §9 Loading and errors · §10 Navigation · §11 Copy · §12 Motion · §13 Accessibility · Grep tells appendix

Cross-project interaction and layout rules: tablet / desktop vs mobile presentation, touch and gestures, data display, loading feedback. Visuals (color, type size, radius) live in project `DESIGN.md` and `criteria.md`.

Diagnostic baseline: checked section by section (verdicts: SKILL.md step 2.2). Project rules (lint, DESIGN.md, CLAUDE.md, tokens) outrank this file.

Tablet / desktop Dialog, mobile Drawer: each project wraps its own. Switch `Dialog`/`Drawer` with the project's width media-query hook, extract content into a shared component, behavior per this file. Project has no Drawer component → do not add one: list it under 「未解決」 as a structural fix; do not hand-write gestures, do not add a bottom-sheet package for this. `Combobox`, `Sidebar`, `Spinner`, `Kbd` etc. are generic names: use the project's equivalent.

## 1. Breakpoints and decision principles

- Breakpoints follow Tailwind: mobile `< md` (768px), tablet `md`–`lg`, desktop `≥ lg` (1024px). Mobile-first: write mobile styles first, add up with `md:`, `lg:`.
- Width decides layout (Dialog vs Drawer, table vs cards); pointer capability decides interaction. Detect touch with `(hover)`/`(pointer)` media queries or `pointer-coarse:`; never `navigator.userAgent`, never infer from width (iPad has touch and mouse). Width hook only for layout switching, never for hover or click behavior.
- Acceptance widths 375/768/1024/1440 + real device. Emulators miss sticky hover, tap delay, safe area, soft keyboard; checked only at tablet / desktop widths = not done.
- 320px page must not scroll horizontally (WCAG 1.4.10 reflow); blocks that scroll internally (tables, code) excepted. 320 is a reflow check only, not an acceptance width.
- Never hide sideways scroll with `overflow-x: hidden`/`clip` on `html`, `body` or the root layout: content past the edge is unreachable and the 320px check passes falsely; fix the element that is too wide (report-only).
- Narrow widths keep the same functions; only how much is visible changes. Actions move into a menu or Drawer on mobile, never dropped.

## 2. Overlays and pickers: mobile always bottom Drawer

Mobile keeps no floating dropdown, menu, Popover.

| Component                                                                    | Tablet / desktop `≥ md`         | Mobile `< md`                                                                                                                                           |
| ---------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Short dialog (confirm, ≤ 3 fields)                                           | centered `Dialog`               | bottom `Drawer`, swipe down to close; primary button pinned at bottom with safe area padding                                                            |
| Confirm box (when to use one: below)                                         | `AlertDialog`                   | bottom `Drawer`; confirm on top, cancel below, both full width                                                                                          |
| Long form (new record, many fields; judgment and routing in next subsection) | centered `Dialog`               | full-screen page: route change, back button left in title bar, submit button sticky at bottom; form body extracted into a shared component used by both |
| Form dropdown `Select`                                                       | floating list                   | `Drawer` + 48px option rows, closes on pick, current option checked; groups, icons, descriptions allowed                                                |
| List filter                                                                  | dropdown pills                  | search box + "篩選" button (shows selected count) → panel lists each condition and "清除篩選"; tap a condition to stack a second-level option Drawer    |
| Date                                                                         | `Popover` + `Calendar`          | `Drawer`                                                                                                                                                |
| Multi-select dropdown (tags, assignees: "checklist shown on open")           | `Combobox` multi-select (chips) | `Drawer` + 48px check rows, search box on top (required when options > 10), fixed bottom "確認" button (shows selected count); does not close on check  |
| Action menu `DropdownMenu`, avatar menu                                      | dropdown (submenus allowed)     | `Drawer`; submenus (theme, language) become segmented buttons that switch directly                                                                      |
| Help ⓘ, emoji and other small-panel `Popover`                                | `Popover`                       | `Drawer`; already inside a Drawer → expand in place                                                                                                     |
| Notification panel                                                           | `Popover`                       | full-height `Drawer` sliding right-to-left (`swipeDirection="right"`, swipe right to close)                                                             |
| Sidebar                                                                      | fixed 260px                     | left drawer (sidebar component handles it)                                                                                                              |

### Short dialog or long form

**All** conditions true = short dialog (mobile `Drawer`); any false = long form (mobile new page); unsure → treat as long form:

- ≤ 3 fields, all short controls: single-line input, dropdown, date.
- No `Textarea`, file upload, add/delete dynamic rows, multi-step flow.
- On mobile (375×667) with soft keyboard open the content still fits, no scrolling inside `Drawer`.

### Long form routing and behavior

- Has own route (e.g. `/cases/new`, `/people/[id]/edit`): tablet / desktop and mobile can both open the URL directly, refresh, share; page checks permission server-side, unauthorized → redirect to list.
- Entry splits by width at click time: `≥ md` opens dialog (no route change), `< md` `router.push` to the page. Width check uses project's width hook or media query, not UA. Entry is a real link to the page (`<a href="/cases/new">`); `≥ md` intercepts plain click to open dialog, ⌘/middle-click still opens page version (see "10. Navigation, links and shortcuts").
- Tablet / desktop opening URL directly: render page version (same page frame), no auto dialog, no redirect.
- Form body written once, shared component, `variant="dialog" | "page"` switches frame; no separate field and validation sets per layout.
- Page-version frame: back button left in title bar (coarse pointer ≥ 44px), submit button sticky at bottom (safe area padded).
- Back: arrived from within the site → `router.back()`; opened by URL directly (no previous page) → `replace` to list. Submit success → `replace` to list (else back returns to an empty form).
- Unsaved changes: back button first shows "放棄變更" confirm box; refresh and tab close blocked with `beforeunload`. Browser back gesture and sidebar links cannot be intercepted — known limit, do not force.

### Other overlay rules

- Confirm boxes only for irreversible actions (delete, discard unsaved changes). Reversible actions (disable, archive, remove from) execute directly with a toast carrying an "復原" button; overused confirms get pressed by reflex.
- Options > 10 auto-searchable: tablet / desktop uses `Combobox` (search box on top), mobile `Drawer` search box on top; match option text and group names.
- No stacked Drawers: no Drawer opened from a dialog or Drawer. Exceptions: pickers inside the "篩選" panel, and `Select`, date, multi-select dropdown inside a dialog, stacked as second level. Contexts like "pick a person" in a dialog: list "search box + list" directly inside the Drawer.
- Checkbox and Radio shown directly on the page stay inline (not overlays, not moved into Drawer). Radio > 6–7 options → `Select` (Drawer on mobile).
- "Shown on open" multi-choice lists always use the multi-select dropdown (components and closing behavior: table above): Checkbox groups with > 5–6 options are not laid out on the page.
- `HoverCard`, `Tooltip` for supplementary info only (invisible on touch); essential info needs a click-accessible alternative.
- Hover content closes on Esc without moving the pointer, stays open while the pointer moves onto it, and does not time out; a menu never opens on hover alone (WCAG 1.4.13; report-only).
- Native `<select>` is the simple fallback when not adopting Drawer, not first choice.
- Full-screen image preview, video and similar "content itself" are the exception: full screen at every size, neither dialog nor Drawer.
- Dialog or Drawer holding edited input: every close path (Esc, backdrop click, swipe down, close button) goes through the 「放棄變更」 confirm box or keeps a draft; never silently drops input.
- Non-modal Popover holding edited input keeps it when the user clicks outside; only an explicit 「取消」 discards. A warning never lives in a Popover (it can vanish unread): use an inline message or a confirm box. Submenus go one level deep. Wiring changes → 「未解決」.
- Confirm box: the destructive button is never the default, Enter does not trigger it, and initial focus goes to 「取消」 (the least destructive choice).
- No dialog or alert on page load (permission prompts: see the permissions rule in §9); show cached content with an inline banner instead.

## 3. Narrow layouts

| Layout              | Desktop                             | Tablet                                         | Mobile                                                                                             |
| ------------------- | ----------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Content panel       | 16px margin all sides, 20px padding | same as desktop                                | full bleed, radius 0, 16px padding                                                                 |
| List/table          | table + filter bar                  | table (horizontal scroll, first column fixed)  | card list (title + status tag + two lines secondary info); filters go into "篩選" panel            |
| Three-column detail | list \| content \| properties       | list \| content; properties open bottom Drawer | single column drill-in (list → detail, route change, back top-left); properties open bottom Drawer |
| Toast               | bottom-left                         | bottom-left                                    | bottom-center, 16px left/right, clear of safe area                                                 |
| Login/sign-up       | two-column card                     | same as desktop                                | single column, illustration hidden                                                                 |

- At 375, operating a picker, slider or filter shows its result (preview, total, count) in the same viewport; else place the result directly under the control or repeat the key value beside it (report-only: moves layout).

## 4. Data display

- **Truncation must not hide data**: each field decides wrap, truncate or line limit, and guarantees the truncated value is fully reachable by keyboard and touch (wrap, expand, focusable tooltip, or detail page). `title` alone does not count: it shows only on mouse hover (report-only).
  - Wrap: text used to identify items (names, detail page titles); two lines usually enough.
  - End truncation: secondary info meaningful from the start (job title, description, last-message preview).
  - Middle truncation: values that differ at the end (filenames, same-domain emails, paths); end truncation would make them look identical.
  - Multi-line preview in cards uses `line-clamp` for uniform card height.
  - Numbers, amounts, dates and any value users compare are not truncated; give enough space.
- Thousands separators via `Intl.NumberFormat` by locale, never hand-written. Relative time ("3 天前") beyond ~1 week switches to absolute date; use `Intl.RelativeTimeFormat` / `Intl.DateTimeFormat`. Pick the language from `Accept-Language` / `navigator.languages` or the user's saved choice, never from the IP address (report-only).
- Empty states: 0 records and no search results both get explicit, separate empty states. Pagination and "共 N 筆" must not break at exactly one page vs one record more. ≥ 1,000 records → paginate or virtual scroll.
- Number columns and figures users compare (prices, counts, stats) use `font-variant-numeric: tabular-nums` and right-align, (report-only: moves pixels). Live-updating digits are in `stress-mobile.md` §1. Put the property after any `font:` shorthand, which resets it.
- A list of roughly 50–1,000 heavy rows that is neither paginated nor virtualized: `content-visibility: auto` with `contain-intrinsic-size: auto <row height>` on each row skips off-screen rendering without a dependency (report-only; check current platform limits via `modern-web-guidance.md` first). ≥ 1,000 stays paginate or virtualize.

- Charts: series differ by more than color (direct label, marker or dash); bar charts start at 0; key values readable without hover; the chart has a text name plus summary or data table; axis and data labels ≥ 12px, ticks thinned on mobile (report-only).
- Choosing a variant (color, size, model, plan) updates picture, price and chosen name together; one photo for every color → keep it and show the chosen swatch and name (report-only; missing variant photos → 「未解決」).

## 5. Touch and input

- Coarse pointer (`pointer-coarse:`): interactive targets ≥ 44px with ≥ 8px spacing between adjacent targets; visual may stay 40px, enlarge hit area with padding, `pointer-coarse:`, or an invisible `::before` (`position: absolute; inset: -Npx`) that leaves layout and the visual untouched. Mobile option rows 48px.
- Fine pointer (mouse, trackpad): targets ≥ 24×24px (WCAG 2.5.8). A smaller one passes when a 24px circle centered on it touches no other target. The probe reports `small_tap_targets` at 1440 against 24; at desktop widths the finding is report-only, since enlarging a target moves pixels.
- Feedback on press (`:active`), commit on release: pressed state shows at once; custom pressables act on `click`/`pointerup`, not `pointerdown`, so sliding off before release cancels. Remove the tap flash (`-webkit-tap-highlight-color: transparent`) only where the element has its own `:active` state (else it is the only feedback); set it on `html` (inherited) only when every control has one.
- Control text (buttons, tabs) `user-select: none` to avoid long-press text selection; body text and data must stay selectable, do not disable page-wide.
- Hover-only actions (row •••, hover-revealed buttons) stay visible on touch devices or get another entry; an action that exists only in a right-click menu (`onContextMenu`, a ContextMenu) also needs a visible entry, since touch has no right-click (new UI → 「未解決」). Hover styles only for hover-capable devices (`@media (hover: hover) and (pointer: fine)`) to avoid stuck hover after touch.
- Keyboard by content: verification code `inputmode="numeric"`, amount `inputmode="decimal"`, email `type="email"`, phone `type="tel"`; account and verification code add `autocapitalize="none"`, `autocorrect="off"`; email, username, code and ID fields add `spellcheck="false"` (auto-fix: attribute only); `enterkeyhint` (`send`, `search`, `done`) marks the Enter key action.
- Verification code, card number, phone number: one field, not one box per digit with auto-advance; codes, card numbers and postal codes are never `type="number"` (drops leading zeros). Report-only; merging split boxes → 「未解決」.
- Inputs that submit or autofill have a meaningful `name` (report-only: it can change the submitted payload).
- Checkbox and Radio: the `<label>` wraps the control or uses `htmlFor` + `id`, so label and control are one hit target with no dead zone between them. A missing association is auto-fix; restructuring the layout is report-only.
- `autoFocus` / `autofocus`: only when that input is the page's single task (login, search page), at most one per page, and fine pointer only; coarse pointer must not auto-focus (opens the keyboard, scrolls the page). Removing it changes behavior, so report-only.
- Never disable zoom: no `user-scalable=no`, `maximum-scale=1`.
- Input font size: 16px on coarse pointer, else iOS zooms the page on focus. Component has `md:text-sm` → also add `md:pointer-coarse:text-base` (iPad portrait ≥ 768px otherwise zooms).
- **Enter to submit** (chat inputs only):
  - `(hover: hover) and (pointer: fine)` (PC): Enter submits, Shift+Enter newline.
  - Phone, iPad (including physical keyboard): Enter newline.
  - ⌘/Ctrl+Enter always submits.
  - No submit during IME composition (`event.isComposing` or `keyCode === 229`; CJK candidate selection with Enter would submit by mistake).
  - Multi-line fields in ordinary forms do not enable Enter-to-submit.
- During composition, live search, autocomplete, character count also pause (`onChange` fires while composing; query sent mid-bopomofo): check `isComposing` (or `compositionstart`/`compositionend`), handle after composition ends.
- Every custom `keydown` handler acting on Enter (search, inline rename, tag input, command palette, dialog field), not only chat, carries the same `event.isComposing || keyCode === 229` guard; auto-fix. Native form submission needs none.
- Live search: debounce ~300ms; new query cancels old request with `AbortController`, show only the latest query's results; clear button when there is content; the placeholder or a heading names what is searched ("搜尋工單"), so the scope is not a guess.

## 6. Form behavior

Field appearance and error components: see `DESIGN.md`; here behavior only.

- Error timing: show on blur or submit, not per keystroke on first input; after a field has shown an error, validate it live and clear immediately when fixed.
- Submit failure: move focus to first error field and scroll it into view; keep entered content; map server errors to fields when possible, top of form only when unmappable.
- No disabled submit button in place of an error explanation (user cannot tell why): keep it clickable, point out the problem on press. Exception: chat input with empty content may disable the submit button.
- `autocomplete` standard values: `email`, `username`, `current-password`, `new-password`, `one-time-code`, `tel`, `name`. Only where the user fills their own data (login, sign-up, personal settings); support agent entering a customer's data uses `autocomplete="off"`, else it autofills the agent's own email. Browsers and password managers may ignore `off` on contact, address, payment and credential fields: confirm in a real browser, else 「未驗證」.
- No field blocks paste or password managers (WCAG 3.3.8): `onPaste` with `preventDefault` is removed (auto-fix). The same flow does not ask again for already-entered data (3.3.7).
- Placeholders show an example value ("例：0912-345-678"), not the label repeated; never the only label (report-only, wording).
- An input with `value=` and no `onChange` or `readOnly` is frozen: the user cannot type. Adding `readOnly` where the field is meant to display is auto-fix; switching to `defaultValue` turns a controlled input into an uncontrolled one, so that is report-only.
- A count the person picks (guests, seats, tickets, nights) is a number field or `Select`, not a slider (report-only).
- Liberal accept, strict store: trim whitespace; full-width digits to half-width; phone, tax ID allow spaces and `-`, normalize before storing.
- Disabled needs a reason: actions without permission are hidden; disable only when temporarily unavailable, and explain the reason in text beside it (tooltip invisible on touch).
- A form shows success only after the request answers. `action="#"` or an empty `action`, or `preventDefault()` followed by a success state with no request, is a fake success (report only; wiring a real endpoint is the user's call).
- A `<button>` inside a `<form>` that does not submit (toggle, clear, show password, open picker) has `type="button"`, else it submits the form. Auto-fix when its handler clearly is not the submit; check the project's Button component default first.
- Changing a `<select>`, radio or checkbox does not submit the form or leave the page; filtering results in place is fine (§9). Report-only.
- Error styles key on `:user-invalid` or `aria-invalid`, not bare `:invalid`, which marks empty required fields on load (report-only; check browser support via `modern-web-guidance.md`).
- A password field never renders a stored value (`value` / `defaultValue` from saved data): show 「已設定」 plus a change action (report-only). Ordinary controlled form state is fine.
- Error messages say what happened and what to do ("Email 格式不正確，請檢查是否漏了 @"), not just "格式錯誤" or an error code.
- File upload: state accepted formats and size limit first, validate client-side after file selection; show progress, cancellable; failure retryable. Chat input supports paste and drag-drop.
- Multi-step form: entering a step focuses its heading, going back keeps entered data, the current step carries `aria-current="step"` (auto-fix), inactive steps are `hidden` or `inert` (the rest report-only).

## 7. Gestures

- Drag and swipe-to-close use the project's existing `Drawer` component (must already handle finger-following drag, swipe close, backdrop fading with progress), no hand-written gestures; do not add a gesture package, list it under 「未解決」 instead.
- Leave the way you came: bottom Drawer down, right-side notification right, toast in its entry direction.
- Custom horizontal gestures do not start at the screen's left/right edge (browser/OS back swipe) and do not reuse system gestures (pinch zoom, pull-to-refresh) for another meaning.
- While dragging, show what release will do: swipe-to-act rows reveal the action and change state when crossing the commit threshold; a draggable Drawer shows a grab handle.
- While finger holds, follow 1:1, no easing, no delay; mid-close can be grabbed back, do not wait for animation to finish.
- Draggable area sets `touch-action`, handing only the drag direction to the gesture to avoid fighting page scroll; pressing buttons and inputs inside Drawer does not start a drag.
- Every drag or swipe needs a tap alternative (WCAG 2.5.7): Drawer has close button and "取消", drag sort has "上移／下移", swipe-revealed row actions have a menu entry. Gesture accelerates, never the only entry.
- Press-and-hold confirm (hold to delete): progress advances at constant speed, honestly showing remaining time; released before full, or the pointer slid off the button → snaps back quickly, and the next press starts from empty. A timer started on press fires the action, never `transitionend` (re-pressing a draining fill reverses the transition, which the browser shortens, so it can fire early).
- Reduced motion (`prefers-reduced-motion`): keep finger-following drag (user's own action); drop fling inertia and bounce, after release use only a short fade-out, no displacement.
- Hand-written drag: while dragging, `user-select: none` on the body (restored on release) and the dragged element is `inert` or its drag image `pointer-events: none`, so text does not get selected and the pointer does not hit the thing it carries. A hand-written drag also handles `pointercancel` (the browser takes over for scrolling, or a system gesture interrupts): restore the pre-drag state instead of leaving the element halfway. A local fix, inside the existing handler, is auto-fix; wiring a new drag handler → 「未解決」.

## 8. Viewport height, safe area and scrolling

- App frame, bottom-fixed UI use `h-dvh`; first screen `min-h-svh`. Not `h-screen`/`100vh` (mobile URL bar makes height overflow).
- Set `viewport-fit=cover`; fixed top bars, bottom bars, edge-hugging elements pad `env(safe-area-inset-*)`, also left/right in mobile landscape.
- Soft keyboard must not cover inputs and bottom-fixed buttons: scroll focused field into view; bottom-fixed bar moves up with keyboard (`viewport` meta `interactive-widget=resizes-content`, or `visualViewport`). Verify on real device only.
- Scrollbar gutter: `<html>` sets `scrollbar-gutter: stable` so layout does not jump as content grows/shrinks; no extra padding/margin offsetting the scrollbar, no `100vw` layout. Blocks scrolled by an inner `overflow-auto` container whose content height changes add their own `scrollbar-gutter: stable` (html's setting does not apply).
- Scroll areas inside Drawer, dialog, chat panel add `overscroll-behavior: contain` so scrolling past the end does not pass to the page behind. Suppressing the page's own rubber-band bounce on desktop only: `overscroll-behavior: none` on `<html>` inside `@media (pointer: fine)`, keeping coarse-pointer defaults for pull-to-refresh; `none` also disables scroll chaining and native swipe navigation, so test hybrid touch devices.
- No same-direction nested scroll containers (vertical inside vertical); horizontal inside vertical is fine.
- Horizontally scrolling rows (chips, tabs, cards) show they scroll: the last visible item is cut off or the edge fades; never a hidden scrollbar with items that happen to fit exactly.
- No scroll-jacking: do not override wheel/touch scroll speed or direction, or snap whole sections; no parallax on text.
- Sticky top or bottom bars: scroll container gets `scroll-padding-top`/`scroll-padding-bottom`, anchor targets `scroll-margin-top`, so focused or jumped-to elements are not hidden by fixed bars (WCAG 2.4.11). The probe's `scroll_padding` reports a bar taller than the padding. A fixed element docked at the bottom (CTA bar, floating pill) taller than the page's bottom padding covers the last running text while scrolling: the probe's `fixed_covers` lists it; fix by giving the page bottom padding equal to the element's height plus the safe-area inset (auto-fix, existing spacing tokens). A second sticky bar under the header is judged from the screenshot.

## 9. Loading, feedback and error states

Every click gets an immediate reaction.

- Tabs, filters take effect immediately, without waiting for the server; returned data wins; on failure, revert.
- Content areas use skeleton, not full-page spinner. Skeleton layout matches real content (tables keep real header, mobile uses card skeleton) to avoid layout jump on arrival.
- Switch to skeleton only after loading exceeds 200ms, keeping old content meanwhile (no CSS `delay-*`: old content already unmounted shows blank); once skeleton appears, keep it ≥ 400ms.
- Surroundings stay usable: toolbar, search box not unmounted; controls that trigger more requests (pagination buttons) disabled while loading, preventing rapid clicks.
- Button submit: block duplicate submission immediately on press (disable or ignore further clicks); only after 300ms show `Spinner` at button's left and switch text to progressive form ("送出中"); once shown, keep ≥ 400ms. The button's width does not change between states (`stress-mobile.md` §4). No full-page overlay.
- First-load small block fails → show error and retry, do not let skeleton spin forever. URL not actually changing → no navigation, no loading state.
- Optimistic update (e.g. chat send): clear the input immediately and show semi-transparent "傳送中"; on failure fade out, put text and attachments back into the input and show error toast.
- Work of known size (upload, import, export) shows determinate progress (percentage or n/N); indeterminate only when the size is unknown.

**Toast and action feedback**

- Toast is not the only channel: important results are also visible on the page (list update, status change).
- Expected successes already visible in place (row updated, switch flipped) get no toast; toast is for results outside the user's view, background jobs, undo, and every failure.
- Error toasts do not auto-dismiss, or stay longer than success; toasts with "復原" stay long enough, pause timer on hover or focus (WCAG 2.2.1) and while the tab is hidden. Durations follow component default, not hardcoded.
- After "復原" the restored item reappears in place and is scrolled into view.
- The "復原" button names the action when several toasts can appear ("復原刪除", not a bare "復原"); wording only.
- Copy button: click swaps icon to check mark and text to "已複製", only after `clipboard.writeText` resolves (rejected → say so and keep the value selectable; report-only: wiring), reverts after ~2 seconds; the button keeps its width across both states. A label that changes in place (Copy → 已複製, Save → 已儲存) must still reach screen readers (report-only).

**Errors and exceptions**

- Error pages by case, each with cause and exit, not just a code:
  - 401 session expired: keep half-filled content, return to original page after re-login.
  - 403 no permission: say whom to ask for access, with exit to list.
  - 404: exit to list or search.
  - 500: "我們這邊出問題", offer retry.
  - Offline: show offline banner, auto-retry on reconnect; content submitted offline is not lost.
- Several people on the same data (common in support): when others update it show a banner, never overwrite what the user is viewing or editing; live-arriving list items are not inserted where the user is looking, show an "N 筆新資料" button instead, load on click.
- Unread count > 99 shows `99+`.
- Browser permissions (notifications, camera, microphone, geolocation, clipboard read, persistent storage) follow one pattern: request only after the person triggers the feature that needs it, never on load or mount; first show an in-page line saying what and why (a denied browser prompt cannot be re-asked from code). Ask for the least that works: coarse location when that suffices, a file picker instead of camera access when the person only needs to attach a picture, `clipboard.writeText` needs no permission. Check `navigator.permissions.query` before asking and do not re-prompt in the same session after a denial. Denied state: say how to re-enable it and keep a non-permission path (manual address entry, file upload).

**Performance floor**

- Core Web Vitals at p75: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1.
- Images and video get `width`/`height` or `aspect-ratio` (avoid CLS); an `<iframe>` or embed without a size renders 300×150, so give it `aspect-ratio: 16/9; width: 100%` (auto-fix) or the embed's real ratio; images below the fold add `loading="lazy"`, hero image above the fold does not.

## 10. Navigation, links and shortcuts

- List filters, search, page number live in URL params; refresh and shared links restore them. The same goes for the active tab, the selected item and an expanded panel when a shared link should reopen it; state held only in `useState` that the user would expect to survive a refresh is report-only (wiring change).
- List → detail back button: previous in-site page is that list → `history.back()` (preserves scroll position, filters, page); otherwise open the list URL last seen in this tab and scroll back. Do not use a plain `<a href>` as back button.
- Navigate with real `<a>` (framework `Link`, or `Button render={<a />}`), not `onClick` + `router.push`, so ⌘/Ctrl-click, middle-click, right-click "open in new tab" work. Clickable table rows and cards also need real links (title is `<a>`, CSS stretches hit area over the whole row).
- Where-am-I: the current page's nav item is marked visually and carries `aria-current="page"` (at most one per nav; a sticky in-page nav marks the section on screen). The attribute is auto-fix; a missing visual mark is report-only.
- Page metadata (probe `meta`): every page has a `<title>` and a description that is not the title repeated; shareable pages also carry `og:title`, `og:description`, `og:image`, `twitter:card` and an icon. The title and description are the page's own, not one template default (SEO depth belongs to `/up-seo`).
- External links: `target="_blank"`, `rel="noopener noreferrer"`, external-link icon (`aria-hidden`) and "（另開新分頁）" `sr-only` text; internal links do not open new tabs.
- Shortcuts: do not override browser and system shortcuts (⌘R, ⌘W, ⌘F); show ⌘ or Ctrl by platform (use `Kbd`); single-key shortcuts do not fire while an input or editable area has focus; every shortcut action also has an ordinary click entry; custom shortcuts only for the most frequent commands, standard keys keep their meaning (Esc cancels, ⌘/Ctrl+Z undoes).

## 11. Copy

- Buttons "verb + object" ("建立工單", "儲存變更"), never "確定", "是", "OK". Destructive confirm button states the action ("刪除工單"); confirm box title states target and consequence ("刪除工單 #1024？刪除後無法復原"). Exception: multi-select Drawer's bottom "確認（N）" confirms the selection, may stay.
- One term per concept site-wide ("工單" not mixed with "案件", "客服人員" not mixed with "客服專員"); unsure → look up project's existing wording.
- Half-width space between CJK, Latin and digits ("共 12 筆 Email"); Chinese sentences use full-width punctuation, English and digit abbreviations use half-width.
- Date-time defaults `Asia/Taipei`, 24-hour clock; relative time shows full absolute time in `title`; same year omits year, shows it only across years.
- One capitalization style per element type on an English UI (buttons, menu items, headings: Title Case or Sentence case, not both on one screen). A menu item or button that opens a dialog asking for more input ends in "…" (U+2026, not three dots): "Rename…", not "Rename". In-progress text ends in "…" too ("送出中…", "Saving…").
- Counts are numerals ("3 筆", "8 deployments"), not spelled out. English display text uses curly quotes and apostrophes (“ ” ’); code and JSON stay straight. Both report-only.
- Brand names, code tokens and identifiers carry `translate="no"` so browser auto-translation does not garble them (auto-fix: attribute only). Add it even when the name looks like a stand-in (the copy tell below is a separate, report-only finding).

### Copy tells (Traditional Chinese, plus language-neutral and English)

Model-sounding wording. The probe's `copy` section counts the regex-matchable ones (`rendered-checks.md`); code-level, grep the same patterns. Sentence rhythm, fragment share and "not X but Y" frames need a read of the copy. Findings are report-only (「設計建議（未套用）」): wording is the user's voice, never auto-edited. One tell proves little; repetition and clusters are the signal. Each stands in for a missing fact ("無縫" for the setup steps, "極致" for the number); the fix is the fact, not a synonym.

- **Ban (a single use is a tell):** 一站式、全方位、賦能、無縫、極致、革命性、顛覆性、領先業界、輕鬆搞定、高效便捷; stock lines 「在這個快速變化的時代」「讓 X 變得簡單」「只需三步」「開啟 X 新篇章」「無論你是 A 還是 B」; button labels 「了解更多」「立即體驗」「查看更多」 (see the verb + object rule above).
- **Cap (fine once, a tell when repeated):** 打造、助力、智慧化、解鎖、重塑、深耕; 「不只是 X，更是 Y」; 「告別 X」; a question answered at once (「結果？答案很簡單」); three four-character phrases in a row (「高效、穩定、安全」 style triples); 「——」 four or more times; more than two 「！」 on one page; emoji opening a heading.
- **Language-neutral (any language):**
  - Names models reach for as stand-ins (John Doe, Acme, Priya, Okafor, Northwind, Kestrel).
  - Round proof figures with no source (99.99%, 10,000+ teams, 100%); a logo wall of unnamed clients, "as seen in" with no outlet named, a star rating with no source (probe `withheld-fact` and `false-urgency` cover the rest of this family).
  - A fact the visitor came for held back (「價格請洽」「地址另行通知」, "price on request"; a quote-only B2B product is the exception), or urgency with no real stock or date behind it (「僅剩 3 名」, "only 3 left", a countdown timer).
  - Headings that echo (one phrase in three headings, a closing heading that repeats its own button; probe `heading-echo`).
  - A copyright year older than this year; every sentence the same length, or more than 30% fragments; a number-pair heading (「四個專案，四種難題」, "Four projects, four problems"; cap 1); a founding-year or sign-off line ("Since 2015", "Made in X, fired at…"); "Most popular" on the middle plan; precise-looking invented specifics (batch numbers, "6:12 a.m.", "38% fewer re-runs").
  - Testimonials always three, each ending in a number and a punchline; the same fact stated two ways (two opening hours, two prices: a consistency error, list first); the same main-action label more than twice on one screen, or a header button repeating a first-viewport button (probe `hero_actions.twins`).
  - Fix: the project's real name or figure; none in the project → the fix pattern below.
- **English:** ban Elevate, Seamless, Unleash, Next-Gen, Revolutionize, Supercharge, game-changing, cutting-edge; "Scroll to explore" and bouncing scroll chevrons; `LABEL // YEAR` eyebrows. Cap (a tell when repeated): "No X, no Y" runs, two-fragment "X. Y." headings, "not X but Y" frames (more than 2 on a page), "-ing" riders ("…, ensuring seamless…", more than 1), more than 2 em dashes or exclamation marks in body copy, "Oops" / "Uh-oh" in error text, my and your mixed on one page.
- **English, second tier (cap, probe-matched):**
  - Model-favorite vocabulary (delve, tapestry, myriad, plethora, multifaceted, holistic, transformative, world-class, empower, harness, leverage, bespoke, nestled, boasts, innovative, curated, hassle-free, streamlined, unlock).
  - Stock lines ("in today's fast-paced…", "look no further", "join thousands of", "at your fingertips", "X made simple", "say goodbye to", "one-stop shop", "whether you're…", "here's the thing").
  - Puffery ("serves as", "pivotal", "in the heart of", "where X meets Y", "ecosystem", "landscape", "journey").
  - The page talking about itself ("this section", "below you'll find", "The result?").
  - Virtue words about the business (honest, genuinely, truly, thoughtful, dependable; more than 2).
  - Proof figures ("3x faster", "10k+ teams", "98% satisfied").
  - Several are literal in a trade (a climbing harness, seamless knit, bespoke tailoring, leverage 1:30, "a powerful 2,000 W motor") and in app UI ("Unlock account"): keep those.
- **Over-correction:** removing one tell breeds its substitute, so a fix must not swap in the neighbor. No 「——」 → comma splices; no 「不只是 X，更是 Y」 → 「而非」「與其」; no hype words → 「默默」「誠實」 as new intensifiers. State the fact instead, or cut the sentence.
- **Not tells (do not flag):** correct grammar, plain "is" and "has", "in order to", one transition word, Title Case when it is the house style, a narrow superlative the project can prove, a deliberate repeated refrain, a list of three when there are three things.
- **Keep when literal:** 無縫鋼管, 全方位視角 in a camera spec, a brand's own name. Context decides, not the word.
- **Fix pattern:** replace the claim with its evidence (a number, a step, a named customer, a real limit) from the project's own content; no evidence in the project → leave the wording and list it as a suggestion with the question the user must answer. Never invent the fact.

## 12. Motion

- No enter/exit animation for high-frequency actions: operations repeated dozens of times a day or more (command palette, shortcut-triggered actions, list rows, tab-switched content) switch directly. Animation only for low-frequency moments that need to convey spatial relation (opening dialog, Drawer, changing page level).
- Page transitions are enter-only: tablet / desktop fades in; mobile slides in from right going to next level, from left on back, same-level fades only. Deliberate exception: direction tells next level from back.
- User prefers reduced motion → fade only; gestures: see "7. Gestures".
- Animation never blocks input: content is interactive once visible; new input interrupts a running animation, never queues behind it.
- Anything auto-moving longer than 5s (carousel, marquee, looping hint, background video) stops within 5s or has a pause control, and pauses on hover/focus (WCAG 2.2.2); nothing flashes more than 3 times per second (WCAG 2.3.1).
- Decorative background video and looping animation stop under `prefers-reduced-motion` (no `autoplay`, still poster shown); auto-fix by adding the reduced-motion branch. An `autoPlay` `<video>` also needs `muted` and `playsInline` (otherwise iOS refuses to autoplay or opens it full screen): adding them is auto-fix; a missing `poster` asset → 「未解決」.
- Reduced motion never leaves content hidden: entrance start states (`opacity: 0`) apply only when the animation will run; under `prefers-reduced-motion` everything shows at its final state.
- Auto-rotating tabs or carousels stop for good once the user picks a slide; pausing on hover alone is not enough (report-only: behavior).
- Content never depends on a scroll observer to appear: `whileInView` / `IntersectionObserver` reveals start hidden (`opacity: 0`) only when the reveal can run, and show their final state if the observer never fires, JS fails or the element is already in the first viewport. Grep `whileInView`, `IntersectionObserver` near an initial `opacity: 0`; a fallback style is auto-fix, restructuring the reveal → 「未解決」.
- An `IntersectionObserver` `threshold: 1` (Motion `amount: "all"`) on an element taller than the viewport never fires; 0.1–0.2 does (report-only).

## 13. Accessibility

- Never remove the focus outline without a replacement: `outline: none` / `focus:outline-none` needs a ring, border or shadow in the same rule or class (`focus-visible:ring-*`); grep per `rendered-checks.md` §5. A bare removal is a gap.
- Interactive elements use `button`/`a`, not clickable `div`. Icon-only buttons have `aria-label`; decorative icons `aria-hidden`.
- Every field has a visible label (placeholder does not replace it); errors linked with `aria-invalid` + `aria-describedby`; required not conveyed by color alone.
- `Dialog`/`Drawer` have a title (may be `sr-only`), close on Esc, focus trap, focus returns to trigger on close.
- Focus management: after page change focus moves to `h1` or `main`; after deleting a list item focus moves to next item (none → list heading); focus never moves without user action (live updates and polling do not steal it); Esc closes only the topmost overlay; the focus ring shows for keyboard, not for mouse click (`focus-visible`).
- State not by color alone (also text or icon); text contrast ≥ 4.5:1 (large text ≥ 3:1) in both light and dark mode, checked on every background and in hover and disabled states.
- Non-text contrast ≥ 3:1 (WCAG 1.4.11): text-field borders, focus rings (≥ 2px), icon-only buttons and the accent against the surface they sit on. The probe measures field edges (`rendered-checks.md` §2 `low_contrast_ui`); focus rings and icons are read from code and screenshots. Swap to an existing token that passes; none → suggestion.
- Text enlargement: at 200% browser zoom or system large font, text must not be clipped by fixed height; containers wrapping multi-line text do not use fixed height. A fixed px `line-height` on text sized in `rem` or another scalable unit overlaps once the text is enlarged. Auto-fix: the same value in `rem` (px ÷ root font size), identical at the default size and inherited as a length like px. A unitless ratio changes how descendants inherit it, so it is report-only.
- Loading status: an empty `role="status"` element (`sr-only`) outside the skeleton exists before loading starts, gets its text afterwards and is cleared when done, since text inserted together with a live region is not announced; one short message per area. The skeleton itself is `aria-busy="true"` + `aria-hidden="true"` + `inert` (report-only: wiring). Toast, unread count and other dynamic updates use appropriate `aria-live` level.
- Table headers use `th scope`, sortable columns add `aria-sort`; `<html lang>` per locale.
- Skip link 「跳到主要內容」 is the first Tab stop; every page has an `h1` and headings do not skip levels; no `tabindex` above 0; images have `alt` (decorative `alt=""`).
- Compound controls (input + button group, search box with icon, segmented control): when the inner element's focus ring is clipped or hidden, show focus on the wrapper with `:focus-within` or `has-[:focus-visible]` (report-only: it moves pixels).
- Hover, active and focus states are more prominent than the resting state (higher contrast or weight), never fainter (report-only).
- A repeated row control (編輯, 刪除, •••) names its item (`aria-label="編輯 王小明"`, visible text kept verbatim); report-only: a name is content.
- `order`, `*-reverse` and `grid-auto-flow: dense` never reorder interactive content: Tab follows the DOM, not the screen (report-only).
- A focusable row inside an `overflow: hidden` / `overflow-auto` list or card draws its ring inside (`outline-offset: -2px`, `ring-inset`), else it is clipped (report-only: moves pixels).
- A select-all or parent checkbox shows a mixed state (`indeterminate`, or `aria-checked="mixed"`) when only some children are checked (report-only).
- Every `<iframe>` has a `title` describing its content; a hidden tracking one is `aria-hidden="true"` + `tabindex="-1"` (report-only: content).
- Meaningful video and audio have `<track kind="captions">` or a transcript (missing assets → 「未解決」); decorative video is `aria-hidden` and has no `controls` in the tab order (auto-fix).
- Toggles expose state: menu/disclosure buttons `aria-expanded`, toggle buttons `aria-pressed`. Composite widgets (tabs, menu, listbox) come from the project's primitives; do not hand-roll their keyboard handling.
- An `aria-label` on a control with visible text contains that text verbatim (WCAG 2.5.3); `aria-hidden="true"` never sits on a focusable element or its ancestor (closed or `inert` overlays aside). Report-only.
- A permanently rendered but hidden error is still read on focus: point `aria-describedby` at it only while the field is invalid (auto-fix when an error state already exists).
- A horizontally scrolling region with nothing focusable inside (table wrapper, code block, card row) needs `tabindex="0"`, `role="region"` and a name so keyboard users can scroll it (report-only: the name is content).
- Text must survive WCAG 1.4.12 spacing (line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em, paragraph 2em): buttons, badges, tabs and cards holding text use `min-height`, not fixed `height` (report-only).
- System preferences beyond motion: `:root` declares `color-scheme: light dark` (or the scheme the app supports) so native controls, scrollbars and form fields follow dark mode (a native `<select>` also gets explicit `background-color` and `color`, or the Windows dropdown list stays light; report-only); under `forced-colors: active` borders, focus rings and state stay visible (no information carried only by `background`/`box-shadow`; use `outline`/`border` or `CanvasText`/`Highlight` system colors), and decorative backgrounds may drop.

## Grep tells (step 2.2 method)

Not a 14th section: code patterns to grep or read, tagged with the section whose verdict they feed. A hit is a candidate; confirm in context before calling it a gap.

- §1, §8: `overflow-x: hidden` / `overflow-x-hidden` on `html`, `body` or the root layout; `100vh` / `h-screen`; missing `viewport-fit=cover` / safe-area.
- §2: a floating Select / Menu / Popover with no mobile Drawer branch; a confirm dialog on an undoable action.
- §5: `user-scalable=no`; missing `inputmode`; actions shown only on hover; `onContextMenu` with no visible entry; an Enter `keydown` handler without an `isComposing` guard; `type="number"` for a code, card or zip; `maxLength={1}` inputs in a `.map(`; `autoFocus`; an email / username / code field without `spellCheck`; a `<button>` without `type` inside a `<form>` (§6).
- §6: missing `autocomplete`; `onPaste` with `preventDefault`; `value=` with no `onChange`; `action="#"` or `preventDefault` then a success state with no request; `suppressHydrationWarning` (rule: `stress-mobile.md` §4); bare `:invalid`; `type="password"` with `value` / `defaultValue` from data; `clipboard.writeText` not awaited before 「已複製」.
- §9: a permission request (`getUserMedia`, `geolocation.getCurrentPosition` / `watchPosition`, `Notification.requestPermission`, `clipboard.read`) fired on mount or at module top level; an `<iframe>` without a size; a font `preload` without `crossorigin` (rule: `stress-mobile.md` §4); `font-display: block` (rule: `criteria.md` Typography); `initial={{ opacity: 0 }}` on first-screen server-rendered content (rule: `motion-audit.md` §B).
- §10: `onClick` + `router.push` instead of `<a>`; `target="_blank"` without `rel`; a current nav item or form step without `aria-current`.
- §2, §4: `onMouseEnter` opening a menu; `title=` as the only way to read `truncate` / `line-clamp` text; `recharts` / `chart.js` / `d3` / `<canvas` charts.
- §11: 「確定」「OK」 as button text.
- §12: `transition` on `font-weight` (rule: `motion-audit.md` §A); a `whileInView` / `IntersectionObserver` reveal with no visible fallback; `threshold: 1` / `amount: "all"`; an animated `<svg>` without `transform-box` (rule: `motion-build.md` A4); `backdrop-filter` / `backdrop-blur` with no `prefers-reduced-transparency` branch (rule: `design-judgment.md` §4); an `autoPlay` `<video>` without `muted` / `playsInline`.
- §13: icon buttons without `aria-label`; `aria-label` differing from visible text; `aria-hidden` around focusables; `overflow-x-auto` with nothing focusable; `order-`, `flex-row-reverse`, `flex-col-reverse`, `grid-flow-dense` around controls; `<iframe` without `title`; skeleton carrying its own `role="status"`; clickable `div`; a px `line-height` (`line-height: 20px`, `leading-[20px]`) on scalable text; a native `<select>` with no colors under a dark theme.
