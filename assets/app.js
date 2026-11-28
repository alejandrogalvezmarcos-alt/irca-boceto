(function () {
  "use strict";
  var D = window.IRCA, P = D.proyectos, doc = document, html = doc.documentElement;
  html.classList.add("js");
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };
  var mq = function (q) { return window.matchMedia && matchMedia(q).matches; };
  var still = mq("(prefers-reduced-motion: reduce)"), fine = mq("(hover: hover) and (pointer: fine)");
  /* Una foto es "ruta" o "ruta|v0.75": vertical con márgenes blancos, y la proporción útil para recortarlos. */
  var url = function (f) { return D.base + encodeURI(f.split("|")[0]); };
  var ratio = function (f) { var m = /\|v([\d.]+)$/.exec(f); return m ? +m[1] : 0; };
  var byId = {}; P.forEach(function (p) { byId[p.id] = p; });
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var join = function (a) { return a.filter(Boolean).join(" · "); };
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function pic(f, alt, lazy) { var i = doc.createElement("img"); if (lazy !== false) i.loading = "lazy"; i.decoding = "async"; i.alt = alt || ""; i.src = url(f); return i; }

  $$("img[data-src]").forEach(function (i) { i.src = url(i.dataset.src); });

  /* Entrada de marca, una vez por sesión. */
  (function () {
    var l = $(".loader"); if (!l || still || location.hash) return;
    var seen = false; try { seen = sessionStorage.getItem("irca_in") === "1"; } catch (e) {}
    if (seen) return;
    l.hidden = false; html.classList.add("loading"); doc.body.classList.add("locked");
    setTimeout(function () {
      l.classList.add("out"); doc.body.classList.remove("locked");
      try { sessionStorage.setItem("irca_in", "1"); } catch (e) {}
      setTimeout(function () { l.remove(); }, 1100);
    }, 1450);
  })();

  /* Aparición al entrar en pantalla */
  var io = "IntersectionObserver" in window && !still ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.04, rootMargin: "0px 0px -4% 0px" }) : null;
  function watch(n) { if (io) io.observe(n); else n.classList.add("in"); }
  /* Portadas: si la foto es vertical con márgenes, se amplía hasta que el hueco (proporción "box") quede lleno. */
  function crop(img, f, box) { var r = ratio(f); img.style.scale = r && box > r ? (box / r * 1.015).toFixed(3) : ""; return img; }

  /* Obra seleccionada */
  var works = $$(".work");
  works.forEach(function (a, k) {
    var p = byId[a.dataset.work], f = a.dataset.photo;
    a.href = "#p/" + p.id; a.dataset.open = p.id; a.setAttribute("data-cursor", "");
    var fig = el("figure"); fig.appendChild(pic(f, p.t));
    var cap = el("div", "cap");
    cap.appendChild(el("span", "n", pad(k + 1)));
    cap.appendChild(el("h3", "", p.t));
    cap.appendChild(el("p", "meta", join([p.l, p.a, p.e])));
    cap.appendChild(el("p", "sum", p.d));
    a.appendChild(fig); a.appendChild(cap); a.classList.add("rv");
  });

  /* Portada */
  (function () {
    var figs = $$(".hero-frame figure"), bars = $(".bars"), cap = $(".hero-cap"), i = 0, timer, DUR = 6500;
    function show(n) {
      i = (n + figs.length) % figs.length;
      figs.forEach(function (f, k) { f.classList.toggle("on", k === i); });
      $$("button", bars).forEach(function (b, k) { b.setAttribute("aria-current", "false"); if (k === i) { void b.offsetWidth; b.setAttribute("aria-current", "true"); } });
      var p = byId[figs[i].dataset.p], render = /Infografía/.test($("img", figs[i]).alt);
      $("b", cap).textContent = p.t; $("span", cap).textContent = join([p.l, p.a, render ? "Infografía" : ""]);
      cap.dataset.open = p.id; cap.href = "#p/" + p.id;
    }
    function play() { clearTimeout(timer); if (!still) timer = setTimeout(function () { show(doc.hidden ? i : i + 1); play(); }, DUR); }
    bars.style.setProperty("--dur", DUR + "ms");
    figs.forEach(function (f, k) {
      var b = el("button"); b.type = "button"; b.setAttribute("aria-label", "Imagen " + (k + 1)); b.appendChild(el("i"));
      b.addEventListener("click", function () { show(k); play(); }); bars.appendChild(b);
    });
    show(0); play();
  })();

  /* Archivo: índice o imágenes */
  var catalog = $(".catalog"), filters = $(".filters"), allBtn = $(".all"), peek = $(".peek");
  var cat = "Todos", expanded = false, view = fine && innerWidth > 960 ? "list" : "grid";
  var LIMIT = { list: 12, grid: 9 };
  function filtered() { return P.filter(function (p) { return cat === "Todos" || p.cat === cat; }); }
  function render() {
    var list = filtered(), shown = expanded ? list : list.slice(0, LIMIT[view]);
    peek.classList.remove("on"); catalog.className = "catalog " + view; catalog.textContent = "";
    shown.forEach(function (p, k) {
      var a = el("a", view === "list" ? "row" : "card"); a.href = "#p/" + p.id; a.dataset.open = p.id;
      if (view === "list") {
        a.appendChild(el("span", "n", pad(k + 1)));
        var th = el("span", "th"); th.appendChild(crop(pic(p.f[0], ""), p.f[0], 1.34)); a.appendChild(th);
        a.appendChild(el("strong", "", p.t));
        a.appendChild(el("span", "pl", p.l));
        a.appendChild(el("span", "ct", p.cat));
        a.appendChild(el("span", "yr", p.a || p.e));
      } else {
        a.setAttribute("data-cursor", "");
        var fig = el("figure"); fig.appendChild(crop(pic(p.f[0], p.t), p.f[0], 4 / 3)); a.appendChild(fig);
        a.appendChild(el("strong", "", p.t)); a.appendChild(el("span", "", join([p.l, p.a])));
      }
      catalog.appendChild(a);
    });
    allBtn.hidden = list.length <= LIMIT[view];
    allBtn.textContent = expanded ? "Ver menos" : "Ver los " + list.length + " proyectos";
  }
  function setCat(c) {
    cat = c; expanded = false;
    $$("button", filters).forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.c === c)); }); render();
  }
  ["Todos", "Vivienda", "Reformas", "Locales y oficinas", "Residencial"].forEach(function (c) {
    var b = el("button", "", c); b.type = "button"; b.dataset.c = c; b.setAttribute("aria-pressed", String(c === cat));
    b.appendChild(el("sup", "", String(c === "Todos" ? P.length : P.filter(function (p) { return p.cat === c; }).length)));
    b.addEventListener("click", function () { setCat(c); }); filters.appendChild(b);
  });
  $$("[data-view]").forEach(function (b) {
    b.setAttribute("aria-pressed", String(b.dataset.view === view));
    b.addEventListener("click", function () {
      view = b.dataset.view; expanded = false;
      $$("[data-view]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); render();
    });
  });
  allBtn.addEventListener("click", function () { expanded = !expanded; render(); if (!expanded) $("#proyectos").scrollIntoView(); });
  $$("[data-cat]").forEach(function (a) { a.addEventListener("click", function () { setCat(a.dataset.cat); }); });
  render();

  /* Foto que acompaña al ratón en el índice */
  if (fine) (function () {
    var x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    function loop() {
      cx += (x - cx) * 0.14; cy += (y - cy) * 0.14; peek.style.translate = cx + "px " + cy + "px";
      raf = peek.classList.contains("on") ? requestAnimationFrame(loop) : 0;
    }
    function aim(e) { var w = peek.offsetWidth, h = w / 1.5; x = Math.min(innerWidth - w - 24, Math.max(e.clientX + 48, innerWidth * 0.52)); y = Math.max(16, Math.min(innerHeight - h - 16, e.clientY - h / 2)); }
    catalog.addEventListener("mousemove", function (e) {
      var r = e.target.closest(".row"); if (!r) { peek.classList.remove("on"); return; }
      var f = byId[r.dataset.open].f[0], im = peek.firstElementChild, src = url(f); if (im.getAttribute("src") !== src) { im.src = src; crop(im, f, 1.5); }
      aim(e); if (!peek.classList.contains("on")) { cx = x; cy = y; peek.classList.add("on"); }
      if (!raf) loop();
    });
    catalog.addEventListener("mouseleave", function () { peek.classList.remove("on"); });
    addEventListener("scroll", function () { peek.classList.remove("on"); }, { passive: true });
  })();

  $$(".rv").forEach(watch);

  /* Ficha de proyecto */
  var pv = $(".pv"), body = $(".pv-body"), current = null, pushed = false;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  function plain() { return location.pathname + location.search; }
  function row(dl, k, v) { if (!v) return; var d = el("div"); d.appendChild(el("dt", "", k)); d.appendChild(el("dd", "", v)); dl.appendChild(d); }
  function photoButton(p, f, n, cls) {
    var b = el("button", cls); b.type = "button"; b.setAttribute("aria-label", "Ampliar foto " + (n + 1)); b.setAttribute("data-cursor", "Ampliar");
    b.style.aspectRatio = ratio(f) || 1.5; b.appendChild(pic(f, p.t + ", foto " + (n + 1)));
    b.addEventListener("click", function () { zoom(n); }); return b;
  }
  /* Galería en ritmo editorial: una apaisada grande, dos a la par; las verticales, de dos en dos. */
  function gallery(p, box) {
    var wide = [], tall = [];
    p.f.forEach(function (f, n) { if (n) (ratio(f) ? tall : wide).push([f, n]); });
    var turn = 0;
    while (wide.length || tall.length) {
      if (wide.length && (turn % 2 === 0 || wide.length < 2)) { var w = wide.shift(); box.appendChild(photoButton(p, w[0], w[1], "full")); }
      else if (wide.length) { wide.splice(0, 2).forEach(function (x) { box.appendChild(photoButton(p, x[0], x[1], "half")); }); }
      if (tall.length && (turn % 2 === 1 || !wide.length)) {
        var pair = tall.splice(0, 2);
        pair.forEach(function (x, k) { box.appendChild(photoButton(p, x[0], x[1], "tall " + (pair.length === 1 ? "solo" : k ? "second" : "first"))); });
      }
      turn++;
    }
  }
  function openProject(id, fromHistory) {
    var p = byId[id]; if (!p) return; current = p;
    var list = filtered(); if (list.indexOf(p) < 0) list = P;
    var at = list.indexOf(p), next = list[(at + 1) % list.length], prev = list[(at - 1 + list.length) % list.length];
    body.textContent = "";
    var head = el("div", "wrap g12 pv-head"); head.appendChild(el("p", "label", p.cat));
    var h = el("h2", "", p.t); h.id = "pv-t"; head.appendChild(h); body.appendChild(head);
    var heroWrap = el("div", "wrap"); heroWrap.appendChild(photoButton(p, p.f[0], 0, "pv-hero")); body.appendChild(heroWrap);
    var ph = $(".pv-hero", heroWrap); if (ratio(p.f[0])) ph.classList.add("is-tall"); else ph.style.aspectRatio = "";
    var info = el("div", "wrap g12 pv-info"), dl = el("dl");
    row(dl, "Lugar", p.l); row(dl, "Año", p.a); row(dl, "Estado", p.e); row(dl, "Superficie", p.m); row(dl, "Equipo", p.x);
    var text = el("div", "pv-text"); text.appendChild(el("p", "", p.d));
    var act = el("div", "pv-actions"), ask = el("button", "btn", "Quiero algo así  →"); ask.type = "button";
    var orig = el("a", "u", "Ficha en ircaestudio.com"); orig.href = D.web + p.url; orig.target = "_blank"; orig.rel = "noopener";
    ask.addEventListener("click", function () {
      setTipo(p.cat === "Locales y oficinas" ? "Local u oficina" : p.cat === "Reformas" ? "Reforma o interiorismo" : "Vivienda nueva");
      $("#msg").value = "He visto el proyecto «" + p.t + "» y me gustaría hablar de algo parecido.";
      pv.close(); setTimeout(function () { $("#contacto").scrollIntoView(); }, 60);
    });
    act.appendChild(ask); act.appendChild(orig); text.appendChild(act);
    info.appendChild(dl); info.appendChild(text); body.appendChild(info);
    var gal = el("div", "wrap pv-gal"); gallery(p, gal); body.appendChild(gal);
    var nx = el("button", "pv-next"); nx.type = "button"; nx.appendChild(el("span", "label", "Siguiente proyecto")); nx.appendChild(el("strong", "", next.t));
    var nf = el("figure"); nf.appendChild(crop(pic(next.f[0], ""), next.f[0], 1.5)); nx.appendChild(nf);
    nx.addEventListener("click", function () { openProject(next.id); }); body.appendChild(nx);
    var pb = el("button", "pv-prev", "← Anterior: " + prev.t); pb.type = "button"; pb.addEventListener("click", function () { openProject(prev.id); }); body.appendChild(pb);
    $(".pv-count").textContent = pad(at + 1) + " / " + pad(list.length);
    if (!pv.open) {
      pv.showModal(); doc.body.classList.add("locked");
      if (!fromHistory) { history.pushState(null, "", plain() + "#p/" + p.id); pushed = true; }
    } else history.replaceState(null, "", plain() + "#p/" + p.id);
    pv.scrollTop = 0;
    $(".pv-x").focus({ preventScroll: true });
  }
  pv.addEventListener("close", function () {
    doc.body.classList.remove("locked");
    if (/^#p\//.test(location.hash)) { if (pushed) history.back(); else history.replaceState(null, "", plain()); }
    pushed = false;
  });
  $(".pv-x").addEventListener("click", function () { pv.close(); });
  addEventListener("popstate", function () {
    if (/^#p\//.test(location.hash)) openProject(location.hash.slice(3), true);
    else if (pv.open) { pushed = false; pv.close(); }
  });
  doc.addEventListener("click", function (e) {
    var t = e.target.closest("[data-open]"); if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); openProject(t.dataset.open);
  });
  if (/^#p\//.test(location.hash)) openProject(location.hash.slice(3), true);

  /* Visor de fotos */
  var lb = $(".lb"), lbImg = $("img", lb), idx = 0, x0 = null;
  function paint(n) {
    idx = (n + current.f.length) % current.f.length;
    var f = current.f[idx], r = ratio(f);
    lbImg.className = r ? "v" : ""; lbImg.style.aspectRatio = r || ""; lbImg.src = url(f); lbImg.alt = current.t + ", foto " + (idx + 1);
    $(".lb-c").textContent = current.t + "  ·  " + (idx + 1) + " / " + current.f.length;
  }
  function zoom(n) { paint(n); lb.showModal(); }
  $(".lb-x").addEventListener("click", function () { lb.close(); });
  $(".lb-p").addEventListener("click", function () { paint(idx - 1); });
  $(".lb-n").addEventListener("click", function () { paint(idx + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "FIGURE") lb.close(); });
  lb.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") paint(idx - 1); if (e.key === "ArrowRight") paint(idx + 1); });
  lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) paint(idx + (dx < 0 ? 1 : -1)); x0 = null; });

  /* Menú */
  var hd = $(".hd"), menu = $("#menu"), openBtn = $(".menu-btn"), closeBtn = $(".menu-close");
  function setMenu(open, keepFocus) {
    menu.hidden = !open; openBtn.setAttribute("aria-expanded", String(open));
    doc.body.classList.toggle("locked", open);
    [$("#main"), hd, $(".foot")].forEach(function (n) { n.inert = open; });
    if (!keepFocus) (open ? closeBtn : openBtn).focus({ preventScroll: true });
  }
  openBtn.addEventListener("click", function () { setMenu(true); });
  closeBtn.addEventListener("click", function () { setMenu(false); });
  $$("nav a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false, true); }); });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) setMenu(false); });

  /* Proceso: las fases avanzan con el desplazamiento */
  var method = $(".method"), phases = $$(".phases li"), video = $(".phases video"), phase = -1;
  var pinned = function () { return mq("(min-width: 961px) and (min-height: 620px)"); };
  function setPhase(n) {
    if (n === phase) return; phase = n;
    phases.forEach(function (li, k) { li.classList.toggle("on", k === n); li.classList.toggle("done", k < n); $("button", li).setAttribute("aria-current", k === n ? "step" : "false"); });
  }
  phases.forEach(function (li, k) {
    $("button", li).addEventListener("click", function () {
      if (!pinned()) return;
      var span = method.offsetHeight - innerHeight;
      scrollTo({ top: method.getBoundingClientRect().top + scrollY + span * (k + 0.5) / phases.length, behavior: still ? "auto" : "smooth" });
    });
  });
  if (video) {
    var vio = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { if (!video.src) video.src = url(video.dataset.src); if (!still) { var q = video.play(); if (q) q.catch(function () {}); } else video.preload = "metadata"; }
        else video.pause();
      });
    }, { rootMargin: "200px" }) : null;
    if (vio) vio.observe(method); else video.src = url(video.dataset.src);
  }

  /* Desplazamiento: portada, cabecera, paralaje y proceso */
  var hero = $(".hero"), bar = $(".m-cta"), contact = $("#contacto"), lastY = scrollY, tick = false;
  var navLinks = $$(".hd-nav a");
  function onScroll() {
    tick = false;
    var y = Math.max(0, scrollY), vh = innerHeight;
    if (!still) hero.style.setProperty("--p", Math.min(1, y / (vh * 0.75)).toFixed(3));
    hd.classList.toggle("solid", y > hero.offsetHeight - 90);
    if (Math.abs(y - lastY) > 6) { hd.classList.toggle("away", y > lastY && y > hero.offsetHeight); lastY = y; }
    var m = method.getBoundingClientRect(), span = m.height - vh;
    if (pinned() && span > 0) {
      var t = Math.min(1, Math.max(0, -m.top / span));
      method.style.setProperty("--m", t.toFixed(3)); setPhase(Math.min(phases.length - 1, Math.floor(t * phases.length)));
      if (m.top <= 1 && m.bottom >= vh - 1) hd.classList.add("away");
    }
    if (!still) works.forEach(function (w) {
      var f = w.firstElementChild, r = f.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
      var d = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      f.firstElementChild.style.setProperty("--y", (d * -r.height * 0.05).toFixed(1) + "px");
    });
    var active = "";
    ["proyectos", "proceso", "estudio", "cuaderno", "contacto"].forEach(function (id) { var r = doc.getElementById(id).getBoundingClientRect(); if (r.top < vh * 0.5 && r.bottom > vh * 0.5) active = "#" + id; });
    navLinks.forEach(function (a) { a.setAttribute("aria-current", String(a.getAttribute("href") === active)); });
    bar.classList.toggle("show", y > vh * 0.8 && contact.getBoundingClientRect().top > vh * 0.6);
  }
  function queue() { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  onScroll();

  /* Antes y después */
  (function () {
    var U = "2022/07/ALGECIRAS_REHABILITACION_PROYECTO-DE-URBANIZACION_BLOQUE-DE-VIVIENDAS_";
    var M = "_REFORMA-DE-VIVIENDA-UNIFAMILIAR_ESTADO-";
    var B = "2025/03/REFORMA-INTEGRAL-CALLE-BARBASTRO_";
    var sets = {
      canillejas: { a: [B + "ESTADO-ACTUAL_02.jpg", "Durante la obra"], b: [B + "01.jpg", "Terminado"] },
      mijas: { a: ["2024/06/00" + M + "ANTERIOR_MIJAS.jpg", "Antes"], b: ["2024/06/01" + M + "REFORMADO_MIJAS.jpg", "Después"] },
      algeciras: { a: [U + "ANTIGUA2.jpg", "Antes"], b: [U + "REFORMADO.jpg", "Después"] }
    };
    var was = $(".diptych .was"), is = $(".diptych .is"), line = $(".cmp-text span"), link = $(".cmp-open");
    function fill(fig, d, p) {
      var im = $("img", fig); im.classList.add("swap");
      im.onload = im.onerror = function () { im.classList.remove("swap"); };
      im.src = url(d[0]); im.alt = p.t + ": " + d[1].toLowerCase(); if (im.complete) im.classList.remove("swap");
      $("figcaption", fig).textContent = d[1];
    }
    function show(id) {
      var p = byId[id]; fill(was, sets[id].a, p); fill(is, sets[id].b, p);
      line.textContent = p.d; link.href = "#p/" + id; link.dataset.open = id;
      $$("[data-cmp]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.cmp === id)); });
    }
    $$("[data-cmp]").forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.cmp); }); });
    show("canillejas");
  })();

  /* Cifras */
  if (io) {
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; nio.unobserve(e.target);
        var n = e.target, to = +n.dataset.n, pre = n.dataset.pre || "", t0 = performance.now();
        (function run(t) { var k = Math.max(0, Math.min(1, (t - t0) / 1400)); n.textContent = pre + Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(run); })(t0);
      });
    }, { threshold: 0.6 });
    $$(".facts dt").forEach(function (n) { nio.observe(n); });
  }

  /* Contacto: prepara un correo; no se envía nada desde la página */
  function setTipo(t) { $$("[data-tipo-chips] button").forEach(function (c) { c.setAttribute("aria-pressed", String(c.textContent === t)); }); }
  $$("[data-tipo-chips] button").forEach(function (c) { c.addEventListener("click", function () { setTipo(c.textContent); }); });
  $$("[data-tipo]").forEach(function (a) { a.addEventListener("click", function () { setTipo(a.dataset.tipo); }); });
  $(".req").addEventListener("submit", function (e) {
    e.preventDefault();
    var tipo = $("[data-tipo-chips] [aria-pressed=true]").textContent, msg = $("#msg").value.trim();
    location.href = "mailto:info@ircaestudio.com?subject=" + encodeURIComponent("Proyecto: " + tipo) +
      "&body=" + encodeURIComponent("Hola:\n\nMe gustaría hablar sobre un proyecto (" + tipo.toLowerCase() + ").\n\n" + (msg ? msg + "\n\n" : "") + "Un saludo");
  });

  /* Estudio solar: posición del sol en la latitud de Colmenar Viejo */
  (function () {
    var LAT = 40.66 * Math.PI / 180, face = 180, dec = -23.44, hour = 12, turn = 180, raf = 0;
    var slider = $("#hour"), out = $(".hour output"), playBtn = $(".play"), title = $(".sun-out strong"), text = $(".sun-out p");
    var house = $(".sun-fig .house"), front = $(".sun-fig .front"), orb = $(".sun-fig .orb"), halo = $(".sun-fig .halo"), ray = $(".sun-fig .ray"), path = $(".sun-fig .path");
    function pos(h) {
      var d = dec * Math.PI / 180, H = (h - 12) * 15 * Math.PI / 180;
      var alt = Math.asin(Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H));
      var az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(d) * Math.cos(LAT)) * 180 / Math.PI + 180;
      return { alt: alt * 180 / Math.PI, az: (az + 360) % 360 };
    }
    function hits(s) { return s.alt > 0 && Math.cos((s.az - face) * Math.PI / 180) > 0.02; }
    /* En el plano, el sol se acerca al centro cuanto más alto está. */
    function xy(s) { var r = 176 - Math.max(0, s.alt) * 0.9, a = s.az * Math.PI / 180; return [200 + r * Math.sin(a), 200 - r * Math.cos(a)]; }
    var notes = {
      0: "Es la que más calefacción pide: en invierno no le da el sol y en verano solo a primera y última hora.",
      90: "Sol de mañana, con un calor moderado que se agradece por la tarde. Equilibrada para la mayoría de las casas.",
      180: "La más agradecida en invierno. En verano conviene protegerla con voladizos o toldos.",
      270: "Sol de tarde, justo cuando más calor hace en verano. Pide una buena protección solar."
    };
    var names = { 0: "norte", 90: "este", 180: "sur", 270: "oeste" };
    function hhmm(h) { var m = Math.round(h * 60); return Math.floor(m / 60) + ":" + pad(m % 60); }
    function draw() {
      var s = pos(hour), p = xy(s), up = s.alt > 0, lit = hits(s), total = 0, d = "", pen = false;
      for (var h = 0; h < 24; h += 0.1) { var q = pos(h); if (hits(q)) total += 0.1; if (q.alt > 0) { var c = xy(q); d += (pen ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1); pen = true; } }
      path.setAttribute("d", d);
      [orb, halo].forEach(function (c) { c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.classList.toggle("night", !up); });
      ray.setAttribute("x2", p[0]); ray.setAttribute("y2", p[1]); ray.classList.toggle("off", !lit);
      house.style.transform = "rotate(" + turn + "deg)"; front.classList.toggle("lit", lit);
      out.textContent = hhmm(hour);
      var t = Math.round(total * 2) / 2;
      var head = t < 0.5 ? "Fachada " + names[face] + ": sin sol directo en esta época" : "Fachada " + names[face] + ": unas " + String(t).replace(".", ",") + " horas de sol directo";
      var line = (up ? (lit ? "A las " + hhmm(hour) + " le está dando el sol. " : "A las " + hhmm(hour) + " está en sombra. ") : "A las " + hhmm(hour) + " es de noche. ") + notes[face];
      if (title.textContent !== head) title.textContent = head;
      if (text.textContent !== line) text.textContent = line;
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; playBtn.setAttribute("aria-pressed", "false"); playBtn.textContent = "Recorrer el día"; text.parentNode.setAttribute("aria-live", "polite"); }
    playBtn.addEventListener("click", function () {
      if (raf) { stop(); return; }
      var from = hour > 19.5 || hour < 5.5 ? 5 : hour >= 12 ? 5 : hour, last = 0; hour = from;
      playBtn.setAttribute("aria-pressed", "true"); playBtn.textContent = "Pausar"; text.parentNode.setAttribute("aria-live", "off");
      raf = requestAnimationFrame(function run(now) {
        if (last) hour = Math.min(20, hour + Math.min(50, now - last) / 560); last = now;
        slider.value = hour; draw();
        if (hour >= 20) stop(); else raf = requestAnimationFrame(run);
      });
    });
    $$("[data-ori] button").forEach(function (c) {
      c.addEventListener("click", function () {
        face = +c.dataset.v; turn += ((face - turn) % 360 + 540) % 360 - 180;
        $$("[data-ori] button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); }); draw();
      });
    });
    $$("[data-season] button").forEach(function (c) {
      c.addEventListener("click", function () { dec = +c.dataset.v; $$("[data-season] button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); }); draw(); });
    });
    slider.addEventListener("input", function () { if (raf) stop(); hour = +slider.value; draw(); });
    draw();
  })();

  /* Indicador "Ver" sobre las imágenes */
  if (fine && !still) (function () {
    var c = el("div", "cursor"); c.setAttribute("aria-hidden", "true"); doc.body.appendChild(c); html.classList.add("has-cursor");
    var x = -100, y = -100, cx = x, cy = y, raf = 0;
    function loop() { cx += (x - cx) * 0.24; cy += (y - cy) * 0.24; c.style.transform = "translate(" + cx + "px," + cy + "px)"; raf = c.classList.contains("on") ? requestAnimationFrame(loop) : 0; }
    function point(t) {
      var h = t && t.closest ? t.closest("[data-cursor]") : null;
      /* Los diálogos van en la capa superior: el indicador tiene que vivir dentro para verse. */
      var host = (t && t.closest && t.closest("dialog")) || doc.body; if (c.parentNode !== host) host.appendChild(c);
      if (h) { c.textContent = h.getAttribute("data-cursor") || "Ver"; if (!c.classList.contains("on")) { cx = x; cy = y; c.classList.add("on"); } if (!raf) loop(); }
      else c.classList.remove("on");
    }
    addEventListener("mousemove", function (e) { x = e.clientX; y = e.clientY; point(e.target); }, { passive: true });
    addEventListener("scroll", function () { if (c.classList.contains("on")) point(doc.elementFromPoint(x, y)); }, { passive: true, capture: true });
    doc.addEventListener("click", function (e) { setTimeout(function () { point(doc.elementFromPoint(e.clientX, e.clientY)); }, 30); });
    html.addEventListener("mouseleave", function () { c.classList.remove("on"); });
  })();
})();
