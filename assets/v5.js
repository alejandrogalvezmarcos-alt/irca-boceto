/* Irca Estudio · v5 «El recorrido».
   La portada es un paseo en 3D por una selección de obras (lista «recorrido» de contenido/indice.md).
   Cada obra se para delante, de frente y grande, con su texto al lado; las siguientes esperan al fondo
   y las ya vistas se apartan. Nada vuela hacia la cámara: el movimiento es corto y siempre lateral.
   Si algo falla, queda la portada de siempre. */

const doc = document, html = doc.documentElement;
const $ = (s, r) => (r || doc).querySelector(s);
const mq = q => window.matchMedia && matchMedia(q).matches;
const still = mq("(prefers-reduced-motion: reduce)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const pad = n => String(n).padStart(2, "0");
const ease = t => t * t * (3 - 2 * t);
const el = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const join = a => a.filter(Boolean).join(" · ");

html.classList.add("v5");
function go(d) {
  try { if (!still) tour(d.P, d.I || {}); } catch (e) { console.warn("[irca v5] recorrido", e); html.classList.remove("has-tour", "in-tour"); }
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
  const list = (refs.length ? refs : P.slice(0, 8).map(p => ({ p, f: p.f[0] }))).filter(r => r.f && !seen.has(r.p.id) && seen.add(r.p.id));
  return list.slice(0, 12);
}

function tour(P, I) {
  if (!P || !P.length) return;
  const hero = $(".hero");
  const tagline = [...hero.querySelectorAll("h1 span")].map(s => s.textContent.trim()).join(" ");
  const items = seleccion(P, I).map((r, i) => ({ ...r, i }));
  const N = items.length; if (!N) return;
  const rest = P.length - N;

  /* ---------- Estructura ---------- */
  const sec = el("section", "tour"); sec.id = "recorrido"; sec.setAttribute("aria-label", "Recorrido por una selección de obras");
  const stage = el("div", "tour-stage");
  const world = el("div", "tour-world");
  const floor = el("div", "tour-floor"), ceil = el("div", "tour-ceil");
  world.append(floor, ceil);
  stage.appendChild(world); sec.appendChild(stage);

  // Entrada
  const gate = el("div", "tour-gate");
  gate.innerHTML = `<b aria-hidden="true">irca</b><p class="tg-line"></p><p class="tg-hint"><i aria-hidden="true"></i><span>Desplaza para recorrer ${N} obras</span></p>`;
  $(".tg-line", gate).textContent = tagline;
  stage.appendChild(gate);

  // Las obras
  items.forEach(it => {
    const { p, f } = it;
    const a = el("a", "tw"); a.href = "#p/" + p.id; a.dataset.open = p.id; a.setAttribute("data-cursor", "Ver");
    a.setAttribute("aria-label", p.t + ", " + p.l); a.tabIndex = -1;
    const fig = el("figure"), img = new Image();
    img.alt = ""; img.decoding = "async"; if (it.i < 2) img.fetchPriority = "high";
    img.addEventListener("load", () => a.classList.add("ok"), { once: true });
    img.src = f.src;                                        // se cargan todas al entrar: son pocas y así no aparecen de golpe
    if (f.r && 1.5 > f.r) img.style.scale = (1.5 / f.r * 1.015).toFixed(3);
    fig.appendChild(img); a.appendChild(fig);
    if (f.render) a.appendChild(el("span", "tw-tag", "Infografía"));
    // Pulsar una obra del fondo la trae al frente; solo la del frente abre la ficha
    a.addEventListener("click", e => { if (it.i !== Math.round(uNow)) { e.preventDefault(); e.stopPropagation(); goTo(it.i); } });
    world.appendChild(a); it.el = a;
  });

  // Texto de la obra del frente
  const info = el("div", "tour-info");
  info.innerHTML = `<p class="ti-k"><span class="ti-n"></span><span class="ti-c"></span></p>
    <h2 class="ti-t"></h2><p class="ti-m"></p><p class="ti-d"></p>
    <p class="ti-a"><a class="ti-open" href="#">Ver el proyecto <i aria-hidden="true">→</i></a></p>`;
  stage.appendChild(info);
  const iN = $(".ti-n", info), iC = $(".ti-c", info), iT = $(".ti-t", info), iM = $(".ti-m", info), iD = $(".ti-d", info), iO = $(".ti-open", info);

  // Índice lateral: dónde estás y cuánto queda
  const rail = el("nav", "tour-rail"); rail.setAttribute("aria-label", "Obras del recorrido");
  items.forEach(it => {
    const b = el("button"); b.type = "button";
    b.innerHTML = `<span>${pad(it.i + 1)}</span><em></em>`; $("em", b).textContent = it.p.t;
    b.addEventListener("click", () => goTo(it.i)); rail.appendChild(b); it.dot = b;
  });
  stage.appendChild(rail);

  // Controles
  const ctrl = el("div", "tour-ctrl");
  ctrl.innerHTML = `<button type="button" class="tc-prev" aria-label="Obra anterior">←</button><span class="tc-c"><b>01</b> / ${pad(N)}</span><button type="button" class="tc-next" aria-label="Obra siguiente">→</button>`;
  stage.appendChild(ctrl);
  const cB = $(".tc-c b", ctrl), prevB = $(".tc-prev", ctrl), nextB = $(".tc-next", ctrl);
  const bar = el("div", "tour-bar"); bar.appendChild(el("i")); stage.appendChild(bar);
  const skip = el("a", "tour-skip", "Saltar el recorrido"); skip.href = "#estudio-intro"; stage.appendChild(skip);

  // Salida
  const out = el("div", "tour-out");
  out.innerHTML = `<p class="to-k">Fin del recorrido</p><h2>${rest > 0 ? `Hay ${rest} obras más<br><em>en el archivo.</em>` : `Y la siguiente<br><em>puede ser la tuya.</em>`}</h2>
    <p class="to-a"><a class="to-all" href="#proyectos">Ver todos los proyectos</a><a class="to-talk" href="#contacto">Hablemos de tu proyecto</a></p>`;
  stage.appendChild(out);

  // Puntos de anclaje para que la rueda se asiente en cada obra
  const snaps = [];
  for (let k = 0; k <= N + 1; k++) { const s = el("div", "tour-snap"); s.setAttribute("aria-hidden", "true"); sec.appendChild(s); snaps.push(s); }

  hero.before(sec);
  const after = $(".statement"); if (after && !after.id) after.id = "estudio-intro";
  html.classList.add("has-tour");

  /* ---------- Medidas ---------- */
  let W = 0, H = 0, wide = true, segPx = 0, spanPx = 0, PW = 0, X0 = 0, Y0 = 0;
  function layout() {
    W = innerWidth; H = innerHeight; wide = W >= 900;
    if (wide) {
      PW = Math.min(W * 0.54, H * 0.64 * 1.5, 980);
      X0 = -W * 0.13; Y0 = -H * 0.01;
      info.style.left = Math.round(W / 2 + X0 + PW / 2 + Math.max(40, W * 0.035)) + "px";
    } else {
      PW = W - 32; X0 = 0; Y0 = -H * 0.15;
      info.style.left = "";
    }
    items.forEach(it => { it.el.style.width = PW + "px"; });
    segPx = Math.round(H * (wide ? 0.85 : 0.75));
    spanPx = segPx * (N + 1);
    sec.style.height = (spanPx + H) + "px";
    snaps.forEach((s, k) => { s.style.top = (k * segPx) + "px"; });
    paint(true);
  }

  /* ---------- Movimiento ----------
     u va de -1 (entrada) a N (salida). En cada número entero hay una obra al frente.
     Alrededor de cada entero hay una pausa: la imagen se queda quieta mientras sigues bajando un poco. */
  let uNow = -1, uTarget = -1, raf = 0, cur = -2, mx = 0, lx = 0;
  const HOLD = 0.2;
  function uFromScroll() {
    const p = clamp(-sec.getBoundingClientRect().top / spanPx);
    const v = p * (N + 1) - 1, k = Math.floor(v), t = v - k;
    return Math.min(N, k + ease(clamp((t - HOLD) / (1 - 2 * HOLD))));
  }
  if (mq("(hover: hover) and (pointer: fine)")) addEventListener("pointermove", e => { mx = e.clientX / W - 0.5; kick(); }, { passive: true });

  function place(it, u) {
    const r = it.i - u; let x, y, z, ry, op;
    if (r >= 0) {                                   // por venir: esperan al fondo, a la derecha
      // se apilan detrás de la del frente, asomando un poco por arriba: no tapan el texto
      x = X0 + r * W * (wide ? 0.045 : 0.03); y = Y0 - r * H * 0.05; z = -r * (wide ? 700 : 560);
      ry = 0; op = r < 1 ? 1 - r * 0.4 : clamp(0.6 - (r - 1) * 0.22);
      op *= ease(clamp((u + 1) * 1.4));           // en la portada solo está la palabra; la pila aparece al empezar a bajar
    } else {                                        // ya vistas: se apartan hacia la izquierda
      const s = -r;
      x = X0 - s * W * (wide ? 0.7 : 1.1); y = Y0; z = s * 90; ry = s * 16; op = clamp(1 - s * 1.5);
    }
    const vis = op > 0.01 && r < 4.2;
    it.el.style.visibility = vis ? "visible" : "hidden";
    if (!vis) return;
    it.el.style.opacity = op.toFixed(3);
    it.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg)`;
    it.el.classList.toggle("front", Math.abs(r) < 0.5);
  }

  function paint(force) {
    html.classList.toggle("in-tour", sec.getBoundingClientRect().bottom > H * 0.5);
    uTarget = uFromScroll();
    uNow += (uTarget - uNow) * (force === true ? 1 : 0.2);
    if (Math.abs(uTarget - uNow) < 0.0005) uNow = uTarget;
    lx += (mx - lx) * 0.06;
    world.style.transform = `rotateY(${(lx * 2.4).toFixed(2)}deg)`;
    const fz = (400 + ((uNow + 1) * 260) % 240).toFixed(1);
    floor.style.transform = `translate3d(0,${wide ? 34 : 30}vh,${fz}px) rotateX(-90deg)`;
    ceil.style.transform = `translate3d(0,-46vh,${fz}px) rotateX(-90deg)`;
    items.forEach(it => place(it, uNow));

    // Entrada (u de -1 a 0) y salida (u de N-1 a N)
    const g = clamp(uNow + 1);                      // 0 = portada, 1 = primera obra al frente
    const ge = ease(clamp(g / 0.6));
    gate.style.opacity = (1 - ge).toFixed(3);
    gate.style.transform = `translate(-50%,calc(-50% - ${(ge * 10).toFixed(2)}vh))`;
    gate.style.visibility = g < 0.6 ? "visible" : "hidden";
    const o = clamp(uNow - (N - 1)), oe = ease(clamp((o - 0.35) / 0.5));
    out.style.opacity = oe.toFixed(3);
    out.style.visibility = o > 0.35 ? "visible" : "hidden";
    out.style.transform = `translate(-50%,calc(-50% + ${((1 - oe) * 3).toFixed(2)}vh))`;
    stage.classList.toggle("ui", g > 0.55 && o < 0.4);
    stage.style.setProperty("--tp", clamp((uNow + 1) / (N + 1)).toFixed(4));

    const k = Math.max(0, Math.min(N - 1, Math.round(uNow)));
    if (k !== cur) { cur = k; show(items[k]); }
    prevB.disabled = uNow < 0.5; nextB.disabled = uNow > N - 1.5;
    if (uTarget !== uNow || Math.abs(mx - lx) > 0.001) raf = requestAnimationFrame(paint); else raf = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(paint); }

  // Cambio de texto con un fundido corto (sin recortes ni saltos)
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
      info.classList.remove("swap");
    }, first ? 0 : 170);
    first = false;
  }

  /* ---------- Navegación ---------- */
  function goTo(i) {
    const k = clamp(i, -1, N) + 1;                  // anclaje: 0 = entrada
    scrollTo({ top: sec.getBoundingClientRect().top + scrollY + k * segPx, behavior: "smooth" });
  }
  prevB.addEventListener("click", () => goTo(Math.round(uNow) - 1));
  nextB.addEventListener("click", () => goTo(Math.round(uNow) + 1));
  doc.addEventListener("keydown", e => {
    if (!html.classList.contains("in-tour") || e.target.closest("input,textarea,select,dialog") || e.metaKey || e.ctrlKey || e.altKey) return;
    const r = sec.getBoundingClientRect(); if (r.top > 2 || r.bottom < H - 2) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) { e.preventDefault(); goTo(Math.round(uNow) + 1); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) { e.preventDefault(); goTo(Math.round(uNow) - 1); }
  });
  // En el móvil, deslizar en horizontal también cambia de obra
  let tx = 0, ty = 0;
  stage.addEventListener("touchstart", e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(Math.round(uNow) + (dx < 0 ? 1 : -1));
  }, { passive: true });

  addEventListener("scroll", kick, { passive: true });
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  layout();
}
