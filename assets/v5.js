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
  const gate = el("div", "tour-gate");
  gate.innerHTML = `<b aria-hidden="true"><span>i</span><span>r</span><span>c</span><span>a</span></b><p class="tg-line"></p>`;
  $(".tg-line", gate).textContent = [...hero.querySelectorAll("h1 span")].map(s => s.textContent.trim()).join(" ");
  stage.appendChild(gate);
  hero.before(sec); html.classList.add("has-tour", "at-gate");
  return { sec, stage, world, gate };
})();
function go(d) {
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
  const hero = $(".hero");
  const tagline = [...hero.querySelectorAll("h1 span")].map(s => s.textContent.trim()).join(" ");
  const items = seleccion(P, I).map((r, i) => ({ ...r, i }));
  const N = items.length; if (!N) return;

  /* ---------- Estructura (la entrada ya está pintada) ---------- */
  if (!shell) throw new Error("sin portada");
  const { sec, stage, world, gate } = shell;
  sec.setAttribute("aria-roledescription", "carrusel");
  $(".tg-line", gate).textContent = tagline;

  let u = -1, idx = -1, anim = 0, dragged = false;

  items.forEach(it => {
    const { p, f } = it;
    const a = el("a", "tw"); a.href = "#p/" + p.id; a.dataset.open = p.id; a.setAttribute("data-cursor", "Ver");
    a.setAttribute("aria-label", "Abrir " + p.t); a.tabIndex = -1;
    const fig = el("figure"), img = new Image();
    img.alt = ""; img.decoding = "async"; img.draggable = false; if (it.i < 2) img.fetchPriority = "high";
    img.addEventListener("load", () => a.classList.add("ok"), { once: true });
    img.src = f.src;
    if (f.r && 1.5 > f.r) img.style.scale = (1.5 / f.r * 1.015).toFixed(3);
    fig.appendChild(img); a.appendChild(fig);
    // La del frente abre su ficha; las de detrás se traen al frente
    a.addEventListener("click", e => {
      if (dragged) { e.preventDefault(); e.stopPropagation(); return; }
      if (it.i !== idx) { e.preventDefault(); e.stopPropagation(); to(it.i, true); }
    });
    world.appendChild(a); it.el = a;
  });

  const info = el("div", "tour-info"); info.setAttribute("aria-live", "polite");
  info.innerHTML = `<p class="ti-k"><span class="ti-n"></span><span class="ti-c"></span></p>
    <h2 class="ti-t"></h2><p class="ti-m"></p><p class="ti-d"></p>
    <p class="ti-a"><a class="ti-open" href="#">Ver el proyecto <i aria-hidden="true">→</i></a></p>`;
  stage.appendChild(info);
  const iN = $(".ti-n", info), iC = $(".ti-c", info), iT = $(".ti-t", info), iM = $(".ti-m", info), iD = $(".ti-d", info), iO = $(".ti-open", info);

  const rail = el("nav", "tour-rail"); rail.setAttribute("aria-label", "Obras");
  items.forEach(it => {
    const b = el("button"); b.type = "button";
    b.innerHTML = `<span>${pad(it.i + 1)}</span><em></em>`; $("em", b).textContent = it.p.t;
    b.setAttribute("aria-label", it.p.t);
    b.addEventListener("click", () => to(it.i, true)); rail.appendChild(b); it.dot = b;
  });
  stage.appendChild(rail);

  const ctrl = el("div", "tour-ctrl");
  ctrl.innerHTML = `<button type="button" class="tc-prev" aria-label="Obra anterior">←</button>
    <span class="tc-c"><span><b>01</b> / ${pad(N)}</span><i class="tc-t" aria-hidden="true"><i></i></i></span>
    <button type="button" class="tc-next" aria-label="Obra siguiente">→</button>`;
  stage.appendChild(ctrl);
  const cB = $(".tc-c b", ctrl), prevB = $(".tc-prev", ctrl), nextB = $(".tc-next", ctrl), timer = $(".tc-t", ctrl);

  const foot = el("div", "tour-foot");
  foot.innerHTML = `<a href="#proyectos" class="tf-all">Ver los ${P.length} proyectos</a><a href="#estudio-intro" class="tf-down">Desplaza <i aria-hidden="true"></i></a>`;
  stage.appendChild(foot);

  const after = $(".statement"); if (after && !after.id) after.id = "estudio-intro";

  /* ---------- Medidas y colocación ---------- */
  let W = 0, H = 0, wide = true, PW = 0, X0 = 0, Y0 = 0;
  function layout() {
    W = innerWidth; H = stage.clientHeight; wide = W >= 900;
    if (wide) {
      PW = Math.min(W * 0.54, H * 0.6 * 1.5, 980);
      X0 = -W * 0.13; Y0 = H * 0.02;
      info.style.left = Math.round(W / 2 + X0 + PW / 2 + Math.max(40, W * 0.035)) + "px";
    } else {
      PW = W - 32; X0 = 0; Y0 = -H * 0.17;
      info.style.left = "";
    }
    items.forEach(it => { it.el.style.width = PW + "px"; });
    paint(u);
  }
  // u = posición continua: un entero es una obra al frente; -1 es la portada con la palabra.
  function place(it) {
    const r = it.i - u; let x, y, z, op;
    if (r >= 0) {            // por venir: apiladas detrás, asomando por arriba
      x = X0 + r * W * (wide ? 0.04 : 0.025); y = Y0 - r * H * 0.05; z = -r * (wide ? 640 : 520);
      op = r < 1 ? 1 - r * 0.45 : clamp(0.55 - (r - 1) * 0.22);
      op *= clamp(u + 1);    // durante la entrada la pila aparece poco a poco
    } else {                 // ya vistas: se deslizan a la izquierda y se desvanecen pronto
      const s = -r;
      x = X0 - s * W * (wide ? 0.32 : 0.6); y = Y0; z = 0; op = clamp(1 - s * 2.2);
    }
    const vis = op > 0.005 && r < 3.6;
    it.el.style.visibility = vis ? "visible" : "hidden";
    if (!vis) return;
    it.el.style.opacity = op.toFixed(3);
    it.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px)`;
  }
  function paint(v) {
    u = v;
    items.forEach(place);
    const g = clamp(u + 1), ge = clamp(g * 1.8);
    gate.style.opacity = (1 - ge).toFixed(3);
    gate.style.transform = `translate(-50%,calc(-50% - ${(ge * 6).toFixed(2)}vh))`;
    gate.style.visibility = ge < 1 ? "visible" : "hidden";
    stage.classList.toggle("ui", g > 0.5);
  }

  /* ---------- Transiciones: siempre la misma curva ---------- */
  function tween(from, toU, ms, done) {
    cancelAnimationFrame(anim); anim = 0;
    if (still || ms <= 0) { paint(toU); if (done) done(); return; }
    const t0 = performance.now();
    anim = requestAnimationFrame(function f(now) {
      const t = clamp((now - t0) / ms);
      paint(from + (toU - from) * inOut(t));
      if (t < 1) anim = requestAnimationFrame(f); else { anim = 0; if (done) done(); }
    });
  }
  function to(i, byUser) {
    if (idx < 0) return;                         // aún en la entrada
    i = clamp(i, 0, N - 1);
    if (byUser) stopAuto();
    if (i === idx) return;
    idx = i; show(items[i]);
    const dist = Math.abs(i - u);
    tween(u, i, Math.min(1300, 850 + (dist - 1) * 150));
  }

  let swapT = 0, first = true;
  function show(it) {
    const p = it.p;
    info.classList.add("swap");
    clearTimeout(swapT);
    swapT = setTimeout(() => {
      iN.textContent = pad(it.i + 1) + " / " + pad(N); iC.textContent = p.cat || "";
      iT.textContent = p.t;
      iM.textContent = join([p.l, p.a, p.fase !== "terminado" ? p.e : "", it.f.render ? "Infografía" : ""]);
      iD.textContent = p.d || "";
      iO.href = "#p/" + p.id; iO.dataset.open = p.id;
      cB.textContent = pad(it.i + 1);
      items.forEach(x => { x.dot.classList.toggle("on", x === it); x.dot.setAttribute("aria-current", String(x === it)); x.el.tabIndex = x === it ? 0 : -1; });
      prevB.disabled = it.i === 0; nextB.disabled = it.i === N - 1;
      info.classList.remove("swap");
    }, first ? 0 : 240);
    first = false;
  }

  /* ---------- Avance solo: cada 7 s mientras se ve y nadie toca; se para en la última ---------- */
  const DUR = 7000;
  let autoOn = !still, autoT = 0, visible = true, hover = false;
  timer.style.setProperty("--dur", DUR + "ms");
  function armAuto() {
    clearTimeout(autoT); timer.classList.remove("run");
    if (!autoOn || !visible || hover || doc.hidden || idx < 0 || idx >= N - 1) return;
    void timer.offsetWidth; timer.classList.add("run");
    autoT = setTimeout(() => { to(idx + 1); armAuto(); }, DUR);
  }
  function stopAuto() { autoOn = false; clearTimeout(autoT); timer.classList.remove("run"); ctrl.classList.add("manual"); }
  new IntersectionObserver(es => {
    const r = es[0].intersectionRatio; visible = r > 0.6;
    html.classList.toggle("in-tour", r > 0.35); armAuto();
  }, { threshold: [0, 0.35, 0.6, 1] }).observe(sec);
  doc.addEventListener("visibilitychange", armAuto);
  stage.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { hover = true; armAuto(); } });
  stage.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { hover = false; armAuto(); } });

  /* ---------- Controles ---------- */
  prevB.addEventListener("click", () => to(idx - 1, true));
  nextB.addEventListener("click", () => to(idx + 1, true));
  doc.addEventListener("keydown", e => {
    if (!html.classList.contains("in-tour") || e.target.closest("input,textarea,select,dialog") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); to(idx + 1, true); }
    if (e.key === "ArrowLeft") { e.preventDefault(); to(idx - 1, true); }
  });
  // Arrastrar (ratón) o deslizar (dedo) en horizontal
  let px = 0, py = 0, down = false;
  stage.addEventListener("pointerdown", e => { if (e.button) return; down = true; dragged = false; px = e.clientX; py = e.clientY; });
  addEventListener("pointermove", e => { if (down && Math.abs(e.clientX - px) > 12) dragged = true; }, { passive: true });
  addEventListener("pointerup", e => {
    if (!down) return; down = false;
    const dx = e.clientX - px, dy = e.clientY - py;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) to(idx + (dx < 0 ? 1 : -1), true);
    setTimeout(() => { dragged = false; }, 0);
  });
  addEventListener("pointercancel", () => { down = false; });

  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  layout();

  /* ---------- Entrada: la palabra, y luego la primera obra ---------- */
  // Espera a que la primera foto esté cargada (máx. 4 s) y a que «irca» se haya leído (1,9 s desde que abre la página)
  const firstImg = $("img", items[0].el);
  const ready = new Promise(r => { if (firstImg.complete && firstImg.naturalWidth) r(); else { firstImg.addEventListener("load", r, { once: true }); firstImg.addEventListener("error", r, { once: true }); setTimeout(r, 4000); } });
  ready.then(() => setTimeout(() => {
    idx = 0; show(items[0]); html.classList.remove("at-gate");
    tween(-1, 0, 1400, armAuto);
  }, still ? 0 : Math.max(0, 1900 - (performance.now() - T0))));
}
