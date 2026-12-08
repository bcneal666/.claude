// up-design rendered-page probe. Runs in the page, returns one JSON-able object. Read-only: touches no DOM.
//   agent-browser eval --stdin < <skill-dir>/assets/probe.js
// Run at 375 and 1440 wide, after the page settled. Findings are leads, not verdicts: open the element
// (selector + box) before reporting a gap. See references/rendered-checks.md for thresholds and handling.
(() => {
  const CAP = 10;
  const W = innerWidth;
  const cs = (el) => getComputedStyle(el);
  const r1 = (n) => Math.round(n * 10) / 10;

  const sel = (el) => {
    if (el.id) return `${el.tagName.toLowerCase()}#${el.id}`;
    const cls = [...el.classList].slice(0, 2).join(".");
    const parent = el.parentElement;
    const nth = parent ? [...parent.children].indexOf(el) + 1 : 1;
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}:nth-child(${nth})`;
  };
  const box = (el) => {
    const b = el.getBoundingClientRect();
    return [
      Math.round(b.left),
      Math.round(b.top + scrollY),
      Math.round(b.width),
      Math.round(b.height),
    ];
  };
  const visible = (el) => {
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) return false;
    const s = cs(el);
    return (
      s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0
    );
  };
  const text = (el) =>
    (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);
  const cap = (list) => ({ count: list.length, items: list.slice(0, CAP) });

  // Any CSS color -> [r,g,b,a] via a 1x1 canvas (handles oklch, color-mix, named colors).
  const ctx = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  ctx.canvas.width = ctx.canvas.height = 1;
  const rgbaCache = new Map();
  const rgba = (c) => {
    if (rgbaCache.has(c)) return rgbaCache.get(c);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const out = [d[0], d[1], d[2], d[3] / 255];
    rgbaCache.set(c, out);
    return out;
  };
  const lum = ([r, g, b]) => {
    const f = (v) =>
      (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const over = (top, under) => {
    const a = top[3];
    return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1);
  };
  /** Opaque background behind el, or null when an image/gradient makes it unknowable. */
  const backdrop = (el) => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const s = cs(n);
      if (s.backgroundImage !== "none") return null;
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] >= 0.99) break;
    }
    let base = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    return base;
  };

  // Visible text nodes with their element: the one source for leftovers and copy.
  const SKIP = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEMPLATE",
    "TEXTAREA",
    "CODE",
    "PRE",
    "SVG",
  ]);
  const vis = new WeakMap();
  const isVis = (el) =>
    vis.has(el) ? vis.get(el) : (vis.set(el, visible(el)), vis.get(el));
  const nodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.nodeValue.replace(/\s+/g, " ").trim();
    const el = n.parentElement;
    if (
      !t ||
      !el ||
      SKIP.has(el.tagName.toUpperCase()) ||
      el.closest("script,style,noscript,template,code,pre,svg")
    )
      continue;
    if (isVis(el)) nodes.push({ t, el });
  }
  const scanText = (re) => {
    const hits = [];
    for (const { t, el } of nodes) {
      const m = t.match(re);
      if (m)
        hits.push({
          match: m[0].slice(0, 40),
          selector: sel(el),
          box: box(el),
        });
    }
    return hits;
  };

  // ---------- consistency ----------
  const consistency = {};

  const btns = [
    ...document.querySelectorAll(
      'button, [role="button"], input[type="submit"], a[class*="btn"], a[class*="button"]',
    ),
  ].filter(visible);
  const btnSig = new Map();
  for (const b of btns) {
    const s = cs(b);
    const sig = [
      s.backgroundColor,
      s.borderTopColor + s.borderTopWidth,
      s.borderRadius,
      Math.round(b.getBoundingClientRect().height),
      s.fontSize,
    ].join(" | ");
    (btnSig.get(sig) ?? btnSig.set(sig, []).get(sig)).push(b);
  }
  const rowMismatch = [];
  const byParent = new Map();
  for (const b of btns)
    (
      byParent.get(b.parentElement) ??
      byParent.set(b.parentElement, []).get(b.parentElement)
    ).push(b);
  for (const [p, list] of byParent) {
    const rows = new Map();
    for (const b of list) {
      const t = Math.round(b.getBoundingClientRect().top / 4);
      (rows.get(t) ?? rows.set(t, []).get(t)).push(b);
    }
    for (const row of rows.values()) {
      const hs = new Set(
        row.map((b) => Math.round(b.getBoundingClientRect().height)),
      );
      if (row.length > 1 && hs.size > 1)
        rowMismatch.push({
          parent: sel(p),
          heights: [...hs],
          box: box(row[0]),
        });
    }
  }
  consistency.buttons = {
    total: btns.length,
    looks: btnSig.size,
    flag: btnSig.size > 3,
    groups: [...btnSig.entries()].slice(0, CAP).map(([sig, l]) => ({
      sig,
      count: l.length,
      example: sel(l[0]),
      box: box(l[0]),
    })),
    row_height_mismatch: cap(rowMismatch),
  };

  const inText = [...document.querySelectorAll("p a, li a, dd a")].filter(
    visible,
  );
  const linkSig = new Map();
  for (const a of inText) {
    const s = cs(a);
    const sig = [s.color, s.textDecorationLine, s.fontWeight].join(" | ");
    (linkSig.get(sig) ?? linkSig.set(sig, []).get(sig)).push(a);
  }
  consistency.text_links = {
    total: inText.length,
    looks: linkSig.size,
    flag: linkSig.size >= 3,
    groups: [...linkSig.entries()]
      .slice(0, CAP)
      .map(([sig, l]) => ({ sig, count: l.length, example: sel(l[0]) })),
  };

  const sizes = {};
  for (const lv of [1, 2, 3, 4]) {
    const h = [...document.querySelectorAll(`h${lv}`)].find(visible);
    if (h) sizes[lv] = r1(parseFloat(cs(h).fontSize));
  }
  const heading = [];
  const levels = Object.keys(sizes).map(Number);
  for (let i = 0; i + 1 < levels.length; i++) {
    const [a, b] = [levels[i], levels[i + 1]];
    const q = sizes[a] / sizes[b];
    if (q < 1.25)
      heading.push({
        levels: `h${a}/h${b}`,
        sizes: [sizes[a], sizes[b]],
        ratio: r1(q * 100) / 100,
      });
  }
  consistency.heading_scale = { sizes, flags: heading };

  const stagger = [];
  for (const p of document.querySelectorAll("main *, body > *")) {
    const kids = [...p.children].filter(
      (c) => visible(c) && cs(c).display !== "inline",
    );
    if (kids.length < 3 || kids.length > 60) continue;
    const bs = kids.map((c) => c.getBoundingClientRect());
    const stacked = bs.every(
      (b, i) => i === 0 || b.top >= bs[i - 1].bottom - 1,
    );
    if (!stacked) continue;
    const lefts = [...new Set(bs.map((b) => Math.round(b.left)))];
    const spread = Math.max(...lefts) - Math.min(...lefts);
    if (lefts.length > 1 && spread >= 1 && spread <= 8)
      stagger.push({ parent: sel(p), lefts, box: box(kids[0]) });
  }
  consistency.misaligned_lists = cap(stagger);

  const boxed = (el) => {
    const s = cs(el);
    const border = ["Top", "Right", "Bottom", "Left"].some(
      (d) =>
        parseFloat(s[`border${d}Width`]) > 0 && s[`border${d}Style`] !== "none",
    );
    const bg =
      rgba(s.backgroundColor)[3] > 0.05 || s.backgroundImage !== "none";
    return border || s.boxShadow !== "none" || bg;
  };
  const depth = new WeakMap();
  const nested = [];
  for (const el of document.querySelectorAll(
    "div, section, article, li, aside, form, label",
  )) {
    if (!visible(el)) continue;
    const own = boxed(el);
    const up = el.parentElement ? (depth.get(el.parentElement) ?? 0) : 0;
    const d = up + (own ? 1 : 0);
    depth.set(el, d);
    if (own && d === 3) nested.push({ selector: sel(el), box: box(el) });
  }
  consistency.nested_boxes = cap(nested);

  const caption = [];
  for (const f of document.querySelectorAll("figure")) {
    const img = f.querySelector("img, picture, svg, video");
    const cap_ = f.querySelector("figcaption");
    if (!img || !cap_ || !visible(cap_)) continue;
    const gap =
      cap_.getBoundingClientRect().top - img.getBoundingClientRect().bottom;
    if (gap >= 0 && gap < 4)
      caption.push({ selector: sel(f), gap: r1(gap), box: box(cap_) });
  }
  consistency.caption_touching_image = cap(caption);

  const lowContrast = [];
  let checked = 0;
  const seen = new Set();
  for (const { t, el } of nodes) {
    if (seen.has(el) || checked >= 800) continue;
    seen.add(el);
    checked++;
    const s = cs(el);
    const fg = rgba(s.color);
    const bg = backdrop(el);
    if (!bg) continue;
    const eff = over(fg, bg);
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    const need = large ? 3 : 4.5;
    const q = ratio(eff, bg);
    if (q < need)
      lowContrast.push({
        selector: sel(el),
        text: t.slice(0, 30),
        ratio: r1(q * 10) / 10,
        need,
        size,
        box: box(el),
      });
  }
  consistency.low_contrast = cap(lowContrast.sort((a, b) => a.ratio - b.ratio));

  const small = [];
  if (W < 768) {
    for (const el of document.querySelectorAll(
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"]',
    )) {
      if (!visible(el)) continue;
      const s = cs(el);
      if (s.display === "inline" && el.closest("p, li, dd, span")) continue; // inline text link: exempt
      const b = el.getBoundingClientRect();
      if (b.width < 44 || b.height < 44)
        small.push({
          selector: sel(el),
          text: text(el),
          size: [Math.round(b.width), Math.round(b.height)],
          box: box(el),
        });
    }
  }
  consistency.small_tap_targets =
    W < 768 ? cap(small) : "skipped (viewport >= 768)";

  // Text under 12px, or thin (<=300) under 18px.
  const smallText = [];
  const seenSmall = new Set();
  for (const { t, el } of nodes) {
    if (seenSmall.has(el)) continue;
    seenSmall.add(el);
    const s = cs(el);
    const size = parseFloat(s.fontSize);
    const weight = Number(s.fontWeight);
    const tiny = size < 12;
    const thin = weight <= 300 && size < 18;
    if (tiny || thin)
      smallText.push({
        selector: sel(el),
        text: t.slice(0, 30),
        size: r1(size),
        weight,
        why: tiny ? "under 12px" : "weight <=300 under 18px",
        box: box(el),
      });
  }
  consistency.small_text = cap(smallText.sort((a, b) => a.size - b.size));

  // Non-text contrast (3:1 for the edge that identifies a field). Buttons carry a label, so only a
  // borderless fill that nearly vanishes into its surroundings (<1.3:1) is a WARN.
  const uiContrast = [];
  const FIELD =
    'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="image"]):not([type="file"]):not([type="range"]):not([type="color"]), select, textarea';
  const edgeOf = (el, surround) => {
    const s = cs(el);
    const bw = Math.min(
      ...["Top", "Right", "Bottom", "Left"].map((d) =>
        s[`border${d}Style`] === "none" ? 0 : parseFloat(s[`border${d}Width`]),
      ),
    );
    const bc = rgba(s.borderTopColor);
    const fill = rgba(s.backgroundColor);
    const border =
      bw > 0 && bc[3] > 0 ? ratio(over(bc, surround), surround) : 0;
    const fillQ =
      fill[3] > 0.05 && s.backgroundImage === "none"
        ? ratio(over(fill, surround), surround)
        : 0;
    return { border, fill: fillQ, hasBorder: bw > 0 };
  };
  for (const el of document.querySelectorAll(
    `${FIELD}, button, [role="button"]`,
  )) {
    if (!visible(el) || !el.parentElement) continue;
    const surround = backdrop(el.parentElement);
    if (!surround) continue;
    const e = edgeOf(el, surround);
    const isField = el.matches(FIELD);
    if (isField && Math.max(e.border, e.fill) < 3)
      uiContrast.push({
        selector: sel(el),
        level: "FAIL",
        edge: r1(Math.max(e.border, e.fill) * 10) / 10,
        need: 3,
        box: box(el),
      });
    else if (!isField && !e.hasBorder && e.fill > 0 && e.fill < 1.3)
      uiContrast.push({
        selector: sel(el),
        level: "WARN",
        edge: r1(e.fill * 10) / 10,
        need: 1.3,
        box: box(el),
      });
  }
  consistency.low_contrast_ui = cap(uiContrast);

  // ---------- leftovers ----------
  const leftovers = {
    lorem: cap(scanText(/lorem ipsum|dolor sit amet|consectetur adipiscing/i)),
    placeholder_brackets: cap(
      scanText(
        /\[(?:company|brand|product|your|insert|name|title|客戶|公司|品牌|名稱|此處)[^\]]{0,30}\]/i,
      ),
    ),
    template_tokens: cap(scanText(/\{\{[^}]+\}\}|\$\{[^}]+\}/)),
    todo_markers: cap(
      scanText(
        /\b(?:TODO|TBD|FIXME)\b|待補|待填|待確認|尚未提供|placeholder text/,
      ),
    ),
    markdown_residue: cap(scanText(/(?:^|\s)#{1,6}\s\S|\*\*[^*\n]+\*\*/)),
    chat_residue: cap(
      scanText(
        /^(?:當然|好的)[！!，,]|希望(?:這|對你|對您)有幫助|作為(?:一個)?\s?AI|\bAs an AI\b|I hope this helps|Certainly!/i,
      ),
    ),
    broken_images: cap(
      [...document.images]
        .filter(
          (i) =>
            i.complete && i.naturalWidth === 0 && i.currentSrc && visible(i),
        )
        .map((i) => ({
          selector: sel(i),
          src: i.currentSrc.slice(-60),
          box: box(i),
        })),
    ),
  };

  // ---------- links ----------
  const ids = new Set([...document.querySelectorAll("[id]")].map((e) => e.id));
  const names = new Set(
    [...document.querySelectorAll("a[name]")].map((e) =>
      e.getAttribute("name"),
    ),
  );
  const deadHash = [];
  const missingAnchor = [];
  const jsVoid = [];
  for (const a of document.querySelectorAll("a[href]")) {
    const h = a.getAttribute("href").trim();
    const item = {
      selector: sel(a),
      text: text(a),
      role: a.getAttribute("role"),
    };
    if (h === "#" || h === "") deadHash.push(item);
    else if (/^javascript:/i.test(h)) jsVoid.push(item);
    else if (h.startsWith("#")) {
      const id = decodeURIComponent(h.slice(1));
      if (id && id !== "top" && !ids.has(id) && !names.has(id))
        missingAnchor.push({ ...item, href: h });
    }
  }
  // Link text that says nothing out of context (WCAG 2.4.4). Button-styled links are the copy check's.
  const vague = [...document.querySelectorAll("a[href]")]
    .filter(visible)
    .filter((a) => !a.matches('[class*="btn"], [class*="button"]'))
    .filter((a) =>
      /^(?:點這裡|點擊這裡|點此|這裡|此處|更多|click here|here|more|read more|learn more)$/i.test(
        text(a).replace(/[\s→»›>….]+$/, ""),
      ),
    )
    .map((a) => ({ selector: sel(a), text: text(a), box: box(a) }));
  const links = {
    dead_hash: cap(deadHash),
    missing_anchor: cap(missingAnchor),
    javascript_void: cap(jsVoid),
    vague_text: cap(vague),
  };

  // ---------- resources ----------
  const entries = performance.getEntriesByType("resource");
  const KB = 1024;
  const kind = (e) => {
    const u = e.name.split("?")[0].toLowerCase();
    if (/\.(woff2?|ttf|otf)$/.test(u)) return "font";
    if (e.initiatorType === "css" && /\.(woff2?|ttf|otf)/.test(u))
      return "font";
    if (e.initiatorType === "script" || /\.m?js$/.test(u)) return "js";
    if (e.initiatorType === "link" && /\.css$/.test(u)) return "css";
    if (/\.css$/.test(u) || e.initiatorType === "css")
      return /\.(png|jpe?g|gif|webp|avif|svg)$/.test(u) ? "img" : "css";
    if (
      e.initiatorType === "img" ||
      /\.(png|jpe?g|gif|webp|avif|svg|ico)$/.test(u)
    )
      return "img";
    return "other";
  };
  const bytes = { js: 0, css: 0, img: 0, font: 0, other: 0 };
  let unknownSize = 0;
  let largestImg = 0;
  const counts = { js: 0, css: 0, img: 0, font: 0, other: 0 };
  for (const e of entries) {
    const k = kind(e);
    counts[k]++;
    const sz = e.transferSize || e.encodedBodySize || 0;
    if (!sz) unknownSize++;
    bytes[k] += sz;
    if (k === "img" && sz > largestImg) largestImg = sz;
  }
  const kib = (n) => Math.round(n / KB);
  const fontFamilies = new Set();
  for (const f of document.fonts)
    if (f.status === "loaded") fontFamilies.add(f.family.replace(/["']/g, ""));

  // Fonts declared but not delivered: a family used first by visible text whose faces never loaded.
  const faceStatus = new Map();
  for (const f of document.fonts) {
    const fam = f.family.replace(/["']/g, "");
    (faceStatus.get(fam) ?? faceStatus.set(fam, new Set()).get(fam)).add(
      f.status,
    );
  }
  const firstFamilies = new Set();
  for (const { el } of nodes)
    firstFamilies.add(
      cs(el).fontFamily.split(",")[0].trim().replace(/["']/g, ""),
    );
  const fontsFailed = [...faceStatus.entries()]
    .filter(
      ([fam, st]) =>
        firstFamilies.has(fam) &&
        !st.has("loaded") &&
        (st.has("error") || st.has("unloaded")),
    )
    .map(([fam, st]) => ({ family: fam, status: [...st] }));

  const imgs = [...document.images].filter(visible);
  const oversized = [];
  const upscaled = [];
  const noSize = [];
  const lazyBelowMissing = [];
  const lazyAboveWrong = [];
  let hero = null;
  for (const i of imgs) {
    const b = i.getBoundingClientRect();
    const top = b.top + scrollY;
    if (i.naturalWidth && b.width && i.naturalWidth > b.width * 2.2) {
      oversized.push({
        selector: sel(i),
        natural: i.naturalWidth,
        shown: Math.round(b.width),
        src: i.currentSrc.slice(-60),
      });
    }
    // Shown larger than the file can fill (device pixels): blurry. SVG scales, so it is exempt.
    if (
      i.naturalWidth &&
      b.width &&
      !/\.svg(?:$|\?)|^data:image\/svg/i.test(i.currentSrc) &&
      (b.width * devicePixelRatio) / i.naturalWidth > 1 / 0.75
    )
      upscaled.push({
        selector: sel(i),
        natural: i.naturalWidth,
        shown: Math.round(b.width),
        dpr: devicePixelRatio,
        src: i.currentSrc.slice(-60),
      });
    // Largest image that starts in the first viewport: the likely LCP element.
    if (top < innerHeight && b.width * b.height >= 40000)
      if (!hero || b.width * b.height > hero.area)
        hero = { img: i, area: b.width * b.height };
    if (
      !(i.hasAttribute("width") && i.hasAttribute("height")) &&
      cs(i).aspectRatio === "auto"
    )
      noSize.push({ selector: sel(i), box: box(i) });
    const lazy = i.getAttribute("loading") === "lazy";
    if (top > innerHeight * 1.2 && !lazy)
      lazyBelowMissing.push({ selector: sel(i), box: box(i) });
    if (top + b.height < innerHeight && lazy)
      lazyAboveWrong.push({ selector: sel(i), box: box(i) });
  }
  const dev = [...document.scripts].some((s) =>
    /@vite\/client|@react-refresh|__webpack_hmr|webpack-dev-server|\/_next\/static\/chunks\/(?:webpack|react-refresh)/.test(
      s.src || s.textContent.slice(0, 400),
    ),
  );

  const level = (v, warn, fail) =>
    v > fail ? "FAIL" : v > warn ? "WARN" : "PASS";
  const verdicts = {
    requests: level(entries.length, 60, 110),
    font_families: level(fontFamilies.size, 2, 3),
    font_files: level(counts.font, 4, 6),
    oversized_images: level(oversized.length, 0, 3),
    images_without_size: level(noSize.length, 0, 3),
    upscaled_images: level(upscaled.length, 0, 3),
  };
  // Bytes are judged only off a production build: dev servers ship uncompressed, untree-shaken bundles.
  verdicts.bytes = dev
    ? "未驗證（dev build）"
    : {
        js: level(kib(bytes.js), 450, 900),
        css: level(kib(bytes.css), 120, 250),
        images_total: level(kib(bytes.img), 1200, 2400),
        largest_image: level(kib(largestImg), 350, 700),
        font_bytes: level(kib(bytes.font), 160, 320),
        total: level(
          kib(Object.values(bytes).reduce((a, b) => a + b, 0)),
          1500,
          3000,
        ),
      };
  const resources = {
    dev_build_hint: dev,
    requests: entries.length,
    requests_by_kind: counts,
    kib_by_kind: Object.fromEntries(
      Object.entries(bytes).map(([k, v]) => [k, kib(v)]),
    ),
    size_unknown_requests: unknownSize, // cross-origin without Timing-Allow-Origin: bytes undercount
    font_families: [...fontFamilies],
    largest_image_kib: kib(largestImg),
    oversized_images: cap(oversized),
    upscaled_images: cap(upscaled),
    hero_no_fetchpriority: cap(
      hero &&
        hero.img.getAttribute("fetchpriority") !== "high" &&
        !hero.img.closest("picture")?.querySelector("[fetchpriority=high]")
        ? [{ selector: sel(hero.img), box: box(hero.img) }]
        : [],
    ),
    fonts_failed: cap(fontsFailed),
    images_without_size: cap(noSize),
    below_fold_not_lazy: cap(lazyBelowMissing),
    above_fold_lazy: cap(lazyAboveWrong),
    verdicts,
  };

  // ---------- copy (Traditional Chinese tells; leads for the agent to judge, not verdicts) ----------
  const COPY = [
    [
      "empty-word",
      "ban",
      /一站式|全方位|賦能|無縫|極致|革命性|顛覆性|領先業界|輕鬆搞定|高效便捷/,
    ],
    ["empty-word-cap", "cap", /打造|助力|智慧化|解鎖|重塑|深耕/],
    [
      "stock-era",
      "ban",
      /在這個[^，。]{0,8}(?:快速|飛速|瞬息萬變|數位)[^，。]{0,6}時代/,
    ],
    [
      "not-only-but",
      "cap",
      /不只是[^，。]{1,20}[，,]?\s?更是|不僅[^，。]{1,20}[，,]?\s?更/,
    ],
    ["made-simple", "ban", /讓[^，。]{1,12}變得(?:更)?(?:簡單|輕鬆)/],
    [
      "few-steps",
      "ban",
      /只需(?:簡單)?(?:幾|三|兩|[23])步|輕鬆[^，。]{0,4}幾步/,
    ],
    ["new-chapter", "ban", /開啟[^，。]{0,12}新篇章|邁向[^，。]{0,8}新時代/],
    ["say-goodbye", "cap", /告別[^，。]{1,12}/],
    ["whether-or", "ban", /無論(?:你|您)是[^，。]{1,15}還是/],
    ["self-answer", "cap", /[？?]\s?(?:答案|結果)(?:是|很簡單)/],
    ["triple-parallel", "cap", /[一-鿿]{4}[、，][一-鿿]{4}[、，][一-鿿]{4}/],
    ["em-dash-run", "cap", /——/],
    ["exclamation", "cap", /！/],
    // English and language-neutral tells
    [
      "en-empty-word",
      "ban",
      /\b(?:elevate|seamless(?:ly)?|unleash|next-gen(?:eration)?|revolutioni[sz]e|game-?chang(?:er|ing)|cutting-edge|supercharge)\b/i,
    ],
    ["en-scroll-hint", "ban", /\bscroll to (?:explore|discover)\b/i],
    ["en-label-year", "cap", /^[A-Z][A-Z &]{2,}\s\/\/\s(?:19|20)\d\d$/],
    ["en-no-x-no-y", "cap", /\bno [a-z]+, no [a-z]+/i],
    [
      "placeholder-name",
      "ban",
      /\b(?:John Doe|Jane Doe|Acme(?: Corp| Inc)?|Priya|Okafor|Northwind|Kestrel|Lorem Studio)\b/,
    ],
    ["round-claim", "cap", /\b(?:99\.9+%|100%|10,?000\+|1,?000,?000\+)/],
  ];
  const copy = [];
  for (const [id, lvl, re] of COPY) {
    const hits = scanText(re);
    const total = nodes.reduce(
      (n, { t }) =>
        n + (t.match(new RegExp(re.source, re.flags + "g")) || []).length,
      0,
    );
    if (!total) continue;
    if (id === "exclamation" && total <= 2) continue;
    if (id === "em-dash-run" && total < 4) continue;
    copy.push({ id, level: lvl, count: total, examples: hits.slice(0, 3) });
  }
  const year = new Date().getFullYear();
  const oldYears = scanText(
    /(?:©|&copy;|copyright)\s*(?:19|20)\d\d(?!\d|\s*[-–]\s*(?:19|20)\d\d)/i,
  ).filter((h) => Number(h.match.match(/(?:19|20)\d\d/)[0]) < year);
  if (oldYears.length)
    copy.push({
      id: "stale-copyright-year",
      level: "cap",
      count: oldYears.length,
      examples: oldYears.slice(0, 3),
    });
  const weakButtons = [
    ...document.querySelectorAll(
      'button, a[class*="btn"], a[class*="button"], [role="button"]',
    ),
  ]
    .filter(visible)
    .filter((b) =>
      /^(?:了解更多|立即體驗|點擊查看|查看更多|Learn more|Read more|Get started)$/i.test(
        text(b),
      ),
    )
    .map((b) => ({ selector: sel(b), text: text(b), box: box(b) }));
  if (weakButtons.length)
    copy.push({
      id: "weak-button-label",
      level: "ban",
      count: weakButtons.length,
      examples: weakButtons.slice(0, 3),
    });
  const emojiHeadings = [...document.querySelectorAll("h1,h2,h3")]
    .filter(visible)
    .filter((h) => /^\s*\p{Extended_Pictographic}/u.test(h.textContent))
    .map((h) => ({ selector: sel(h), text: text(h) }));
  if (emojiHeadings.length)
    copy.push({
      id: "emoji-heading",
      level: "cap",
      count: emojiHeadings.length,
      examples: emojiHeadings.slice(0, 3),
    });

  return {
    url: location.href,
    viewport: { w: W, h: innerHeight, dpr: devicePixelRatio },
    consistency,
    leftovers,
    links,
    resources,
    copy,
  };
})();
