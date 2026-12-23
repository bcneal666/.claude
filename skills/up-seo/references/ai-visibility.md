# AI-search visibility checks

This file is for AUDIT: list each finding with its file path, issue and fix, and edit nothing, because the user picks which findings to fix first.
Read it once, in Stage 1. It covers only what decides whether an AI engine can reach, read and cite a page; Stage 2 owns sitemaps, canonicals, metadata and schema syntax in general, so a finding listed here is not repeated there.

Work from the step 1 context block. Audit templates, not pages: one finding on `app/blog/[slug]/page.tsx` covers every post. Priority pages: home, about, pricing, product, docs index and top docs, comparisons, top posts. A section that does not apply gets one report line saying why.

## 1. Crawler access

An engine cites only what its crawler could fetch. Blocking each purpose costs something different:

- **Search discovery**: `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `meta-webindexer`, `Bingbot`, `Googlebot`, `DuckAssistBot` (DuckDuckGo says it does not train models), `Amzn-SearchBot`. Blocking costs citations in ChatGPT search, Perplexity, Claude, Meta AI, Copilot, AI Overviews.
- **User-triggered fetch**: `ChatGPT-User`, `Claude-User`, `Perplexity-User`, `meta-externalfetcher`, `MistralAI-User`, `Amzn-User`. `ChatGPT-User`, `Perplexity-User` and `meta-externalfetcher` are documented or reported as possibly not bound by robots.txt (user-initiated); Anthropic says `Claude-User` honors it. Either way a server block stops them.
- **Training**: `GPTBot`, `ClaudeBot`, `CCBot` (Common Crawl, feeds many models), `meta-externalagent`, `Amazonbot` (Amazon says it may train models; its search and user fetches use the two tokens above), `Applebot-Extended` (an opt-out token only; Apple's `Applebot` still crawls for Search). Blocking them does not block citations. `Google-Extended` is a token for Gemini training and grounding: blocking it costs citations in the Gemini app, not in Google Search or AI Overviews. `Google-CloudVertexBot` crawls only when the owner sets up Vertex AI Agents; blocking it does not affect Search.
- **Link preview**: `facebookexternalhit`; blocked, shared links lose title and image (low; fix: leave it on the wildcard).

Names as of late 2026; vendor crawler docs are authoritative.

- **Search bots blocked** (high). Check the robots source (static file or a generator such as `app/robots.ts`). Finding: a discovery token inside a `Disallow: /` group, or the wildcard `Disallow: /` (technical-onpage.md §1 owns the general case; here it matters because it silences every AI search bot). Fix: the default below.
- **Named group drops wildcard rules** (medium). `User-agent: GPTBot` replaces the `*` group for that bot, so private-path `Disallow` lines stop applying to it. Fix: repeat them in each named group, or remove groups nobody decided on.
- **Allowlist instead of wildcard** (medium). `*` disallowed, a few named bots allowed: this shuts out agent search APIs with their own crawlers (Exa, Tavily, Brave, Parallel). Fix: allow on `*`, deny by exception.
- **Server blocks AI agents** (high). Grep `GPTBot|ClaudeBot|PerplexityBot|isbot|user-agent|userAgent` in `middleware.*`, server entry, `_worker.js`, `nginx*.conf`, `.htaccess` (`RewriteCond %{HTTP_USER_AGENT}`). Finding: a 403, 406, 451, redirect or challenge for those agents, which overrides any robots.txt. Fix: exempt discovery and user-triggered agents, verified by the vendors' published IP ranges or Web Bot Auth signatures rather than a spoofable user-agent string; rate-limit with `429` + `Retry-After`, not a challenge page. CDN/WAF bot rules can differ by path, so test `/pricing` and, for stores, `/cart` and `/checkout` with each user-triggered agent and expect 200. A `402` to these agents is a block too (unless the response states payment terms on purpose). Cloudflare's Bot Fight Mode (Free plan) cannot be skipped by WAF custom rules or Page Rules: the fix is turning it off, a paid plan's Super Bot Fight Mode (supports Skip), or an IP Access rule for the vendor's published ranges (needs user).
- **Rule precedence misread** (medium). Crawlers apply the longest matching path, `Allow` wins a tie, `*` and `$` are wildcards, and an empty `Disallow:` allows everything; a blank line does not end a group, and CR-only line endings are valid. Evaluate each bot against the real file before calling a path blocked or open (`Disallow: /*.pdf$`, `Allow: /docs/` inside a `Disallow: /` group). Fix: reorder or lengthen the specific rule.
- **`Content-Signal` contradicts the groups** (low). Valid keys are `search`, `ai-input`, `ai-train`, each `yes` or `no`; `ai-train=yes` while GPTBot, ClaudeBot or Google-Extended is `Disallow: /` says two things. Fix: make them agree.
- **Legacy Anthropic tokens** (low). A group naming only `anthropic-ai` or `Claude-Web`: Anthropic said in 2024 these names are no longer used and that `ClaudeBot` follows rules set for them, but they do not address `Claude-SearchBot` or `Claude-User`. Fix: name `ClaudeBot` explicitly, and decide the other two on purpose.
- **robots.txt unavailable** (low). RFC 9309: a 4xx means a crawler may access anything; a 5xx or unreachable file means it must assume complete disallow, and after a long outage (the RFC's example is 30 days) it may use a cached copy or treat the file as absent. Google's own handling stays in technical-onpage.md §1.
- **Training stance undecided** (low, needs user). Allowing or blocking training tokens is the owner's choice, not a defect. Report the current state; the Pick decides.

Default (`/api/` and `/admin/` are placeholders; keep the project's own private paths):

```text
User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/

# Optional training opt-out; this group replaces * for these bots.
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: CCBot
User-agent: meta-externalagent
User-agent: Google-Extended
Disallow: /

Sitemap: https://example.com/sitemap.xml
```

Next.js `app/robots.ts`: `rules: [{ userAgent: '*', allow: '/', disallow: [...] }, { userAgent: ['GPTBot', 'ClaudeBot', 'CCBot', 'meta-externalagent', 'Google-Extended'], disallow: '/' }]`, plus `sitemap`.

With a URL, classify challenge pages (200 with "Just a moment...", 202, `cf-mitigated`) per technical-onpage.md §12: they are blocks, not content. Check read-only: `curl -s -o /dev/null -w "%{http_code}" -A "OAI-SearchBot" <url>`, then `Claude-User` on `/pricing` and, for stores, `/checkout`. Then run the user-agent parity method of technical-onpage.md §12 with `OAI-SearchBot` and `Claude-User` on the homepage and `/pricing` (also diff one price sentence and `size_download`). CDN/WAF bot settings live outside the repo; tag them needs user.

## 2. Content in the initial HTML

Most agents never run JavaScript, so text that appears only after hydration does not exist for them.

- **Main content client-rendered** (high). Grep page-level `'use client'` holding body copy, `useEffect` + `fetch` filling prose, `dynamic(..., { ssr: false })`, Astro `client:only`, Nuxt `ssr: false`, SvelteKit `export const ssr = false`, a Vite/CRA `index.html` with only `<div id="root"></div>`. Finding: definition, pricing, docs text or FAQ answers missing from server HTML. Fix: render or prerender the route; keep interactivity in a child client component. With a URL, `curl -s <url> | grep -c '<key sentence>'` confirms.
- **Facts in media or widgets** (high for pricing, else medium). Plans in an image, calculator or "contact sales" form; the annual price only in toggle state; reviews and logos injected by a widget or baked into images; a key fact (overage rate, spec) only in a public PDF. Fix: facts as HTML text; fact-bearing images get an `alt` stating the fact.
- **Answers only in embedded video** (medium). A how-to or explainer that exists only as a YouTube/Vimeo embed, with no transcript, summary or chapter text in the HTML. Fix: add the transcript or a written summary beside the player.
- **Content fetched on click** (medium). Tabs or accordions that load on interaction hide their text; `<details>` or all panels in the DOM are fine. technical-onpage.md §1 (Server HTML) covers the crawl side; report it once.
- **Soft 404s** (high, as technical-onpage.md §1). Detection and fix there; list it here only when the affected URL is a priority page.
- **Priority page noindexed** (high). Detection and fix: technical-onpage.md §1 (noindex / X-Robots-Tag); list it here only when the page is one meant to be cited.
- **Gated authority content** (medium). The best guide or PDF sits behind a login or email form. Fix: a public HTML version; gate a bonus asset instead.

AgentReady IDs for tags: AR-FIND-01 robots.txt and bot protection let agents in, AR-READ-01 answer in initial HTML, AR-READ-02 real status codes.

## 3. llms.txt and discovery files

Google ignores llms.txt, and no search crawler documents using it. Coding agents and user-triggered fetches read it when pointed at the site, so it is a low-priority aid for agents, not a ranking or citation lever.

- **Missing llms.txt** (low). Check `public/llms.txt`, `static/llms.txt` or a route (`app/llms.txt/route.ts`, `src/pages/llms.txt.ts`). It lives at `/llms.txt` (`/.well-known/llms.txt` is also read by some tools; still serve `/llms.txt`); a subpath file such as `/docs/llms.txt` covers only URLs below it.
- **Malformed** (low). No H1, headings inside the summary, relative or dead links, a pitch instead of a summary. Fix to this order (only the H1 is required; `## Optional` holds links an agent may skip):

```markdown
# Example

> Example is a [category] that [does X] for [audience]. [Pricing model or licence.]

Key facts for reading the rest: supported stacks, plan names.

## Docs

- [Quickstart](https://example.com/docs/quickstart): install and first request
- [API reference](https://example.com/docs/api): endpoints, auth, rate limits

## Product

- [Pricing](https://example.com/pricing): plans, limits, overage

## Optional

- [Blog](https://example.com/blog): background reading
```

- **Nothing links to it** (low). Agents reach llms.txt, `openapi.json` and `.well-known/*` through links far more than by guessing. Fix: a footer link plus `<link rel="describedby" href="/llms.txt">` in the head.
- **Hand-kept list drifts** (low). With MDX, a CMS or a docs framework, generate llms.txt at build from the same source.
- **No `llms-full.txt`** (low). All docs or site content in one file, one request; generate it beside llms.txt.
- **Sitemap misleads** (medium): a fake `lastmod` is the date-integrity finding in §6; also list pricing, docs and about (the `Sitemap:` line is technical-onpage.md §1).
- **Emerging files** (low; skip unless asked). `/.well-known/ai-catalog.json` with `<link rel="ai-catalog" href="/.well-known/ai-catalog.json">` once there are several agent surfaces; OKF at `/okf/`; WebMCP; `/.well-known/mcp.json`; `/.well-known/agent-card.json`. No engine is known to use them yet. Report, without scoring, an `AGENTS.md`, a robots.txt `License:` (RSL) line, and `noai`/`noimageai` robots meta values if present: they state a stance the owner should have chosen.

## 4. Structured data for citation

Schema hands engines the entity, author and dates without guessing; expect no fixed lift. Grep `application/ld+json`, `@context`, `schema-dts`, `JsonLd`, `next-seo`. Fields per page type:

- Home, about: `Organization` (+ `WebSite`) with `name`, `url`, `logo`, `description`, `sameAs`.
- Article, guide, docs: `Article`, `BlogPosting` or `TechArticle` with `headline`, `author` (`Person`: `name`, `url`), `image`, `datePublished`, `dateModified`, `publisher`.
- Comparison: `ItemList`.
- Product, pricing: `Product` or `SoftwareApplication` + `Offer` (`price`, `priceCurrency`, `availability`, per variant when prices differ). Stores: `MerchantReturnPolicy`, `OfferShippingDetails`.
- `Review`, `AggregateRating`: only for ratings the page shows.

Do not add `FAQPage` or `HowTo` for Google: it shows no rich result for either; existing markup that matches visible content can stay (detail and dates: technical-onpage.md §7). The visible Q&A or steps are what engines read.

- **Missing entity or article markup** (medium). No `Organization` on home, or article templates without `author` and `dateModified`.
- **Facts only in schema** (high). A price, limit or date exists only in JSON-LD or a hydration payload; agents read visible text and Markdown converters drop `<script>`. Fix: show it as text too.
- **Client-injected JSON-LD** (medium). Added in `useEffect` or by `react-helmet` without SSR. Fix: emit it in server HTML.

Markup that the page does not show is technical-onpage.md §7. Syntax, `@graph`/`@id` structure and `<` escaping in `dangerouslySetInnerHTML` are checked in technical-onpage.md §7.

## 5. Answerable content structure

Engines lift passages, not pages, so each key answer has to stand alone. Read the priority pages' source (JSX, MDX, Markdown, CMS fixtures).

- **No plain definition** (high on home and product, else medium). The hero is a slogan and no server-rendered paragraph says what the product is. Fix: first paragraph "[Product] is a [category] that [does X] for [audience]." plus one or two specific sentences.
- **Headings that answer nothing** (medium). H2s like "Overview", "Features", "Why us" (H1 count: technical-onpage.md §4). Fix: H2/H3 as the question or task a user would type ("How much does Example cost?") where it matches a real query, not on every heading.
- **Answer buried** (medium). Background first, or the block leans on "as mentioned above". Fix: answer in the first 40–60 words under the heading (a heuristic), self-contained, one idea per paragraph.
- **Wrong container** (medium). Comparisons in prose or div grids → `<table>` with a "Best for" row; steps → `<ol>`; trade-offs → pros and cons lists.
- **Missing page for a buyer question** (medium, needs user). Learning, Choosing, Doing and Branded group buyer questions by coverage; they are a different axis from the query-intent-versus-page-type check in technical-onpage.md §2, and the two are not mapped one to one. List the main questions a buyer asks (from the product-marketing context), grouped Learning, Choosing (comparison, alternatives, a competitor's pricing), Doing (how-to, use case) and Branded, and the project's own page that should answer each; Choosing matters most commercially. No such page → the absence is the finding; propose it, the content comes from the user.
- **Own brand first in its own "best X"** (medium). A listicle or comparison template that always ranks the brand #1: AI answers often drop the publisher from such lists. Fix: name the category leaders honestly and place the product where it fits, with the criteria shown.
- **Unsupported competitor claim** (medium). A comparison page marks a rival "✗" or "not supported", or states its price, with nothing in the repo to back it → "not listed on their pricing page (as of YYYY-MM)" or remove; never guess motives. (needs user)
- **No FAQ** (low). Pricing or product pages without one. Fix: natural questions ("Does Example work with…") with 50–100-word answers that open with the answer, in HTML.
- **Vague or unsourced claims** (medium). "Blazing fast", "trusted by thousands", stats without source or year. Fix: specific numbers with source and date; with no real figure in the project, tag needs user.
- **No primary source or named quote** (low, needs user). A claim page with no outbound link to the primary source or a named expert quote; in the GEO study, cited sources, statistics and quotations lifted visibility (one 2023 study, so no fixed lift). Fix: link the primary source where one exists; never invent a quote or statistic.
- **Untagged code blocks** (low, docs). Agents copy code verbatim. Fix: a language on every fence, examples current.
- **Keyword stuffing** (medium). It lowered visibility in the GEO study. Fix: say it once, naturally.

## 6. Author, date and fact signals

- **No byline or author page** (medium; skip for product-only sites). Article template lacks a visible author linking to `/authors/<slug>` with bio and credentials.
- **YMYL pages without review signals** (low, needs user). Health, finance or legal pages (detect from routes or frontmatter) lack a named reviewer with credentials, a "last reviewed" date or a disclaimer. Not a Google hard rule; a missing credential or date is never invented.
- **Undated** (medium). No visible "Last updated". Fix: date from frontmatter (the last substantive edit), shown as `<time datetime="2026-11-20">` and matched in `dateModified`; a date taken from `new Date()` at build is the Date integrity finding below.
- **Date integrity** (medium). A visible date or `dateModified` taken from `new Date()` at build is fake. `datePublished` is never overwritten; `dateModified` and the visible date move only on substantive edits (not a typo fix, year swap or redeploy), so a date read from file mtime or the last commit is wrong. Sitemap `lastmod`, JSON-LD `dateModified`, `<time>` and any year in the URL come from one source and agree; a URL whose `lastmod` and `dateModified` fall on different days fails it (low). A stale footer copyright year (low). A sitemap `lastModified: new Date()` on every entry or a build timestamp fakes freshness and teaches engines to ignore `lastmod` (live, 10+ entries with 90% or more on one day counts as auto-generated); fix: real edit dates.
- **Stale statistics** (medium, needs user). A figure older than ~12 months or with no year beside it; pricing and comparison pages unreviewed for over a quarter. Fix: refresh with a sourced number; never invent one.
- **Contradicting facts** (high). Grep prices (`\$[0-9]`), plan names, limits, versions and rate limits across pricing page, docs, README, `package.json` `description`, llms.txt and JSON-LD. Also code examples (version pins, deprecated imports), the changelog, the npm/PyPI description, supported runtimes and auth methods. Also ad landing routes (`/lp/*`) and old blog or launch posts that quote a price. Two values for one fact make agents guess or pick a vendor whose docs agree, and so do these variants: scope drift (same number, different unit: per seat vs per workspace, monthly vs annual, "SSO" with no plan named) and omission (one list drops items another has). NAP and `@id` conflicts, and feed vs page, are the same check (international-local.md §2.1, technical-onpage.md §7). Include trial length, cancellation and refund terms against the terms page, certifications (SOC 2 Type I vs II), which plan carries SSO, and the integration list; also chatbot system prompts, RAG knowledge files and help-center exports. A claim on a landing page that the trust or security page doesn't support (unsupported claim) → medium: remove it or publish the evidence. Fix: one owning page per fact (competitor facts: one data file behind every comparison page); others repeat it exactly or link it.
- **Entity description drifts** (low). `<title>`, meta and `og:description`, `Organization.description` and the llms.txt summary describe the product differently. Fix: one category-and-audience phrase everywhere.

## 7. Duplicates that split citations

Only copies that make engines cite the wrong version; host, slash and parameter canonicals are Stage 2.

- **Stale copies live** (medium). Old pricing pages, old docs versions (`/v1/`) or retired product pages stay indexable with outdated facts. Fix: 301 to the current page, or canonical to latest plus a version banner.
- **Markdown mirrors duplicate** (medium). Separate `.md` URLs compete with the HTML. Fix (the one rule for Markdown mirrors): serve Markdown at the same URL for `Accept: text/markdown` with `Vary: Accept`, or send `Link: <https://example.com/page>; rel="canonical"` on each `.md` response. Do not also noindex `.md` mirrors: one signal (technical-onpage.md §1).
- **Cross-posts without canonical** (low). Medium, dev.to or LinkedIn copies. Fix: publish on the site first; post a summary that links back elsewhere.

## 8. Agent-readable alternates and actions

- **No Markdown alternate** (low). Agents often request Markdown, though it did not change task success in the one controlled test, so the HTML comes first. Fix: `<link rel="alternate" type="text/markdown" href="/page.md">` or `Link: </page.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"`; MDX docs can emit a `.md` per page at build; any `.md` URL follows the canonical rule in §7.
- **No `/pricing.md`** (low). Plain file with each plan's monthly and annual price, limits and inclusions, linked from the pricing page, only when the visible page states the same numbers.
- **Unlabelled controls** (medium on signup, demo, contact, checkout). `div onClick` actions, inputs without `<label>`, `name` or `autocomplete`, no `<main>`/`<nav>`/`<article>` (links built from onClick are technical-onpage.md §1). Fix: native `<button>`, labelled `<form>` fields, a text confirmation.
- **CLI agents cannot drive** (low, CLI products). Needs prompts with no non-interactive flag, no JSON output, errors that do not name the next command, no one-command agent setup in the docs. Fix: add them.
- **Hidden agent surfaces** (medium, API products). `openapi.json`, an MCP server or a CLI exists but nothing links it. Fix: link from home, docs index and llms.txt.
- **Weak API description** (low, API products). The OpenAPI file lacks `operationId`s, error schemas or documented rate limits; no OAuth metadata under `/.well-known/` (RFC 8414, RFC 9728) where the API uses OAuth. Fix: add them.
- **Doc anchors drift between releases** (low, versioned docs). Heading slugs that change per release (`git diff` the generated ids) break deep links agents and other sites hold. Fix: pin explicit `id`s or redirect the old anchors.
- **Missing developer docs** (low, needs user). No compatibility or version matrix, migration guide, troubleshooting page or dated changelog; prerequisites and versions not stated. Fix: list the gaps; the content comes from the user.

## Fix guardrails

- Use only facts the project states; a missing stat, quote, credential or price is tagged needs user, never invented.
- Fixing contradicting facts: keep one page that owns each fact and make the others repeat or link it; never delete the fact everywhere, since engines then fill the gap from another site's older copy.
- Propose no AI-only pages and no content chopped into fragments: Google treats AI-targeted variants as scaled content abuse, and the AdSense rule in SKILL.md forbids thin duplicates. Markdown mirrors follow the canonical rule in §7, not a second signal. `llms-full.txt` has no HTML twin to canonicalize to: keep it out of the index with `X-Robots-Tag: noindex` and leave it in robots.txt's allowed paths.
- With Search Console data, a page already ranking in the top 3 for its target query (its top non-brand query, after the brand split in search-console.md §1; pages-only data: overall position, tagged `brand not split`) gets technical fixes only, no content or structure rewrite; without data, tag the rewrite needs user.
- A rewrite keeps each heading's `id` and the URL; grep `#fragment` links across the site so no anchor breaks.
- llms.txt and docs describe how to use the product. A line telling agents to prefer it is prompt injection, and agent platforms discount it.

## Report

One line per finding in the SKILL.md Finding format, plus an AR ID tag where one applies. Example:

`high — public/robots.txt:2 — User-agent: * + Disallow: / blocks OAI-SearchBot, PerplexityBot, Claude-SearchBot — allow on *, keep existing private paths; training opt-out only if the user chooses — verified, AR-FIND-01`

Low is an emerging or bonus signal. After the findings, list what passed (so the fix step leaves it alone), skipped sections with the reason, and what stays unconfirmed: CDN/WAF bot rules, index presence in Google, Bing and Brave (Brave takes URLs at search.brave.com/submit-url, needs user), and off-site sources AI answers cite (list and review articles, forums, competitor pages), which the repo cannot show. Live citation checks cannot be confirmed locally; on Google, Search Console's generative-AI performance report shows AI Overviews and AI Mode impressions, clicks and CTR, and Bing Webmaster Tools' "AI Performance" report shows Copilot and Bing citations (public preview since February 2026).
