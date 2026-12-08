// BCM Notebook & Bible — Cebuano / English switch.
// Gihubad ang teksto sa app sa runtime gamit ang lista sa i18n-en.js. Ang pinili nga pinulongan naka-save sa browser ('bcm-lang').
(function () {
  'use strict';
  const D = self.BCM_I18N || {};
  const DAYS = self.BCM_I18N_DAYS || {}, MONTHS = self.BCM_I18N_MONTHS || {};
  const KEY = 'bcm-lang';
  let lang = 'ceb';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'ceb'; } catch (e) {}

  const norm = s => s.replace(/\s+/g, ' ').trim();
  const DN = new Map();
  for (const k in D) DN.set(norm(k), D[k]);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // mga ngalan sa libro (para sa mga reperensya sama sa "Juan 3:16" o "— Salmo 23:1")
  const BOOKS = ['Exodo','Levitico','Numeros','Deuteronomio','Josue','Mga Maghuhukom','Rut','1 Mga Hari','2 Mga Hari','1 Cronica','2 Cronica','Esdras','Nehemias','Ester','Salmo','Panultion','Panultihon','Eclesiastes','Awit ni Solomon','Isaias','Jeremias','Pagbangotan','Ezequiel','Oseas','Obadias','Jonas','Miqueas','Habakuk','Zefanias','Hagai','Zacarias','Malaquias','Mateo','Marcos','Lucas','Juan','Buhat','Roma','1 Corinto','2 Corinto','Galacia','Efeso','Filipos','Colosas','1 Tesalonica','2 Tesalonica','1 Timoteo','2 Timoteo','Filemon','Hebreohanon','Santiago','1 Pedro','2 Pedro','1 Juan','2 Juan','3 Juan','Judas','Gipadayag']
    .sort((a, b) => b.length - a.length);
  const BK_RE = new RegExp('^(— )?(' + BOOKS.map(esc).join('|') + ')((?: \\d+(?::[\\d,\\u2013-]+)?)?)(?: \\((.+)\\))?$');
  const DAY_RE = new RegExp('^(' + Object.keys(DAYS).join('|') + '), (' + Object.keys(MONTHS).join('|') + ') (\\d+), (\\d{4})$');

  // mga pattern para sa teksto nga naay numero / dinamiko
  const RX = [
    [DAY_RE, (m, d, mo, dd, y) => DAYS[d] + ', ' + MONTHS[mo] + ' ' + dd + ', ' + y],
    [BK_RE, (m, dash, b, rest, par) => (dash || '') + D[b] + (rest || '') + (par ? ' (' + (par.replace(/^adlaw (\d+)$/, 'day $1')) + ')' : '')],
    [/^Panultion \(adlaw (\d+)\)$/, (m, n) => 'Proverbs (day ' + n + ')'],
    [/^(\d+) ka verse$/, (m, n) => n + (n === '1' ? ' verse' : ' verses')],
    [/^(\d+) ka verse\. Pwede na i-download\.$/, (m, n) => n + ' verses. You can download it now.'],
    [/^Nahuman: (\d+) sa 3\. Human nimo sa matag kapitulo, pislita ang "Nahuman na nako" sa ubos\.$/, (m, n) => 'Done: ' + n + ' of 3. After each chapter, tap "I\'m done" below.'],
    [/^(\d+) ka adlaw nga sunod-sunod$/, (m, n) => n + ' days in a row'],
    [/^Gikuha ang (.+)…$/, (m, v) => 'Fetching ' + v + '…'],
    [/^Gisusi ang kasayoran… (\d+)%$/, (m, n) => 'Checking information… ' + n + '%']
  ];

  const cache = new Map();
  function lookup(c) {
    const n = norm(c);
    if (DN.has(n)) return DN.get(n);
    for (let i = 0; i < RX.length; i++) { const x = n.match(RX[i][0]); if (x) return RX[i][1].apply(null, x); }
    return c;
  }
  function tr(s) {
    if (typeof s !== 'string' || !s || !/[A-Za-z]/.test(s)) return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    if (!core) return s;
    let r = cache.get(core);
    if (r === undefined) { r = lookup(core); if (cache.size > 6000) cache.clear(); cache.set(core, r); }
    return r === core ? s : m[1] + r + m[3];
  }
  const T = s => lang === 'en' ? tr(s) : s;

  // ---------- DOM ----------
  const SKIP = 'script,style,textarea,#body,.v,[contenteditable="true"],#nv .nvM';
  const skip = el => !el || (el.closest && el.closest(SKIP));
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const tmap = new Map(), amap = new Map();   // nodes/elements nga nahubad (para sa pagbalik sa Cebuano)

  function doText(n) {
    if (skip(n.parentElement)) return;
    const v = n.nodeValue, t = tr(v);
    if (t !== v) {
      const pe = n.parentElement; if (pe && pe.tagName === 'OPTION' && !pe.hasAttribute('value')) pe.setAttribute('value', v.trim()); tmap.set(n, { o: (tmap.get(n) && tmap.get(n).t === v) ? tmap.get(n).o : v, t }); n.nodeValue = t; }
  }
  function doAttr(el, a) {
    if (el.closest && el.closest('script,style')) return;
    const v = el.getAttribute(a); if (!v) return;
    const t = tr(v);
    if (t !== v) {
      let e = amap.get(el); if (!e) amap.set(el, e = {});
      e[a] = { o: e[a] && e[a].t === v ? e[a].o : v, t };
      el.setAttribute(a, t);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) doText(w.currentNode);
    const els = root.matches && root.matches('[placeholder],[title],[aria-label],[alt]') ? [root] : [];
    root.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(e => els.push(e));
    els.forEach(e => ATTRS.forEach(a => e.hasAttribute(a) && doAttr(e, a)));
  }
  function restore() {
    tmap.forEach((e, n) => { if (n.nodeValue === e.t) n.nodeValue = e.o; });
    amap.forEach((e, el) => { for (const a in e) if (el.getAttribute(a) === e[a].t) el.setAttribute(a, e[a].o); });
    tmap.clear(); amap.clear();
  }
  let busy = false;
  const mo = new MutationObserver(ms => {
    if (lang !== 'en') return;
    busy = true;
    try {
      for (const m of ms) {
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
        else m.addedNodes.forEach(walk);
      }
    } finally { busy = false; mo.takeRecords(); }
    if (tmap.size > 4000) { tmap.forEach((e, n) => { if (!n.isConnected) tmap.delete(n); }); }
  });
  function startObserver() { mo.observe(document.body || document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }

  // HTML string -> hubad na HTML (para sa mga template sa bag-ong note)
  function html(h) {
    if (lang !== 'en' || !h) return h;
    const d = document.createElement('div'); d.innerHTML = h;
    const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT), L = [];
    while (w.nextNode()) L.push(w.currentNode);
    L.forEach(n => { n.nodeValue = tr(n.nodeValue); });
    return d.innerHTML;
  }

  // native dialogs
  ['alert', 'confirm', 'prompt'].forEach(k => { const f = window[k]; if (!f) return; window[k] = function (m) { arguments[0] = typeof m === 'string' ? T(m) : m; return f.apply(this, arguments); }; });
  // AI: pangayoa ang tubag sa English kung English ang mode
  const _fetch = window.fetch;
  if (_fetch) window.fetch = function (u, o) {
    try {
      if (lang === 'en' && o && typeof o.body === 'string' && String(u && u.url || u).indexOf('/api/gemini') > -1) {
        o = Object.assign({}, o, { body: o.body
          .replace(/modern Cebuano \(Bisaya\)/g, 'clear, modern English').replace(/Cebuano \(Bisaya\)/g, 'English')
          .replace(/Cebuano-speaking/g, 'English-speaking').replace(/\bCebuano\b/g, 'English').replace(/Bisaya/g, 'English') });
      }
    } catch (e) {}
    return _fetch.call(this, u, o);
  };

  // ---------- Toggle ----------
  const STYLE = '#hLang{position:absolute;right:0;top:2px;z-index:3;display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,214,112,.45);background:rgba(255,255,255,.1);color:#ffe9b8;font:inherit;font-weight:700;font-size:.82em;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:none}'
    + '#hLang:active{transform:scale(.96)}#bLang{font-weight:800;font-size:12px;letter-spacing:.04em;min-width:44px;padding:4px 8px}';
  let hBtn, bBtn;
  function label() {
    const en = lang === 'en';
    if (hBtn) hBtn.innerHTML = '🌐 ' + (en ? 'Cebuano' : 'English');
    if (bBtn) { bBtn.textContent = en ? 'CEB' : 'EN'; bBtn.title = en ? 'Ilisan sa Cebuano' : 'Switch to English'; }
    if (hBtn) hBtn.title = en ? 'Ilisan sa Cebuano' : 'Switch to English';
    document.documentElement.lang = en ? 'en' : 'ceb';
  }
  function tellSW() {
    try {
      if (!('serviceWorker' in navigator)) return;
      navigator.serviceWorker.ready.then(r => { const a = r.active || navigator.serviceWorker.controller; a && a.postMessage({ type: 'bcm-lang', lang }); }).catch(() => {});
    } catch (e) {}
  }
  function set(l, quiet) {
    lang = l === 'en' ? 'en' : 'ceb';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    busy = true;
    if (lang === 'en') walk(document.body); else restore();
    busy = false; mo.takeRecords();
    label(); tellSW();
    try { window.dispatchEvent(new CustomEvent('bcm-lang', { detail: lang })); } catch (e) {}
    if (!quiet) { const t = document.getElementById('toast'); if (t) { t.textContent = lang === 'en' ? 'Language: English' : 'Pinulongan: Cebuano'; t.style.opacity = 1; clearTimeout(set._t); set._t = setTimeout(() => { t.style.opacity = 0; }, 1400); } }
  }
  function init() {
    const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
    const w = document.querySelector('#home .w');
    if (w) { hBtn = document.createElement('button'); hBtn.id = 'hLang'; hBtn.type = 'button'; hBtn.onclick = () => set(lang === 'en' ? 'ceb' : 'en'); w.insertBefore(hBtn, w.firstChild); }
    const hd = document.querySelector('header');
    if (hd) { bBtn = document.createElement('button'); bBtn.id = 'bLang'; bBtn.type = 'button'; bBtn.onclick = () => set(lang === 'en' ? 'ceb' : 'en'); hd.insertBefore(bBtn, document.getElementById('bTh') || null); }
    label(); startObserver();
    if (lang === 'en') { busy = true; walk(document.body); busy = false; mo.takeRecords(); try { window.dispatchEvent(new CustomEvent('bcm-lang', { detail: lang })); } catch (e) {} }
    tellSW();
  }
  window.i18n = { lang: () => lang, t: T, html, set, tr };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
