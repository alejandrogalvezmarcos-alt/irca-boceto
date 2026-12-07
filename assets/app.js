/* Irca Estudio · propuesta de diseño.
   Todo el contenido vive en /contenido como archivos .md (ver CLAUDE.md).
   Este archivo los lee al abrir la página y monta la web; no hace falta compilar nada. */
(function () {
  "use strict";
  var doc = document, html = doc.documentElement;
  html.classList.add("js");
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };
  var mq = function (q) { return window.matchMedia && matchMedia(q).matches; };
  var still = mq("(prefers-reduced-motion: reduce)"), fine = mq("(hover: hover) and (pointer: fine)");
  var REVISAR = /[?&]revisar(=|&|$)/.test(location.search), avisos = [];
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var join = function (a) { return a.filter(Boolean).join(" · "); };
  function aviso(m) { avisos.push(m); if (window.console) console.warn("[irca] " + m); }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function plainText(s) { return String(s || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, ""); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim(); }

  /* ================= 1. Lector de contenido ================= */

  /* Cabecera tipo YAML, versión sencilla: «clave: valor», listas con «- » y listas de fichas con sangría. */
  function yaml(text) {
    var L = text.split("\n").map(function (raw) { return { ind: raw.search(/\S|$/), s: raw.trim() }; })
      .filter(function (l) { return l.s && l.s.charAt(0) !== "#"; });
    var i = 0, dash = function (l) { return l.s === "-" || l.s.indexOf("- ") === 0; };
    function scalar(v) {
      v = v.trim();
      if (/^".*"$|^'.*'$/.test(v)) return v.slice(1, -1);
      if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(",").map(scalar).filter(function (x) { return x !== ""; });
      return v;
    }
    function block(min) {
      if (i >= L.length || L[i].ind < min) return null;
      var base = L[i].ind, m;
      if (dash(L[i])) {
        var arr = [];
        while (i < L.length && L[i].ind === base && dash(L[i])) {
          var rest = L[i].s.slice(1).trim();
          if (/^[\wÀ-ÿ][\wÀ-ÿ _-]*:(\s|$)/.test(rest)) { L[i] = { ind: base + 2, s: rest }; arr.push(block(base + 1)); }
          else { i++; arr.push(rest === "" ? block(base + 1) : scalar(rest)); }
        }
        return arr;
      }
      var obj = {};
      while (i < L.length && L[i].ind === base && !dash(L[i])) {
        m = /^([^\s:][^:]*?):(?:\s+(.*))?$/.exec(L[i].s); i++;
        if (!m) continue;
        var key = m[1].trim(), val = m[2];
        if (val === undefined || val === "") {
          obj[key] = i < L.length && (L[i].ind > base || (L[i].ind === base && dash(L[i]))) ? block(L[i].ind) : "";
        } else if (val === "|" || val === ">") {
          var lines = []; while (i < L.length && L[i].ind > base) lines.push(L[i++].s);
          obj[key] = lines.join(val === "|" ? "\n" : " ");
        } else obj[key] = scalar(val);
      }
      return obj;
    }
    return block(0) || {};
  }
  function front(text) {
    text = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
    var m = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(\n|$)/.exec(text);
    return m ? { data: yaml(m[1]), body: text.slice(m[0].length) } : { data: {}, body: text };
  }
  function mes(v) { var m = /^(\d{4})-(\d{1,2})/.exec(String(v || "")); return m ? ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][+m[2] - 1] + " " + m[1] : String(v || ""); }
  function list(v) { return Array.isArray(v) ? v : v ? [v] : []; }

  /* Fotos: «https://...» (web antigua) o el nombre de un archivo de la carpeta del proyecto.
     Notas tras «|»: vertical · recorte 0.75 (foto con márgenes blancos) · infografía · o un pie de foto. */
  function ruta(file, base) {
    file = String(file).trim();
    if (/^https?:\/\//i.test(file)) { try { return encodeURI(decodeURI(file)); } catch (e) { return encodeURI(file); } }
    return base + file.replace(/^\.?\//, "").split("/").map(encodeURIComponent).join("/");
  }
  function foto(line, base) {
    var parts = String(line).split("|").map(function (s) { return s.trim(); });
    var f = { src: ruta(parts.shift(), base), r: 0, tall: false, render: false, cap: "" };
    parts.forEach(function (n) {
      var m = /^recorte\s+([\d.,]+)$/i.exec(n);
      if (m) { f.r = parseFloat(m[1].replace(",", ".")) || 0; f.tall = !!f.r; }
      else if (/^vertical$/i.test(n)) f.tall = true;
      else if (/^infograf[ií]a$/i.test(n)) f.render = true;
      else if (n) f.cap = n;
    });
    f.box = f.r || (f.tall ? 0.75 : 0);
    return f;
  }

  /* Texto: párrafos, ## títulos, listas con «- », **negrita**, *cursiva*, [enlaces](...) y ![pie](foto.jpg).
     Lo que va bajo «## Diario de obra» se convierte en entradas (cada «### ...» es una). */
  function inline(s) {
    return esc(s)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, t, u) {
        var ok = /^(https?:|mailto:|tel:|#)/i.test(u) ? u : "#", ext = /^https?:/i.test(ok);
        return '<a class="u" href="' + ok + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + t + "</a>";
      })
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  }
  function texto(src, base) {
    var blocks = [], para = [], items = [];
    function flush() {
      if (para.length) { blocks.push({ t: "p", s: para.join(" ") }); para = []; }
      if (items.length) { blocks.push({ t: "ul", items: items }); items = []; }
    }
    src.split("\n").forEach(function (raw) {
      var s = raw.trim(), m;
      if (!s) { flush(); return; }
      if ((m = /^(#{1,4})\s+(.+)$/.exec(s))) { flush(); blocks.push({ t: "h", n: m[1].length, s: m[2].trim() }); return; }
      if ((m = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(s))) { flush(); var f = foto(m[2], base); if (m[1]) f.cap = m[1]; blocks.push({ t: "img", f: f }); return; }
      if ((m = /^[-*]\s+(.+)$/.exec(s))) { if (para.length) flush(); items.push(m[1]); return; }
      if (items.length) flush();
      para.push(s);
    });
    flush();
    var out = { intro: "", cuerpo: [], diario: [], fotos: [] }, inDiary = false, entry = null;
    blocks.forEach(function (b) {
      if (b.t === "img") out.fotos.push(b.f);
      if (b.t === "h" && b.n === 1) return;
      if (b.t === "h" && b.n === 2) { inDiary = /diario/i.test(b.s); entry = null; if (!inDiary) out.cuerpo.push(b); return; }
      if (inDiary) {
        if (b.t === "h") { entry = { titulo: b.s, bloques: [] }; out.diario.push(entry); return; }
        if (!entry) { entry = { titulo: "", bloques: [] }; out.diario.push(entry); }
        entry.bloques.push(b); return;
      }
      if (!out.intro && b.t === "p" && !out.cuerpo.length) { out.intro = b.s; return; }
      out.cuerpo.push(b);
    });
    return out;
  }

  var FASES = { propuesta: "Propuesta", proyecto: "En proyecto", licencia: "En licencia", obra: "En obra", terminado: "Terminado" };
  var PASOS = ["proyecto", "licencia", "obra", "terminado"];
  var PASO = { proyecto: "Proyecto", licencia: "Licencia", obra: "Obra", terminado: "Entrega" };
  function fase(v, id) {
    var s = norm(v);
    if (!s) return "terminado";
    if (/obra|ejecucion|construccion/.test(s) && !/terminad|acabad/.test(s)) return "obra";
    if (/licencia|tramit/.test(s)) return "licencia";
    if (/proyecto|diseno|anteproyecto/.test(s)) return "proyecto";
    if (/propuesta|concurso/.test(s)) return "propuesta";
    if (/terminad|acabad|ejecutad|entregad|hecho/.test(s)) return "terminado";
    aviso(id + ": la fase «" + v + "» no se reconoce (usa proyecto, licencia, obra, terminado o propuesta)");
    return "terminado";
  }

  function proyecto(id, text) {
    var fm = front(text), d = fm.data, base = "contenido/proyectos/" + id + "/";
    var t = texto(fm.body, base);
    var p = {
      id: id, t: d.titulo || id, cat: d.tipo || "", l: d.lugar || "", a: d["año"] || d.ano || "",
      m: d.superficie || "", x: d.equipo || "", url: d.ficha_original || "", fase: fase(d.fase, id),
      act: d.actualizado || "", f: list(d.fotos).map(function (x) { return foto(x, base); }),
      d: plainText(t.intro), cuerpo: t.cuerpo, diario: t.diario, extra: t.fotos
    };
    p.e = FASES[p.fase];
    p.todas = p.f.concat(p.extra);
    if (!d.titulo) aviso(id + ": falta «titulo»");
    if (!d.tipo) aviso(id + ": falta «tipo»");
    if (!p.f.length) {
      if (p.extra.length) p.f = [p.extra[0]];
      else { aviso(id + ": no tiene fotos"); return null; }
    }
    var mm = /^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/.exec(d.mapa || "");
    if (mm) p.geo = [+mm[1], +mm[2]]; else if (d.mapa) aviso(id + ": «mapa» debe ser «latitud, longitud»");
    if (d.transformacion && typeof d.transformacion === "object") {
      var tr = d.transformacion, pick = function (v) {
        var parts = String(v || "").split("|"), n = parseInt(parts[0], 10) - 1;
        return p.f[n] ? { f: p.f[n], cap: (parts[1] || "").trim() } : null;
      };
      var a = pick(tr.antes), b = pick(tr.despues);
      if (a && b) p.trans = { nombre: tr.nombre || p.l, a: a, b: b };
      else aviso(id + ": «transformacion» apunta a fotos que no existen");
    }
    return p;
  }

  function leer(r) {
    return fetch(r, { cache: "no-cache" }).then(function (x) {
      if (!x.ok) throw new Error(r + " no se encuentra (" + x.status + ")");
      return x.text();
    });
  }
  function ref(s) {
    var m = /^\s*([^\s(]+)\s*(?:\(\s*foto\s*(\d+)\s*\))?/i.exec(String(s || ""));
    return { id: m ? m[1] : "", n: m && m[2] ? +m[2] - 1 : 0 };
  }
  function cargar() {
    return Promise.all([leer("contenido/indice.md"), leer("contenido/estudio.md")]).then(function (t) {
      var ind = front(t[0]).data, est = front(t[1]).data, refs = list(ind.proyectos).map(ref);
      return Promise.all(refs.map(function (r) {
        return leer("contenido/proyectos/" + r.id + "/ficha.md").then(function (tx) { return proyecto(r.id, tx); }, function (e) { aviso(e.message); return null; });
      })).then(function (ps) { return { P: ps.filter(Boolean), ind: ind, est: est }; });
    });
  }

  /* ================= 2. La página ================= */

  function start(C) {
    var P = C.P, E = C.est || {}, I = C.ind || {}, byId = {};
    P.forEach(function (p) { byId[p.id] = p; });
    var K = E.contacto || {};
    var SERV = list(E.servicios).filter(function (s) { return s && s.titulo; });
    function pic(f, alt, lazy) { var i = doc.createElement("img"); if (lazy !== false) i.loading = "lazy"; i.decoding = "async"; i.alt = alt || ""; i.src = f.src; return i; }
    function crop(img, f, box) { img.style.scale = f.r && box > f.r ? (box / f.r * 1.015).toFixed(3) : ""; return img; }
    function pick(list_, max, where) {
      return list(list_).map(ref).filter(function (r) {
        if (!byId[r.id]) { aviso(where + ": «" + r.id + "» no está en la lista de proyectos"); return false; }
        if (!byId[r.id].f[r.n]) { aviso(where + ": «" + r.id + "» no tiene foto " + (r.n + 1)); r.n = 0; }
        return true;
      }).slice(0, max || 99).map(function (r) { return { p: byId[r.id], f: byId[r.id].f[r.n] }; });
    }
    function servFor(cat) { for (var k = 0; k < SERV.length; k++) if (list(SERV[k].tipo).map(norm).indexOf(norm(cat)) >= 0) return SERV[k].titulo; return ""; }
    function tel(n) { return "tel:+34" + String(n).replace(/\D/g, ""); }

    $$("img[data-src]").forEach(function (i) { i.src = ruta(i.dataset.src, ""); });

    /* Datos de contacto en todos los sitios donde aparecen */
    $$("[data-dato]").forEach(function (n) {
      var k = n.dataset.dato, v = K[k]; if (!v) return;
      if (/^telefono/.test(k)) { if (!n.dataset.keep) n.textContent = v; n.href = tel(v); }
      else if (k === "email") { if (n.tagName === "A") n.href = "mailto:" + v; if (!n.dataset.keep) n.textContent = v; }
      else if (k === "instagram" || k === "facebook") n.href = v;
      else n.textContent = v;
    });
    var mail = K.email || "info@ircaestudio.com";

    /* Frase de portada */
    var lines = list(E.portada);
    if (lines.length) {
      var h1 = $(".hero h1"); h1.textContent = "";
      lines.forEach(function (s, k) { var sp = el("span"); if (k === lines.length - 1 && lines.length > 1) sp.appendChild(el("em", "", s)); else sp.textContent = s; h1.appendChild(sp); });
    }

    /* Entrada de marca, una vez por sesión */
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

    var io = "IntersectionObserver" in window && !still ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.04, rootMargin: "0px 0px -4% 0px" }) : null;
    function watch(n) { if (io) io.observe(n); else n.classList.add("in"); }

    /* Portada */
    (function () {
      var frame = $(".hero-frame"), bars = $(".bars"), cap = $(".hero-cap"), i = 0, timer, DUR = 6500;
      var items = pick(I.portada, 6, "portada"); if (!items.length) items = P.slice(0, 1).map(function (p) { return { p: p, f: p.f[0] }; });
      items.forEach(function (it, k) {
        var fig = el("figure", k ? "" : "on"); fig.dataset.p = it.p.id;
        var im = pic(it.f, it.p.t + (it.f.render ? ", infografía" : ""), false); if (!k) im.fetchPriority = "high";
        fig.appendChild(im); frame.appendChild(fig);
      });
      var figs = $$("figure", frame);
      function show(n) {
        i = (n + figs.length) % figs.length;
        figs.forEach(function (f, k) { f.classList.toggle("on", k === i); });
        $$("button", bars).forEach(function (b, k) { b.setAttribute("aria-current", "false"); if (k === i) { void b.offsetWidth; b.setAttribute("aria-current", "true"); } });
        var it = items[i];
        $("b", cap).textContent = it.p.t; $("span", cap).textContent = join([it.p.l, it.p.a, it.f.render ? "Infografía" : ""]);
        cap.dataset.open = it.p.id; cap.href = "#p/" + it.p.id;
      }
      function play() { clearTimeout(timer); if (!still && figs.length > 1) timer = setTimeout(function () { show(doc.hidden ? i : i + 1); play(); }, DUR); }
      bars.style.setProperty("--dur", DUR + "ms");
      if (figs.length > 1) figs.forEach(function (f, k) {
        var b = el("button"); b.type = "button"; b.setAttribute("aria-label", "Imagen " + (k + 1)); b.appendChild(el("i"));
        b.addEventListener("click", function () { show(k); play(); }); bars.appendChild(b);
      });
      show(0); play();
    })();

    /* Obra seleccionada: 6 huecos con forma fija */
    var works = [];
    (function () {
      var box = $(".works"), slots = ["w-a", "w-b", "w-c", "w-d", "w-e", "w-f"], fit = [1.5, 0.8, 1.5, 16 / 8.4, 1.5, 0.75];
      var items = pick(I.destacados, 6, "destacados");
      if (items.length && items.length !== 6) aviso("destacados: hay " + items.length + " y el diseño tiene 6 huecos");
      if (!items.length) { $(".featured").hidden = true; return; }
      items.forEach(function (it, k) {
        var p = it.p, a = el("a", "work rv " + slots[k]); a.href = "#p/" + p.id; a.dataset.open = p.id; a.setAttribute("data-cursor", "");
        var fig = el("figure"); fig.appendChild(crop(pic(it.f, p.t), it.f, fit[k])); a.appendChild(fig);
        var c = el("div", "cap");
        c.appendChild(el("span", "n", pad(k + 1))); c.appendChild(el("h3", "", p.t));
        c.appendChild(el("p", "meta", join([p.l, p.a, p.fase === "terminado" ? "" : p.e]))); c.appendChild(el("p", "sum", p.d));
        a.appendChild(c); box.appendChild(a); works.push(a);
      });
    })();

    /* En marcha */
    (function () {
      var sec = $(".live"), track = $(".live-track");
      var rank = { obra: 0, licencia: 1, proyecto: 2 };
      var live = P.filter(function (p) { return p.fase in rank; }).sort(function (a, b) {
        return String(b.act).localeCompare(String(a.act)) || rank[a.fase] - rank[b.fase];
      });
      if (!live.length) { sec.hidden = true; $$('a[href="#en-marcha"]').forEach(function (a) { a.hidden = true; }); return; }
      $(".live-count").textContent = live.length === 1 ? "1 proyecto en curso" : live.length + " proyectos en curso";
      live.forEach(function (p) {
        var news = p.diario[0], nf = null;
        if (news) news.bloques.some(function (b) { if (b.t === "img") { nf = b.f; return true; } return false; });
        var a = el("a", "lv"); a.href = "#p/" + p.id; a.dataset.open = p.id; a.setAttribute("role", "listitem"); a.setAttribute("data-cursor", "");
        var fig = el("figure"), f = nf || p.f[0]; fig.appendChild(crop(pic(f, p.t), f, 1.25));
        fig.appendChild(el("span", "lv-tag", p.e)); a.appendChild(fig);
        var b = el("div", "lv-body");
        b.appendChild(el("p", "lv-meta", join([p.l, p.cat])));
        b.appendChild(el("h3", "", p.t));
        var ol = el("ol", "steps"), at = PASOS.indexOf(p.fase);
        PASOS.forEach(function (s, k) { var li = el("li", k < at ? "done" : k === at ? "now" : "", PASO[s]); ol.appendChild(li); });
        ol.setAttribute("aria-label", "Fase actual: " + p.e); b.appendChild(ol);
        if (news && news.titulo) { var nw = el("p", "lv-news"); nw.appendChild(el("span", "", "Última novedad" + (p.act ? " · " + mes(p.act) : ""))); nw.appendChild(doc.createTextNode(news.titulo)); b.appendChild(nw); }
        a.appendChild(b); track.appendChild(a);
      });
      var prev = $(".live-prev"), next = $(".live-next");
      function step(d) { var c = $(".lv", track); track.scrollBy({ left: d * (c ? c.offsetWidth + 24 : 300), behavior: still ? "auto" : "smooth" }); }
      prev.addEventListener("click", function () { step(-1); }); next.addEventListener("click", function () { step(1); });
      function ends() { prev.disabled = track.scrollLeft < 8; next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8; }
      track.addEventListener("scroll", ends, { passive: true }); addEventListener("resize", ends); ends();
    })();

    /* Qué hacemos */
    (function () {
      var box = $(".do-list"); if (!SERV.length) { $(".do").hidden = true; return; }
      SERV.forEach(function (s, k) {
        var ts = list(s.tipo).map(norm), ps = P.filter(function (p) { return ts.indexOf(norm(p.cat)) >= 0; });
        var li = el("li", "rv"), a = el("a");
        if (ps.length) { a.href = "#proyectos"; a.dataset.cat = list(s.tipo).join(","); } else { a.href = "#contacto"; a.dataset.tipo = s.titulo; }
        a.appendChild(el("span", "n", pad(k + 1)));
        a.appendChild(el("h3", "", s.titulo));
        a.appendChild(el("p", "", s.texto || ""));
        var th = el("span", "do-th");
        ps.slice(0, 3).forEach(function (p) { th.appendChild(crop(pic(p.f[0], ""), p.f[0], 1)); });
        a.appendChild(th);
        a.appendChild(el("span", "go", ps.length ? (ps.length === 1 ? "1 proyecto" : ps.length + " proyectos") : "Cuéntanos"));
        li.appendChild(a); box.appendChild(li);
      });
    })();

    /* Archivo: índice o imágenes */
    var catalog = $(".catalog"), filters = $(".filters"), allBtn = $(".all"), peek = $(".peek");
    var cat = "Todos", expanded = false, view = fine && innerWidth > 960 ? "list" : "grid";
    var LIMIT = { list: 12, grid: 9 };
    var TIPOS = list(E.tipos).slice();
    P.forEach(function (p) { if (p.cat && TIPOS.map(norm).indexOf(norm(p.cat)) < 0) { aviso(p.id + ": el tipo «" + p.cat + "» no está en la lista «tipos» de estudio.md"); TIPOS.push(p.cat); } });
    function cats() { return cat.split(",").map(norm); }
    function filtered() { var c = cats(); return P.filter(function (p) { return cat === "Todos" || c.indexOf(norm(p.cat)) >= 0; }); }
    function render() {
      var lst = filtered(), shown = expanded ? lst : lst.slice(0, LIMIT[view]);
      peek.classList.remove("on"); catalog.className = "catalog " + view; catalog.textContent = "";
      shown.forEach(function (p, k) {
        var a = el("a", view === "list" ? "row" : "card"); a.href = "#p/" + p.id; a.dataset.open = p.id;
        if (view === "list") {
          a.appendChild(el("span", "n", pad(k + 1)));
          var th = el("span", "th"); th.appendChild(crop(pic(p.f[0], ""), p.f[0], 1.34)); a.appendChild(th);
          a.appendChild(el("strong", "", p.t));
          a.appendChild(el("span", "pl", p.l));
          a.appendChild(el("span", "ct", p.cat));
          var yr = el("span", "yr", p.fase === "terminado" ? p.a : p.e); if (p.fase !== "terminado") yr.classList.add("live-yr"); a.appendChild(yr);
        } else {
          a.setAttribute("data-cursor", "");
          var fig = el("figure"); fig.appendChild(crop(pic(p.f[0], p.t), p.f[0], 4 / 3)); a.appendChild(fig);
          a.appendChild(el("strong", "", p.t)); a.appendChild(el("span", "", join([p.l, p.fase === "terminado" ? p.a : p.e])));
        }
        catalog.appendChild(a);
      });
      allBtn.hidden = lst.length <= LIMIT[view];
      allBtn.textContent = expanded ? "Ver menos" : "Ver los " + lst.length + " proyectos";
    }
    function setCat(c) {
      cat = c; expanded = false;
      var c2 = cats(); $$("button", filters).forEach(function (x) { x.setAttribute("aria-pressed", String(c2.indexOf(norm(x.dataset.c)) >= 0)); }); render();
    }
    ["Todos"].concat(TIPOS).forEach(function (c) {
      var n = c === "Todos" ? P.length : P.filter(function (p) { return norm(p.cat) === norm(c); }).length; if (!n) return;
      var b = el("button", "", c); b.type = "button"; b.dataset.c = c; b.setAttribute("aria-pressed", String(c === cat));
      b.appendChild(el("sup", "", String(n)));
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
    doc.addEventListener("click", function (e) { var a = e.target.closest("[data-cat]"); if (a) setCat(a.dataset.cat); });
    render();

    if (fine) (function () {
      var x = 0, y = 0, cx = 0, cy = 0, raf = 0;
      function loop() { cx += (x - cx) * 0.14; cy += (y - cy) * 0.14; peek.style.translate = cx + "px " + cy + "px"; raf = peek.classList.contains("on") ? requestAnimationFrame(loop) : 0; }
      function aim(e) { var w = peek.offsetWidth, h = w / 1.5; x = Math.min(innerWidth - w - 24, Math.max(e.clientX + 48, innerWidth * 0.52)); y = Math.max(16, Math.min(innerHeight - h - 16, e.clientY - h / 2)); }
      catalog.addEventListener("mousemove", function (e) {
        var r = e.target.closest(".row"); if (!r) { peek.classList.remove("on"); return; }
        var f = byId[r.dataset.open].f[0], im = peek.firstElementChild; if (im.getAttribute("src") !== f.src) { im.src = f.src; crop(im, f, 1.5); }
        aim(e); if (!peek.classList.contains("on")) { cx = x; cy = y; peek.classList.add("on"); }
        if (!raf) loop();
      });
      catalog.addEventListener("mouseleave", function () { peek.classList.remove("on"); });
      addEventListener("scroll", function () { peek.classList.remove("on"); }, { passive: true });
    })();

    /* Ficha de proyecto */
    var pv = $(".pv"), body = $(".pv-body"), current = null, pushed = false;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    function plain() { return location.pathname + location.search; }
    function row(dl, k, v) { if (!v) return; var d = el("div"); d.appendChild(el("dt", "", k)); d.appendChild(el("dd", "", v)); dl.appendChild(d); }
    function photoButton(p, f, cls) {
      var n = p.todas.indexOf(f), b = el("button", cls); b.type = "button"; b.setAttribute("aria-label", "Ampliar foto " + (n + 1)); b.setAttribute("data-cursor", "Ampliar");
      b.style.aspectRatio = f.box || 1.5; b.appendChild(pic(f, f.cap || p.t + ", foto " + (n + 1)));
      b.addEventListener("click", function () { zoom(n); }); return b;
    }
    function gallery(p, box, fotos) {
      var wide = [], tall = [], turn = 0;
      fotos.forEach(function (f) { (f.tall ? tall : wide).push(f); });
      while (wide.length || tall.length) {
        if (wide.length && (turn % 2 === 0 || wide.length < 2)) box.appendChild(photoButton(p, wide.shift(), "full"));
        else if (wide.length) wide.splice(0, 2).forEach(function (f) { box.appendChild(photoButton(p, f, "half")); });
        if (tall.length && (turn % 2 === 1 || !wide.length)) {
          var pair = tall.splice(0, 2);
          pair.forEach(function (f, k) { box.appendChild(photoButton(p, f, "tall " + (pair.length === 1 ? "solo" : k ? "second" : "first"))); });
        }
        turn++;
      }
    }
    function blocks(p, host, bl) {
      bl.forEach(function (b) {
        if (b.t === "p") { var x = el("p"); x.innerHTML = inline(b.s); host.appendChild(x); }
        else if (b.t === "h") host.appendChild(el(b.n === 2 ? "h3" : "h4", "", plainText(b.s)));
        else if (b.t === "ul") { var ul = el("ul"); b.items.forEach(function (s) { var li = el("li"); li.innerHTML = inline(s); ul.appendChild(li); }); host.appendChild(ul); }
        else if (b.t === "img") { var fg = el("figure", "md-img"); fg.appendChild(photoButton(p, b.f, "")); if (b.f.cap) fg.appendChild(el("figcaption", "", b.f.cap)); host.appendChild(fg); }
      });
    }
    function openProject(id, fromHistory) {
      var p = byId[id]; if (!p) return; current = p;
      var lst = filtered(); if (lst.indexOf(p) < 0) lst = P;
      var at = lst.indexOf(p), next = lst[(at + 1) % lst.length], prev = lst[(at - 1 + lst.length) % lst.length];
      body.textContent = "";
      var head = el("div", "wrap g12 pv-head"); head.appendChild(el("p", "label", p.cat));
      var h = el("h2", "", p.t); h.id = "pv-t"; head.appendChild(h); body.appendChild(head);
      var heroWrap = el("div", "wrap"), ph = photoButton(p, p.f[0], "pv-hero"); heroWrap.appendChild(ph); body.appendChild(heroWrap);
      if (p.f[0].tall) ph.classList.add("is-tall"); else ph.style.aspectRatio = "";
      var info = el("div", "wrap g12 pv-info"), dl = el("dl");
      row(dl, "Lugar", p.l); row(dl, "Año", p.a); row(dl, "Estado", p.e); row(dl, "Superficie", p.m); row(dl, "Equipo", p.x);
      var text = el("div", "pv-text");
      if (p.fase !== "terminado" && p.fase !== "propuesta") {
        var ol = el("ol", "steps"), k0 = PASOS.indexOf(p.fase);
        PASOS.forEach(function (s, k) { ol.appendChild(el("li", k < k0 ? "done" : k === k0 ? "now" : "", PASO[s])); });
        text.appendChild(ol);
      }
      var intro = el("p", "pv-intro"); intro.innerHTML = inline(p.d); text.appendChild(intro);
      if (p.cuerpo.length) { var more = el("div", "md"); blocks(p, more, p.cuerpo); text.appendChild(more); }
      var act = el("div", "pv-actions"), ask = el("button", "btn", "Quiero algo así  →"); ask.type = "button";
      ask.addEventListener("click", function () {
        setTipo(servFor(p.cat) || (SERV[0] && SERV[0].titulo));
        $("#msg").value = "He visto el proyecto «" + p.t + "» y me gustaría hablar de algo parecido.";
        pv.close(); setTimeout(function () { $("#contacto").scrollIntoView(); }, 60);
      });
      act.appendChild(ask);
      if (p.url) { var orig = el("a", "u", "Ficha en ircaestudio.com"); orig.href = p.url; orig.target = "_blank"; orig.rel = "noopener"; act.appendChild(orig); }
      text.appendChild(act);
      info.appendChild(dl); info.appendChild(text); body.appendChild(info);
      if (p.diario.length) {
        var dsec = el("section", "wrap diary"), dh = el("div", "g12 diary-head");
        dh.appendChild(el("p", "label", "Diario de obra")); dh.appendChild(el("h3", "", p.diario.length === 1 ? "1 entrada" : p.diario.length + " entradas, de la más reciente a la primera"));
        dsec.appendChild(dh);
        p.diario.forEach(function (en) {
          var art = el("article", "g12"), t = el("h4", "", plainText(en.titulo)), c = el("div", "diary-body");
          blocks(p, c, en.bloques); art.appendChild(t); art.appendChild(c); dsec.appendChild(art);
        });
        body.appendChild(dsec);
      }
      var gal = el("div", "wrap pv-gal"); gallery(p, gal, p.f.slice(1)); body.appendChild(gal);
      var nx = el("button", "pv-next"); nx.type = "button"; nx.appendChild(el("span", "label", "Siguiente proyecto")); nx.appendChild(el("strong", "", next.t));
      var nf = el("figure"); nf.appendChild(crop(pic(next.f[0], ""), next.f[0], 1.5)); nx.appendChild(nf);
      nx.addEventListener("click", function () { openProject(next.id); }); body.appendChild(nx);
      var pb = el("button", "pv-prev", "← Anterior: " + prev.t); pb.type = "button"; pb.addEventListener("click", function () { openProject(prev.id); }); body.appendChild(pb);
      $(".pv-count").textContent = pad(at + 1) + " / " + pad(lst.length);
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

    /* Visor de fotos */
    var lb = $(".lb"), lbImg = $("img", lb), idx = 0, x0 = null;
    function paint(n) {
      var all = current.todas; idx = (n + all.length) % all.length;
      var f = all[idx];
      lbImg.className = f.r ? "v" : ""; lbImg.style.aspectRatio = f.r || ""; lbImg.src = f.src; lbImg.alt = f.cap || current.t + ", foto " + (idx + 1);
      $(".lb-c").textContent = join([current.t, f.cap]) + "  ·  " + (idx + 1) + " / " + all.length;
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
    var calm = html.classList.contains("calm");   // v5: las fases cambian al pulsarlas, sin fijar la pantalla
    var pinned = function () { return !calm && mq("(min-width: 961px) and (min-height: 620px)"); };
    function setPhase(n) {
      if (n === phase) return; phase = n;
      phases.forEach(function (li, k) { li.classList.toggle("on", k === n); li.classList.toggle("done", k < n); $("button", li).setAttribute("aria-current", k === n ? "step" : "false"); });
    }
    phases.forEach(function (li, k) {
      $("button", li).addEventListener("click", function () {
        if (calm) { setPhase(k); return; }
        if (!pinned()) return;
        var span = method.offsetHeight - innerHeight;
        scrollTo({ top: method.getBoundingClientRect().top + scrollY + span * (k + 0.5) / phases.length, behavior: still ? "auto" : "smooth" });
      });
    });
    if (calm) setPhase(0);
    if (video) {
      var vsrc = ruta(video.dataset.src, "");
      var vio = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { if (!video.src) video.src = vsrc; if (!still) { var q = video.play(); if (q) q.catch(function () {}); } else video.preload = "metadata"; }
          else video.pause();
        });
      }, { rootMargin: "200px" }) : null;
      if (vio) vio.observe(method); else video.src = vsrc;
    }

    /* Antes y después: proyectos con «transformacion» en su ficha */
    (function () {
      var sets = P.filter(function (p) { return p.trans; }), tabs = $(".compare .tabs");
      if (!sets.length) { $(".compare").hidden = true; return; }
      var was = $(".diptych .was"), is = $(".diptych .is"), line = $(".cmp-text span"), link = $(".cmp-open");
      function fill(fig, d, p, fallback) {
        var im = $("img", fig); im.classList.add("swap");
        im.onload = im.onerror = function () { im.classList.remove("swap"); };
        crop(im, d.f, fig === was ? 1.5 : 1.5); im.src = d.f.src; im.alt = p.t + ": " + (d.cap || fallback).toLowerCase(); if (im.complete) im.classList.remove("swap");
        $("figcaption", fig).textContent = d.cap || fallback;
      }
      function show(id) {
        var p = byId[id]; fill(was, p.trans.a, p, "Antes"); fill(is, p.trans.b, p, "Después");
        line.textContent = p.d; link.href = "#p/" + id; link.dataset.open = id;
        $$("button", tabs).forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.cmp === id)); });
      }
      sets.forEach(function (p) {
        var b = el("button", "", p.trans.nombre); b.type = "button"; b.dataset.cmp = p.id;
        b.addEventListener("click", function () { show(p.id); }); tabs.appendChild(b);
      });
      show(sets[0].id);
    })();

    /* Cifras */
    (function () {
      var box = $(".facts"), cf = list(E.cifras);
      if (cf.length) {
        box.textContent = "";
        cf.forEach(function (c) {
          var raw = String(c.numero || ""), d = el("div"), dt = el("dt"), m;
          if (norm(raw) === "auto") raw = String(P.length);
          m = /^(\D*)(\d+)(.*)$/.exec(raw);
          dt.textContent = raw; if (m) { dt.dataset.n = m[2]; dt.dataset.pre = m[1]; dt.dataset.post = m[3]; }
          d.appendChild(dt); d.appendChild(el("dd", "", c.texto || "")); box.appendChild(d);
        });
      }
      if (!io) return;
      var nio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return; nio.unobserve(e.target);
          var n = e.target, to = +n.dataset.n, pre = n.dataset.pre || "", post = n.dataset.post || "", t0 = performance.now();
          (function run(t) { var k = Math.max(0, Math.min(1, (t - t0) / 1400)); n.textContent = pre + Math.round(to * (1 - Math.pow(1 - k, 3))) + post; if (k < 1) requestAnimationFrame(run); })(t0);
        });
      }, { threshold: 0.6 });
      $$(".facts dt[data-n]").forEach(function (n) { nio.observe(n); });
    })();

    /* Dónde trabajamos: anillos de distancia alrededor del estudio y, aparte, lo que queda lejos */
    (function () {
      var svg = $(".radar"), mini = $(".spain"), places = $(".places"); if (!svg) return;
      var NS = "http://www.w3.org/2000/svg", O = [40.659, -3.766], KM = 70, R = 196, C = 220;
      /* Escala que abre el centro: lo cercano se separa y los anillos siguen marcando kilómetros reales */
      function rad(d) { return R * Math.pow(Math.min(d, KM) / KM, 0.62); }
      function at(g) { var d = km(g), dist = Math.hypot(d[0], d[1]) || 1e-9, r = rad(dist); return [C + d[0] / dist * r, C - d[1] / dist * r, dist]; }
      function placeName(l) { var parts = String(l).split(",").map(function (x) { return x.trim(); }); return parts[parts.length - 1] === "Madrid" ? "Madrid" : parts[0]; }
      function s(tag, attrs, parent) { var n = doc.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
      function km(g) { return [(g[1] - O[1]) * 111.32 * Math.cos(O[0] * Math.PI / 180), (g[0] - O[0]) * 110.57]; }
      var withGeo = P.filter(function (p) { return p.geo; });
      P.forEach(function (p) { if (!p.geo) aviso(p.id + ": sin «mapa», no sale en el mapa"); });
      var near = withGeo.filter(function (p) { var d = km(p.geo); return Math.hypot(d[0], d[1]) <= KM; });
      var far = withGeo.filter(function (p) { return near.indexOf(p) < 0; });
      [10, 30, 60].forEach(function (r) {
        s("circle", { cx: C, cy: C, r: rad(r), "class": "rg" }, svg);
        var t = s("text", { x: C + rad(r) * 0.7071 + 4, y: C - rad(r) * 0.7071 - 4, "class": "rg-t" }, svg); t.textContent = r + " km";
      });
      s("path", { d: "M" + C + " " + (C - R - 8) + "V" + (C + R + 8) + "M" + (C - R - 8) + " " + C + "H" + (C + R + 8), "class": "ax" }, svg);
      var nT = s("text", { x: C, y: C - R - 14, "class": "card" }, svg); nT.textContent = "N";
      s("rect", { x: C - 9, y: C - 9, width: 18, height: 18, "class": "studio-pt" }, svg);
      var st = s("text", { x: C + 16, y: C - 12, "class": "ref strong" }, svg); st.textContent = "Estudio · Colmenar Viejo";
      /* Un punto por sitio; el tamaño crece con el número de proyectos */
      var groups = {}, order = [];
      near.forEach(function (p) { var k = p.geo[0].toFixed(2) + "," + p.geo[1].toFixed(2); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(p); });
      var dots = {};
      order.forEach(function (k) {
        var g = groups[k], q = at(g[0].geo), x = q[0], y = q[1], home = q[2] < 1.5;
        var a = s("a", { href: "#p/" + g[0].id, "class": "dot" + (home ? " home" : ""), tabindex: "0" }, svg);
        if (g.length === 1) a.setAttribute("data-open", g[0].id);
        var t = s("title", {}, a); t.textContent = g.map(function (p) { return p.t; }).join(" · ");
        s("circle", { cx: x, cy: y, r: 4.6 + Math.sqrt(g.length - 1) * 3.4, "class": "pt" }, a);
        if (g.length > 1) { var tx = s("text", { x: x, y: y + 3.2, "class": "pt-n" }, a); tx.textContent = g.length; }
        g.forEach(function (p) { dots[p.id] = a; });
        a.addEventListener("click", function (e) { if (g.length > 1) { e.preventDefault(); light(g[0].id, true); } });
      });
      var lab = {};
      near.forEach(function (p) { var n = placeName(p.l), q = at(p.geo); if (q[2] < 1.5) return; (lab[n] = lab[n] || []).push(q); });
      Object.keys(lab).forEach(function (n) {
        var qs = lab[n], x = 0, y = 0; qs.forEach(function (q) { x += q[0]; y += q[1]; }); x /= qs.length; y /= qs.length;
        var left = x < C - 40, t = s("text", { x: x + (left ? -10 : 10), y: y + 3.5, "class": "ref" + (left ? " end" : "") }, svg); t.textContent = n;
        if (qs.length > 1) t.setAttribute("y", Math.max.apply(null, qs.map(function (q) { return q[1]; })) + 18), t.setAttribute("x", x - (left ? 0 : 0)), t.classList.add("mid");
      });

      /* Mapa pequeño de España para lo que queda lejos */
      var SP = [[-8.87,41.87],[-8.8,42.15],[-8.9,42.45],[-8.95,42.6],[-9.05,42.8],[-9.27,42.9],[-9.2,43.15],[-8.95,43.25],[-8.4,43.37],[-8.2,43.5],[-7.9,43.7],[-7.68,43.78],[-7.3,43.6],[-6.9,43.57],[-6.2,43.57],[-5.85,43.66],[-5.4,43.55],[-4.7,43.42],[-4,43.45],[-3.8,43.48],[-3.4,43.42],[-2.93,43.4],[-2.4,43.4],[-1.98,43.32],[-1.78,43.37],[-1.45,43.27],[-1.38,43.03],[-0.75,42.95],[-0.3,42.83],[0.2,42.7],[0.7,42.85],[1.4,42.6],[1.75,42.48],[2.1,42.38],[2.7,42.4],[3.17,42.43],[3.32,42.32],[3.2,42.1],[3.2,41.9],[2.8,41.65],[2.2,41.4],[1.7,41.22],[1.2,41.1],[0.95,40.95],[0.87,40.7],[0.55,40.5],[0.2,40.15],[-0.05,39.95],[-0.3,39.55],[-0.33,39.3],[-0.2,39],[0,38.85],[0.23,38.73],[-0.1,38.55],[-0.45,38.35],[-0.65,38.05],[-0.75,37.8],[-0.7,37.62],[-0.98,37.58],[-1.35,37.55],[-1.65,37.35],[-1.9,36.98],[-2.19,36.72],[-2.45,36.83],[-2.8,36.7],[-3.5,36.72],[-4.1,36.73],[-4.42,36.7],[-4.9,36.48],[-5.2,36.35],[-5.35,36.15],[-5.6,36.01],[-5.95,36.2],[-6.1,36.4],[-6.3,36.55],[-6.4,36.8],[-6.7,37.05],[-6.95,37.2],[-7.4,37.18],[-7.5,37.55],[-7.3,37.95],[-7.1,38.2],[-7.3,38.45],[-7.1,38.8],[-7,39.1],[-7.4,39.45],[-7.53,39.66],[-7,39.67],[-6.9,40],[-6.85,40.3],[-6.8,40.6],[-6.9,41],[-6.55,41.25],[-6.2,41.58],[-6.5,41.67],[-6.6,41.95],[-7.2,41.88],[-7.6,41.83],[-8.1,41.82],[-8.2,42.05],[-8.65,42.03]];
      var ISL = [[[2.35,39.6],[2.7,39.9],[3.2,39.95],[3.45,39.7],[3.25,39.35],[2.95,39.35],[2.7,39.5],[2.5,39.45]],[[3.8,40],[4.3,40.05],[4.3,39.82],[3.85,39.93]],[[1.2,38.98],[1.55,39.1],[1.6,38.95],[1.4,38.85]]];
      if (mini) {
        var k = 34, cl = Math.cos(40 * Math.PI / 180);
        var X = function (lon) { return (lon + 9.6) * k * cl + 6; }, Y = function (lat) { return (44.1 - lat) * k + 6; };
        var pth = function (pts) { return "M" + pts.map(function (q) { return X(q[0]).toFixed(1) + " " + Y(q[1]).toFixed(1); }).join("L") + "Z"; };
        s("path", { d: pth(SP) + ISL.map(pth).join(""), "class": "land" }, mini);
        var bw = KM / 111.32 / cl, bh = KM / 110.57;
        s("rect", { x: X(O[1] - bw), y: Y(O[0] + bh), width: X(O[1] + bw) - X(O[1] - bw), height: Y(O[0] - bh) - Y(O[0] + bh), "class": "zone" }, mini);
        far.forEach(function (p) {
          var a = s("a", { href: "#p/" + p.id, "data-open": p.id, "class": "dot", tabindex: "0" }, mini);
          var t = s("title", {}, a); t.textContent = p.t + " · " + p.l;
          s("circle", { cx: X(p.geo[1]), cy: Y(p.geo[0]), r: 4.2, "class": "pt" }, a);
          var lt = s("text", { x: X(p.geo[1]) + 8, y: Y(p.geo[0]) + 3.5, "class": "ref" }, a); lt.textContent = placeName(p.l);
          dots[p.id] = a;
        });
      }

      /* Lista de sitios */
      var byPlace = {}, names = [];
      withGeo.forEach(function (p) {
        var name = placeName(p.l) || p.l;
        if (!byPlace[name]) { byPlace[name] = { list: [], far: far.indexOf(p) >= 0 }; names.push(name); }
        byPlace[name].list.push(p);
      });
      names.sort(function (a, b) { return byPlace[a].far - byPlace[b].far || byPlace[b].list.length - byPlace[a].list.length || a.localeCompare(b); });
      var shownFar = false;
      names.forEach(function (n) {
        var g = byPlace[n];
        if (g.far && !shownFar) { shownFar = true; places.appendChild(el("li", "far-h label", "Fuera de Madrid")); }
        var li = el("li", "place"); li.dataset.ids = g.list.map(function (p) { return p.id; }).join(" ");
        var top = el("div", "place-top"); top.appendChild(el("strong", "", n)); top.appendChild(el("span", "", String(g.list.length))); li.appendChild(top);
        var ps = el("p");
        g.list.forEach(function (p, k) { if (k) ps.appendChild(doc.createTextNode(" · ")); var a = el("a", "", p.t); a.href = "#p/" + p.id; a.dataset.open = p.id; ps.appendChild(a); });
        li.appendChild(ps); places.appendChild(li);
        li.addEventListener("mouseenter", function () { light(g.list[0].id); });
        li.addEventListener("mouseleave", function () { light(null); });
      });
      function light(id, scroll) {
        $$(".dot.on").forEach(function (d) { d.classList.remove("on"); });
        $$(".place.on", places).forEach(function (d) { d.classList.remove("on"); });
        if (!id) return;
        var li = $$(".place", places).filter(function (x) { return x.dataset.ids.split(" ").indexOf(id) >= 0; })[0];
        if (li) { li.classList.add("on"); li.dataset.ids.split(" ").forEach(function (q) { if (dots[q]) dots[q].classList.add("on"); }); if (scroll) li.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); }
      }
      Object.keys(dots).forEach(function (id) {
        dots[id].addEventListener("mouseenter", function () { light(id); });
        dots[id].addEventListener("mouseleave", function () { light(null); });
      });
      $(".map-sum").textContent = near.length + " proyectos a menos de " + KM + " km del estudio" + (far.length ? " y " + far.length + " más lejos" : "") + ".";
    })();

    /* Cuaderno */
    (function () {
      var box = $(".notes"), cu = list(E.cuaderno).filter(function (c) { return c && c.titulo; });
      if (!cu.length) { $(".journal").hidden = true; $$('a[href="#cuaderno"]').forEach(function (a) { a.hidden = true; }); return; }
      cu.forEach(function (c) {
        var a = el("a", "note rv"); a.href = c.enlace || "#"; if (/^https?:/.test(a.href)) { a.target = "_blank"; a.rel = "noopener"; }
        if (c.foto) { var fg = el("figure"); fg.appendChild(pic(foto(c.foto, ""), "")); a.appendChild(fg); }
        a.appendChild(el("span", "label", c.etiqueta || "")); a.appendChild(el("h3", "", c.titulo)); box.appendChild(a);
      });
    })();

    /* Contacto: prepara un correo; no se envía nada desde la página */
    (function () {
      var chips = $("[data-tipo-chips]");
      (SERV.length ? SERV.map(function (s) { return s.titulo; }) : ["Vivienda nueva", "Reforma", "Local u oficina", "Licencia o trámite"]).forEach(function (t, k) {
        var b = el("button", "", t); b.type = "button"; b.setAttribute("aria-pressed", String(!k)); chips.appendChild(b);
        b.addEventListener("click", function () { setTipo(t); });
      });
    })();
    function setTipo(t) { $$("[data-tipo-chips] button").forEach(function (c) { c.setAttribute("aria-pressed", String(c.textContent === t)); }); }
    doc.addEventListener("click", function (e) { var a = e.target.closest("[data-tipo]"); if (a) setTipo(a.dataset.tipo); });
    $(".req").addEventListener("submit", function (e) {
      e.preventDefault();
      var sel = $("[data-tipo-chips] [aria-pressed=true]"), tipo = sel ? sel.textContent : "Proyecto", msg = $("#msg").value.trim();
      location.href = "mailto:" + mail + "?subject=" + encodeURIComponent("Proyecto: " + tipo) +
        "&body=" + encodeURIComponent("Hola:\n\nMe gustaría hablar sobre un proyecto (" + tipo.toLowerCase() + ").\n\n" + (msg ? msg + "\n\n" : "") + "Un saludo");
    });

    $$(".rv").forEach(watch);

    /* Desplazamiento: portada, cabecera, paralaje y proceso */
    var hero = $(".hero"), bar = $(".m-cta"), contact = $("#contacto"), lastY = scrollY, tick = false;
    var navLinks = $$(".hd-nav a").filter(function (a) { return !a.hidden; });
    var spy = navLinks.map(function (a) { return a.getAttribute("href").slice(1); });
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
      spy.forEach(function (id) { var n = doc.getElementById(id); if (!n) return; var r = n.getBoundingClientRect(); if (r.top < vh * 0.5 && r.bottom > vh * 0.5) active = "#" + id; });
      navLinks.forEach(function (a) { a.setAttribute("aria-current", String(a.getAttribute("href") === active)); });
      bar.classList.toggle("show", y > vh * 0.8 && contact.getBoundingClientRect().top > vh * 0.6);
    }
    function queue() { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    onScroll();

    /* Estudio solar: posición del sol en la latitud de Colmenar Viejo */
    (function () {
      var LAT = 40.66 * Math.PI / 180, face = 180, dec = -23.44, hour = 12, turn = 180, raf = 0;
      var slider = $("#hour"), out = $(".hour output"), playBtn = $(".play"), title = $(".sun-out strong"), txt = $(".sun-out p");
      var house = $(".sun-fig .house"), frontL = $(".sun-fig .front"), orb = $(".sun-fig .orb"), halo = $(".sun-fig .halo"), ray = $(".sun-fig .ray"), path = $(".sun-fig .path");
      function pos(h) {
        var d = dec * Math.PI / 180, H = (h - 12) * 15 * Math.PI / 180;
        var alt = Math.asin(Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H));
        var az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(d) * Math.cos(LAT)) * 180 / Math.PI + 180;
        return { alt: alt * 180 / Math.PI, az: (az + 360) % 360 };
      }
      function hits(q) { return q.alt > 0 && Math.cos((q.az - face) * Math.PI / 180) > 0.02; }
      function xy(q) { var r = 176 - Math.max(0, q.alt) * 0.9, a = q.az * Math.PI / 180; return [200 + r * Math.sin(a), 200 - r * Math.cos(a)]; }
      var notes = {
        0: "Es la que más calefacción pide: en invierno no le da el sol y en verano solo a primera y última hora.",
        90: "Sol de mañana, con un calor moderado que se agradece por la tarde. Equilibrada para la mayoría de las casas.",
        180: "La más agradecida en invierno. En verano conviene protegerla con voladizos o toldos.",
        270: "Sol de tarde, justo cuando más calor hace en verano. Pide una buena protección solar."
      };
      var names = { 0: "norte", 90: "este", 180: "sur", 270: "oeste" };
      function hhmm(h) { var m = Math.round(h * 60); return Math.floor(m / 60) + ":" + pad(m % 60); }
      function draw() {
        var q = pos(hour), p = xy(q), up = q.alt > 0, lit = hits(q), total = 0, d = "", pen = false;
        for (var h = 0; h < 24; h += 0.1) { var w = pos(h); if (hits(w)) total += 0.1; if (w.alt > 0) { var c = xy(w); d += (pen ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1); pen = true; } }
        path.setAttribute("d", d);
        [orb, halo].forEach(function (c) { c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.classList.toggle("night", !up); });
        ray.setAttribute("x2", p[0]); ray.setAttribute("y2", p[1]); ray.classList.toggle("off", !lit);
        house.style.transform = "rotate(" + turn + "deg)"; frontL.classList.toggle("lit", lit);
        out.textContent = hhmm(hour);
        var t = Math.round(total * 2) / 2;
        var head = t < 0.5 ? "Fachada " + names[face] + ": sin sol directo en esta época" : "Fachada " + names[face] + ": unas " + String(t).replace(".", ",") + " horas de sol directo";
        var line = (up ? (lit ? "A las " + hhmm(hour) + " le está dando el sol. " : "A las " + hhmm(hour) + " está en sombra. ") : "A las " + hhmm(hour) + " es de noche. ") + notes[face];
        if (title.textContent !== head) title.textContent = head;
        if (txt.textContent !== line) txt.textContent = line;
        doc.dispatchEvent(new CustomEvent("irca:sol", { detail: { alt: q.alt, az: q.az, turn: turn, lit: lit, up: up, dec: dec, face: face } }));
      }
      function stop() { cancelAnimationFrame(raf); raf = 0; playBtn.setAttribute("aria-pressed", "false"); playBtn.textContent = "Recorrer el día"; txt.parentNode.setAttribute("aria-live", "polite"); }
      playBtn.addEventListener("click", function () {
        if (raf) { stop(); return; }
        var from = hour > 19.5 || hour < 5.5 ? 5 : hour >= 12 ? 5 : hour, last = 0; hour = from;
        playBtn.setAttribute("aria-pressed", "true"); playBtn.textContent = "Pausar"; txt.parentNode.setAttribute("aria-live", "off");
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
      doc.addEventListener("irca:sol?", draw);
      draw();
    })();

    /* Indicador «Ver» sobre las imágenes */
    if (fine && !still) (function () {
      var c = el("div", "cursor"); c.setAttribute("aria-hidden", "true"); doc.body.appendChild(c); html.classList.add("has-cursor");
      var x = -100, y = -100, cx = x, cy = y, raf = 0;
      function loop() { cx += (x - cx) * 0.24; cy += (y - cy) * 0.24; c.style.transform = "translate(" + cx + "px," + cy + "px)"; raf = c.classList.contains("on") ? requestAnimationFrame(loop) : 0; }
      function point(t) {
        var h = t && t.closest ? t.closest("[data-cursor]") : null;
        var host = (t && t.closest && t.closest("dialog")) || doc.body; if (c.parentNode !== host) host.appendChild(c);
        if (h) { c.textContent = h.getAttribute("data-cursor") || "Ver"; if (!c.classList.contains("on")) { cx = x; cy = y; c.classList.add("on"); } if (!raf) loop(); }
        else c.classList.remove("on");
      }
      addEventListener("mousemove", function (e) { x = e.clientX; y = e.clientY; point(e.target); }, { passive: true });
      addEventListener("scroll", function () { if (c.classList.contains("on")) point(doc.elementFromPoint(x, y)); }, { passive: true, capture: true });
      doc.addEventListener("click", function (e) { setTimeout(function () { point(doc.elementFromPoint(e.clientX, e.clientY)); }, 30); });
      html.addEventListener("mouseleave", function () { c.classList.remove("on"); });
    })();

    if (/^#p\//.test(location.hash)) openProject(location.hash.slice(3), true);
    else if (location.hash.length > 1) { var tgt = doc.getElementById(location.hash.slice(1)); if (tgt) tgt.scrollIntoView(); }
    html.classList.add("ready");
    window.__ircaP = P; window.__ircaI = I;
    doc.dispatchEvent(new CustomEvent("irca:listo", { detail: { P: P, I: I } }));
    if (REVISAR) revisar(P);
  }

  /* ================= 3. Revisión (abrir la web con ?revisar) ================= */
  function revisar(P) {
    var box = el("aside", "check"), h = el("strong"), ul = el("ul"), pending = 0;
    box.appendChild(h); box.appendChild(ul); doc.body.appendChild(box);
    function paint() {
      var live = P.filter(function (p) { return p.fase !== "terminado" && p.fase !== "propuesta"; }).length;
      h.textContent = (avisos.length ? "⚠ " + avisos.length + (avisos.length === 1 ? " aviso" : " avisos") : pending ? "Revisando fotos…" : "✓ Todo correcto") +
        " · " + P.length + " proyectos · " + live + " en marcha" + (pending ? " · " + pending + " fotos por comprobar" : "");
      ul.textContent = ""; avisos.forEach(function (a) { ul.appendChild(el("li", "", a)); });
      box.className = "check " + (avisos.length ? "bad" : pending ? "" : "ok");
    }
    P.forEach(function (p) {
      p.todas.forEach(function (f) {
        pending++; var im = new Image();
        im.onload = function () { pending--; paint(); };
        im.onerror = function () { pending--; aviso(p.id + ": no carga la foto " + decodeURI(f.src).split("/").pop()); paint(); };
        im.src = f.src;
      });
    });
    paint();
  }

  function fallo(e) {
    var l = $(".loader"); if (l) l.remove(); doc.body.classList.remove("locked");
    var box = el("div", "fail"), local = location.protocol === "file:";
    box.appendChild(el("strong", "", "No se ha podido cargar el contenido de la web."));
    box.appendChild(el("p", "", local ? "La página está abierta como archivo. Ábrela con un servidor local (ver CLAUDE.md, apartado «Ver la web en tu ordenador»)." : String(e && e.message || e)));
    doc.body.appendChild(box);
    if (window.console) console.error(e);
  }

  cargar().then(function (C) { try { start(C); } catch (e) { fallo(e); } }, fallo);
})();
