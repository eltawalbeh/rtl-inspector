/* SPDX-License-Identifier: MIT */
function scanDocument() {
  const d = document, root = d.documentElement;
  const issues = [], MAX = 400, LIMIT = 6000;
  let inspected = 0, truncated = false;
  const rtlLang = /^(ar|fa|he|ur|ps|sd|yi|dv|ug|ckb)(-|$)/i;
  const rtlChar = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
  const letter = /\p{L}/u;
  const firstStrong = (s) => {
    for (const c of s) if (letter.test(c)) return rtlChar.test(c) ? "rtl" : "ltr";
    return null;
  };
  const path = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      let i = 1;
      for (let p = n.previousElementSibling; p; p = p.previousElementSibling)
        if (p.localName === n.localName) i++;
      parts.unshift(CSS.escape(n.localName) + ":nth-of-type(" + i + ")");
    }
    return parts.join(" > ");
  };
  const add = (el, rule, severity, title, fix) => {
    if (issues.length >= MAX) { truncated = true; return; }
    issues.push({rule, severity, title, selector:path(el), fix});
  };
  const rootLang = root.getAttribute("lang") || "";
  const rootDir = root.getAttribute("dir")?.toLowerCase();
  if (rtlLang.test(rootLang) && rootDir !== "rtl" && rootDir !== "auto")
    add(root,"root-direction","error","RTL language without matching document direction","Set <html dir=\"rtl\"> for a right-to-left document.");
  if (!rootLang)
    add(root,"root-language","warning","Missing document language","Set the html lang attribute to the document's language, such as ar or en.");
  if (rootDir && !/^(rtl|ltr|auto)$/i.test(rootDir))
    add(root,"invalid-direction","error","Invalid document direction","Use dir=\"rtl\", dir=\"ltr\" or dir=\"auto\".");
  const viewport = root.clientWidth;
  if (d.body && root.scrollWidth > viewport + 2)
    add(root,"page-overflow","warning","Document is wider than the viewport","Inspect fixed widths and overflowing elements at the current viewport size.");
  const walker = d.createTreeWalker(d.body || root, NodeFilter.SHOW_ELEMENT);
  for (let el = walker.currentNode; el; el = walker.nextNode()) {
    if (++inspected > LIMIT) { inspected = LIMIT; truncated = true; break; }
    if (/^(script|style|template|noscript|svg|path|iframe|canvas|video|audio)$/i.test(el.localName)) continue;
    if (!el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility !== "visible") continue;
    const explicit = el.getAttribute("dir")?.toLowerCase();
    if (explicit && !/^(rtl|ltr|auto)$/i.test(explicit))
      add(el,"invalid-direction","error","Invalid direction attribute","Use a valid HTML dir value: rtl, ltr or auto.");
    const lang = el.getAttribute("lang");
    if (lang && rtlLang.test(lang) && cs.direction !== "rtl" && explicit !== "auto")
      add(el,"language-direction","warning","RTL language region has LTR direction","Review whether this language region needs dir=\"rtl\".");
    if (el.matches("input:not([type]),input[type=text],input[type=search],textarea,[contenteditable=true]") &&
        !explicit && el.closest("[dir]")?.getAttribute("dir")?.toLowerCase() !== "auto")
      add(el,"editable-direction","info","Free-text input has no explicit direction","Consider dir=\"auto\" for multilingual user-generated text.");
    const text = Array.from(el.childNodes).filter(n=>n.nodeType===3).map(n=>n.nodeValue).join(" ").trim();
    if (text.length >= 2 && !el.matches("input,textarea,option,select,code,pre,kbd,samp") &&
        !el.closest("bdi,bdo,code,pre,[contenteditable=true]")) {
      const base = firstStrong(text);
      if (base === "rtl" && cs.direction === "ltr" && !explicit)
        add(el,"rtl-text-ltr","warning","RTL-leading text in an LTR container","Review the intended direction; use dir=\"auto\" or dir=\"rtl\" if appropriate.");
      if (rtlChar.test(text) && /[A-Za-z0-9]/.test(text) && /[()\[\]:/@+\-]/.test(text) && !explicit)
        add(el,"mixed-bidi","info","Mixed-script text with punctuation","Check visual ordering; isolate dynamic names or identifiers using <bdi> or an appropriate explicit direction.");
    }
    if (cs.direction === "rtl") {
      const physical = ["margin-left","margin-right","padding-left","padding-right","left","right","border-left","border-right","border-left-width","border-right-width","border-top-left-radius","border-top-right-radius","border-bottom-left-radius","border-bottom-right-radius"].filter(p=>el.style.getPropertyValue(p));
      if (physical.length)
        add(el,"physical-inline-style","info","Physical CSS properties in RTL: "+physical.join(", "),"Review whether logical CSS properties such as margin-inline-start, padding-inline-end and inset-inline-start express the intended layout.");
      if (el.style.textAlign === "left" || el.style.textAlign === "right")
        add(el,"physical-alignment","info","Physical inline text alignment","Consider text-align: start or end where alignment should follow direction.");
    }
    if (viewport && cs.position !== "fixed" && cs.position !== "absolute" && !el.closest("[aria-hidden=true]")) {
      const r = el.getBoundingClientRect();
      if (r.width > viewport + 2 && !["auto","scroll","hidden","clip"].includes(cs.overflowX) && !["auto","scroll","hidden","clip"].includes(getComputedStyle(el.parentElement || root).overflowX))
        add(el,"wide-element","warning","Element wider than the viewport","Review min-width, fixed widths, wrapping and intended horizontal scrolling.");
    }
  }
  const url = new URL(location.href);
  return {schemaVersion:1, url:url.origin+url.pathname, scannedAt:new Date().toISOString(), inspected, truncated, direction:getComputedStyle(root).direction, language:rootLang, issues};
}
if (typeof module !== "undefined") module.exports = {scanDocument};

