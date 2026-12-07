/* Irca Estudio · v5 «El recorrido».
   La portada pasa a ser un paseo en 3D por una galería con todos los proyectos colgados en las paredes.
   Se construye solo con los proyectos de contenido/indice.md (lo que lee app.js). Si algo falla, queda la portada de siempre. */

const doc = document, html = doc.documentElement;
const $ = (s, r) => (r || doc).querySelector(s);
const mq = q => window.matchMedia && matchMedia(q).matches;
const still = mq("(prefers-reduced-motion: reduce)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const pad = n => String(n).padStart(2, "0");
const el = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

html.classList.add("v5");
function go(d) {
  try { if (!still) tour(d && d.P); } catch (e) { console.warn("[irca v5] recorrido", e); html.classList.remove("has-tour"); }
}
if (html.classList.contains("ready") && window.__ircaP) go({ P: window.__ircaP });
else doc.addEventListener("irca:listo", e => go(e.detail), { once: true });

function tour(P) {
  if (!P || !P.length) return;
  const hero = $(".hero");
  const tagline = [...hero.querySelectorAll("h1 span")].map(s => s.textContent.trim());
  const mobile = innerWidth < 760;
  const GAP = mobile ? 900 : 1100;            // distancia entre obras, en px de profundidad
  const START = 1500;                          // la primera obra empieza tras la entrada
  const items = P.map((p, i) => ({ p, i, z: -(START + i * GAP), side: i % 2 ? 1 : -1 }));
  const END = START + (items.length - 1) * GAP + 1400;

  const sec = el("section", "tour"); sec.id = "recorrido"; sec.setAttribute("aria-label", "Recorrido por los proyectos");
  const stage = el("div", "tour-stage");
  const world = el("div", "tour-world");
  stage.appendChild(world); sec.appendChild(stage);

  // Suelo y techo con retícula, y dos líneas de fuga
  const floor = el("div", "tour-floor"), ceil = el("div", "tour-ceil");
  world.append(floor, ceil);

  // Entrada: la palabra gigante que se atraviesa
  const gate = el("div", "tour-gate");
  gate.innerHTML = `<b>irca</b><span>${tagline.join(" ")}</span>`;
  stage.appendChild(gate);

  // Las obras
  items.forEach(it => {
    const { p } = it, f = p.f[0];
    const a = el("a", "tw"); a.href = "#p/" + p.id; a.dataset.open = p.id; a.setAttribute("data-cursor", "Abrir");
    a.setAttribute("aria-label", p.t + ", " + p.l);
    const fig = el("figure"); const img = new Image(); img.alt = ""; img.decoding = "async"; it.img = img; it.src = f.src; if (it.i < 3) img.src = f.src;
    if (f.r && 1.5 > f.r) img.style.scale = (1.5 / f.r * 1.015).toFixed(3);
    fig.appendChild(img); a.appendChild(fig);
    a.appendChild(el("span", "tw-n", pad(it.i + 1)));
    const cap = el("span", "tw-cap"); cap.append(el("b", "", p.t), el("i", "", [p.l, p.fase === "terminado" ? p.a : p.e].filter(Boolean).join(" · ")));
    a.appendChild(cap);
    world.appendChild(a); it.el = a;
  });

  // Salida: la puerta al resto de la web
  const exit = el("div", "tour-exit");
  exit.innerHTML = `<p>${items.length} proyectos.</p><b>Y el siguiente<br><em>puede ser el tuyo.</em></b>`;
  world.appendChild(exit);

  // Interfaz fija
  const hud = el("div", "tour-hud");
  hud.innerHTML = `<div class="th-l"><span class="th-k"></span><strong class="th-t"></strong><span class="th-m"></span></div>
    <div class="th-r"><span class="th-nav"><button type="button" class="th-prev" aria-label="Obra anterior">←</button><button type="button" class="th-next" aria-label="Obra siguiente">→</button></span><span class="th-c"><b>00</b> / ${pad(items.length)}</span><span class="th-bar"><i></i></span><span class="th-h">Desplaza para avanzar</span></div>`;
  stage.appendChild(hud);
  const skip = el("a", "tour-skip", "Saltar recorrido ↓"); skip.href = "#proyectos"; stage.appendChild(skip);

  hero.before(sec);
  html.classList.add("has-tour");

  const hK = $(".th-k", hud), hT = $(".th-t", hud), hM = $(".th-m", hud), hC = $(".th-c b", hud);
  const prevB = $(".th-prev", hud), nextB = $(".th-next", hud);

  /* Paradas: la cámara se detiene delante de cada obra y solo se mueve entre una y otra.
     Así el paseo es tranquilo: la rueda avanza, la imagen se queda quieta para mirarla. */
  const VIEW = 380;                                   // distancia a la que se mira cada obra
  const stops = [0].concat(items.map(it => -it.z - VIEW), [END]);
  const SEG = stops.length - 1, HOLD = 0.38;
  const ease = t => t * t * (3 - 2 * t);
  let W = 0, H = 0, spanPx = 0, segPx = 0;
  function layout() {
    W = innerWidth; H = innerHeight;
    const wide = W >= 760;
    const pw = wide ? Math.min(W * 0.52, 900) : W * 1.12;
    const x = wide ? W * 0.26 : W * 0.06;
    items.forEach(it => {
      it.el.style.width = pw + "px";
      it.base = `translate3d(${it.side * x}px, 0px, ${it.z}px) rotateY(${-it.side * (wide ? 16 : 8)}deg)`;
      it.el.style.transform = it.base;
    });
    exit.style.transform = `translate3d(0,0,${-END + 200}px)`;
    floor.style.height = ceil.style.height = (END + 3000) + "px";
    segPx = H * (wide ? 0.55 : 0.5);
    spanPx = segPx * SEG;
    sec.style.height = (spanPx + H) + "px";
    frame(true);
  }

  let camZ = 0, target = 0, mx = 0, lx = 0, raf = 0, cur = -1;
  if (matchMedia("(pointer: fine)").matches) addEventListener("pointermove", e => { mx = e.clientX / W - 0.5; kick(); }, { passive: true });

  function scrolled() { return clamp(-sec.getBoundingClientRect().top / spanPx); }
  function zFor(p) {
    const u = p * SEG, j = Math.min(SEG - 1, Math.floor(u)), t = u - j;
    return stops[j] + (stops[j + 1] - stops[j]) * ease(clamp((t - HOLD) / (1 - HOLD)));
  }
  function frame(force) {
    const p = scrolled();
    html.classList.toggle("in-tour", sec.getBoundingClientRect().bottom > innerHeight * 0.5);
    target = zFor(p);
    // Saltos largos (enlaces, botón de saltar): se aparece cerca en vez de cruzar el pasillo a toda velocidad
    if (Math.abs(target - camZ) > 2200) camZ = target - Math.sign(target - camZ) * 500;
    camZ += (target - camZ) * (force === true ? 1 : 0.12);
    lx += (mx - lx) * 0.05;
    // Solo un leve giro con el ratón (1,5°), sin cabeceo: mirar alrededor sin marear
    world.style.transform = `translate3d(0,0,${camZ.toFixed(1)}px) rotateY(${(lx * 3).toFixed(2)}deg)`;
    let near = null, best = 1e9;
    items.forEach(it => {
      const d = -(it.z + camZ);              // distancia delante de la cámara
      if (d < 9000 && !it.img.src) it.img.src = it.src;   // carga la foto antes de que aparezca
      const vis = d > 40 && d < 6500;
      it.el.style.visibility = vis ? "visible" : "hidden";
      if (!vis) return;
      // Lo que ya has pasado se desvanece antes de pegarse a la cámara; lo lejano se pierde en la niebla
      const fog = Math.min(clamp((d - 40) / 260), clamp(1 - (d - 600) / 4600));
      it.el.style.opacity = fog.toFixed(3);
      if (d > 180 && d < best) { best = d; near = it; }
    });
    // Entrada: la palabra no se atraviesa; sube y se desvanece con suavidad
    const g = clamp(camZ / (stops[1] * 0.75));
    gate.style.transform = `translate(-50%,calc(-50% - ${(g * 12).toFixed(2)}vh)) scale(${(1 + g * 0.08).toFixed(4)})`;
    gate.style.opacity = (1 - ease(g)).toFixed(3);
    gate.style.visibility = g < 1 ? "visible" : "hidden";
    sec.style.setProperty("--tp", p.toFixed(4));
    sec.style.setProperty("--intro", (1 - g).toFixed(3));
    const show = near && best < 2000 && g > 0.6 ? near : null;
    const idx = show ? show.i : -1;
    if (idx !== cur) {
      cur = idx; hud.classList.toggle("on", !!show);
      if (show) {
        const pr = show.p;
        hK.textContent = pr.cat || ""; hT.textContent = pr.t;
        hM.textContent = [pr.l, pr.fase === "terminado" ? pr.a : pr.e].filter(Boolean).join(" · ");
        hC.textContent = pad(show.i + 1);
        hud.classList.remove("swap"); void hud.offsetWidth; hud.classList.add("swap");
      }
    }
    prevB.disabled = p < 0.5 / SEG; nextB.disabled = p > 1 - 1.2 / SEG;
    if (Math.abs(target - camZ) > 0.3 || Math.abs(mx - lx) > 0.001) raf = requestAnimationFrame(frame);
    else raf = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener("scroll", kick, { passive: true });

  // Botones anterior / siguiente: llevan a la parada de la obra (justo al empezar su pausa)
  function goTo(k) {
    const j = clamp(k, 0, SEG);
    const top = sec.getBoundingClientRect().top + scrollY + j * segPx + segPx * 0.05;
    scrollTo({ top, behavior: "smooth" });
  }
  const segNow = () => Math.round(scrolled() * SEG);
  prevB.addEventListener("click", () => goTo(segNow() - 1));
  nextB.addEventListener("click", () => goTo(segNow() + 1));
  doc.addEventListener("keydown", e => {
    const r = sec.getBoundingClientRect(); if (r.top > 1 || r.bottom < innerHeight || e.target.closest("input,textarea,dialog")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(segNow() + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(segNow() - 1); }
  });
  addEventListener("resize", layout);
  layout();
}
