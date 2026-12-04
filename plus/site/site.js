/* Content Browser Plus documentation: theme, navigation drawer, search, copy buttons, table of contents. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var me = document.currentScript;

  /* Theme: auto (system) -> light -> dark -> auto. */
  var themeBtn = document.querySelector(".theme");
  /* "auto" is stored too: a choice of the reader wins over the ?theme= hint of the editor's docs tab (template.html). */
  function store(v) { try { localStorage.setItem("cbp-theme", v); } catch (e) {} }
  function current() { return doc.getAttribute("data-theme") || "auto"; }
  function showTheme() {
    if (!themeBtn) return;
    var t = current();
    themeBtn.querySelector(".theme-label").textContent = themeBtn.getAttribute("data-" + t);
    themeBtn.setAttribute("aria-label", themeBtn.title + ": " + themeBtn.getAttribute("data-" + t));
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = { auto: "light", light: "dark", dark: "auto" }[current()];
      if (next === "auto") doc.removeAttribute("data-theme"); else doc.setAttribute("data-theme", next);
      store(next);
      showTheme();
    });
    showTheme();
  }

  /* Remember the chosen language; close the switcher on outside click. */
  var lang = document.querySelector(".lang");
  if (lang) {
    lang.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        var h = location.hash;
        if (h) a.setAttribute("href", a.getAttribute("href").split("#")[0] + h);
      });
    });
    document.addEventListener("click", function (e) { if (!lang.contains(e.target)) lang.removeAttribute("open"); });
  }

  /* Navigation drawer on narrow screens. */
  var toggle = document.querySelector(".nav-toggle");
  var scrim = document.querySelector(".scrim");
  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (scrim) scrim.hidden = !open;
  }
  if (toggle) toggle.addEventListener("click", function () { setNav(!document.body.classList.contains("nav-open")); });
  if (scrim) scrim.addEventListener("click", function () { setNav(false); });
  var cur = document.querySelector('.nav-list a[aria-current]');
  if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest" });

  /* Heading anchors. */
  document.querySelectorAll(".doc h2[id], .doc h3[id]").forEach(function (h) {
    var a = document.createElement("a");
    a.className = "anchor"; a.href = "#" + h.id; a.textContent = "#"; a.setAttribute("aria-hidden", "true");
    h.appendChild(a);
  });

  /* Screenshots: a click (or Enter) shows the picture as large as the window allows; a click or Esc closes it. */
  var shots = document.querySelectorAll(".doc figure.shot img");
  if (shots.length) {
    var closeText = (me && me.getAttribute("data-close")) || "Close";
    var box = document.createElement("div");
    box.className = "lightbox"; box.hidden = true;
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    var big = document.createElement("img");
    var shut = document.createElement("button");
    shut.type = "button"; shut.className = "lightbox-close"; shut.textContent = "×";
    shut.title = closeText; shut.setAttribute("aria-label", closeText);
    box.appendChild(big); box.appendChild(shut); document.body.appendChild(box);
    var opener = null, madeInert = [];
    /* While it is open the rest of the page is inert: Tab stays in the dialog, and nothing behind it takes focus or clicks. */
    function setPageInert(on) {
      if (on) {
        Array.prototype.forEach.call(document.body.children, function (el) {
          if (el !== box && !el.inert) { el.inert = true; madeInert.push(el); }
        });
      } else {
        madeInert.forEach(function (el) { el.inert = false; });
        madeInert = [];
      }
    }
    function closeShot() {
      if (box.hidden) return;
      box.hidden = true; big.removeAttribute("src"); document.body.classList.remove("lightbox-open");
      setPageInert(false);
      if (opener) opener.focus();
    }
    shots.forEach(function (img) {
      img.tabIndex = 0;
      img.setAttribute("role", "button"); img.setAttribute("aria-haspopup", "dialog");
      function open() {
        opener = img; big.src = img.currentSrc || img.src; big.alt = img.alt;
        box.setAttribute("aria-label", img.alt);
        box.hidden = false; document.body.classList.add("lightbox-open"); setPageInert(true); shut.focus();
      }
      img.addEventListener("click", open);
      img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
    box.addEventListener("click", closeShot);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeShot(); });
  }

  /* Code blocks: copy button and light Python highlighting. */
  var copyText = me ? me.getAttribute("data-copy") : "Copy";
  var copiedText = me ? me.getAttribute("data-copied") : "Copied";
  document.querySelectorAll(".doc pre").forEach(function (pre) {
    var code = pre.querySelector("code");
    if (code && /lang-python/.test(code.className)) highlightPython(code);
    var b = document.createElement("button");
    b.type = "button"; b.className = "copy"; b.textContent = copyText;
    b.addEventListener("click", function () {
      var text = (code || pre).innerText;
      function done() { b.textContent = copiedText; setTimeout(function () { b.textContent = copyText; }, 1400); }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
      function fallback() {
        var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); done(); } catch (e) {} document.body.removeChild(t);
      }
    });
    pre.appendChild(b);
  });
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function highlightPython(code) {
    var src = code.textContent, out = "", re = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(import|from|for|in|if|else|elif|not|and|or|def|return|while|True|False|None|print|as|with|is)\b/g, m, last = 0;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      out += '<span class="' + (m[1] ? "tok-c" : m[2] ? "tok-s" : "tok-k") + '">' + esc(m[0]) + "</span>";
      last = re.lastIndex;
    }
    code.innerHTML = out + esc(src.slice(last));
  }

  /* "On this page": highlight the last section whose heading has scrolled past the top bar. */
  var tocLinks = [].slice.call(document.querySelectorAll(".toc a"));
  if (tocLinks.length) {
    var heads = [].slice.call(document.querySelectorAll(".doc h2[id]"));
    var ticking = false;
    function updateToc() {
      ticking = false;
      var pick = heads.length ? heads[0].id : null;
      for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top < 140) pick = heads[i].id; else break; }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && heads.length) pick = heads[heads.length - 1].id;
      tocLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + pick); });
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(updateToc); } }, { passive: true });
    updateToc();
  }

  /* Search over the small per-language index (site/search_<lang>.js). */
  var input = document.getElementById("q"), list = document.getElementById("results");
  var index = window.CBP_INDEX || [];
  if (!input || !list) return;
  function norm(s) { return (s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, ""); }
  index.forEach(function (e) { e._t = norm(e.t); e._s = norm(e.s); e._p = norm(e.p); });
  var active = -1;
  function mark(text, words) {
    var t = esc(text);
    words.forEach(function (w) {
      if (!w) return;
      var i = norm(t).indexOf(w);
      if (i >= 0 && norm(t).length === t.length) t = t.slice(0, i) + "<mark>" + t.slice(i, i + w.length) + "</mark>" + t.slice(i + w.length);
    });
    return t;
  }
  function run() {
    var q = norm(input.value.trim());
    list.innerHTML = ""; active = -1;
    if (!q) { list.hidden = true; return; }
    var words = q.split(/\s+/).filter(Boolean);
    var hits = [];
    index.forEach(function (e) {
      var score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (e._t.indexOf(w) >= 0) score += e._t.indexOf(w) === 0 ? 6 : 4;
        else if (e._p.indexOf(w) >= 0) score += 1;
        else if (e._s.indexOf(w) >= 0) score += 2;
        else return;
      }
      if (!e.p) score += 1;
      hits.push({ e: e, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    hits = hits.slice(0, 12);
    if (!hits.length) {
      var li = document.createElement("li"); li.className = "none"; li.textContent = list.getAttribute("data-none");
      list.appendChild(li);
    }
    hits.forEach(function (h) {
      var li = document.createElement("li"), a = document.createElement("a");
      a.href = h.e.u;
      a.innerHTML = (h.e.p ? "<small>" + esc(h.e.p) + "</small>" : "") + mark(h.e.t, words) +
        (h.e.s ? '<span class="snip">' + esc(h.e.s.length > 110 ? h.e.s.slice(0, 110) + "…" : h.e.s) + "</span>" : "");
      a.addEventListener("click", function () { list.hidden = true; setNav(false); });
      li.appendChild(a); list.appendChild(li);
    });
    list.hidden = false;
  }
  function move(d) {
    var links = list.querySelectorAll("a");
    if (!links.length) return;
    active = (active + d + links.length) % links.length;
    links.forEach(function (l, i) { l.classList.toggle("active", i === active); });
    links[active].scrollIntoView({ block: "nearest" });
  }
  input.addEventListener("input", run);
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") {
      var links = list.querySelectorAll("a");
      if (links.length) { e.preventDefault(); location.href = links[Math.max(active, 0)].href; list.hidden = true; }
    } else if (e.key === "Escape") { input.value = ""; run(); input.blur(); }
  });
  document.addEventListener("keydown", function (e) {
    if (document.body.classList.contains("lightbox-open")) return;  /* a picture is shown: "/" does nothing */
    if (e.key === "/" && document.activeElement !== input && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); setNav(true); input.focus();
    }
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".search")) list.hidden = true; });
  input.addEventListener("focus", function () { if (input.value) run(); });
})();
