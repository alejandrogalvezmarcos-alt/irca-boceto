/* Irca Estudio · v5 «El escenario».
   La portada es una pantalla fija con una selección de obras (lista «recorrido» de contenido/indice.md).
   La página baja con normalidad: nada va atado a la rueda. Las obras cambian con una transición corta y
   siempre igual (flechas, teclado, arrastrar o deslizar), y avanzan solas mientras nadie toca nada.
   Si algo falla, queda la portada de siempre. */

const doc = document, html = doc.documentElement;
const $ = (s, r) => (r || doc).querySelector(s);
const mq = q => window.matchMedia && matchMedia(q).matches;
const still = mq("(prefers-reduced-motion: reduce)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const pad = n => String(n).padStart(2, "0");
const inOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const el = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const join = a => a.filter(Boolean).join(" · ");

html.classList.add("v5", "calm");
const T0 = performance.now();

/* La entrada se pinta YA, antes de que llegue el contenido: una sola pantalla negra con «irca»,
   que no cambia hasta que la primera obra está lista para entrar. */
const shell = (() => {
  const hero = $(".hero"); if (!hero) return null;
  const sec = el("section", "tour"); sec.id = "inicio-obras"; sec.setAttribute("aria-label", "Obras seleccionadas");
  const stage = el("div", "tour-stage"), world = el("div", "tour-world");
  stage.appendChild(world); sec.appendChild(stage);
  // Entrada: un telón negro con «irca» recortado. Primero las letras en blanco; luego por ellas se ve la primera obra.
  const gate = el("div", "tour-gate"); gate.setAttribute("aria-hidden", "true");
  gate.innerHTML = `<svg class="tg-svg" preserveAspectRatio="xMidYMid slice"><defs><mask id="tg-m" maskUnits="userSpaceOnUse">
      <rect class="tg-r" fill="#fff"/><text class="tg-w" text-anchor="middle" fill="#000">irca</text></mask></defs>
      <rect class="tg-r tg-curtain" mask="url(#tg-m)"/><text class="tg-w tg-ink" text-anchor="middle">irca</text></svg>
    <p class="tg-line"></p>`;
  $(".tg-line", gate).textContent = [...hero.querySelectorAll("h1 span")].map(s => s.textContent.trim()).join(" ");
  stage.appendChild(gate);
  hero.before(sec); html.classList.add("has-tour", "at-gate");
  function fit() {
    const W = innerWidth, H = sec.clientHeight || innerHeight, svg = $("svg", gate);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
    gate.querySelectorAll(".tg-r").forEach(r => { r.setAttribute("width", W); r.setAttribute("height", H); });
    const fs = Math.min(W * (W < 900 ? 0.44 : 0.33), H * 0.62);
    gate.querySelectorAll(".tg-w").forEach(t => { t.setAttribute("x", W / 2); t.setAttribute("y", H * 0.5 + fs * 0.3); t.setAttribute("font-size", fs); });
    $(".tg-line", gate).style.top = (H * 0.5 + fs * 0.42) + "px";
  }
  fit(); addEventListener("resize", fit);
  return { sec, stage, world, gate };
})();
function go(d) {
  // El archivo se abre en imágenes: para quien mira arquitectura, la foto antes que la lista
  const gb = $('[data-view="grid"]'); if (gb && gb.getAttribute("aria-pressed") !== "true") gb.click();
  try { stageUp(d.P, d.I || {}); } catch (e) { console.warn("[irca v5] portada", e); html.classList.remove("has-tour", "at-gate"); const s = $(".tour"); if (s) s.remove(); }
}
if (html.classList.contains("ready") && window.__ircaP) go({ P: window.__ircaP, I: window.__ircaI });
else doc.addEventListener("irca:listo", e => go(e.detail), { once: true });

/* Qué obras salen: «recorrido» del índice; si no está, «destacados»; si tampoco, las 8 primeras. */
function seleccion(P, I) {
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const refs = [].concat(I.recorrido || I.destacados || []).map(s => {
    const m = /^\s*([^\s(]+)\s*(?:\(\s*foto\s*(\d+)\s*\))?/i.exec(String(s || ""));
    return m && byId[m[1]] ? { p: byId[m[1]], f: byId[m[1]].f[m[2] ? +m[2] - 1 : 0] || byId[m[1]].f[0] } : null;
  }).filter(Boolean);
  const seen = new Set();
  return (refs.length ? refs : P.slice(0, 8).map(p => ({ p, f: p.f[0] })))
    .filter(r => r.f && !seen.has(r.p.id) && seen.add(r.p.id)).slice(0, 12);
}

function stageUp(P, I) {
  if (!P || !P.length) return;
  if (!shell) throw new Error("sin portada");
  const hero = $(".hero");
  const tagline = [...hero.querySelectorAll("h1 span")].map(s => s.textContent.trim()).join(" ");
  const items = seleccion(P, I).map((r, i) => ({ ...r, i }));
  const N = items.length; if (!N) throw new Error("sin obras");
  const { sec, stage, world, gate } = shell;
  sec.setAttribute("aria-roledescription", "carrusel");
  $(".tg-line", gate).textContent = tagline;

  /* ---------- Obras a pantalla completa ---------- */
  items.forEach(it => {
    const { p, f } = it;
    const a = el("a", "tw"); a.href = "#p/" + p.id; a.dataset.open = p.id; a.setAttribute("data-cursor", "Ver");
    a.setAttribute("aria-label", "Abrir " + p.t); a.tabIndex = -1;
    const img = new Image();
    img.alt = ""; img.decoding = "async"; img.draggable = false;
    if (it.i < 2) img.fetchPriority = "high"; else img.loading = "eager";
    img.src = f.src; it.img = img;
    a.appendChild(img);
    a.addEventListener("click", e => { if (dragged) { e.preventDefault(); e.stopPropagation(); } });
    world.appendChild(a); it.el = a;
  });
  const shade = el("div", "tour-shade"); stage.appendChild(shade);

  /* ---------- Texto de la obra ---------- */
  const info = el("div", "tour-info"); info.setAttribute("aria-live", "polite");
  info.innerHTML = `<p class="ti-k"><span class="ti-n"></span><span class="ti-c"></span></p>
    <h2 class="ti-t"></h2>
    <div class="ti-row"><p class="ti-m"></p><a class="ti-open" href="#">Ver el proyecto <i aria-hidden="true">→</i></a></div>`;
  stage.appendChild(info);
  const iN = $(".ti-n", info), iC = $(".ti-c", info), iT = $(".ti-t", info), iM = $(".ti-m", info), iO = $(".ti-open", info);

  /* ---------- Barra inferior: una pestaña por obra con su progreso ---------- */
  const bar = el("div", "tour-bar");
  const tabs = el("nav", "tb-tabs"); tabs.setAttribute("aria-label", "Obras");
  items.forEach(it => {
    const b = el("button", "tb-tab"); b.type = "button";
    b.innerHTML = `<i class="tb-line"><i></i></i><span class="tb-n">${pad(it.i + 1)}</span><span class="tb-name"></span>`;
    $(".tb-name", b).textContent = it.p.t; b.setAttribute("aria-label", it.p.t);
    b.addEventListener("click", () => to(it.i, true)); tabs.appendChild(b); it.tab = b;
  });
  const arrows = el("div", "tb-arrows");
  arrows.innerHTML = `<button type="button" class="tc-prev" aria-label="Obra anterior">←</button><button type="button" class="tc-next" aria-label="Obra siguiente">→</button>`;
  const all = el("a", "tb-all"); all.href = "#proyectos"; all.innerHTML = `Ver los ${P.length} proyectos <i aria-hidden="true">↓</i>`;
  bar.append(tabs, arrows, all); stage.appendChild(bar);
  const prevB = $(".tc-prev", arrows), nextB = $(".tc-next", arrows);
  const after = $(".statement"); if (after && !after.id) after.id = "estudio-intro";

  /* ---------- Encaje de cada foto (las antiguas con márgenes se recortan) ---------- */
  function layout() {
    const box = innerWidth / (stage.clientHeight || innerHeight);
    items.forEach(({ f, img }) => { img.style.scale = f.r && box > f.r ? Math.min(2.2, box / f.r * 1.015).toFixed(3) : ""; });
  }
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  layout();

  /* ---------- Cambio de obra: la nueva entra con una cortina desde la derecha (o la izquierda al volver) ---------- */
  let idx = -1, dragged = false, busy = 0;
  function to(i, byUser) {
    if (idx < 0) return;
    i = (i + N) % N;
    if (byUser) stopAuto();
    if (i === idx) return;
    const back = i < idx && !(idx === N - 1 && i === 0 && !byUser);
    const prev = items[idx], next = items[i];
    idx = i;
    items.forEach(x => x.el.classList.remove("in", "out", "back", "on"));
    prev.el.classList.add("out"); prev.el.classList.toggle("back", back);
    next.el.classList.toggle("back", back);
    void next.el.offsetWidth;
    next.el.classList.add("in", "on");
    clearTimeout(busy); busy = setTimeout(() => { prev.el.classList.remove("out"); }, 1300);
    show(next, back); armAuto();
  }
  function show(it, back) {
    const p = it.p;
    info.classList.remove("enter"); info.classList.toggle("back", !!back); void info.offsetWidth;
    iN.textContent = pad(it.i + 1) + " / " + pad(N); iC.textContent = p.cat || "";
    iT.innerHTML = ""; p.t.split(/\s+/).forEach((w, k) => { const s = el("span"), q = el("span", "", w); s.style.setProperty("--k", k); s.appendChild(q); iT.appendChild(s); iT.append(" "); });
    iM.textContent = join([p.l, p.a, p.fase !== "terminado" ? p.e : "", it.f.render ? "Infografía" : ""]);
    iO.href = "#p/" + p.id; iO.dataset.open = p.id;
    items.forEach(x => { x.tab.classList.toggle("on", x === it); x.tab.classList.toggle("seen", x.i < it.i); x.tab.setAttribute("aria-current", String(x === it)); x.el.tabIndex = x === it ? 0 : -1; });
    info.classList.add("enter");
  }

  /* ---------- Avance solo cada 7 s mientras se ve y nadie toca; da la vuelta ---------- */
  const DUR = 7000;
  let autoOn = !still, autoT = 0, visible = true, hover = false;
  stage.style.setProperty("--dur", DUR + "ms");
  function armAuto() {
    clearTimeout(autoT); stage.classList.remove("run");
    if (!autoOn || !visible || hover || doc.hidden || idx < 0) return;
    void stage.offsetWidth; stage.classList.add("run");
    autoT = setTimeout(() => to(idx + 1), DUR);
  }
  function stopAuto() { autoOn = false; clearTimeout(autoT); stage.classList.remove("run"); stage.classList.add("manual"); }
  new IntersectionObserver(es => {
    const r = es[0].intersectionRatio; visible = r > 0.6;
    html.classList.toggle("in-tour", r > 0.35); armAuto();
  }, { threshold: [0, 0.35, 0.6, 1] }).observe(sec);
  doc.addEventListener("visibilitychange", armAuto);
  bar.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { hover = true; armAuto(); } });
  bar.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { hover = false; armAuto(); } });

  /* ---------- Controles ---------- */
  prevB.addEventListener("click", () => to(idx - 1, true));
  nextB.addEventListener("click", () => to(idx + 1, true));
  doc.addEventListener("keydown", e => {
    if (!html.classList.contains("in-tour") || e.target.closest("input,textarea,select,dialog") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); if (idx < 0) skip(); else to(idx + 1, true); }
    if (e.key === "ArrowLeft") { e.preventDefault(); to(idx - 1, true); }
  });
  let px = 0, py = 0, down = false;
  stage.addEventListener("pointerdown", e => { if (e.button || e.target.closest(".tour-bar,.ti-open")) return; down = true; dragged = false; px = e.clientX; py = e.clientY; });
  addEventListener("pointermove", e => { if (down && Math.abs(e.clientX - px) > 12) dragged = true; }, { passive: true });
  addEventListener("pointerup", e => {
    if (!down) return; down = false;
    const dx = e.clientX - px, dy = e.clientY - py;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) to(idx + (dx < 0 ? 1 : -1), true);
    setTimeout(() => { dragged = false; }, 0);
  });
  addEventListener("pointercancel", () => { down = false; });

  /* ---------- Entrada (una vez): «irca» en blanco → la obra se ve a través de las letras → se abre ---------- */
  const first = items[0];
  first.el.classList.add("on", "first");
  let started = false, timers = [];
  function start() {
    if (started) return; started = true; timers.forEach(clearTimeout);
    html.classList.remove("at-gate"); stage.classList.add("open");
    idx = 0; show(first);
    setTimeout(() => { gate.remove(); }, 1200);
    armAuto();
  }
  function skip() { start(); }
  // Quien tiene prisa: un clic, la rueda o una tecla abren ya
  gate.addEventListener("click", skip);
  addEventListener("wheel", skip, { once: true, passive: true });
  addEventListener("touchmove", skip, { once: true, passive: true });
  const ready = new Promise(r => { const im = first.img; if (im.complete && im.naturalWidth) r(); else { im.addEventListener("load", r, { once: true }); im.addEventListener("error", r, { once: true }); setTimeout(r, 3500); } });
  ready.then(() => {
    if (still) return start();
    const wait = Math.max(0, 1300 - (performance.now() - T0));
    timers.push(setTimeout(() => stage.classList.add("tg-peek"), wait));        // las letras dejan ver la obra
    timers.push(setTimeout(start, wait + 1700));                              // el telón se retira
  });
}
