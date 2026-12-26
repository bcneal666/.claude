// up-design rendered-page probe. Runs in the page, returns one JSON-able object. Read-only: changes no DOM (scrolls for the overlap check, then restores).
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

  /** Product of opacity from el up to (excluding) the layer that supplies its opaque background: fades the text only. */
  const fade = (el) => {
    let o = 1;
    for (let n = el; n; n = n.parentElement) {
      const s = cs(n);
      if (rgba(s.backgroundColor)[3] >= 0.99 || s.backgroundImage !== "none")
        break;
      o *= Number(s.opacity);
    }
    return o;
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
  // Landing-page leads (skip at atmosphere density >= 7, rendered-checks.md): more than 2 first-viewport actions.
  const heroActs = btns.filter(
    (b) =>
      b.getBoundingClientRect().top < innerHeight && !b.closest("header, nav"),
  );
  // The same action twice on screen: a header button that repeats a first-viewport button.
  const twins = [];
  const heads = [
    ...document.querySelectorAll(
      'header a, header button, nav a, nav button, [role="banner"] a',
    ),
  ].filter(visible);
  for (const h of heroActs) {
    const t = text(h).toLowerCase();
    const href = h.getAttribute("href");
    const twin = heads.find(
      (o) =>
        o !== h &&
        ((t.length > 1 && text(o).toLowerCase() === t) ||
          (href && href !== "#" && o.getAttribute("href") === href)),
    );
    if (twin) twins.push({ hero: sel(h), header: sel(twin), text: text(h) });
  }
  consistency.hero_actions = {
    count: heroActs.length,
    flag: heroActs.length > 2,
    items: heroActs
      .slice(0, CAP)
      .map((b) => ({ selector: sel(b), text: text(b) })),
    twins: twins.slice(0, CAP),
  };
  // Full-width flat background colors across the page (base, surface, inverse is the usual 3).
  const surfaces = new Map();
  for (const el of document.querySelectorAll(
    "body > *, main > *, main section, section",
  )) {
    if (!visible(el)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < W * 0.9 || b.height < 200) continue;
    const c = rgba(cs(el).backgroundColor);
    if (c[3] < 0.99) continue;
    const k = c.slice(0, 3).join(",");
    (surfaces.get(k) ?? surfaces.set(k, []).get(k)).push(el);
  }
  consistency.surface_colors = {
    count: surfaces.size,
    flag: surfaces.size > 3,
    groups: [...surfaces.entries()]
      .slice(0, CAP)
      .map(([rgb, l]) => ({ rgb, sections: l.length, example: sel(l[0]) })),
  };

  // Small icons in one section spread over three or more hues (a rainbow of icon tiles).
  const hueOf = (c) => {
    const [r, g, b, a] = rgba(c).map((v, i) => (i < 3 ? v / 255 : v));
    if (a < 0.3) return null;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const l = (mx + mn) / 2;
    const d = mx - mn;
    if (d === 0) return null;
    const sat = d / (1 - Math.abs(2 * l - 1));
    if (sat < 0.15) return null;
    let h =
      mx === r
        ? ((g - b) / d) % 6
        : mx === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    return h;
  };
  const iconHues = [];
  for (const sec of document.querySelectorAll("main > section, section")) {
    if (!visible(sec) || sec.parentElement?.closest("section")) continue;
    const hues = [];
    const marks = [];
    for (const ic of sec.querySelectorAll("svg, img[src$='.svg']")) {
      if (!visible(ic) || ic.closest("a[href]")?.matches("footer a, header a"))
        continue;
      const b = ic.getBoundingClientRect();
      if (b.width < 10 || b.width > 48 || b.height < 10 || b.height > 48)
        continue;
      const link = ic.closest("a[href]");
      const label = (
        ic.getAttribute("alt") ||
        ic.getAttribute("aria-label") ||
        ""
      )
        .toLowerCase()
        .trim();
      if (link && label && text(link).toLowerCase().includes(label)) continue;
      const tile = ic.parentElement;
      const s = cs(ic);
      const shape = ic.querySelector("path, rect, circle, polygon");
      const sources = [s.fill, s.stroke, s.color];
      if (shape) sources.push(cs(shape).fill, cs(shape).stroke);
      if (tile && tile.getBoundingClientRect().width <= 80)
        sources.push(cs(tile).backgroundColor);
      const found = sources.map((c) => hueOf(c)).filter((h) => h !== null);
      if (found.length) {
        hues.push(found[0]);
        marks.push(sel(ic));
      }
    }
    const groups = [];
    for (const h of hues.sort((x, y) => x - y))
      if (!groups.length || h - groups[groups.length - 1] >= 30) groups.push(h);
    if (groups.length > 1 && 360 - groups[groups.length - 1] + groups[0] < 30)
      groups.pop();
    if (groups.length >= 3)
      iconHues.push({
        section: sel(sec),
        hue_groups: groups.length,
        icons: marks.slice(0, 4),
      });
  }
  consistency.icon_hues = cap(iconHues);

  // Rendered line count of headings: h1 over 3 lines (phone) or 2 (desktop), h2 over 2 at desktop widths.
  const lineCount = (el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return new Set([...r.getClientRects()].map((q) => Math.round(q.top / 4)))
      .size;
  };
  const longHeads = [];
  for (const h of document.querySelectorAll("h1, h2")) {
    if (!visible(h)) continue;
    const n = lineCount(h);
    const limit = h.tagName === "H1" ? (W < 768 ? 3 : 2) : W >= 1024 ? 2 : 99;
    if (n > limit)
      longHeads.push({
        selector: sel(h),
        lines: n,
        text: text(h),
        box: box(h),
      });
  }
  consistency.heading_lines = cap(longHeads);

  // A bottom-docked fixed element taller than the page's bottom padding: it covers the last running text.
  const covers = [];
  if (document.documentElement.scrollHeight > innerHeight + 40) {
    const padB = Math.max(
      parseFloat(cs(document.body).paddingBottom) || 0,
      parseFloat(
        cs(document.querySelector("main") || document.body).paddingBottom,
      ) || 0,
      parseFloat(cs(document.documentElement).scrollPaddingBottom) || 0,
    );
    for (const el of document.querySelectorAll("body *")) {
      if (cs(el).position !== "fixed" || !visible(el)) continue;
      const b = el.getBoundingClientRect();
      if (b.height < 32 || b.width < 120 || innerHeight - b.bottom > 24)
        continue;
      if (el.closest("[role='dialog'], [aria-modal='true'], dialog")) continue;
      if (padB < b.height)
        covers.push({
          selector: sel(el),
          height: Math.round(b.height),
          bottom_padding: Math.round(padB),
          box: box(el),
        });
    }
  }
  consistency.fixed_covers = cap(covers);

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

  // Section headings mixing centered and left-aligned: the minority one or two are the leads.
  const h2s = [...document.querySelectorAll("h2")].filter(visible);
  const centered = h2s.filter((h) => cs(h).textAlign === "center");
  const started = h2s.filter((h) => cs(h).textAlign !== "center");
  const minority = centered.length <= started.length ? centered : started;
  consistency.heading_alignment = cap(
    h2s.length >= 3 && centered.length && started.length && minority.length <= 2
      ? minority.map((h) => ({
          selector: sel(h),
          align: cs(h).textAlign === "center" ? "center" : "start",
          text: text(h),
          box: box(h),
        }))
      : [],
  );

  // A figure set larger than the section heading (landing-page lead; skip at density >= 7).
  const statBig = [];
  if (sizes[2])
    for (const { t, el } of nodes) {
      if (el.closest("h1,h2,h3")) continue;
      if (!/^[~<>≈+−-]?\s?[$€£]?\d[\d,.]*\s?(?:%|\+|k|m|x|×)?$/i.test(t))
        continue;
      const fs = parseFloat(cs(el).fontSize);
      if (fs >= sizes[2] * 1.08)
        statBig.push({
          selector: sel(el),
          text: t,
          size: r1(fs),
          h2: sizes[2],
          box: box(el),
        });
    }
  consistency.stat_over_heading = cap(statBig);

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

  // Side-by-side siblings of equal height whose tops differ by 1-8px (cards in a row that do not line up).
  const topSkew = [];
  for (const p of document.querySelectorAll("main *, body > *")) {
    const kids = [...p.children].filter(
      (c) => visible(c) && cs(c).display !== "inline",
    );
    if (kids.length < 2 || kids.length > 12) continue;
    const bs = kids.map((c) => c.getBoundingClientRect());
    if (!bs.every((b, i) => i === 0 || b.left >= bs[i - 1].right - 1)) continue;
    const hs = bs.map((b) => b.height);
    if (Math.max(...hs) - Math.min(...hs) > 2) continue;
    const tops = bs.map((b) => Math.round(b.top));
    const spread = Math.max(...tops) - Math.min(...tops);
    if (spread >= 1 && spread <= 8)
      topSkew.push({ parent: sel(p), tops, box: box(kids[0]) });
  }
  consistency.misaligned_rows = cap(topSkew);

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
    const c0 = rgba(s.color);
    const fg = [c0[0], c0[1], c0[2], c0[3] * fade(el)];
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
  const TAP_MIN = W < 768 ? 44 : 24; // touch: 44; mouse and trackpad: 24 (WCAG 2.5.8; its spacing exception is read by hand)
  {
    for (const el of document.querySelectorAll(
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"]',
    )) {
      if (!visible(el)) continue;
      const s = cs(el);
      if (s.display === "inline" && el.closest("p, li, dd, span")) continue; // inline text link: exempt
      const b = el.getBoundingClientRect();
      if (b.width < TAP_MIN || b.height < TAP_MIN)
        small.push({
          selector: sel(el),
          text: text(el),
          size: [Math.round(b.width), Math.round(b.height)],
          box: box(el),
        });
    }
  }
  consistency.small_tap_targets = { min: TAP_MIN, ...cap(small) };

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

  // Placeholder text: the text walk above never reaches it.
  const phLow = [];
  for (const el of document.querySelectorAll(
    "input[placeholder], textarea[placeholder]",
  )) {
    if (!visible(el) || !el.getAttribute("placeholder").trim()) continue;
    const bg = backdrop(el);
    if (!bg) continue;
    const ph = getComputedStyle(el, "::placeholder");
    const c0 = rgba(ph.color);
    const fgc = [c0[0], c0[1], c0[2], c0[3] * (Number(ph.opacity) || 1)];
    const q = ratio(over(fgc, bg), bg);
    if (q < 4.5)
      phLow.push({
        selector: sel(el),
        text: el.getAttribute("placeholder").slice(0, 30),
        ratio: r1(q * 10) / 10,
        need: 4.5,
        box: box(el),
      });
  }
  consistency.placeholder_contrast = cap(
    phLow.sort((a, b) => a.ratio - b.ratio),
  );

  // Text cut off by its own or an ancestor's overflow:hidden|clip. Ellipsis and line-clamp are intended: lead only.
  const clipped = [];
  const seenClip = new Set();
  for (const { el } of nodes) {
    if (seenClip.has(el) || clipped.length >= 40) continue;
    seenClip.add(el);
    const eb = el.getBoundingClientRect();
    if (eb.width <= 2 || eb.height <= 2) continue; // sr-only
    const es = cs(el);
    const lead =
      es.textOverflow === "ellipsis" ||
      (es.webkitLineClamp && es.webkitLineClamp !== "none");
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const s = cs(n);
      const clips = (v) => v === "hidden" || v === "clip";
      if (!clips(s.overflowX) && !clips(s.overflowY)) continue;
      const nb = n.getBoundingClientRect();
      const cut =
        n === el
          ? (clips(s.overflowX) && el.scrollWidth > el.clientWidth + 1) ||
            (clips(s.overflowY) && el.scrollHeight > el.clientHeight + 2)
          : (clips(s.overflowX) &&
              (eb.right > nb.right + 1 || eb.left < nb.left - 1)) ||
            (clips(s.overflowY) &&
              (eb.bottom > nb.bottom + 2 || eb.top < nb.top - 2));
      if (cut) {
        clipped.push({
          selector: sel(el),
          clipper: n === el ? "self" : sel(n),
          lead: !!lead,
          text: text(el),
          box: box(el),
        });
        break;
      }
    }
  }
  consistency.clipped_text = cap(clipped);

  // Fixed / sticky bars against scroll-padding: focus and #anchors scroll under the bar when the padding is smaller.
  const bars = [];
  const hasTarget = [...document.querySelectorAll('a[href^="#"]')]
    .map((a) => a.getAttribute("href").slice(1))
    .filter(Boolean)
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const rootS = cs(document.documentElement);
  for (const el of document.querySelectorAll("body *")) {
    const s = cs(el);
    if (s.position !== "fixed" && s.position !== "sticky") continue;
    if (!visible(el)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < W * 0.5 || b.height < 20 || b.height > 220) continue;
    const top = b.top <= 1;
    const bottom = b.bottom >= innerHeight - 1;
    if (!top && !bottom) continue;
    const pad =
      parseFloat(top ? rootS.scrollPaddingTop : rootS.scrollPaddingBottom) || 0;
    const margins = hasTarget.map(
      (t) =>
        parseFloat(cs(t)[top ? "scrollMarginTop" : "scrollMarginBottom"]) || 0,
    );
    const margined = margins.length > 0 && margins.every((m) => m >= b.height);
    if (pad < b.height && !margined)
      bars.push({
        selector: sel(el),
        edge: top ? "top" : "bottom",
        height: Math.round(b.height),
        scroll_padding: pad,
        box: box(el),
      });
  }
  consistency.scroll_padding = cap(bars);

  // Vertical rhythm: padding + margin between consecutive top-level sections.
  const secs = [...document.querySelectorAll("main > section")].filter(visible);
  const gaps = [];
  for (let i = 1; i < secs.length; i++) {
    const a = cs(secs[i - 1]);
    const b = cs(secs[i]);
    gaps.push(
      Math.round(
        (parseFloat(a.paddingBottom) || 0) +
          (parseFloat(a.marginBottom) || 0) +
          (parseFloat(b.marginTop) || 0) +
          (parseFloat(b.paddingTop) || 0),
      ),
    );
  }
  const gMax = Math.max(0, ...gaps);
  const gMin = Math.min(...gaps);
  consistency.section_gaps = {
    gaps,
    flag: gaps.length >= 2 && gMax - gMin > 8 && (gMax - gMin) / gMax > 0.25,
  };

  // Content extent of top-level blocks: leaf elements (text, media, controls) bound each block's content.
  const leafSel =
    "img, picture, video, canvas, svg, button, input, textarea, select, a, h1, h2, h3, h4, h5, h6, p, li, span, figcaption";
  const contentBounds = (root) => {
    let l = Infinity,
      r = -Infinity,
      t = Infinity,
      bt = -Infinity,
      n = 0;
    for (const el of root.querySelectorAll(leafSel)) {
      if (n > 400) break;
      if (!visible(el)) continue;
      const hasText = [...el.childNodes].some(
        (c) => c.nodeType === 3 && c.textContent.trim(),
      );
      if (
        !hasText &&
        !/^(IMG|PICTURE|VIDEO|CANVAS|SVG|INPUT|TEXTAREA|SELECT)$/i.test(
          el.tagName,
        )
      )
        continue;
      const b = el.getBoundingClientRect();
      l = Math.min(l, b.left);
      r = Math.max(r, b.right);
      t = Math.min(t, b.top);
      bt = Math.max(bt, b.bottom);
      n++;
    }
    return n ? { left: l, right: r, top: t, bottom: bt } : null;
  };
  // Sparse section: a tall block whose content spans under half its height (lead; merging or filling is structural).
  const sparse = [];
  for (const s of secs) {
    const sb = s.getBoundingClientRect();
    if (sb.height < innerHeight * 0.6) continue;
    const c = contentBounds(s);
    if (!c) continue;
    const used = (c.bottom - c.top) / sb.height;
    if (used < 0.5)
      sparse.push({
        selector: sel(s),
        height: Math.round(sb.height),
        content_share: r1(used),
        box: box(s),
      });
  }
  consistency.sparse_sections = cap(sparse);

  // Content edges: header, sections and footer start on the same left line (jitter of 1-8px is misaligned_lists).
  const blocks = [
    ...document.querySelectorAll(
      "body > header, main > header, main > section, body > footer, main > footer",
    ),
  ].filter(visible);
  const edges = [];
  for (const b of blocks) {
    const c = contentBounds(b);
    if (c)
      edges.push({
        selector: sel(b),
        left: Math.round(c.left),
        right: Math.round(c.right),
      });
  }
  const lefts = [];
  for (const e of edges.map((x) => x.left).sort((a, b) => a - b))
    if (!lefts.length || e - lefts[lefts.length - 1] > 8) lefts.push(e);
  consistency.content_edges = {
    blocks: edges.length,
    left_lines: lefts,
    flag: edges.length >= 3 && lefts.length >= 3,
    items: edges.slice(0, CAP),
  };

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
        /\b(?:TODO|TBD|FIXME)\b|待補|待填|待確認|尚未提供|placeholder text|敬請期待|\b[Cc]oming [Ss]oon\b/,
      ),
    ),
    markdown_residue: cap(scanText(/(?:^|\s)#{1,6}\s\S|\*\*[^*\n]+\*\*/)),
    chat_residue: cap(
      scanText(
        /^(?:當然|好的)[！!，,]|希望(?:這|對你|對您)有幫助|作為(?:一個)?\s?AI|\bAs an AI\b|I hope this helps|Certainly!/i,
      ),
    ),
    placeholder_contact: cap([
      ...scanText(
        /\bexample\.(?:com|org|net)\b|555[-. ]?01\d\d|1234567|示意圖|僅供參考圖片|stock photo|for illustration/i,
      ),
      ...scanText(/\+?\d[\d\s().-]{7,}\d/).filter((h) =>
        /^(\d)\1+$/.test(h.match.replace(/\D/g, "")),
      ),
      // A price slot with no figure, or a masked value left in.
      ...scanText(
        /[€$£¥]\s?[–—-](?![\d.\w])|NT\$\s?[–—-](?![\d.\w])|(?<![A-Za-z])X{2,3}(?![A-Za-z])|\b000-000\b/,
      ),
    ]),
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
  // CSS background photos below the first screen cannot lazy-load; the same large image shown twice.
  const bgBelow = [];
  for (const el of document.querySelectorAll("body *")) {
    const s = cs(el);
    if (!/url\(/.test(s.backgroundImage) || /svg/i.test(s.backgroundImage))
      continue;
    const b = el.getBoundingClientRect();
    if (b.width * b.height < 40000 || b.top + scrollY <= innerHeight * 1.2)
      continue;
    if (visible(el)) bgBelow.push({ selector: sel(el), box: box(el) });
  }
  const bySrc = new Map();
  for (const i of imgs) {
    const b = i.getBoundingClientRect();
    if (b.width * b.height < 40000 || !i.currentSrc) continue;
    (
      bySrc.get(i.currentSrc) ?? bySrc.set(i.currentSrc, []).get(i.currentSrc)
    ).push(i);
  }
  const dupImgs = [...bySrc.entries()]
    .filter(([, l]) => l.length >= 2)
    .map(([src, l]) => ({
      src: src.slice(-60),
      shown: l.length,
      example: sel(l[0]),
    }));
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
  // Cross-origin fonts and the hero image with no preconnect/dns-prefetch/preload hint (Link headers are invisible here).
  const hinted = new Set(
    [
      ...document.querySelectorAll(
        'link[rel~="preconnect"],link[rel~="dns-prefetch"],link[rel~="preload"]',
      ),
    ].map((l) => {
      try {
        return new URL(l.href, location.href).origin;
      } catch {
        return "";
      }
    }),
  );
  const lateOrigins = new Map();
  for (const e of entries) {
    let o;
    try {
      o = new URL(e.name).origin;
    } catch {
      continue;
    }
    if (o === location.origin || hinted.has(o)) continue;
    const isHero = hero && e.name === hero.img.currentSrc;
    if (kind(e) === "font" || isHero)
      lateOrigins.set(o, { origin: o, kind: isHero ? "hero" : "font" });
  }
  const gifs = imgs
    .filter((i) => {
      const b = i.getBoundingClientRect();
      return /\.gif(?:$|\?)/i.test(i.currentSrc) && b.width * b.height >= 40000;
    })
    .map((i) => ({ selector: sel(i), box: box(i) }));
  const resources = {
    dev_build_hint: dev,
    cross_origin_no_preconnect: cap([...lateOrigins.values()]),
    large_gif: cap(gifs),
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
    bg_image_below_fold: cap(bgBelow),
    duplicate_images: cap(dupImgs),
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
      /\b(?:John Doe|Jane Doe|Acme(?: Corp| Inc)?|Priya|Okafor|Northwind|Kestrel|Lorem Studio|Elara|Halcyon|Lumen|Nimbus|Brightloop|Fieldnote)\b/,
    ],
    ["round-claim", "cap", /\b(?:99\.9+%|100%|10,?000\+|1,?000,?000\+)/],
    // A fact the visitor came for is held back, or pressure with no stock or date behind it.
    [
      "withheld-fact",
      "cap",
      /價格(?:請洽|另議|面議)|(?:地址|時間)(?:另行通知|將於[^，。]{0,8}通知)|\bprice on request\b|\bpricing on request\b|address (?:will be )?(?:sent|provided|shared) (?:after|upon|with)|\b(?:hours|times) (?:are|will be) confirmed|\bclient to confirm\b/i,
    ],
    [
      "false-urgency",
      "cap",
      /僅剩\s?\d+|限時(?:優惠|搶購|特價)|\bonly \d+ (?:left|spots? left|seats? left|remaining)\b|\blimited[- ]time (?:offer|only)\b/i,
    ],
    // Second tier: cap only. App UI uses some of these literally ("Unlock account"), so one hit proves little.
    [
      "en-empty-word-cap",
      "cap",
      /\b(?:delve[sd]?|tapestry|testament to|realm|embark|multifaceted|paradigm|myriad|plethora|meticulous(?:ly)?|empower(?:s|ing)?|harness|effortless(?:ly)?|holistic|transformative|world-class|best-in-class|state-of-the-art|bespoke|synergy|leverage|reimagine[sd]?|unparalleled|unrivall?ed|nestled|boasts|unlock|innovative|streamlined|curated|hassle-free|unforgettable|high-quality|intricate|interplay|garner(?:s|ed)?|beacon|powerful|robust)\b/i,
    ],
    [
      "en-stock-phrase",
      "cap",
      /in today'?s (?:fast-paced|digital|modern|ever-changing)|look no further|join (?:thousands|millions) of|trusted by (?:teams|businesses|companies) (?:worldwide|everywhere)|we'?ve got you covered|at your fingertips|with just a few clicks|the possibilities are endless|take (?:it|your \w+) to the next level|\b\w+ made (?:simple|easy)\b|let'?s dive in|say goodbye to|whether you'?re|imagine a world where|ready to transform your|one-stop shop|unlock the power of|the future of [\w ]{1,20} is here|it'?s not just an? |here'?s the thing|let that sink in|, reimagined|from startups to enterprises/i,
    ],
    [
      "en-puffery",
      "cap",
      /\b(?:serves as|stands as|pivotal|plays an? (?:key|vital|crucial|pivotal|central) role|in the heart of|where \w+(?: \w+)? meets \w+|the world of|landscape|ecosystem|journey|in the \w+ space)\b/i,
    ],
    [
      "en-reveal",
      "cap",
      /\b(?:the result|the best part|the catch|the secret|the answer)\?\s|why does (?:this|it) matter\?|\b(?:this section|below,? you'?ll find|here are \d+ reasons)\b/i,
    ],
    [
      "en-virtue",
      "cap",
      /\b(?:honest(?:ly)?|genuinely|truly|thoughtful(?:ly)?|intentional(?:ly)?|dependable)\b/i,
    ],
    [
      "en-ing-rider",
      "cap",
      /, (?:ensuring|enabling|allowing|empowering|fostering) /i,
    ],
    ["en-em-dash", "cap", /(?<!—)—(?!—)/],
    ["en-exclaim", "cap", /[a-z0-9]!/i],
    [
      "en-proof-figure",
      "cap",
      /\b\d+(?:\.\d+)?x (?:faster|more|better|cheaper)\b|\b\d[\d,.]*k?\+ (?:teams|customers|users|companies|clients)\b|\b9\d% (?:of )?(?:customers|users|satisfaction|satisfied)\b/i,
    ],
    ["en-interjection", "cap", /\b(?:oops|uh-oh|whoops)\b/i],
  ];
  // A tell that is fine once: listed only above this many hits.
  const MIN = {
    exclamation: 3,
    "em-dash-run": 4,
    "en-em-dash": 3,
    "en-exclaim": 3,
    "en-virtue": 3,
    "en-ing-rider": 2,
  };
  const copy = [];
  for (const [id, lvl, re] of COPY) {
    const hits = scanText(re);
    const total = nodes.reduce(
      (n, { t }) =>
        n + (t.match(new RegExp(re.source, re.flags + "g")) || []).length,
      0,
    );
    if (!total) continue;
    if (MIN[id] && total < MIN[id]) continue;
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
      /^(?:了解更多|立即體驗|點擊查看|查看更多|點此|Learn more|Read more|Get started|Discover|Explore|More|Click here)$/i.test(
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
  // The same phrase in three headings, or a closing heading that repeats its own button.
  const STOP = new Set(
    "the a an of to and in for with your our how what why is are".split(" "),
  );
  const hList = [...document.querySelectorAll("h1,h2,h3")].filter(visible);
  const grams = new Map();
  for (const h of hList) {
    const t = text(h).toLowerCase();
    const seen = new Set();
    const words = t.match(/[a-z0-9']+/g) || [];
    for (let i = 0; i + 3 <= words.length; i++) {
      const g = words.slice(i, i + 3);
      if (g.some((w) => !STOP.has(w))) seen.add(g.join(" "));
    }
    for (const run of t.match(/[一-鿿]+/g) || [])
      for (let i = 0; i + 4 <= run.length; i++) seen.add(run.slice(i, i + 4));
    for (const g of seen) (grams.get(g) ?? grams.set(g, []).get(g)).push(h);
  }
  const echoes = [];
  for (const [g, list] of [...grams.entries()].sort(
    (a, b) => b[1].length - a[1].length || b[0].length - a[0].length,
  )) {
    if (list.length < 3 || echoes.some((e) => e.phrase.includes(g))) continue;
    echoes.push({ phrase: g, headings: list.length, example: sel(list[0]) });
  }
  const lastH2 = [...document.querySelectorAll("h2")].filter(visible).pop();
  const closeBtn = lastH2
    ?.closest("section")
    ?.querySelector(
      'a[class*="btn"], a[class*="button"], button, [role="button"]',
    );
  if (
    lastH2 &&
    closeBtn &&
    text(lastH2).toLowerCase() === text(closeBtn).toLowerCase()
  )
    echoes.push({
      phrase: text(lastH2),
      headings: 1,
      example: sel(lastH2),
      close: true,
    });
  if (echoes.length)
    copy.push({
      id: "heading-echo",
      level: "cap",
      count: echoes.length,
      examples: echoes.slice(0, 3),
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

  // Head metadata as rendered (the SPA head after hydration, not the source file).
  const metaOf = (q, a = "content") =>
    (document.querySelector(q)?.getAttribute(a) || "").trim();
  const title = (document.title || "").trim();
  const description = metaOf('meta[name="description"]');
  const metaFail = [];
  const metaWarn = [];
  if (!title) metaFail.push("title-missing");
  if (title && description && title.toLowerCase() === description.toLowerCase())
    metaFail.push("description-same-as-title");
  if (!description) metaWarn.push("description-missing");
  for (const p of ["og:title", "og:description", "og:image"])
    if (!metaOf(`meta[property="${p}"]`)) metaWarn.push(`${p}-missing`);
  if (!metaOf('meta[name="twitter:card"]'))
    metaWarn.push("twitter:card-missing");
  if (!document.querySelector('link[rel~="icon"]'))
    metaWarn.push("icon-missing");
  const meta = { title: title.slice(0, 60), fail: metaFail, warn: metaWarn };

  // Pictures drawn at another aspect ratio than the file's own (object-fit: fill distorts).
  const stretched = [];
  for (const i of document.images) {
    if (!i.naturalWidth || !i.naturalHeight || !visible(i)) continue;
    if (/\.svg($|\?)|^data:image\/svg/i.test(i.currentSrc)) continue;
    const s = cs(i);
    if (s.objectFit !== "fill" || s.imageRendering === "pixelated") continue;
    const w =
      i.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    const h =
      i.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
    if (w < 120 || h < 80) continue;
    const off = w / h / (i.naturalWidth / i.naturalHeight);
    if (Math.max(off, 1 / off) > 1.05)
      stretched.push({
        selector: sel(i),
        natural: `${i.naturalWidth}x${i.naturalHeight}`,
        shown: `${Math.round(w)}x${Math.round(h)}`,
        box: box(i),
      });
  }
  consistency.stretched_images = cap(stretched);

  // Text or a field with another box painted over it. Runs last: it scrolls the page, then restores it.
  const floating = (el) => {
    for (let n = el; n; n = n.parentElement)
      if (
        /fixed|sticky/.test(cs(n).position) ||
        n.matches('dialog,[role="dialog"],[aria-modal="true"]')
      )
        return true;
    return false;
  };
  const outOfClip = (el, x, y) => {
    for (
      let n = el.parentElement;
      n && n !== document.body;
      n = n.parentElement
    ) {
      const s = cs(n);
      if (s.overflowX === "visible" && s.overflowY === "visible") continue;
      const b = n.getBoundingClientRect();
      if (x < b.left || x > b.right || y < b.top || y > b.bottom) return true;
    }
    return false;
  };
  const lines = [];
  const range = document.createRange();
  const targets = nodes
    .map(({ el }) => el)
    .concat(
      [...document.querySelectorAll("input,select,textarea")].filter(visible),
    );
  for (const el of new Set(targets.slice(0, 800))) {
    if (floating(el) || cs(el).pointerEvents === "none") continue;
    range.selectNodeContents(el);
    const rects = el.matches("input,select,textarea")
      ? [el.getBoundingClientRect()]
      : [...range.getClientRects()];
    for (const b of rects)
      if (b.width >= 8 && b.height >= 8)
        lines.push({
          el,
          x: b.left,
          y: b.top + b.height / 2 + scrollY,
          w: b.width,
        });
  }
  lines.sort((a, b) => a.y - b.y);
  const covered = new Map();
  const startY = scrollY;
  for (const l of lines) {
    if (covered.has(l.el)) continue;
    if (l.y - scrollY < 0 || l.y - scrollY >= innerHeight)
      scrollTo({ top: l.y - innerHeight / 2, behavior: "instant" });
    for (const f of [0.2, 0.5, 0.8]) {
      const x = l.x + l.w * f;
      const y = l.y - scrollY;
      const hit = document.elementFromPoint(x, y);
      if (!hit || l.el.contains(hit) || hit.contains(l.el)) continue;
      // Outside the hit element's own box means a pseudo-element (stretched link, hit area); opacity 0 paints nothing.
      const h = hit.getBoundingClientRect();
      if (x < h.left || x > h.right || y < h.top || y > h.bottom) continue;
      if (cs(hit).opacity === "0") continue;
      if (
        floating(hit) ||
        outOfClip(l.el, x, y) ||
        hit.closest("label")?.control === l.el
      )
        continue;
      covered.set(l.el, {
        selector: sel(l.el),
        by: sel(hit),
        text: text(l.el),
        box: box(l.el),
      });
      break;
    }
  }
  scrollTo({ top: startY, behavior: "instant" });
  consistency.overlapping_text = cap([...covered.values()]);

  return {
    url: location.href,
    viewport: { w: W, h: innerHeight, dpr: devicePixelRatio },
    consistency,
    meta,
    leftovers,
    links,
    resources,
    copy,
  };
})();
