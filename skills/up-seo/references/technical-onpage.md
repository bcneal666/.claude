# Technical and on-page SEO audit

Stage 2 audit: list each finding with its file path (or URL) and fix; edit nothing. Read once.

Scope is what project files or plain HTTP can show. hreflang, locale canonicals and URLs, LocalBusiness: see international-local.md. AI-crawler robots groups, `llms.txt` and citable structure are Stage 1's (ai-visibility.md); a finding Stage 1 already listed (client-rendered content, client-injected JSON-LD, fake `lastmod`) is not repeated here.

Items read: check → finding → fix (priority; the format and scale are in SKILL.md).

## 0. Recon (once)

- **Route inventory**: public routes from the file tree plus dynamic params (`generateStaticParams`, `getStaticPaths`, CMS queries); the denominator for sitemap, title and orphan checks.
- **Site URL source**: `metadataBase`, Astro `site`, Nuxt `site.url`, env vars, per environment. Stack files: §11.
- **JS-shell guard**: a page is an unrendered shell only when all hold: an element with id `root`, `app`, `__next` or `__nuxt` (or an `<app-root>` tag, Angular); an executable script; under 20 words; no headings, links or images. (SSR Next also has `#__next`, so all four are needed.) Report one rendering finding (Stage 1 §2) and skip the title, H1, thin and duplicate findings it causes.
- **Evidence**: rendered HTML beats source, since layouts merge metadata: the live URL, a running dev server, or existing build output; don't start a build. Mark findings **verified** (rendered or live) or **inferred** (source).
- **Target-query map** (build once, reuse in §2, §3 and search-console.md): for each indexable route, one primary query and up to two secondary terms.
  - Source order: the page's top non-brand query in a Search Console export (**verified**), the customer wording in the product-marketing file, then title, H1 and slug (**inferred**). Record the source per row and an intent (informational, comparison, transactional, navigational; §2).
  - Invent no volumes and run no keyword lookups: the project's terms stay local. A route whose query can't be derived is a §2 finding, not a guess. A term that means something else in the target market (an acronym, a brand-like word) is flagged on its row (**inferred**, needs user).

## 1. Crawlability

**robots.txt** (`public/` or `static/robots.txt`, `app/robots.ts`, robots module):

- `Disallow: /` for `User-agent: *` in production, often an env switch with the wrong default → allow production, block previews only. (high)
- Judge Google by its own group: a `User-agent: Googlebot` group replaces `*` (groups are not combined), so a `Disallow: /` there blocks Google while `*` looks open → fix that group. (high)
- `Disallow` on indexable routes (high) or render assets like `/_next/`, `*.js`, `*.css` (medium) → remove the rule. Image paths (`/_next/image`, `/images/`) drop out of image search (medium); `Crawl-delay` above 10 s for `*` or Bingbot (low; Google ignores the directive).
- Disallow used to deindex: a blocked URL can still be indexed, and its `noindex` is never seen → allow it, use `noindex`. (medium)
- `Sitemap:` missing, relative or on another host → `Sitemap: https://<canonical-host>/sitemap.xml`. (medium)
- File over 500 KiB (generated e-commerce disallow lists): Google ignores everything after that → collapse patterns, drop dead rules. (low)
- Live 5xx: Google stops crawling the site for 12 hours, then uses its cached copy → make it answer 200. (high)
- Live 4xx (except 429): Google treats it as no robots.txt, so every `Disallow` stops applying → restore the file. (medium)
- Syntax: Google ignores invalid lines and unknown directives silently. A line without a colon, a typo (`Dissallow`), an empty `User-agent` or `Sitemap` value, or a `Noindex:` line (only `user-agent`, `allow`, `disallow` and `sitemap` count) means the intended rule is not applied → fix the line; use a `noindex` meta tag or header. (medium)

