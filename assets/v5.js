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
    const fig = el("figure"); const img = new Image(); img.alt = ""; img.decoding = "async"; img.loading = it.i < 4 ? "eager" : "lazy"; img.src = f.src;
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
    <div class="th-r"><span class="th-c"><b>00</b> / ${pad(items.length)}</span><span class="th-bar"><i></i></span><span class="th-h">Desplaza para avanzar</span></div>`;
  stage.appendChild(hud);
  const skip = el("a", "tour-skip", "Saltar recorrido ↓"); skip.href = "#proyectos"; stage.appendChild(skip);

  hero.before(sec);
  html.classList.add("has-tour");

  const hK = $(".th-k", hud), hT = $(".th-t", hud), hM = $(".th-m", hud), hC = $(".th-c b", hud);
  let W = 0, H = 0, spanPx = 0;
  function layout() {
    W = innerWidth; H = innerHeight;
    const wide = W >= 760;
    const pw = wide ? Math.min(W * 0.42, 760) : W * 0.72;
    const x = wide ? W * 0.3 : W * 0.1;
    items.forEach(it => {
      it.el.style.width = pw + "px";
      it.base = `translate3d(${it.side * x}px, ${wide ? (it.i % 3 - 1) * 26 : 0}px, ${it.z}px) rotateY(${-it.side * (wide ? 24 : 14)}deg)`;
    });
    exit.style.transform = `translate3d(0,0,${-END + 200}px)`;
    floor.style.height = ceil.style.height = (END + 3000) + "px";
    spanPx = Math.max(H, (items.length * (wide ? 0.62 : 0.55) + 1.6) * H);
    sec.style.height = (spanPx + H) + "px";
    frame(true);
  }

  let camZ = 0, target = 0, vel = 0, mx = 0, my = 0, lx = 0, ly = 0, raf = 0, cur = -1;
  addEventListener("pointermove", e => { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; kick(); }, { passive: true });

  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / spanPx); }
  function frame(force) {
    target = progress() * END;
    const prev = camZ;
    camZ += (target - camZ) * (force === true ? 1 : 0.085);
    vel += ((camZ - prev) - vel) * 0.2;
    lx += (mx - lx) * 0.06; ly += (my - ly) * 0.06;
    const sk = clamp(vel * 0.03, -6, 6);
    world.style.transform = `translate3d(0,0,${camZ.toFixed(1)}px) rotateY(${(lx * 6).toFixed(2)}deg) rotateX(${(-ly * 4).toFixed(2)}deg)`;
    // Niebla y distorsión por velocidad
    let near = null, best = 1e9;
    items.forEach(it => {
      const d = -(it.z + camZ);              // distancia delante de la cámara
      const vis = d > -260 && d < 7000;
      it.el.style.visibility = vis ? "visible" : "hidden";
      if (!vis) return;
      const fog = d < 0 ? clamp(1 + d / 260) : clamp(1 - (d - 900) / 5200);
      it.el.style.opacity = fog.toFixed(3);
      it.el.style.transform = it.base + ` skewY(${(sk * it.side * -0.6).toFixed(2)}deg)`;
      if (d > 120 && d < best) { best = d; near = it; }
    });
    // La palabra de entrada va por delante de todo: se simula su profundidad con una escala
    const gd = 300 - camZ + 600;               // distancia a la cámara
    const gs = 900 / Math.max(1, 900 - (camZ - 300));
    gate.style.transform = `translate(-50%,-50%) scale(${Math.min(40, gs).toFixed(3)})`;
    gate.style.opacity = clamp((850 - camZ) / 450).toFixed(3);
    gate.style.visibility = camZ < 850 ? "visible" : "hidden";
    sec.style.setProperty("--tp", (camZ / END).toFixed(4));
    sec.style.setProperty("--intro", clamp(1 - camZ / 700).toFixed(3));
    const show = near && best < 2600 && camZ > 500 ? near : null;
    const idx = show ? show.i : -1;
    if (idx !== cur) {
      cur = idx; hud.classList.toggle("on", !!show);
      if (show) {
        const p = show.p;
        hK.textContent = p.cat || ""; hT.textContent = p.t;
        hM.textContent = [p.l, p.fase === "terminado" ? p.a : p.e].filter(Boolean).join(" · ");
        hC.textContent = pad(show.i + 1);
        hud.classList.remove("swap"); void hud.offsetWidth; hud.classList.add("swap");
      }
    }
    if (Math.abs(target - camZ) > 0.3 || Math.abs(mx - lx) > 0.001 || Math.abs(my - ly) > 0.001 || Math.abs(vel) > 0.05) raf = requestAnimationFrame(frame);
    else raf = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", layout);
  layout();
}
