var Re = Object.defineProperty;
var Pe = (e, t, n) => t in e ? Re(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var k = (e, t, n) => Pe(e, typeof t != "symbol" ? t + "" : t, n);
/**
 * @license
 * three-html-render v0.2.1
 * Copyright 2025-2026 repalash <palash@shaders.app>
 * MIT License
 * See ./dependencies.txt for bundled third-party dependencies and licenses.
 */
/**
 * @license
 * ts-browser-helpers v0.12.0
 * Copyright 2022-2024 repalash <palash@shaders.app>
 * MIT License
 */
async function De(e) {
  return new Promise((t, n) => {
    const o = new Image();
    o.onload = () => t(o), o.onerror = n, o.crossOrigin = "anonymous", o.decoding = "sync", o.src = e;
  });
}
const Oe = (e, ...t) => String.raw({ raw: e }, ...t);
async function Ne(e) {
  return new Promise((t, n) => {
    const o = new FileReader();
    o.onload = (i) => t(o.result), o.onerror = (i) => n(o.error), o.onabort = (i) => n(new Error("Read aborted")), o.readAsDataURL(e);
  });
}
const ke = async (e) => Ne(await (await fetch(e)).blob());
async function We(e, t = ke) {
  const n = e.match(/(((ftp|https?):\/\/)[\-\w@:%_\+.~#?,&\/\/=]+)/g);
  if (n)
    for (const o of n) {
      const i = await t(o);
      e = e.replace(o, i);
    }
  return e;
}
function $e(e, t) {
  const n = e.querySelectorAll("input, textarea, select, option"), o = t.querySelectorAll("input, textarea, select, option");
  if (n.length === o.length)
    for (let i = 0; i < n.length; i++) {
      const a = n[i], r = o[i];
      switch (a.tagName) {
        case "INPUT": {
          const s = a, l = r;
          s.type === "checkbox" || s.type === "radio" ? s.checked ? l.setAttribute("checked", "") : l.removeAttribute("checked") : l.setAttribute("value", s.value);
          break;
        }
        case "TEXTAREA":
          r.textContent = a.value;
          break;
        case "SELECT": {
          const s = a, l = r;
          l.selectedIndex = s.selectedIndex;
          break;
        }
        case "OPTION":
          a.selected ? r.setAttribute("selected", "") : r.removeAttribute("selected");
          break;
      }
    }
}
const X = typeof location < "u" && new URLSearchParams(location.search).has("debugPolyfillHIC"), Ge = 500;
class Ue {
  constructor() {
    k(this, "pixelRatio", typeof window < "u" && window.devicePixelRatio || 1);
    k(this, "pageStyles", "");
    k(this, "entries", /* @__PURE__ */ new Map());
    k(this, "pageStylesCssPromise", null);
    k(this, "svgOnlyStyles", Oe`
[style*="--scroll-left"], [style*="--scroll-top"] {
    overflow: hidden !important;
}
[style*="--animation-delay"] {
    animation-delay: var(--animation-delay, 0s) !important;
}
[style*="--scroll-left"] > *, [style*="--scroll-top"] > * {
    transform: translate(var(--scroll-left, 0), var(--scroll-top, 0));
}
`);
  }
  async update(t) {
    const n = t.clientWidth || t.offsetWidth, o = t.clientHeight || t.offsetHeight;
    if (n === 0 || o === 0) {
      const c = this.entries.get(t);
      return c ? c.canvas : this.ensureEntry(t, 1, 1).canvas;
    }
    const i = this.ensureEntry(t, n, o), a = Math.max(1, this.pixelRatio), r = i.canvas.width, s = i.canvas.height, l = await this.buildSvg(t, n, o, a);
    if (l === i.lastSvg)
      return X && console.log("[html-in-canvas debug] rasterization skipped (unchanged)"), i.canvas;
    if (X && i.lastSvg) {
      const c = i.lastSvg.split("<"), f = l.split("<"), u = [], d = Math.max(c.length, f.length);
      for (let p = 0; p < d; p++)
        if (c[p] !== f[p] && (u.push(`  - ${(c[p] || "").slice(0, 120)}`), u.push(`  + ${(f[p] || "").slice(0, 120)}`)), u.length > 20) {
          u.push("  ...");
          break;
        }
      console.log(`[html-in-canvas debug] SVG changed:
` + u.join(`
`));
    }
    i.lastSvg = l;
    const h = await ze(l, r, s);
    return i.context.clearRect(0, 0, r, s), i.context.drawImage(h, 0, 0, r, s), i.canvas;
  }
  getCanvas(t) {
    var n;
    return ((n = this.entries.get(t)) == null ? void 0 : n.canvas) ?? null;
  }
  getCssSize(t) {
    const n = this.entries.get(t);
    return n ? { width: n.cssW, height: n.cssH } : null;
  }
  setPageStyles(t) {
    this.pageStyles = t;
  }
  async getPageStylesCss() {
    if (!this.pageStylesCssPromise) {
      const t = qe();
      this.pageStylesCssPromise = t, t.catch(() => {
        this.pageStylesCssPromise === t && (this.pageStylesCssPromise = null);
      });
    }
    return this.pageStylesCssPromise;
  }
  invalidatePageStylesCss() {
    this.pageStylesCssPromise = null;
  }
  cleanup() {
    this.entries.clear(), this.pageStylesCssPromise = null, G.clear(), T && (T.remove(), T = null);
  }
  captureDynamicStateOnClone(t, n) {
    const o = [t, ...t.querySelectorAll("*")], i = [n, ...n.querySelectorAll("*")];
    if (o.length === i.length) {
      for (let a = 0; a < o.length; a++)
        Ze(o[a], i[a]);
      et(t, n), tt(t, n);
    }
  }
  ensureEntry(t, n, o) {
    const i = Math.max(1, this.pixelRatio), a = Math.max(1, Math.ceil(n * i)), r = Math.max(1, Math.ceil(o * i));
    let s = this.entries.get(t);
    if (s)
      (s.canvas.width !== a || s.canvas.height !== r) && (s.canvas.width = a, s.canvas.height = r), s.cssW = n, s.cssH = o;
    else {
      const l = document.createElement("canvas");
      l.width = a, l.height = r;
      const h = l.getContext("2d");
      s = { canvas: l, context: h, cssW: n, cssH: o }, this.entries.set(t, s);
    }
    return s;
  }
  async buildSvg(t, n, o, i = 1) {
    const a = await Be(t);
    this.captureDynamicStateOnClone(t, a);
    const r = Fe(t, new XMLSerializer().serializeToString(a)), s = await this.getPageStylesCss(), l = je + `
` + s + `
` + this.pageStyles + `
` + this.svgOnlyStyles, h = `<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${o}" viewBox="0 0 ${n} ${o}"><style><![CDATA[${l.replace(/]]>/g, "]]]]><![CDATA[>")}]]></style><foreignObject x="0" y="0" width="100%" height="100%">${r}</foreignObject></svg>`;
    if (X) {
      let c = document.getElementById("__hic-svg-debug__");
      c || (c = document.createElement("div"), c.id = "__hic-svg-debug__", c.style.cssText = "position:absolute;z-index:99999;pointer-events:none;opacity:0.3;box-sizing:border-box;margin:0;padding:0;border:none;overflow:hidden;", document.body.appendChild(c));
      const f = document.querySelector("canvas");
      if (f) {
        const u = f.getBoundingClientRect();
        c.style.left = u.left + window.scrollX + "px", c.style.top = u.top + window.scrollY + "px", c.style.width = u.width + "px", c.style.height = u.height + "px";
      }
      if (!c.innerHTML) {
        c.innerHTML = h;
        const u = c.querySelector("svg");
        u && (u.style.width = "100%", u.style.height = "100%");
      }
    }
    return h;
  }
}
let Y = null;
async function Be(e) {
  Y || (Y = document.implementation.createHTMLDocument(""));
  const t = Y.importNode(e, !0);
  return $e(e, t), rt(e, t), t.style.removeProperty("transform"), t.style.opacity = "1", t.style.visibility = "visible", await at(t), t.setAttribute("xmlns", "http://www.w3.org/1999/xhtml"), t;
}
function Fe(e, t) {
  const n = e.parentElement, o = (n == null ? void 0 : n.getAttribute("class")) || "", i = (n == null ? void 0 : n.clientWidth) || e.clientWidth || e.offsetWidth, a = (n == null ? void 0 : n.clientHeight) || e.clientHeight || e.offsetHeight;
  return '<html xmlns="http://www.w3.org/1999/xhtml" style="margin:0;padding:0;background:transparent !important;"><body style="margin:0;padding:0;background:transparent !important;">' + `<div xmlns="http://www.w3.org/1999/xhtml"${o ? ` class="${Ke(o)}"` : ""} style="position:relative;width:${i}px;height:${a}px;margin:0;padding:0;">` + t + "</div>" + "</body></html>";
}
async function ze(e, t, n) {
  const o = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(e);
  try {
    return await De(o);
  } catch (i) {
    const a = i && typeof i == "object" && "type" in i ? i.type : typeof i, r = new Error(
      `HtmlRenderer: SVG image failed to load (${a}). cssW=${t}, cssH=${n}, svg.length=${e.length}. svg head: ${e.slice(0, 300).replace(/\s+/g, " ")}…`
    );
    throw r.cause = i, r.svg = e, r;
  }
}
async function qe() {
  const e = [];
  for (const o of Array.from(document.styleSheets))
    try {
      const i = Array.from(o.cssRules || []);
      e.push(i.map((a) => a.cssText).join(`
`));
    } catch {
      if (!o.href) continue;
      try {
        const i = await fetch(o.href);
        i.ok && e.push(await i.text());
      } catch (i) {
        console.warn("[HtmlRenderer] failed to fetch stylesheet", o.href, i);
      }
    }
  if (e.length === 0) return "";
  let t;
  try {
    t = await We(e.join(`
`), async (o) => {
      if (o.startsWith("http://www.w3.org/")) return o;
      try {
        return await ye(o);
      } catch {
        return o;
      }
    });
  } catch (o) {
    console.warn("[HtmlRenderer] URL embedding failed", o), t = e.join(`
`);
  }
  const n = Ve(t);
  return n ? t + `
` + n : t;
}
const je = `
a { color: -webkit-link; text-decoration: underline; cursor: pointer; }
*.pseudo-focus-visible { outline: auto 1px -webkit-focus-ring-color; }
input.pseudo-focus-visible, textarea.pseudo-focus-visible, select.pseudo-focus-visible { outline-offset: 0; }
input[type="checkbox"].pseudo-focus-visible, input[type="radio"].pseudo-focus-visible { outline-offset: 2px; }
a.pseudo-focus-visible { outline-offset: 1px; }
@media (prefers-color-scheme: dark) {
    button.pseudo-hover, select.pseudo-hover,
    input.pseudo-hover, textarea.pseudo-hover {
        filter: brightness(1.1);
    }
    button.pseudo-active, select.pseudo-active,
    input.pseudo-active, textarea.pseudo-active {
        filter: brightness(0.9);
    }
}
@media (prefers-color-scheme: light) {
    button.pseudo-hover, select.pseudo-hover,
    input.pseudo-hover, textarea.pseudo-hover {
        filter: brightness(0.9);
    }
    button.pseudo-active, select.pseudo-active,
    input.pseudo-active, textarea.pseudo-active {
        filter: brightness(1.1);
    }
}
`, Xe = /:(?:hover|focus-visible|focus-within|focus(?!-)|active)\b/g, Ye = /:(?:hover|focus-visible|focus-within|focus(?!-)|active)\b/;
function Ve(e) {
  let t;
  try {
    t = new CSSStyleSheet(), t.replaceSync(e);
  } catch {
    return "";
  }
  const n = [];
  return he(t.cssRules, n), n.join(`
`);
}
function he(e, t) {
  var n, o;
  for (let i = 0; i < e.length; i++) {
    const a = e[i];
    if (a instanceof CSSStyleRule) {
      if (Ye.test(a.selectorText)) {
        const r = a.selectorText.replace(
          Xe,
          (s) => ".pseudo-" + s.slice(1)
        );
        t.push(`${r} { ${a.style.cssText} }`);
      }
    } else if ("cssRules" in a) {
      const r = a, s = [];
      if (he(r.cssRules, s), s.length) {
        let l = "";
        a instanceof CSSMediaRule ? l = `@media ${a.conditionText}` : a instanceof CSSSupportsRule ? l = `@supports ${a.conditionText}` : l = ((o = (n = a.cssText) == null ? void 0 : n.split("{")[0]) == null ? void 0 : o.trim()) ?? "", l && t.push(`${l} {
${s.join(`
`)}
}`);
      }
    }
  }
}
function Ke(e) {
  return e.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function pe(e) {
  return typeof e.getAnimations != "function" || typeof CSSAnimation > "u" ? [] : e.getAnimations().filter((t) => {
    if (!(t instanceof CSSAnimation)) return !1;
    const n = t.effect;
    return !!n && n.target === e && !n.pseudoElement;
  });
}
function me(e) {
  const t = pe(e);
  return t.length !== 1 ? null : t[0].timeline === document.timeline ? t[0] : null;
}
function Qe(e) {
  var t;
  if (typeof e.getAnimations != "function") return !1;
  for (const n of e.getAnimations({ subtree: !0 })) {
    if (n.playState !== "running") continue;
    const o = (t = n.effect) == null ? void 0 : t.target;
    if (o && me(o) === n) return !0;
  }
  return !1;
}
function Ze(e, t) {
  (e.scrollLeft !== 0 || e.scrollTop !== 0) && (t.style.setProperty("--scroll-left", -e.scrollLeft + "px"), t.style.setProperty("--scroll-top", -e.scrollTop + "px"));
  const n = me(e);
  if (!n) {
    typeof e.getAnimations == "function" && typeof CSSAnimation < "u" && !pe(e).length && getComputedStyle(e).animationName !== "none" && t.style.setProperty("animation", "none");
    return;
  }
  const o = typeof n.currentTime == "number" ? n.currentTime : 0, i = getComputedStyle(e).animationDelay, r = ((i.endsWith("ms") ? parseFloat(i) / 1e3 : parseFloat(i)) || 0) - o / 1e3;
  t.style.setProperty("--animation-delay", r + "s");
}
const Je = [
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "fontVariant",
  "lineHeight",
  "letterSpacing",
  "wordSpacing",
  "textIndent",
  "textTransform",
  "whiteSpace",
  "wordWrap",
  "overflowWrap",
  "wordBreak",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "boxSizing",
  "width",
  "direction",
  "textAlign"
];
let T = null;
function V(e, t) {
  T || (T = document.createElement("div"), T.style.cssText = "position:absolute;left:-9999px;top:-9999px;visibility:hidden;overflow:hidden;", document.body.appendChild(T));
  const n = getComputedStyle(e), o = e instanceof HTMLInputElement;
  for (const f of Je) T.style[f] = n[f];
  T.style.whiteSpace = o ? "pre" : n.whiteSpace, T.style.height = "auto", T.style.overflowY = "hidden";
  const i = e.value, a = i.substring(0, t);
  T.textContent = "";
  const r = document.createTextNode(a), s = document.createElement("span");
  s.textContent = "|", T.appendChild(r), T.appendChild(s), T.appendChild(document.createTextNode(i.substring(t) || "."));
  const l = parseFloat(n.fontSize), h = parseFloat(n.lineHeight), c = isNaN(h) ? l * 1.2 : n.lineHeight.endsWith("px") ? h : h * l;
  return {
    x: s.offsetLeft,
    y: s.offsetTop,
    height: c
  };
}
function et(e, t) {
  const n = document.activeElement;
  if (!n) return;
  let o;
  if (n instanceof HTMLInputElement) {
    const m = n.type;
    if (m !== "text" && m !== "search" && m !== "url" && m !== "tel" && m !== "password" && m !== "") return;
    o = n;
  } else if (n instanceof HTMLTextAreaElement)
    o = n;
  else
    return;
  if (!e.contains(o)) return;
  const i = o.selectionStart, a = o.selectionEnd;
  if (i === null || a === null) return;
  const r = getComputedStyle(o), s = parseFloat(r.borderLeftWidth) || 0, l = parseFloat(r.borderTopWidth) || 0;
  let h = 0, c = 0, f = o;
  for (; f && f !== e; )
    h += f.offsetLeft, c += f.offsetTop, f = f.offsetParent;
  const u = h + s, d = c + l, p = u, y = p + o.clientWidth, v = d, b = v + o.clientHeight;
  if (i === a) {
    const m = V(o, i), S = u + m.x - o.scrollLeft, x = d + m.y - o.scrollTop;
    if (Math.floor(Date.now() / Ge) % 2 === 0 && S >= p && S <= y && x >= v && x + m.height <= b) {
      const L = document.createElement("div");
      L.setAttribute("xmlns", "http://www.w3.org/1999/xhtml"), L.style.cssText = `position:absolute;pointer-events:none;left:${S}px;top:${x}px;width:2px;height:${m.height}px;background:currentColor;`, t.appendChild(L);
    }
  } else {
    const m = V(o, i), S = V(o, a), x = m.height, C = o.scrollLeft, L = o.scrollTop;
    if (m.y === S.y) {
      const M = Math.max(u + m.x - C, p), E = Math.min(u + S.x - C, y), H = d + m.y - L;
      if (E > M && H >= v && H + x <= b) {
        const P = document.createElement("div");
        P.setAttribute("xmlns", "http://www.w3.org/1999/xhtml"), P.style.cssText = `position:absolute;pointer-events:none;left:${M}px;top:${H}px;width:${E - M}px;height:${x}px;background:Highlight;opacity:0.5;`, t.appendChild(P);
      }
    } else {
      const M = [];
      M.push({ left: u + m.x - C, right: y, top: d + m.y - L });
      for (let E = m.y + x; E < S.y; E += x)
        M.push({ left: p, right: y, top: d + E - L });
      M.push({ left: p, right: u + S.x - C, top: d + S.y - L });
      for (const E of M) {
        const H = Math.max(E.left, p), P = Math.min(E.right, y);
        if (P <= H || E.top + x < v || E.top > b) continue;
        const j = document.createElement("div");
        j.setAttribute("xmlns", "http://www.w3.org/1999/xhtml"), j.style.cssText = `position:absolute;pointer-events:none;left:${H}px;top:${E.top}px;width:${P - H}px;height:${x}px;background:Highlight;opacity:0.5;`, t.appendChild(j);
      }
    }
  }
}
function tt(e, t) {
  const n = window.getSelection();
  if (!n || n.isCollapsed || n.rangeCount === 0) return;
  const o = n.getRangeAt(0);
  if (!e.contains(o.startContainer) && !e.contains(o.endContainer)) return;
  const i = e.style.transform, a = e.style.transformOrigin;
  e.style.transform = "none", e.style.transformOrigin = "";
  const r = e.getBoundingClientRect(), s = e.offsetWidth / r.width, l = e.offsetHeight / r.height, h = e.offsetWidth, c = e.offsetHeight, f = o.getClientRects(), u = [];
  for (let d = 0; d < f.length; d++) {
    const p = f[d];
    u.push({
      left: (p.left - r.left) * s + e.scrollLeft,
      top: (p.top - r.top) * l + e.scrollTop,
      width: p.width * s,
      height: p.height * l
    });
  }
  e.style.transform = i, e.style.transformOrigin = a;
  for (let d = 0; d < u.length; d++) {
    let { left: p, top: y, width: v, height: b } = u[d];
    if (p < 0 && (v += p, p = 0), y < 0 && (b += y, y = 0), p + v > h && (v = h - p), y + b > c && (b = c - y), v <= 0 || b <= 0) continue;
    const m = document.createElement("div");
    m.setAttribute("xmlns", "http://www.w3.org/1999/xhtml"), m.style.cssText = `position:absolute;pointer-events:none;left:${p}px;top:${y}px;width:${v}px;height:${b}px;background:Highlight;opacity:0.5;`, t.appendChild(m);
  }
}
const ge = ["fontSize", "lineHeight", "height", "minHeight", "maxHeight", "marginTop", "marginBottom", "paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"], nt = ge.filter((e) => e !== "height" && e !== "minHeight" && e !== "maxHeight");
function ot(e) {
  const t = getComputedStyle(e);
  for (const n of nt) {
    const o = parseFloat(t[n]);
    isNaN(o) || o % 1 !== 0 && (e.style[n] = Math.floor(o) + "px");
  }
}
function it(e) {
  for (const t of [e, ...e.querySelectorAll("*")])
    ot(t);
}
function rt(e, t) {
  const n = [e, ...e.querySelectorAll("*")], o = [t, ...t.querySelectorAll("*")];
  if (n.length === o.length)
    for (let i = 0; i < n.length; i++) {
      const a = getComputedStyle(n[i]);
      for (const r of ge) {
        const s = parseFloat(a[r]);
        if (isNaN(s)) continue;
        const l = r === "height" || r === "minHeight" || r === "maxHeight";
        o[i].style[r] = s % 1 !== 0 && !l ? Math.floor(s) + "px" : a[r];
      }
    }
}
const G = /* @__PURE__ */ new Map();
function ye(e) {
  const t = G.get(e);
  if (t) return t;
  const n = fetch(e).then((o) => {
    if (!o.ok) throw new Error(`fetch ${e} → ${o.status}`);
    return o.blob();
  }).then((o) => new Promise((i, a) => {
    const r = new FileReader();
    r.onload = () => i(r.result), r.onerror = () => a(r.error), r.readAsDataURL(o);
  }));
  return G.set(e, n), n.catch(() => {
    setTimeout(() => {
      G.get(e) === n && G.delete(e);
    }, st);
  }), n;
}
const st = 1e4, ae = /* @__PURE__ */ new Set();
async function at(e) {
  const t = Array.from(e.querySelectorAll("img"));
  await Promise.all(t.map(async (n) => {
    const o = n.getAttribute("src");
    if (!(!o || o.startsWith("data:")))
      try {
        const i = new URL(o, document.baseURI).href;
        n.setAttribute("src", await ye(i));
      } catch (i) {
        ae.has(o) || (ae.add(o), console.warn("[HtmlRenderer] failed to inline img", o, i)), n.removeAttribute("src");
      }
  }));
}
const lt = 500, w = /* @__PURE__ */ new Map(), I = new Ue();
let U = !1, we = !0;
function Ft() {
  return I;
}
const Q = [], Z = [], D = /* @__PURE__ */ new WeakMap();
let W = null;
const te = /* @__PURE__ */ new WeakMap(), ve = /* @__PURE__ */ new WeakMap(), le = 'canvas[content="drawable" i], canvas[layoutsubtree]';
function O(e) {
  var t;
  return ((t = e.getAttribute("content")) == null ? void 0 : t.toLowerCase()) === "drawable" || e.hasAttribute("layoutsubtree");
}
function ne(e) {
  var t;
  return ((t = e.getAttribute("content")) == null ? void 0 : t.toLowerCase()) === "drawable";
}
function zt(e = {}) {
  if (U) return;
  if (window.__HTML_IN_CANVAS_POLYFILL__) {
    const o = window.__HIC_UNINSTALL__;
    if (typeof o == "function") o();
    else return;
  }
  const t = "drawElementImage" in CanvasRenderingContext2D.prototype && "requestPaint" in HTMLCanvasElement.prototype && "onpaint" in HTMLCanvasElement.prototype, n = e.force ?? new URLSearchParams(location.search).has("polyfillHIC");
  if (t && !n) {
    console.info("[html-in-canvas] Native API detected, polyfill skipped. Add ?polyfillHIC to URL to force.");
    return;
  }
  U = !0, window.__HTML_IN_CANVAS_POLYFILL__ = !0, window.__HIC_UNINSTALL__ = ct, console.info("[html-in-canvas] Polyfill installed" + (n ? " (forced)" : "")), e.pageStyles && I.setPageStyles(e.pageStyles), we = e.animations ?? window.__HIC_ANIMATIONS__ !== !1, ut(), dt(), mt(), Tt(), Mt(), At();
}
function ct() {
  if (U) {
    for (const e of Array.from(w.values()))
      Ie(e);
    w.clear();
    for (const [e, t, n] of Q)
      n ? Object.defineProperty(e, t, n) : delete e[t];
    Q.length = 0;
    for (const [e, t, n, o] of Z)
      e.removeEventListener(t, n, o);
    Z.length = 0, W == null || W.disconnect(), W = null, _ = null, I.cleanup(), U = !1, window.__HTML_IN_CANVAS_POLYFILL__ = !1, delete window.__HIC_UNINSTALL__;
  }
}
function $(e, t) {
  const n = w.get(e) || (e.isConnected ? A(e) : null);
  if (!n)
    throw new DOMException(O(e) ? "canvas is not in the document" : 'canvas is not content="drawable" (or [layoutsubtree])', "InvalidStateError");
  if (!n.children.has(t))
    throw new DOMException("element is not a direct child of the canvas", "InvalidStateError");
  return n;
}
function be(e, t, n, o, i, a) {
  const r = new DOMMatrix().scale(n, o), s = new DOMMatrix().scale(1 / n, 1 / o), h = getComputedStyle(e).transformOrigin.split(" "), c = parseFloat(h[0]), f = parseFloat(h[1]), u = Number.isFinite(c) ? c : i / 2, d = Number.isFinite(f) ? f : a / 2, p = new DOMMatrix().translate(u, d);
  return new DOMMatrix().translate(-u, -d).multiply(s).multiply(t).multiply(r).multiply(p);
}
function N(e, t) {
  if (e instanceof HTMLCanvasElement) {
    const n = ve.get(e);
    if (n) return n;
  }
  if (!(e instanceof HTMLElement))
    throw new TypeError(`${t}: source must be an Element or ElementImage`);
  return e;
}
function oe(e) {
  const t = I.getCanvas(e), n = I.getCssSize(e);
  return !t || !n ? null : { element: e, bitmap: t, cssW: n.width, cssH: n.height, dpr: Math.max(1, I.pixelRatio) };
}
function ie(e, t) {
  const n = oe(N(e, t));
  if (!n)
    throw new DOMException(
      `${t}: no snapshot recorded yet for this element. Call from inside the canvas \`onpaint\` handler or after at least one \`requestPaint()\` + rAF cycle.`,
      "InvalidStateError"
    );
  return n;
}
function xe(e) {
  const t = D.get(e), n = t && Ee(t);
  if (!n) {
    const o = Math.max(1, I.pixelRatio);
    return [o, o];
  }
  return n;
}
function Ee(e) {
  return !e.clientWidth || !e.clientHeight ? null : [e.width / e.clientWidth, e.height / e.clientHeight];
}
function Te(e, t, n, o, i, a, r) {
  const { bitmap: s, cssW: l, cssH: h, dpr: c } = e, f = t === 0 && n === 0 && o === l && i === h;
  if (f && a === s.width && r === s.height) return s;
  const u = re(a, r), d = u.getContext("2d");
  return d.clearRect(0, 0, a, r), d.imageSmoothingEnabled = !0, d.imageSmoothingQuality = "high", f ? d.drawImage(s, 0, 0, a, r) : d.drawImage(s, t * c, n * c, o * c, i * c, 0, 0, a, r), u;
}
function Se(e, t) {
  const n = D.get(e), o = n && w.get(n), i = o == null ? void 0 : o.contentObserver;
  if (!o || !i) {
    t();
    return;
  }
  const a = i.takeRecords();
  a.length && o.handleMutations(a), t(), i.takeRecords();
}
function Ce(e, t) {
  const n = DOMMatrix.fromMatrix(t), o = n.toFloat64Array();
  for (let i = 0; i < o.length; i++) if (!Number.isFinite(o[i])) return;
  te.set(e, n), Se(e, () => {
    e.style.transformOrigin = "0 0", e.style.transform = n.toString();
  });
}
function Le(e) {
  te.delete(e) && Se(e, () => {
    e.style.removeProperty("transform"), e.style.removeProperty("transform-origin");
  });
}
function ut() {
  g(CanvasRenderingContext2D.prototype, "drawElementImage", {
    configurable: !0,
    writable: !0,
    value: ft
  });
}
function ft(e, ...t) {
  let n;
  const o = t[t.length - 1];
  t.length && (o == null || typeof o == "object") && (n = t.pop() ?? void 0);
  const i = this.canvas, a = N(e, "drawElementImage");
  $(i, a);
  const r = ne(i), s = oe(a);
  if (!s) return r ? void 0 : new DOMMatrix();
  const { bitmap: l, cssW: h, cssH: c, dpr: f } = s;
  let u = 0, d = 0, p = h, y = c, v, b, m, S;
  switch (t.length) {
    case 2:
      [v, b] = t;
      break;
    case 3:
      [v, b, m] = t;
      break;
    // accepted by 0.1.x
    case 4:
      [v, b, m, S] = t;
      break;
    case 6:
      [u, d, p, y, v, b] = t;
      break;
    case 8:
      [u, d, p, y, v, b, m, S] = t;
      break;
    default:
      throw new TypeError(`drawElementImage: unexpected argument count ${1 + t.length}`);
  }
  const x = i.width / Math.max(1, i.clientWidth), C = i.height / Math.max(1, i.clientHeight), L = m ?? p * x, M = S ?? y * C;
  u === 0 && d === 0 && p === h && y === c ? this.drawImage(l, v, b, L, M) : this.drawImage(l, u * f, d * f, p * f, y * f, v, b, L, M);
  const E = this.getTransform().translate(v, b).scale(L / (p * x), M / (y * C)).translate(-u * x, -d * C);
  if (!r) return be(a, E, x, C, h, c);
  if (!(n != null && n.preserveElementGeometry)) {
    const H = new DOMMatrix().scale(x, C), P = new DOMMatrix().scale(1 / x, 1 / C);
    Ce(a, P.multiply(E).multiply(H));
  }
}
function dt() {
  for (const e of [
    typeof WebGLRenderingContext < "u" ? WebGLRenderingContext : null,
    typeof WebGL2RenderingContext < "u" ? WebGL2RenderingContext : null
  ])
    e && (g(e.prototype, "texElementSubImage2D", {
      configurable: !0,
      writable: !0,
      value: ht
    }), g(e.prototype, "texElementImage2D", {
      configurable: !0,
      writable: !0,
      value: pt
    }));
  if (typeof WebGL2RenderingContext < "u") {
    const e = WebGL2RenderingContext.prototype.texStorage2D;
    g(WebGL2RenderingContext.prototype, "texStorage2D", {
      configurable: !0,
      writable: !0,
      value: function(t, n, o, i, a) {
        if (e.call(this, t, n, o, i, a), t === this.TEXTURE_2D) {
          const r = this.getParameter(this.TEXTURE_BINDING_2D);
          r && Me.set(r, [i, a]);
        }
      }
    });
  }
}
const Me = /* @__PURE__ */ new WeakMap();
function ht(e, t, n, o, i, a = {}) {
  if (arguments.length < 5)
    throw new TypeError(`texElementSubImage2D: expected at least 5 arguments, got ${arguments.length}`);
  const r = ie(i, "texElementSubImage2D"), s = a.sx ?? 0, l = a.sy ?? 0, h = a.swidth ?? r.cssW, c = a.sheight ?? r.cssH, [f, u] = xe(r.element), d = Math.max(1, Math.round(a.width ?? Math.ceil(h * f))), p = Math.max(1, Math.round(a.height ?? Math.ceil(c * u))), y = Te(r, s, l, h, c, d, p);
  this.texSubImage2D(e, t, n, o, this.RGBA, this.UNSIGNED_BYTE, y);
}
function Ae(e, t) {
  var a;
  const n = N(e, t), o = oe(n);
  if (o) return o.bitmap;
  const i = D.get(n);
  return (a = i == null ? void 0 : i.requestPaint) == null || a.call(i), null;
}
function pt(e, t, n, ...o) {
  let i, a, r;
  if (o.length === 0)
    r = n, n = t, t = 0, i = this.RGBA, a = this.UNSIGNED_BYTE;
  else if (o.length === 3)
    [i, a, r] = o;
  else if (o.length === 5)
    console.warn("[html-in-canvas polyfill] texElementImage2D(width,height,...) overload: dest resize not implemented, uploading at bitmap size"), [, , i, a, r] = o;
  else if (o.length === 7)
    console.warn("[html-in-canvas polyfill] texElementImage2D(sx,sy,swidth,sheight,...) overload: source crop not implemented, uploading full bitmap"), [, , , , i, a, r] = o;
  else if (o.length === 9)
    console.warn("[html-in-canvas polyfill] texElementImage2D(sx,sy,swidth,sheight,width,height,...) overload: source crop + dest resize not implemented, uploading full bitmap"), [, , , , , , i, a, r] = o;
  else
    throw new TypeError(`texElementImage2D: unexpected argument count ${3 + o.length}`);
  const s = Ae(r, "texElementImage2D");
  if (!s) return;
  const l = this;
  if (typeof WebGL2RenderingContext < "u" && this instanceof WebGL2RenderingContext && e === l.TEXTURE_2D && l.getTexParameter(e, l.TEXTURE_IMMUTABLE_FORMAT)) {
    const h = l.getParameter(l.TEXTURE_BINDING_2D), [c, f] = h && Me.get(h) || [Math.max(1, r.offsetWidth), Math.max(1, r.offsetHeight)];
    let u = s;
    if (s.width !== c || s.height !== f) {
      u = re(c, f);
      const d = u.getContext("2d");
      d.clearRect(0, 0, c, f), d.imageSmoothingEnabled = !0, d.imageSmoothingQuality = "high", d.drawImage(s, 0, 0, c, f);
    }
    this.texSubImage2D(e, t, 0, 0, this.RGBA, this.UNSIGNED_BYTE, u);
    return;
  }
  this.texImage2D(e, t, n, i, a, s);
}
function mt() {
  const e = globalThis.GPUQueue;
  !e || !e.prototype || (g(e.prototype, "drawElementImageToTexture", {
    configurable: !0,
    writable: !0,
    value: yt
  }), g(e.prototype, "copyElementImageToTexture", {
    configurable: !0,
    writable: !0,
    value: wt
  }));
}
function gt(e) {
  return e ? Array.isArray(e) ? [e[0], e[1] ?? 1] : [e.width, e.height ?? 1] : null;
}
function yt(e, t) {
  if (!e || typeof e != "object" || !("source" in e))
    throw new TypeError("drawElementImageToTexture: first argument must be {source: Element}");
  if (!t || typeof t != "object")
    throw new TypeError("drawElementImageToTexture: second argument must be {texture, size?}");
  const n = ie(e.source, "drawElementImageToTexture"), o = e.sourceX ?? 0, i = e.sourceY ?? 0, a = e.sourceWidth ?? n.cssW, r = e.sourceHeight ?? n.cssH, { size: s, ...l } = t, [h, c] = xe(n.element), [f, u] = gt(s) ?? [Math.ceil(a * h), Math.ceil(r * c)], d = Te(n, o, i, a, r, f, u);
  this.copyExternalImageToTexture({ source: d }, l, [f, u]);
}
function wt(...e) {
  var s, l, h;
  let t, n, o, i;
  if (e.length === 2 && e[0] && typeof e[0] == "object" && "source" in e[0])
    t = e[0].source, n = (s = e[1]) == null ? void 0 : s.destination, o = ((l = e[1]) == null ? void 0 : l.width) ?? 0, i = ((h = e[1]) == null ? void 0 : h.height) ?? 0;
  else if (e.length === 2)
    [t, n] = e, o = 0, i = 0;
  else if (e.length === 4)
    [t, o, i, n] = e;
  else
    throw new TypeError(
      `copyElementImageToTexture: expected 2 or 4 args, got ${e.length}`
    );
  const a = Ae(t, "copyElementImageToTexture");
  if (!a) return;
  o === 0 && (o = a.width), i === 0 && (i = a.height);
  let r = a;
  if (a.width !== o || a.height !== i) {
    r = re(o, i);
    const c = r.getContext("2d");
    c.clearRect(0, 0, o, i), c.imageSmoothingEnabled = !0, c.imageSmoothingQuality = "high", c.drawImage(a, 0, 0, o, i);
  }
  this.copyExternalImageToTexture(
    { source: r },
    n,
    [o, i]
  );
}
let _ = null;
const ce = 16384;
function re(e, t) {
  var n, o;
  if (!(e >= 1 && t >= 1 && e <= ce && t <= ce))
    throw new DOMException(`html-in-canvas polyfill: copy size ${e}x${t} is out of range`, "IndexSizeError");
  return (!_ || (o = (n = _.getContext("2d")) == null ? void 0 : n.isContextLost) != null && o.call(n)) && (_ = document.createElement("canvas")), _.width !== e && (_.width = e), _.height !== t && (_.height = t), _;
}
function vt(e, t) {
  const n = this, o = N(e, "getElementTransform");
  if ($(n, o), t === void 0 || ne(n)) {
    const s = te.get(o);
    return s ? DOMMatrix.fromMatrix(s) : new DOMMatrix();
  }
  const i = I.getCssSize(o);
  if (!i)
    throw new DOMException("no snapshot recorded yet", "InvalidStateError");
  const a = n.width / Math.max(1, n.clientWidth), r = n.height / Math.max(1, n.clientHeight);
  return be(o, t, a, r, i.width, i.height);
}
let ue = !1;
function bt(e, t) {
  t = t ?? {};
  const n = N(e, "updateElementGeometry");
  $(this, n), t.canvasClip && !ue && (ue = !0, console.warn("[html-in-canvas polyfill] updateElementGeometry: canvasClip is not implemented, ignoring")), t.canvasTransform && Ce(n, DOMMatrix.fromMatrix(t.canvasTransform));
}
function xt(e) {
  const t = N(e, "clearElementGeometry");
  $(this, t), Le(t);
}
function Et(e) {
  const t = N(e, "getElementImageDefaultSize");
  $(this, t);
  const n = ie(t, "getElementImageDefaultSize"), o = Ee(this);
  if (!o)
    throw new DOMException(
      "getElementImageDefaultSize: the canvas has no layout box (hidden or detached)",
      "InvalidStateError"
    );
  return { width: n.cssW * o[0], height: n.cssH * o[1] };
}
function Tt() {
  g(HTMLCanvasElement.prototype, "layoutSubtree", {
    configurable: !0,
    get() {
      return this.hasAttribute("layoutsubtree");
    },
    set(e) {
      e ? this.setAttribute("layoutsubtree", "") : this.removeAttribute("layoutsubtree");
    }
  }), g(HTMLCanvasElement.prototype, "content", {
    configurable: !0,
    get() {
      return ne(this) ? "drawable" : "fallback";
    },
    set(e) {
      this.setAttribute("content", String(e));
    }
  }), g(HTMLCanvasElement.prototype, "onpaint", {
    configurable: !0,
    get() {
      var e;
      return ((e = w.get(this)) == null ? void 0 : e.onpaint) ?? null;
    },
    set(e) {
      const t = A(this);
      t ? t.onpaint = e : e && console.warn(
        '[html-in-canvas polyfill] setting onpaint on a canvas without `content="drawable"` — the handler will never fire. Set the `content="drawable"` attribute first.'
      );
    }
  }), g(HTMLCanvasElement.prototype, "requestPaint", {
    configurable: !0,
    writable: !0,
    value: function() {
      const e = A(this);
      if (e) {
        for (const t of e.children) e.dirty.add(t);
        R(e, "requestPaint");
      }
    }
  }), g(HTMLCanvasElement.prototype, "getElementTransform", {
    configurable: !0,
    writable: !0,
    value: vt
  }), g(HTMLCanvasElement.prototype, "updateElementGeometry", {
    configurable: !0,
    writable: !0,
    value: bt
  }), g(HTMLCanvasElement.prototype, "clearElementGeometry", {
    configurable: !0,
    writable: !0,
    value: xt
  }), g(HTMLCanvasElement.prototype, "getElementImageDefaultSize", {
    configurable: !0,
    writable: !0,
    value: Et
  }), g(HTMLCanvasElement.prototype, "captureElementImage", {
    configurable: !0,
    writable: !0,
    value: function(e) {
      $(this, e);
      const t = I.getCanvas(e);
      if (!t)
        throw new DOMException("no snapshot recorded yet", "InvalidStateError");
      return ve.set(t, e), "close" in t || (t.close = () => {
      }), t;
    }
  }), B("children", (e) => e.children), B("firstElementChild", (e) => e.firstElementChild), B("lastElementChild", (e) => e.lastElementChild), B("childElementCount", (e) => e.childElementCount), St(), Ct(), Lt();
}
function B(e, t) {
  const n = Object.getOwnPropertyDescriptor(Element.prototype, e);
  g(HTMLCanvasElement.prototype, e, {
    configurable: !0,
    get() {
      const o = w.get(this);
      return o && O(this) ? t(o.host) : n.get.call(this);
    }
  });
}
function J(e, t, n) {
  e.children.has(t) && q.call(t) === e.host || (n ? e.host.insertBefore(t, n) : e.host.appendChild(t), t.style.position = "absolute", t.style.left = "0", t.style.top = "0", t.style.opacity = "0", t.style.pointerEvents = "auto", window.__HIC_MUTATE_DOM__ !== !1 && it(t), e.children.add(t), e.dirty.add(t), D.set(t, e.canvas), R(e, "addChildToState"));
}
function se(e, t) {
  return e.children.has(t) ? D.get(t) !== e.canvas ? (e.children.delete(t), e.dirty.delete(t), !1) : (q.call(t) === e.host && e.host.removeChild(t), e.children.delete(t), e.dirty.delete(t), D.delete(t), Le(t), t.style.removeProperty("position"), t.style.removeProperty("left"), t.style.removeProperty("top"), t.style.removeProperty("opacity"), t.style.removeProperty("pointer-events"), t.style.removeProperty("transform-origin"), !0) : !1;
}
function St() {
  const e = Node.prototype.appendChild;
  g(HTMLCanvasElement.prototype, "appendChild", {
    configurable: !0,
    writable: !0,
    value: function(o) {
      const i = w.get(this) || (this.isConnected ? A(this) : null);
      return i && O(this) && o instanceof HTMLElement ? (J(i, o), o) : e.call(this, o);
    }
  });
  const t = Node.prototype.removeChild;
  g(HTMLCanvasElement.prototype, "removeChild", {
    configurable: !0,
    writable: !0,
    value: function(o) {
      const i = w.get(this);
      return i && o instanceof HTMLElement && se(i, o) ? o : t.call(this, o);
    }
  });
  const n = Node.prototype.insertBefore;
  g(HTMLCanvasElement.prototype, "insertBefore", {
    configurable: !0,
    writable: !0,
    value: function(o, i) {
      const a = w.get(this) || (this.isConnected ? A(this) : null);
      return a && O(this) && o instanceof HTMLElement ? (J(a, o, i), o) : n.call(this, o, i);
    }
  }), g(HTMLCanvasElement.prototype, "contains", {
    configurable: !0,
    writable: !0,
    value: function(o) {
      const i = w.get(this);
      return i && o && i.host.contains(o) ? !0 : Node.prototype.contains.call(this, o);
    }
  });
}
function Ct() {
  for (const e of ["parentNode", "parentElement"]) {
    const t = Object.getOwnPropertyDescriptor(Node.prototype, e);
    g(Node.prototype, e, {
      configurable: !0,
      get() {
        return D.get(this) ?? t.get.call(this);
      }
    });
  }
}
const fe = /* @__PURE__ */ new Set([
  "mousemove",
  "mousedown",
  "mouseup",
  "mouseenter",
  "mouseleave",
  "mouseover",
  "mouseout",
  "click",
  "dblclick",
  "contextmenu",
  "wheel",
  "pointerdown",
  "pointerup",
  "pointermove",
  "pointerenter",
  "pointerleave",
  "pointerover",
  "pointerout"
]);
function Lt() {
  const e = EventTarget.prototype.addEventListener, t = EventTarget.prototype.removeEventListener, n = /* @__PURE__ */ new WeakMap();
  g(HTMLCanvasElement.prototype, "addEventListener", {
    configurable: !0,
    writable: !0,
    value: function(o, i, a) {
      e.call(this, o, i, a);
      const r = w.get(this) || A(this);
      if (r && fe.has(o) && i) {
        const s = typeof i == "function" ? i.bind(this) : i;
        n.set(i, s), e.call(r.host, o, s, a);
      }
    }
  }), g(HTMLCanvasElement.prototype, "removeEventListener", {
    configurable: !0,
    writable: !0,
    value: function(o, i, a) {
      t.call(this, o, i, a);
      const r = w.get(this);
      if (r && fe.has(o) && i) {
        const s = n.get(i);
        s && (t.call(r.host, o, s, a), n.delete(i));
      }
    }
  });
}
function g(e, t, n) {
  Q.push([e, t, Object.getOwnPropertyDescriptor(e, t)]), Object.defineProperty(e, t, n);
}
function Mt() {
  const e = () => {
    for (const t of w.values()) t.positionHost();
  };
  ee(window, "scroll", e, { passive: !0 }), ee(window, "resize", e);
}
function ee(e, t, n, o) {
  e.addEventListener(t, n, o), Z.push([e, t, n, o]);
}
function At() {
  const e = () => {
    U && document.querySelectorAll(le).forEach(A);
  };
  document.readyState === "loading" ? ee(document, "DOMContentLoaded", e, { once: !0 }) : e(), W = new MutationObserver((t) => {
    for (const n of t)
      if (n.type === "attributes" && (n.attributeName === "layoutsubtree" || n.attributeName === "content")) {
        const o = n.target;
        if (!(o instanceof HTMLCanvasElement)) continue;
        if (O(o))
          A(o);
        else {
          const i = w.get(o);
          i && (Ie(i), w.delete(o));
        }
      } else if (n.type === "childList")
        for (const o of Array.from(n.addedNodes))
          o instanceof HTMLCanvasElement && O(o) ? A(o) : o instanceof Element && o.querySelectorAll(le).forEach(A);
  }), W.observe(document.documentElement, {
    attributes: !0,
    subtree: !0,
    attributeFilter: ["layoutsubtree", "content"],
    childList: !0
  });
}
function A(e) {
  const t = w.get(e);
  if (t) return t;
  if (!O(e)) return null;
  const n = It(e), o = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set(), a = [], r = () => {
    document.body.contains(e) && n.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING && !n.contains(document.activeElement) && document.body.appendChild(n);
    const l = e.getBoundingClientRect();
    n.style.left = l.left + window.scrollX + e.clientLeft + "px", n.style.top = l.top + window.scrollY + e.clientTop + "px", n.style.width = e.clientWidth + "px", n.style.height = e.clientHeight + "px";
  }, s = {
    canvas: e,
    host: n,
    children: o,
    dirty: i,
    onpaint: null,
    rafHandle: 0,
    animTimer: 0,
    animTimerKind: "check",
    caretBlinkInterval: null,
    positionHost: r,
    observers: a,
    cleanups: []
  };
  return Ht(n, s), w.set(e, s), Rt(s), r(), Pt(s), s;
}
function It(e) {
  const t = document.createElement("div");
  return t.setAttribute("data-html-in-canvas-host", ""), e.className && (t.className = e.className), e.id && t.setAttribute("data-host-of", e.id), t.style.cssText = "position:absolute;left:0;top:0;margin:0;padding:0;pointer-events:auto;transform-style:preserve-3d;", document.body.appendChild(t), t;
}
function Ht(e, t) {
  const n = (r = "hostListener") => {
    for (const s of t.children) t.dirty.add(s);
    R(t, r);
  };
  e.addEventListener("load", (r) => {
    r.target instanceof HTMLImageElement && n("image-load");
  }, !0), e.addEventListener("input", () => n("input"), !0), e.addEventListener("change", () => n("change"), !0);
  const o = (r) => {
    if (r instanceof TransitionEvent && t.children.has(r.target) && (r.propertyName === "transform" || r.propertyName === "transform-origin")) return;
    let s = r.target;
    for (; s && !(s instanceof HTMLElement && t.children.has(s)); ) s = s.parentNode;
    s && (t.dirty.add(s), R(t, r.type));
  };
  for (const r of ["animationstart", "animationend", "animationcancel", "transitionend", "transitioncancel"])
    e.addEventListener(r, o, !0);
  const i = () => {
    const r = window.getSelection(), s = r && !r.isCollapsed && r.rangeCount > 0 && e.contains(r.getRangeAt(0).startContainer);
    (e.contains(document.activeElement) || s) && n("selectionchange");
  };
  document.addEventListener("selectionchange", i), t.cleanups.push(() => document.removeEventListener("selectionchange", i)), e.addEventListener("mouseover", (r) => {
    const s = r.target;
    if (s.classList) {
      s.classList.add("pseudo-hover");
      for (const l of K(s, e)) l.classList.add("pseudo-hover");
    }
  }, !0), e.addEventListener("mouseout", (r) => {
    const s = r.target;
    if (s.classList) {
      s.classList.remove("pseudo-hover");
      for (const l of s.querySelectorAll(".pseudo-hover"))
        l.classList.remove("pseudo-hover");
    }
  }, !0), e.addEventListener("focusin", (r) => {
    const s = r.target;
    if (s.classList) {
      s.classList.add("pseudo-focus");
      for (const l of K(s, e)) l.classList.add("pseudo-focus-within");
      try {
        s.matches(":focus-visible") && s.classList.add("pseudo-focus-visible");
      } catch {
      }
      (s instanceof HTMLInputElement || s instanceof HTMLTextAreaElement) && (t.caretBlinkInterval && clearInterval(t.caretBlinkInterval), t.caretBlinkInterval = setInterval(() => n("caret-blink"), lt));
    }
  }, !0), e.addEventListener("focusout", (r) => {
    const s = r.target;
    s.classList && s.classList.remove("pseudo-focus", "pseudo-focus-visible");
    for (const l of e.querySelectorAll(".pseudo-focus-within"))
      l.classList.remove("pseudo-focus-within");
    t.caretBlinkInterval && (clearInterval(t.caretBlinkInterval), t.caretBlinkInterval = null, n("caret-remove"));
  }, !0), e.addEventListener("pointerdown", (r) => {
    const s = r.target;
    if (s.classList) {
      s.classList.add("pseudo-active");
      for (const l of K(s, e)) l.classList.add("pseudo-active");
    }
  }, !0);
  const a = () => {
    for (const r of e.querySelectorAll(".pseudo-active"))
      r.classList.remove("pseudo-active");
  };
  e.addEventListener("pointerup", a, !0), e.addEventListener("pointercancel", a, !0);
}
function K(e, t) {
  const n = [];
  let o = e.parentElement;
  for (; o && o !== t; )
    n.push(o), o = o.parentElement;
  return n;
}
const _t = Object.getOwnPropertyDescriptor(Element.prototype, "children").get, q = Object.getOwnPropertyDescriptor(Node.prototype, "parentNode").get;
function Rt(e) {
  for (const t of Array.from(_t.call(e.canvas)))
    J(e, t);
}
function Pt(e) {
  const t = new ResizeObserver(() => {
    e.positionHost();
    for (const i of e.children) e.dirty.add(i);
    R(e, "ResizeObserver");
  });
  t.observe(e.canvas), e.observers.push(t);
  const n = (i) => {
    let a = !1;
    for (const r of i) {
      if (r.type === "childList" && r.target === e.host)
        for (const l of Array.from(r.removedNodes))
          l instanceof HTMLElement && e.children.has(l) && q.call(l) !== e.host && se(e, l);
      let s = r.target;
      for (; s && !(s instanceof HTMLElement && e.children.has(s)); ) s = s.parentNode;
      s && (e.dirty.add(s), a = !0);
    }
    a && R(e, "MutationObserver");
  }, o = new MutationObserver(n);
  e.contentObserver = o, e.handleMutations = n, o.observe(e.host, { childList: !0, subtree: !0, attributes: !0, characterData: !0 }), e.observers.push(o);
}
function Ie(e) {
  e.rafHandle && (cancelAnimationFrame(e.rafHandle), e.rafHandle = 0), e.animTimer && (clearTimeout(e.animTimer), e.animTimer = 0), e.caretBlinkInterval && (clearInterval(e.caretBlinkInterval), e.caretBlinkInterval = null);
  for (const n of e.cleanups) n();
  e.cleanups.length = 0;
  for (const n of e.observers) n.disconnect();
  e.observers.length = 0, e.dirty.clear(), e.onpaint = null;
  const t = ["pseudo-hover", "pseudo-focus", "pseudo-focus-visible", "pseudo-focus-within", "pseudo-active"];
  for (const n of Array.from(e.children)) {
    n.classList.remove(...t);
    for (const i of n.querySelectorAll(".pseudo-hover, .pseudo-focus, .pseudo-focus-visible, .pseudo-focus-within, .pseudo-active"))
      i.classList.remove(...t);
    const o = q.call(n) === e.host;
    se(e, n) && o && Node.prototype.appendChild.call(e.canvas, n);
  }
  e.host.remove();
}
const Dt = typeof location < "u" && new URLSearchParams(location.search).has("debugPolyfillHIC"), Ot = 33, de = 16, Nt = 100, kt = 500, F = { none: 0, "watch-slow": 1, watch: 2, drawable: 3 };
function He(e) {
  if (!we || !e.canvas.isConnected || !e.canvas.getClientRects().length) return "none";
  const t = performance.now();
  let n = "none";
  const o = (i) => {
    F[i] > F[n] && (n = i);
  };
  for (const i of e.children)
    if (typeof i.getAnimations == "function") {
      if (Qe(i)) {
        const a = z.get(i);
        if (a && t < a.retryAt) {
          o("watch");
          continue;
        }
        e.dirty.add(i), o("drawable");
      } else if (F[n] < F.watch) {
        const a = i.getAnimations({ subtree: !0 }).map((r) => r.playState);
        a.includes("running") ? o("watch") : a.includes("paused") && o("watch-slow");
      }
    }
  return n;
}
function Wt(e) {
  return e === "watch" ? Nt : kt;
}
function _e(e, t) {
  e.animTimerKind = "check", e.animTimer = setTimeout(() => $t(e), Wt(t));
}
function $t(e) {
  if (e.animTimer = 0, !w.has(e.canvas)) return;
  const t = He(e);
  t === "drawable" ? R(e, "animation") : t !== "none" && _e(e, t);
}
function R(e, t) {
  Dt && t && console.trace("[html-in-canvas debug] schedulePaint from:", t), !e.rafHandle && (e.rafHandle = requestAnimationFrame(async () => {
    var h;
    if (e.rafHandle = 0, !w.has(e.canvas)) return;
    e.positionHost();
    const n = Array.from(e.dirty);
    e.dirty.clear();
    const o = performance.now();
    n.length && await Promise.all(n.map(Gt));
    const i = performance.now() - o;
    if (!w.has(e.canvas)) return;
    const a = new Event("paint");
    a.changedElements = n;
    try {
      (h = e.onpaint) == null || h.call(e.canvas, a);
    } catch (c) {
      console.error("[html-in-canvas polyfill] onpaint threw", c);
    }
    if (e.canvas.dispatchEvent(a), e.animTimer) {
      if (e.animTimerKind === "frame") return;
      clearTimeout(e.animTimer), e.animTimer = 0;
    }
    const r = He(e);
    if (r === "none") return;
    if (r === "watch" || r === "watch-slow") {
      _e(e, r);
      return;
    }
    const s = performance.now() - o, l = Math.max(Ot - de - s, i >= de ? i : 0);
    if (l <= 0) {
      R(e, "animation");
      return;
    }
    e.animTimerKind = "frame", e.animTimer = setTimeout(() => {
      e.animTimer = 0, w.has(e.canvas) && R(e, "animation");
    }, l);
  }));
}
const z = /* @__PURE__ */ new WeakMap();
async function Gt(e) {
  var t;
  try {
    await I.update(e), z.delete(e);
  } catch (n) {
    const o = Math.min((((t = z.get(e)) == null ? void 0 : t.backoff) ?? 1e3) * 2, 3e4);
    z.set(e, { retryAt: performance.now() + o, backoff: o }), console.error(
      `[html-in-canvas polyfill] rasterize failed for ${Ut(e)}:`,
      n instanceof Error ? n.message + `
` + n.stack : n
    );
  }
}
function Ut(e) {
  const t = e.tagName.toLowerCase(), n = e.id ? `#${e.id}` : "", o = e.getAttribute("class") || "", i = o ? `.${o.trim().replace(/\s+/g, ".")}` : "";
  return `<${t}${n}${i}>`;
}
export {
  Ft as getHtmlRenderer,
  zt as installHtmlInCanvasPolyfill,
  ct as uninstallHtmlInCanvasPolyfill
};
//# sourceMappingURL=polyfill.mjs.map