**noindex / X-Robots-Tag** (grep `noindex`, `content="none"`, `index: false`, `X-Robots-Tag` in `next.config.*`, `vercel.json`, `netlify.toml`, `_headers`, middleware; `robots` and `googlebot` meta names count; an `X-Robots-Tag` prefixed with another bot's token, `otherbot: noindex`, does not apply to Google):

- In a root layout, a shared head, or an env flag on in production → remove or scope it. (high)
- `none` equals `noindex, nofollow`, so a grep for `noindex` alone misses it → treat it as noindex. `noimageindex` on pages with images that should rank in image search → remove. (medium)
- The server HTML carries `noindex` and client code later removes it (or a static `index.html` robots or canonical tag that helmet/`useHead` rewrites after load): Google may skip rendering a page whose raw HTML says `noindex`, and may ignore a JS-changed canonical → put the final value in the server HTML. (medium, **inferred**)
- On sitemap URLs, or with a canonical to another URL → keep one signal. (medium)
- Snippet and expiry tokens on pages meant to rank: `nosnippet` or `max-snippet:0` removes the snippet (medium); an `unavailable_after` date already past acts like `noindex` (high). `noodp`/`noydir` are dead → delete. (low)
- Robots meta and `X-Robots-Tag` disagree: the most restrictive wins → keep one source. (medium)
- Intended (search, cart, account, previews) → pass. `rel="nofollow"` on internal links → drop it. (low)

**XML sitemap** (`public/sitemap*.xml`, `app/sitemap.ts`, `next-sitemap`, `@astrojs/sitemap`, `@nuxtjs/sitemap`):

- Missing → generate from the route inventory (medium); the robots.txt `Sitemap:` line is the check above. Locate it from the robots.txt `Sitemap:` lines first and treat `/sitemap.xml` only as a fallback, so a sitemap kept elsewhere is not reported missing. A `<sitemapindex>` must list child sitemaps that each answer 200 on the same host, and an index never nests another index. (medium)
- Relative, `localhost`, preview hosts (`*.vercel.app`, `*.netlify.app`, `*.pages.dev`), `http://`, or a host/slash form unlike the canonical → build from the production URL. (high)
- Entries blocked by a robots.txt `Disallow`: the two signals contradict, and Google may index the URL without content → keep the URL in one only: allow it, or drop it from the sitemap. (medium)
- Entries that redirect, 404, carry `noindex` or aren't canonical; dynamic routes missing from a hardcoded list → every 200, indexable, self-canonical URL, generated from route data. (medium)
- Over 50,000 URLs or 50 MB uncompressed in one file → sitemap index, one sitemap per page type. (high)
- Sitemap or `/robots.txt` answering 200 with HTML (SPA catch-all): a real sitemap has an `xml` Content-Type or a body starting `<?xml`, `<urlset` or `<sitemapindex` → add the route, or exclude the path from the catch-all. (high)
- `lastmod` not W3C datetime or in the future, or the same `<loc>` listed twice → real past dates, one entry per URL. (low)
- Google ignores `priority` and `changefreq`.
- IndexNow (low, optional): Bing's index feeds Copilot and ChatGPT search; Google ignores IndexNow. A 32-hex key file at `public/<key>.txt` containing only the key, on the exact host (`www` and apex each), plus a ping on deploy.

**Status codes and redirects** (`next.config.*` `redirects()`, middleware, `vercel.json`, `_redirects`, `netlify.toml`, `nginx.conf`, `.htaccess`):

- Key URLs answering 5xx or 404 live → fix the route or restore the page. (high)
- Public pages answering 401 or 403 live → fix, or noindex deliberately. (medium)
- A 410 is a finding only when internal links or the sitemap still point at it. (medium)
- The 404 template with no navigation or search back into the site → add them. (low)
- Linked PDFs over ~10 MB → compress or split; a PDF takes `noindex` or a canonical only through `X-Robots-Tag` / `Link` headers. (low)
- 302/307 for permanent moves → 301/308. Next `permanent: true` emits 308; `NextResponse.redirect()` defaults to 307. (medium)
- Chains (http → https → www → slash) → one hop (medium); loops (high).
- A redirect that drops the query string loses `utm_*` and other campaign tags, so visits from AI answers (`utm_source=chatgpt.com`) show as direct: a middleware or server `redirect(new URL('/x', req.url))` without copying `search`, including host, slash and locale hops → carry the query over (medium). Next `redirects()`, `vercel.json`, Netlify `_redirects` (200/301/302) and Apache `RewriteRule` (without `?` or `QSD`) keep it by default: not a finding. nginx `return` and Cloudflare `_redirects`: **inferred** until `curl -sI "$U/old?utm_source=x"` shows the `location`.
- `<meta http-equiv="refresh">`, a `Refresh` response header or `window.location` on load → server 301/308. (medium)
- A `redirects()`/`_redirects` destination absent from the route inventory → fix the target or the route. (medium)
- Removed or renamed routes with no redirect (**inferred**, own heuristic): in a git repo, `git log --since=12.months --diff-filter=DR --name-status -- <route and content dirs>` for public routes and content only; each path without a 301 or a live replacement → add the 301. Skip outside git. (medium)
- Soft 404, missing content answering 200: SPA catch-all to `/index.html`; dynamic route lacking `notFound()`, `{ notFound: true }`, `createError({ statusCode: 404 })`, `Astro.response.status = 404`, `error(404)`; removed pages redirected to the homepage → 404 (410 for deliberate removals) or 301 to a true equivalent. (high) On a sampled 200 page (§12), a whole title or H1 segment reading "404", "Page not found" or its local form, with little other content, is the same defect; never match a substring. (**inferred**)

**Page behaviour and source** (client-rendered main content is Stage 1's, ai-visibility.md §2):

- Back-button hijacking: `history.pushState`/`replaceState` on load, or a `popstate` handler that redirects, including ad and tag scripts → remove; Google's spam policies name it, and on an AdSense site it is also a policy risk. (high) With agent-browser available, confirm in a browser (**verified**): open a landing page with `?utm_source=x&gclid=test`, wait for third-party tags, press Back, and check that it returns to the referrer without a redirect or overlay; a static grep misses hijacks injected by ad scripts. The same browser gives the raw-vs-rendered method in §12.
- Navigation via `onClick`/`router.push` on `div` or `button`, `href="#"`, `javascript:` → `<a href>` or the framework `Link`. (high in nav, else medium)
- Hash routing (`/#/about`) or the retired AJAX scheme (`/#!/path`, `<meta name="fragment" content="!">`): fragments aren't URLs → path routing. (high; a bare `href="#!"` placeholder doesn't count)
- Infinite scroll or load-more without paginated `<a href>`; tabs fetched on click → paginated links, tab content in the HTML. (medium) Report a tab finding once, with ai-visibility.md §2.
- Secrets shipped to the browser: in source, grep `sk_live_`, `AKIA[0-9A-Z]{16}`, `-----BEGIN [A-Z ]*PRIVATE KEY`, `postgres(ql)?://`, `mongodb(\+srv)?://`, and `NEXT_PUBLIC_`/`VITE_`/`PUBLIC_` variables holding a secret; live, the same patterns in HTML and inline scripts → move server-side and rotate the key. (high; security issue: list in the summary even when out of scope; report `file:line` only, never quote the value)

## 2. Indexation and duplicates

**Canonical** (grep `rel="canonical"`, `alternates`, `canonical:`):

- Root layout `alternates: { canonical: '/' }` inherited by every page → per-page self-canonical. (high)
- Missing, empty or relative on indexable pages → absolute self-canonical. (medium)
- Rendered with `localhost`, a preview host, `http://` or the wrong `www`/slash form → fix the base URL source. (high) A different production domain (a starter template's or a previous site's host) → set the project's own; keep it only when a deliberate cross-domain canonical is confirmed. (high)
- Target non-200, redirecting, `noindex`, blocked by robots.txt, itself canonical to another URL (chain A→B→C), or carrying params (`?utm_`) → the clean final URL (one URL per entity: normalize case, slash and synonyms). (medium)
- Two canonical tags (static + helmet, layout + page, plugin + manual), or one in `<body>`, which Google ignores → one tag in `<head>`. (medium)
- Canonical tag carrying `hreflang`, `media`, `type` or `lang` is ignored; a `#fragment` in the href → plain `<link rel="canonical" href>` with the bare URL. (medium)
- HTML canonical and HTTP `Link: rel="canonical"` header (middleware, `_headers`, `vercel.json`) differ, so both are ignored → one source. (medium)
- Canonical forms mixed across templates (collect each template's host, scheme and trailing slash; some `www`, some apex, or slash and no-slash) → one base URL helper builds every canonical. (medium)
- `rel="amphtml"` or `rel="alternate" media="…max-width…"` (separate mobile URL): the target must answer 200 and its canonical must point back to this page; a self-canonical or dead target makes a duplicate → fix the pairing, or remove the tags when the AMP or `m.` site is retired. (medium)
- Page 2+ canonical to page 1 hides deeper items → self-canonical per page. (medium) Page 2+ `noindex` does the same → drop it. Google doesn't use `rel=next/prev`.

**URL variants** (live): `http`/`https` or `www`/apex both 200 → 301 to one (high); `/page` and `/page/` both 200 → 301 to the `trailingSlash` form (medium); `/About` vs `/about`, `/index.html` vs `/` both 200 → 301 (low); platform host (`*.vercel.app`) indexable → 301 to the domain or `X-Robots-Tag: noindex` (medium); reverse-proxied subpath whose origin host is indexable, or whose origin-wide `noindex` passes through to production → noindex by hostname on the origin only, then confirm production responses carry none (medium; high once it reaches production); proxied pages whose sitemap `<loc>`, `og:url` or `og:image` carry the origin host → build them from the production host (medium).

**Duplicates and thin pages** (with an AdSense policy in the project CLAUDE.md, `noindex` is not a fix for thin, placeholder, duplicate or sibling pages, because a noindexed page still serves ads: fill, merge, 301 or answer 404; search, cart and account pages stay intended noindex, §1). Before proposing removal of an indexed candidate, check its verdict when available (search-console.md §4):

- Internal search results (`?q=`, `?s=`, `/search`) indexable, or a GET form minting unbounded query URLs → `noindex`, keep them out of the sitemap, disallow only if crawl load matters. (medium)
- Hidden text: 80+ characters under inline `display:none`, `font-size:0`, negative `text-indent`, `opacity:0` or `visibility:hidden`, excluding nav, dialogs, `sr-only` and breakpoint hiding (`hidden md:block`, which §3 Mobile parity covers) → show it or delete it; Google's spam policies name hidden text. (medium)
- Indexable sort/filter params, or tracking params (`utm_*`, `gclid`, `fbclid`, `msclkid`, `dclid`, `gbraid`, `wbraid`, `srsltid`, `mc_cid`, `mc_eid`) in internal links, canonicals or the sitemap → canonical to the clean URL, strip tracking from links. (medium; session IDs in URLs high)
- Tag/category pages with 0–1 items, placeholder copy (`Lorem ipsum`, `Coming soon`), near-identical generated pages → noindex, consolidate or fill. (medium)
- Thin by count: an indexable page under ~150 visible words (house heuristic, **inferred**), excluding `script`, `style`, `noscript`, `svg` text; count CJK, Thai, Lao, Khmer and Burmese with `Intl.Segmenter`, since a whitespace split sees one word. Put a separator at block-tag boundaries first, or minified `<p>a</p><p>b</p>` counts as one word. → fill, merge or noindex. (medium)
- Thin relative to the site (**inferred**): within one template or page type with 4+ pages, an indexable page under half the group's median word count → fill, merge or noindex. Complements the fixed floor above.
- Exact duplicates first: hash each page's visible text; identical hashes across indexable URLs → canonical, 301 or noindex all but one. (medium)
- Sibling pages (the near-identical check's method, also used for doorway city and service pages in international-local.md §2.3): group routes by template or sitemap family (`/compare/*`, `/[city]/*`), read the longest and the shortest page of each group, and compare. Only the name changes, or every page ends in the same answer or table → one shared section is fine, the unique part must differ per row; else consolidate, enrich from the row's data, or noindex. (medium)
- Rendering leftovers in visible text: mojibake (`â€™`, `Ã©`), literal Markdown (`**bold**`) from an MDX misconfiguration, unrendered `{{ }}`, `${}`, `{% %}` or `<% %>`, `[object Object]`, visible `TODO`/`FIXME` → fix the pipeline. (medium)
- Duplicate title, description, H1 and content groups exclude pages already `noindex` or canonical to another URL, and page 2+ of a paginated series: not findings.
- Cannibalization, two routes with near-identical title/H1 for one query, or the same primary query in the target-query map (§0) → merge into one, 301 the other. (medium) With a Search Console query × page export (search-console.md §7), one query spreading impressions over 2+ URLs confirms it → **verified**.
- No derivable target query (title `Home`, `Overview`, a brand name only, H1 and title on different topics) on an indexable page that should rank → pick one primary query; the term is the user's choice. (medium, **inferred**, needs user)
- Search intent vs page type (**inferred** without an export): classify the primary query by its modifiers: informational (`how`, `what`, `why`, `guide`, 如何, 什麼, 教學), comparison (`vs`, `best`, `alternatives`, 比較, 推薦), transactional (`price`, `buy`, `pricing`, `coupon`, 價格, 購買, 優惠), navigational (brand, login). A mismatch with the page type (a price query on a blog post, a how-to query on a product page, a comparison query on a single product) → move the query to the page that fits or reshape the page around the intent. Retargeting is the user's choice: any edit that gives a page a different target query or intent (title, H1, description or body) is needs user, never applied, even when picks were given up front; aligning a title to what the page already says is not retargeting (§3). (medium) What the SERP really rewards stays under §13 "needs live verification"; don't search for it from here.

## 3. Metadata

**Title** (rendered, per route type):

- Missing or boilerplate (`React App`, `Vite + React`, `Create Next App`, `Home`, `Untitled`) → a real title. (high) A bare `Home` title on the homepage is also §2's no-derivable-target-query case: report one finding, and the query is needs user.
- One string across routes (root title never overridden; dynamic route without `generateMetadata`/`useSeoMeta`) → per-page from route data. (high if most pages, else medium)
- Title and description lengths here and below count a CJK or full-width character as 2 (house heuristic, **inferred**), so a normal `zh-TW` title is not "too short".
- Under ~30 characters, or over ~60 characters (~580 px) → rewrite; Google truncates by pixel width, so key words go in the first 50. 30–60 characters is fine. (low)
- Title suffix or pattern differs across templates (a shared `| Brand` on under ~60% of pages) → one pattern from one helper. (low)
- Title, H1, slug and description on different topics, or a year, "free" or count the page doesn't deliver → align; change the title, not the slug. (medium)
- Google rewrites titles that are far over width, stuffed, repeating boilerplate (`| Brand | Brand Blog | Home`) or generic, often to the H1: shorten, and keep the title close to the H1 (identical is fine). (medium)
- Primary query (§0 map) absent from the first ~50 characters of the title, from the H1, or from the description and first paragraph → work its core words in once, naturally; repeating them is keyword stuffing (ai-visibility.md). (medium)
- Script and wording mismatch with the target market (any site, one locale included): Traditional and Simplified forms mixed in one title, H1 or description (`軟件` beside `視頻`, `软件` on a `zh-TW` page) → one script matching `<html lang>`. (medium) Mainland terms in `zh-TW` titles or H1s where Taiwan searchers use another word (軟件 → 軟體, 視頻 → 影片, 信息 → 資訊, 質量 → 品質, 默認 → 預設, 用戶 → 使用者, 網絡 → 網路) → list each instance and the replacement; apply only those in titles and H1s, never site-wide find-and-replace; the same terms in body copy or descriptions are a separate needs user finding. (low, **inferred**) The same applies to spelling variants against `<html lang>` (`color` on `en-GB`, `colour` on `en-US`). (low)
- Proposing new titles, shape by page type; brand last unless it is well known:

  | Page         | Shape                                      |
  | ------------ | ------------------------------------------ |
  | Pricing      | `[Brand] Pricing: Plans and Costs`         |
  | Compare      | `[A] vs [B]: [deciding difference]`        |
  | Glossary     | `What Is [Term]? [payoff]`                 |
  | Template     | `Free [Thing] Template ([Format])`         |
  | Docs         | `[Task or API]: [Product] Docs`            |
  | Product      | `[Category] for [audience] \| [Brand]`     |
  | Alternatives | `[N] [Brand] Alternatives ([year])`¹       |
  | How-to       | `How to [do X] ([N] steps or tool)`        |
  | Listicle     | `[N] Best [Category] for [use case]`       |
  | Troubleshoot | `[Error]: What It Means and How to Fix It` |
  | Guide        | `[Topic]: A Complete Guide for [Audience]` |

  ¹ Put the year in only when the page's data was really reviewed for that year (ai-visibility.md §6, Date integrity); a year swap alone is not an edit.

**Meta description**: missing, or one template default across pages → per-page from route data (medium). Under ~70 or over ~160 characters (70–160 is fine), a keyword list, or the title repeated → one or two sentences on what the page answers and why to click (low). On templated pages a duplicate description is better dropped than replaced by a wrong one.

**Open Graph / Twitter** (link previews, not rankings):

- Missing `og:title`, `og:description`, `og:image`, `og:url` (= canonical), `og:type`, `twitter:card` `summary_large_image` → add. (low)
- `og:image` relative, non-200, over 5 MB, under 600×315, or far from 1200×630 (1.91:1), or declared `og:image:width`/`height` unlike the real file → absolute https URL with true width, height, alt. (medium) The same `og:title` and `og:description` on many pages → per-page values. (low)
- `og:*` declared with `name=`, or `twitter:*` with `property=`; the same property twice with different values → correct the attribute, keep one value. (low)
- Next merges metadata shallowly: a page setting any `openGraph` field replaces the layout's whole object and loses its image → spread a shared object, or use `opengraph-image.*`. (medium)

**Head basics**:

- Viewport: no `<meta name="viewport" content="width=device-width, initial-scale=1">` → add, since Google indexes the mobile rendering (high). A fixed pixel `width`, `user-scalable=no`, `maximum-scale=1`, `minimum-scale`, no `initial-scale=1`, or two viewport tags → remove the restriction (medium).
- No `<!DOCTYPE html>` (quirks mode, layout shifts) → add. (low)
- `<html lang>` missing, not well-formed BCP 47 (`en_US`, `english`, `GB`) or wrong; per-locale cases: international-local.md §1.4. (medium)
- No `<meta charset="utf-8">` (or `Content-Type` without `charset=utf-8`), the root of mojibake → add it first in `<head>`. (medium)
- No favicon (`<link rel="icon">`, `app/icon.*`, `public/favicon.*`; `apple-touch-icon` alone doesn't count): Google shows it beside the result → add. (low)
- Two `<title>` or two meta descriptions in the rendered head (layout + helmet/plugin, any framework) → keep one source. (medium)
- Two different `GTM-` containers, or the same GA4 `G-` / `UA-` ID loaded twice (layout plus a plugin or component), double-count hits → keep one loader. (low; grep `googletagmanager.com`, `gtag(`)
- **Consent**: a Google tag with no `gtag('consent', 'default', …)` and later `update`, or tracking with no consent tool → add Consent Mode and a consent tool; AdSense requires a certified consent tool when ads serve the EEA or UK (medium with AdSense, else low, needs user); add no consent package yourself.
  - Defaults that don't take effect: with ad tags, a `default` lacking `ad_user_data` or `ad_personalization`, or one that runs after the gtag or GTM loader → set every consent type in use before the loader. (same priority)

**Invalid `<head>`** (raw source only; rendered DOM hides it): a `div`, `img`, `a` or `span`, or `<noscript><img>` (GTM, pixel snippets), ends the head early (a `<noscript>` holding only `link`, `style` or `meta` is valid), so canonical, robots and hreflang placed after it move to `<body>` and are ignored → move the element or the SEO tags (high when SEO tags follow, else low). Also a second `<head>`/`<body>`, `<title>` outside `<head>`, an invalid or repeated `<base href>`. (medium)

**Mobile parity**: Google indexes what mobile gets. Main content, links or JSON-LD not rendered on mobile (`useMediaQuery`/`isMobile` branches, user-agent sniffing, a separate `m.` host) → render the same content everywhere, change only the layout (medium; high for main content). CSS-hidden content (`hidden md:block`) stays in the HTML: report it only when mobile has no equivalent (low, inferred).

**Intrusive interstitials**: a modal or overlay that opens on load or on a timer and covers the main content (newsletter, app-install, promo), found by grepping dialog components opened in `useEffect`/`setTimeout` → show it after interaction, shrink it to a banner, or drop it; cookie, age-gate and login dialogs are exempt. (medium; also an AdSense risk)

## 4. Headings

Grep `<h1`, `as="h1"`, MDX lines starting `# `.

- No H1, or only in a client-only component → one server-rendered H1 naming the topic. (medium) An `<h1>` with no text (icon only, conditionally empty) counts as no H1, though a `<h1` grep passes.
- H1 off-topic vs the title ("Welcome") → align (the one title/H1 rule is §3). (medium)
- Logo in `<h1>` on every page, or MDX `# Title` plus a layout H1 → one H1; Google accepts several H1s, so a second one is polish only. (low)
- Skipped levels, `<h4>` for small print, headings as styled `<div>` → semantic levels styled by class. (low)

## 5. Internal linking

Collect targets: `href="/`, `<Link href=`, `<NuxtLink to=`, MDX links, nav/footer config.

- Orphan routes (sitemap-only), or linked only from `noindex` pages or pages canonical to another URL → links from 3+ relevant indexable pages with descriptive anchors. (medium)
- Key pages more than 3 clicks from home (house heuristic) → link from nav, hub or category pages. (medium)
- Targets missing from the inventory, renamed slugs without redirects → fix the href or add a 301. (high in nav/footer, else medium) With a URL, also `curl -sI` the homepage's nav and footer `a[href]` targets (§12 sampling): rewrites and middleware hide dead targets from the file tree; any 4xx/5xx → same fix. (**verified**)
- Editorial pages (blog posts, guides) with no link up to their hub or pillar page, no related-posts block and no link to the product or feature page they discuss → add all three; the hub-and-spoke rule for programmatic pages is programmatic.md §5. (medium)
- One path linked both with and without a trailing slash, links through redirects; `click here`, `read more`, or one exact-match anchor everywhere → link the final URL; name the target. (low)
- No breadcrumbs on hierarchies over two levels → breadcrumb links plus `BreadcrumbList`. (low) Trail should mirror the URL path (`/docs/api/auth` → Docs › API › Auth), current page unlinked.
- Link share (**inferred**): count inbound internal links per route. Money pages (pricing, product, signup, top services) with fewer links than glossary, tag or archive pages → link them from relevant body copy and hubs. (medium) A page whose every inbound link sits in nav, header or footer has no contextual link → add body links. (low)
- Dead end: an indexable page with no outgoing `<a href>` → link to the hub and related pages. (low)
- Dev links shipped: `href` to `localhost`, `:3000`, `:5173`, `file://`, `/Users/`, `/home/`; empty `href=""`; a malformed `mailto:` or `tel:`; `href` with leading or trailing whitespace; `#anchor` with no matching `id` → fix the target. (medium) Skip `/cdn-cgi/` targets: Cloudflare email obfuscation rewrites `mailto:` to `/cdn-cgi/l/email-protection`, which answers 404 to crawlers.
- Outbound: affiliate, paid or sponsored links (`amzn.to`, `?ref=`, `tag=`, partner domains) without `rel="sponsored"`, and user-generated links (comments, forums, profiles) without `rel="ugc"` → add it; link schemes against Google's spam policy. (medium) Affiliate links with no visible disclosure on the page → add one. (low)
- Dead outbound links (live, sampled): an external target fetched and answering 404, 410, 5xx or a DNS failure that persists on a retry → fix or remove. Other statuses are unverified, never broken (§12). (low)
- No `/about`, `/contact` or `/privacy` route (plus `/terms` with accounts or payments), or none linked from the footer (match localized link text and percent-decoded, accent-free slugs such as `/隱私權政策` before calling one missing): trust signals, and expected by ad networks when the project CLAUDE.md carries an AdSense policy → report it; add routes and footer links only once the user supplies the legal text and contact details, never placeholders. (medium, needs user)

A new route should launch with 3+ internal links in, a unique title and description, one H1 matching the title, a self-canonical, a sitemap entry, content in server HTML, and no `noindex`.

## 6. Images

Grep `<img`, `<Image`, `<NuxtImg`, `<Picture`, markdown `![`.

- Content image without `alt` → describe it; decorative gets `alt=""`. (medium) Alt that is a filename, keywords, or longer than ~125 characters (screen-reader convention, no Google limit) → rewrite. (low)
- No `width`/`height` or `aspect-ratio`; `next/image` `fill` in an unsized parent → set them; they cause CLS. (medium)
- `loading="lazy"` on the hero or LCP image → eager and prioritized: `fetchpriority="high"`; Next ≤15 `priority`; Next 16+ `preload`, or `loading="eager"` + `fetchPriority="high"`; Nuxt `<NuxtImg preload>`. (medium)
- `<picture>` without an inner `<img>`: nothing renders and Google indexes `<img>` → add the fallback `<img>` with `src` and `alt`. (medium) Product or content photos set as CSS `background-image` don't reach Google Images → use `<img>` (low, **inferred**).
- Animated GIFs (`find public static -iname '*.gif'`) → `<video autoplay loop muted playsinline>` or animated WebP/AVIF (medium over ~200 KB). Photos as PNG/JPEG over ~200 KB (`find public static -size +200k \( -iname '*.png' -o -iname '*.jp*g' \)`), or `images.unoptimized: true` → WebP/AVIF with `srcset`/`sizes`. (medium)
- Responsive images without `sizes` (browser assumes `100vw`), below-fold images not lazy, names like `IMG_1234.jpg` → add `sizes`, `loading="lazy"`, descriptive names. (low)

## 7. Structured data (JSON-LD)

Stage 1 picks types for AI citation; here check validity. Grep `application/ld+json`, `@context`, `schema-dts`, `JsonLd`.

- Invalid JSON (trailing comma, unescaped quote) is ignored → `JSON.stringify` the object; parse-check each block with `node -e`. (medium; high if template-wide)
- `JSON.stringify` into `dangerouslySetInnerHTML` without escaping `<` lets content close the script → `.replace(/</g, '\\u003c')`. (medium)
- Price, rating, author, dates or Q&A not visible on the page → mark up only what users see; mismatches can cost rich results through a manual action. (medium)
- No `@type` or `@context` in a block; a top-level JSON-LD array holds nodes like `@graph` does, so parse both before calling a type missing. (low)
- Missing properties: `Product` snippets need `name` plus `offers`, `review` or `aggregateRating`, merchant listings `name`, `image` and `offers`; `BreadcrumbList` items need `position`, `name` and `item`, except the last entry (the current page), where `item` may be omitted; `Article` should carry `headline`, `image`, `datePublished`, `author` (fields chosen for citation: ai-visibility.md §4). (medium)
- Stores: `Product` without `image`, `brand` or an identifier the catalog holds (`gtin`, `mpn`, `sku`) → add them. Out-of-stock items answering 404, or discontinued ones an empty 200 → temporarily out: 200 with `availability: OutOfStock`; gone for good: 301 to the replacement, else 404/410. (medium) A product feed the repo generates (Merchant Center, Shopify) whose price, availability or `gtin` differs from the page or its JSON-LD → generate both from one record. (medium)
- Relative URLs, dates without timezone, conflicting duplicate blocks → absolute URLs, ISO 8601, one block per entity. (low) A homepage without `Organization` + `WebSite` is ai-visibility.md §4's finding, not repeated here.
- `@id` graph: grep the `@id` constants across templates. Each is absolute; one `@id` keeps one `@type`; every reference (`publisher` → `#org`) points at a declared `@id`; one organization isn't split over two `@id`s or given two logos or phones (the same fact-consistency check as ai-visibility.md §6). (medium)
- `Event` also needs `name`, `startDate`, `location` (with `address` and `name`). (medium)
- `SoftwareApplication` (and its `MobileApplication`/`WebApplication` subtypes) needs `name`, `offers.price` (0 when free) and one of `aggregateRating` or `review`; `applicationCategory` and `operatingSystem` are only recommended. (medium) A software page with no visible rating or review earns no rich result: don't add markup to chase one.
- A past or cancelled event still `EventScheduled` → set `EventCancelled`/`EventPostponed`, or drop the markup. (medium)
- A `JobPosting` whose `validThrough` has passed → take the page down or update it. (medium)
- Online-only events (no physical `location`) aren't eligible for Google's event result: keep the markup only for other engines. (medium)
- Enumeration values must be real members: `availability: "in stock"` or `itemCondition: "new"` is not `InStock` / `NewCondition` → use the member name or its `https://schema.org/` URL. (medium) `Product` `offers.priceValidUntil` in the past (often a template value copied unchanged) can suppress the snippet → drop it or set a real future date. (medium)
- `VideoObject` (grep `<video`, YouTube/Vimeo iframes): needs `name`, `thumbnailUrl`, `uploadDate` → add (medium); `duration` in ISO 8601 is recommended (low). `Review` needs `itemReviewed`, `author`, `reviewRating`; `author` as a plain string → a `Person` or `Organization` object. (low)
- Microdata or RDFa (`itemscope`, `typeof`) counts as structured data: where it overlaps JSON-LD with different values, keep one. (low)
- FAQPage and HowTo: Google shows no rich result for either (FAQ ended May 7, 2026). Don't recommend adding them for Google, don't report a missing FAQ/HowTo result in the Rich Results Test as a defect, and don't strip other supported markup because of them. `WebSite` `SearchAction` yields no sitelinks search box; `WebSite` sets the site name.
- Rich-result markup on a `noindex` page is wasted → drop the markup, or index the page. (low) `AggregateRating` or `Review` on a `/privacy`, `/terms`, `/login`, `/cart`, `/checkout` or `/account` route describes nothing the page offers → remove it. (low)
- curl misses JSON-LD injected by JS (tag manager, CMS plugin, `useEffect`). Report "not in server HTML" as **unverified** until a rendered DOM or the Rich Results Test confirms it.

## 8. Core Web Vitals: code causes

Field thresholds (75th percentile): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Code shows causes, not scores, so these are **inferred** and medium, unless the §12 PageSpeed check returned field data for that URL (then **verified**).

- **LCP**: hero lazy or unprioritized (§6), client-rendered, or a CSS `background-image` → server-rendered `<img>` with priority. Head `<script src>` without `defer`/`async`/`type="module"` → defer. Unchanging pages rendered per request (`force-dynamic`, `cache: 'no-store'`, `getServerSideProps`), or live TTFB above ~0.8 s → static or ISR.
- **CLS**: images, iframes, embeds or ad slots without reserved size; banners pushing content down → `aspect-ratio`/`min-height`, overlay banners. Ad-slot changes follow the project's AdSense rules.
- **Fonts**: web fonts from third-party CSS without `font-display: swap`/`optional`, or the primary font not preloaded (LCP, CLS) → the framework's built-in loader (`next/font`), or self-hosted files with `font-display` and `<link rel="preload" as="font" crossorigin>`; no new font package.
- **HTML weight**: raw HTML over ~250 KB (medium at 500 KB); Googlebot may index only the first ~2 MB. Usual cause: huge `__NEXT_DATA__` or RSC payloads → pass less data to client components; also theme or critical CSS inlined in `<head>` by the hundreds of KB (over ~1 MB it pushes the body past byte limits) → external stylesheet. A single inline `<script>` over ~50 KB (hydration payload, inlined bundle) → external file or less data. Measure with `%{size_download}` (§12). Production `.map` files served publicly (`productionBrowserSourceMaps`, `sourcemap: true`, live `curl -sI <bundle>.map` answers 200) double crawl weight and expose source → disable or restrict. (low)
- **Transfer**: HTML or text assets served without `br`/`gzip`/`zstd` (live: `content-encoding` empty) → enable at the host or CDN. (medium) HTML with no `Cache-Control`/`ETag`/`Last-Modified`, or static assets with `max-age` under 1 hour → fingerprinted assets get `max-age=31536000, immutable` in `vercel.json`/`_headers`. (low)
- **Broken subresources**: an `<img>`, script or stylesheet whose static `src`/`href` resolves to no file in `public/`, answers 404 live (`curl -sI` on a sample), or goes through a redirect (`curl -sIL`, more than one hop or a 4xx/5xx end) → point at the final URL. (medium)
- **Preconnect and legacy JS**: the origin of the LCP image or primary font without `<link rel="preconnect">`; inline `document.write()` (Chrome blocks it on slow connections); polyfills from an old `browserslist`, or one library loaded from two URLs or versions → add, remove or dedupe. (low)
- **DOM size**: over ~1,500 nodes, depth over 32 or one parent with over 60 children (slow INP) → virtualize or paginate. (low) Inline SVG over ~5 KB → a file. (low)
- **INP**: whole pages as `'use client'`; heavy top-level imports (`moment`, full `lodash`, chart or editor libraries); synchronous work per keystroke; stacked third-party widgets → server components, `import()`, debounce, widgets loaded on interaction.

## 9. HTTPS and mixed content

- `http://` answers 200 → 301/308 to https in one hop. (high) A certificate verification failure from `curl -sI https://…` (exit 60: expired, wrong hostname) → report to the host owner. (high) Timeouts, DNS and handshake failures (exit 6, 7, 28, 35): unverified (§12).
- `http://` in `src=`, `href=`, `srcset`, `action=`, CSS `url(` (skip `xmlns`, `w3.org`), or in canonical, `og:*`, sitemap, JSON-LD → https. (medium) A form posting to `http://`, or a password or payment field on a page served over `http://`, leaks data → https. (medium)
- No `Strict-Transport-Security: max-age=31536000; includeSubDomains` → add at the host or CDN. (low)

## 10. URL structure

- Uppercase, underscores, `%20`, ID-only slugs (`/p/48213`), inconsistent nesting → lowercase, hyphenated, descriptive, one pattern per content type. (low; new routes)
- Content addressed by a query parameter (`/blog?id=123`), `//` in a path, or repeated segments (`/blog/blog/`, usually a base URL concatenated twice), a second `?` or a repeated parameter (`?a=1?b=2`, `?utm=a&utm=b`, a query string appended without checking for an existing one) → real path routes, one join helper (`new URL()` / `URLSearchParams`). (low)
- Migration (the diff swaps framework, CMS or host, or rewrites route patterns): every old URL needs a one-to-one 301 to its equivalent, never a blanket redirect to the homepage; ship the redirects with the launch, keep the old sitemap briefly, and update internal links to the new URLs. After launch, watch Search Console 404s and coverage daily for two weeks, then weekly (house heuristic, needs live verification). Importers drop fields: compare title, meta description, canonical, JSON-LD and redirects old vs new for the top URLs. (high; **inferred** from the diff, needs user for the map)
- New routes carry no date in the blog path (`/blog/2024/01/15/slug`); never rename live URLs for it. (low)
- Renaming a live URL costs its signals: propose it only with a 301 map, never for a year or keyword. (low, needs user)
- Locale prefixes and non-ASCII slugs: see international-local.md.

## 11. Framework pitfalls

- **Next.js App Router**: `metadata`/`generateMetadata` in `app/**/layout|page`, `app/robots.ts`, `app/sitemap.ts`.
  - Metadata works only in Server Components; a client page setting `document.title` in an effect ships no server title → metadata in the server page, client logic in a child. (high)
  - Streaming metadata (15.2+) may put tags in `<body>` for user agents outside `htmlLimitedBots`; grep the whole response before calling a tag missing.
- **Next.js Pages Router**: `next/head` blocks without `key` duplicate tags → add `key` (medium); content fetched only in `useEffect` → `getStaticProps` (high; the finding itself is ai-visibility.md §2).
- **Nuxt**: `useSeoMeta`, `@nuxtjs/sitemap`, `@nuxtjs/robots`; unset `site.url` → set it. (high)
- **Astro**: `<head>` in `src/layouts/`; missing `site` in `astro.config` breaks absolute canonicals and `@astrojs/sitemap` → set it (high); `trailingSlash` unlike canonical and sitemap → align (medium).
- **Remix / React Router 7**: a child's `meta` replaces the parent's, dropping description and `og:*` → merge parent meta. (medium)
- **Code-defined CMS schemas** (Sanity, Payload, Keystatic): page types lacking `metaTitle`, `metaDescription`, `ogImage`, a canonical override or `noIndex` leave editors unable to fix titles or indexing → add the fields. (medium, needs user)
  - Draft leaks (**inferred**, own heuristic): Sanity `previewDrafts` perspective, a Contentful preview token or Strapi `status=draft` used in a production fetch, or a preview route without auth → published perspective in production, gate previews. (medium)
- **Vite / CRA SPA**: one `index.html` title for every route, helmet only after JS → prerender, SSG or SSR, a user decision (high for content sites; the content finding itself is ai-visibility.md §2).

## 12. Live-URL checks

No site URL known → skip with one line. Sample, don't crawl: one URL per URL template plus the homepage, 10–20 in all, one request at a time. Group sitemap URLs by template: numeric segment → `:id`, UUID → `:uuid`, date → `:date`, slug with more than two hyphens → `:slug`.

Print a coverage line: "sampled N of M URLs; K blocked or rate-limited". On a partial sample never infer orphans or broken links, and never read a missing finding as a pass.

```sh
U=https://example.com
curl -sI -m 15 "$U/"   # 200? x-robots-tag, link (rel=canonical vs HTML), strict-transport-security, cf-mitigated
curl -sIL -m 15 "http://example.com/" | grep -iE '^(HTTP|location)'   # one 301/308 hop to the canonical host
curl -s -m 15 "$U/robots.txt"   # Disallow: /, Sitemap: line
curl -s -m 15 "$U/sitemap.xml" | grep -o '<loc>[^<]*' | head -20   # or the URL from robots.txt Sitemap:; then curl -sI each: 200, no redirect; an index lists child sitemaps, check each answers 200
curl -s -m 15 -o /dev/null -w '%{http_code}\n' "$U/no-such-page-$RANDOM"   # expect 404
curl -s -m 15 "$U/path" | grep -ioE '<title>[^<]*|<meta[^>]+(name|property)="(description|robots|og:[a-z:]+)"[^>]*|<link[^>]+rel="canonical"[^>]*|application/ld\+json|<h1'   # in raw HTML? canonical = final URL?
curl -s -m 15 -o /dev/null -w 'ttfb %{time_starttransfer}s total %{time_total}s size %{size_download}B\n' "$U/"
curl -sI -m 15 -H 'Accept-Encoding: br,gzip' "$U/" | grep -iE '^(content-encoding|cache-control|etag|content-type)'   # compressed? cached? charset=utf-8?
```

The title in the grep is the first `<title>` outside any inline `<svg>`: an icon's `<title>` is not the page title.

**Raw vs rendered** (a method, with agent-browser available): load a homepage and one URL per template, then diff the raw HTML against the rendered DOM for title, meta description, H1, canonical, robots meta, JSON-LD block count and `a[href]` count. A difference upgrades the checks that depend on it from **inferred** to **verified**: JS-changed `noindex` or canonical (§1), JS-injected JSON-LD (§7), client-rendered content (ai-visibility.md §2). Two findings are new: a title, description or H1 that differs between raw and rendered, and an uncaught console error or failed request that stopped the script injecting SEO tags. (medium)

**Host moved**: the homepage 301s to a different registrable domain, or the crawl returns almost nothing (certificate error, 5xx, one page) → audit the successor domain, and make "does every old URL 301 to its equivalent" the first finding (medium, needs user). Put it in the Blockers block (§14).

**User-agent parity** (**inferred**): on the homepage and one URL per template, fetch once with `-A "Googlebot/2.1 (+http://www.google.com/bot.html)"` and once with the default agent, and compare `x-robots-tag`, robots meta, canonical and `<title>`. Report only when both answer 200 and neither is a challenge page, and one of those differs (bot-only `noindex`, a stale prerender snapshot) → serve the same HTML to both. (medium; high for `noindex`) A 403 or challenge to the spoofed agent may be IP verification working: unverified, not a finding.

**Field Core Web Vitals** (optional, one request per URL, homepage plus one per template, at most 10): `curl -s -m 60 "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=$U&strategy=mobile&category=performance"` sends the URL to Google's PageSpeed Insights API (besides a connected Search Console (search-console.md), the only call that sends the site URL to an outside service; no project terms go with it).

Read `loadingExperience.metrics.*.category` (`FAST`, `AVERAGE`, `SLOW`) and use those, not raw numbers.

The quota without an API key isn't documented and Google plans to drop CrUX data from this API: a 429, a quota error, or no `loadingExperience.metrics` (too little traffic, URL not public) is **unverified**, never a pass; `originLoadingExperience` is origin-level, so label it so. Don't retry past one attempt. With nothing returned, `npx lighthouse <url> --chrome-flags="--headless=new" --output=json --output-path=<temp file>` locally is a fallback: label it lab data, never field.

Then try the §2 variants. `HEAD` rejected (405) → `curl -s -D - -o /dev/null`. A 403 or challenge page is a WAF rule: mark Googlebot access unverified.

**Challenge pages are not content.** Treat a response as blocked (tag unverified; audit nothing from its body) when: status 202; a 2xx whose `<title>` is "Just a moment...", "Attention Required!", "One moment, please..." or "Checking your browser"; a 503 whose body has `challenge-platform`, `cf-browser-verification` or "verifying you are human"; a 2xx body pointing at `/.well-known/sgcaptcha/` (SiteGround); a 200, 403 or 503 body with Imperva/Incapsula "Request unsuccessful", "Access denied", "please enable cookies", `cf-chl-` or "bot detection"; or a `cf-mitigated` header.

429, or a 503 with `Retry-After` or one that clears on retry, is rate-limiting or maintenance (unverified), not blocked or broken: honor `Retry-After`, retry once, stop after 3 refused URLs and mark the report incomplete.

A Shopify store answering 429 or a block to crawlers it hasn't authorised: mark the checks unverified and note that Online Store › Preferences › Crawler access can allow a signature (needs user).

**Fetch results are not findings.** DNS, TLS and timeout failures are fetch errors: tag the check unverified, never a site defect, with two exceptions: a certificate verification failure (§9) and an external link domain that still fails to resolve on a retry (§5). A link target is broken only when it was fetched and returned 4xx/5xx as a normal response (external targets: only 404, 410 or 5xx, plus the DNS exception above, §5); 401, 403 and challenge responses are unverified, and an unfetched URL is never reported broken.

Order per URL: blocked or rate-limited, then 5xx, 4xx, 3xx, then a non-HTML response (PDF, XML, JSON, image: skip title, H1 and thin checks), an empty 200 (`size_download` 0 → restore the content or answer 404/410, medium), a `Content-Type` other than `text/html` on an HTML page (low), then the JS shell; each yields one finding and skips the content checks.

## 13. Cannot confirm locally

List under "needs live verification" with the tool, never as pass or fail.

- Index status, Google-selected canonical, Googlebot's render, WAF blocks, manual actions → Search Console URL Inspection and Manual actions (`site:` is approximate).
- Search intent the SERP actually rewards for a target query (result types, People Also Ask, AI Overview presence) → look at the live results in a browser yourself; the up-seo pass runs no SERP or keyword lookups.
- Rankings, impressions, CTR, title rewrites → Search Console Performance. Known Search Console data anomalies (impressions, CTR and position misreported for part of 2025–26) are listed in search-console.md §0; don't compare those metrics across them.
- Field Core Web Vitals → PageSpeed Insights (CrUX) or Search Console; Lighthouse is lab data.
- AI Overviews or AI Mode never showing the site → Search Console › Settings › Search generative AI: the property may be set to exclude its links and content (needs user; no effect on AI training).
- Rich-result eligibility of JS-injected markup → Rich Results Test; types outside Google's gallery → Schema Markup Validator (validator.schema.org).

## 14. Output format

Open with a **Blockers** block, ahead of everything else: site-wide `noindex`, `Disallow: /` for `*` or Googlebot in production, a template or priority page with no or empty `<title>`, or a host that moved without per-URL 301s (§12); nothing else matters while those hold.

On a preview or platform host (`*.vercel.app`, `*.pages.dev`), `noindex` and `Disallow` are expected: don't rate them high, check instead that the production environment's default is index/allow. List them under "must change at launch" so they aren't mistaken for passes.

Pages deliberately `noindex` or canonical to another URL go in a short "confirm intent" list, not as findings.

After Blockers and before the findings, print the target-query map (§0) as `| Route | Primary query | Source | Intent |`, one row per indexable route (a template with many pages: one row per template plus the count), so the user can correct a wrong query before fixes are picked.

One line per finding in the SKILL.md Finding format. Example:

`high — app/layout.tsx:18 — alternates.canonical: '/' makes all 42 routes canonical to the homepage — remove it; set alternates.canonical per page in generateMetadata — verified`

Write proposed titles and descriptions in full; in bulk, as a `| Page | Current | Proposed | Reason |` table. In this file low is polish: lengths, anchors, filenames, Open Graph extras, HSTS.

After the findings: one line per area that passed, so the fix step leaves it alone; one line per skipped area with the reason; out-of-scope files as report-only; the §13 list.
