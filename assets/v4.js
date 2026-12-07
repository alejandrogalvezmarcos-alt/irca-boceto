/* Irca Estudio · v4 «Del plano a la casa».
   Efectos de la capa v4 (ver v4.css). El contenido lo sigue montando app.js desde /contenido;
   este archivo solo cambia cómo se presenta. Si algo falla aquí, la web sigue funcionando como antes. */

const doc = document, html = doc.documentElement;
const $ = (s, r) => (r || doc).querySelector(s);
const $$ = (s, r) => [...(r || doc).querySelectorAll(s)];
const mq = q => window.matchMedia && matchMedia(q).matches;
const still = mq("(prefers-reduced-motion: reduce)");
const fine = mq("(hover: hover) and (pointer: fine)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs = {}, parent) => { const e = doc.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

function go(detail) {
  html.classList.add("v4");
  try { word(); } catch (e) { console.warn("[irca v4] portada", e); html.classList.remove("v4"); }
  try { horizontal(); } catch (e) { console.warn("[irca v4] obra", e); }
  try { if (!html.classList.contains("v5")) cad(); } catch (e) { console.warn("[irca v4] cursor", e); }
  try { planos(); } catch (e) { console.warn("[irca v4] planos", e); }
  sun3d().catch(e => console.warn("[irca v4] sol 3D", e));
}
if (html.classList.contains("ready")) go(); else doc.addEventListener("irca:listo", e => go(e.detail), { once: true });

/* ================= Portada: la palabra «irca» abre la foto ================= */
function word() {
  const hero = $(".hero"), stick = $(".hero-stick");
  if (still || html.classList.contains("v5")) { stick.style.setProperty("--o4", 1); return; }
  const box = doc.createElement("div"); box.className = "word"; box.setAttribute("aria-hidden", "true");
  const svg = svgEl("svg", {}, box);
  stick.appendChild(box);
  const ui = doc.createElement("div"); ui.className = "word-ui"; ui.setAttribute("aria-hidden", "true");
  ui.innerHTML = '<p><b>Irca Estudio</b>Arquitectura en Colmenar Viejo, Madrid.<br>Casas, clínicas y locales, de la idea a la llave.</p><span class="scroll-hint">Desplaza<i></i></span>';
  stick.appendChild(ui);

  let W = 0, H = 0, ox = 0, oy = 0, g, deco, ink, built = false;
  function build() {
    W = innerWidth; H = stick.offsetHeight;
    svg.textContent = ""; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const defs = svgEl("defs", {}, svg), mask = svgEl("mask", { id: "wm", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H }, defs);
    svgEl("rect", { width: W, height: H, fill: "#fff" }, mask);
    g = svgEl("g", {}, mask);
    const size = 100, t = svgEl("text", { x: W / 2, y: H / 2, "text-anchor": "middle", "font-size": size, fill: "#000" }, g); t.textContent = "irca";
    // Medir con una copia visible pero transparente (los elementos de una máscara no tienen caja en todos los navegadores)
    const probe = svgEl("text", { x: W / 2, y: H / 2, "text-anchor": "middle", "font-size": size, opacity: 0 }, svg); probe.textContent = "irca";
    let bb = probe.getBBox();
    const k = Math.min((W * (W < 700 ? 0.8 : 0.76)) / bb.width, (H * 0.62) / bb.height);
    [t, probe].forEach(n => n.setAttribute("font-size", size * k));
    bb = probe.getBBox();
    const dy = H / 2 - (bb.y + bb.height / 2) + H * 0.02;
    [t, probe].forEach(n => n.setAttribute("y", H / 2 + dy));
    bb = probe.getBBox();
    let ex; try { ex = probe.getExtentOfChar(0); } catch (e) { ex = { x: bb.x, y: bb.y, width: bb.width * 0.12, height: bb.height }; }
    ox = ex.x + ex.width / 2; oy = ex.y + ex.height * 0.74; // tronco de la «i», por debajo del punto
    probe.remove();
    ink = svgEl("rect", { class: "ink", width: W, height: H, mask: "url(#wm)" }, svg);

    // Dibujo técnico: retícula, líneas auxiliares y cotas alrededor de la palabra
    deco = svgEl("g", {}, svg);
    const grid = svgEl("g", { class: "grid" }, deco), step = Math.max(48, Math.round(W / 24));
    for (let x = (W / 2) % step; x < W; x += step) svgEl("line", { x1: x, y1: 0, x2: x, y2: H }, grid);
    for (let y = (H / 2) % step; y < H; y += step) svgEl("line", { x1: 0, y1: y, x2: W, y2: y }, grid);
    const x0 = bb.x, x1 = bb.x + bb.width, y0 = bb.y + bb.height * 0.12, y1 = bb.y + bb.height * 0.93, cy = y0 - Math.max(34, H * 0.06), cx = x1 + Math.max(28, W * 0.025);
    let delay = 0.25;
    const line = (d, cls = "cota draw", dash) => { const p = svgEl("path", { d, class: cls }, deco); const len = Math.ceil(p.getTotalLength()) + 2; p.style.setProperty("--len", len); p.style.animationDelay = delay.toFixed(2) + "s"; if (dash) p.setAttribute("stroke-dasharray", dash); delay += 0.08; return p; };
    const tick = (x, y) => `M${x - 6} ${y + 6}L${x + 6} ${y - 6}`;
    line(`M${x0} ${y0 - 10}V${cy - 10}`); line(`M${x1} ${y0 - 10}V${cy - 10}`);
    line(`M${x0 - 14} ${cy}H${x1 + 14}`); line(tick(x0, cy)); line(tick(x1, cy));
    line(`M${x1 + 10} ${y0}H${cx + 10}`); line(`M${x1 + 10} ${y1}H${cx + 10}`);
    line(`M${cx} ${y0 - 14}V${y1 + 14}`); line(tick(cx, y0)); line(tick(cx, y1));
    const lbl = (x, y, s, rot) => { const tx = svgEl("text", { x, y, class: "cota-t late", "text-anchor": "middle" }, deco); tx.textContent = s; if (rot) tx.setAttribute("transform", `rotate(-90 ${x} ${y})`); tx.style.animationDelay = (delay + 0.4).toFixed(2) + "s"; };
    lbl((x0 + x1) / 2, cy - 12, "IRCA ESTUDIO DE ARQUITECTURA");
    if (W > 700) lbl(cx + 18, (y0 + y1) / 2, "COLMENAR VIEJO · MADRID", true);
    built = true; frame();
  }
  function frame() {
    if (!built) return;
    const span = hero.offsetHeight - stick.offsetHeight;
    const p = clamp(scrollY / (span || 1));
    const z = clamp(p / 0.62), s = 1 + Math.pow(z, 3.2) * 90;
    g.setAttribute("transform", `translate(${ox} ${oy}) scale(${s}) translate(${-ox} ${-oy})`);
    deco.style.opacity = String(1 - clamp(z * 2.4));
    ink.style.opacity = String(1 - clamp((z - 0.82) / 0.18));
    box.style.visibility = z >= 1 ? "hidden" : "visible";
    stick.style.setProperty("--p4", z.toFixed(3));
    stick.style.setProperty("--o4", clamp((p - 0.6) / 0.18).toFixed(3));
    $(".hero-frame").style.transform = `scale(${(1.25 - 0.25 * z).toFixed(4)})`;
  }
  let tick = false;
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; frame(); }); } }, { passive: true });
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 150); });
  (doc.fonts ? doc.fonts.ready : Promise.resolve()).then(build);
}

/* ================= Obra seleccionada: recorrido horizontal ================= */
function horizontal() {
  const sec = $(".featured"), works = $(".works");
  if (!sec || sec.hidden || still || innerWidth < 900 || !works.children.length) return;
  if (html.classList.contains("has-tour")) return; // con el recorrido 3D no se repite otro desplazamiento lateral
  const items = $$(".work", works), fit = [1.5, 0.8, 1.5, 16 / 8.4, 1.5, 0.75];
  const head = $(".sec-head", sec);
  sec.classList.add("hz");
  const pin = doc.createElement("div"); pin.className = "hz-pin";
  const stick = doc.createElement("div"); stick.className = "hz-stick";
  const track = doc.createElement("div"); track.className = "hz-track";
  const intro = doc.createElement("div"); intro.className = "hz-intro";
  intro.innerHTML = `<p class="label">Obra seleccionada</p>`;
  intro.appendChild($("h2", head));
  const pp = doc.createElement("p"); pp.textContent = "Seis proyectos, de una casa en la sierra a un centro médico. Pulsa en cualquiera para ver la ficha completa."; intro.appendChild(pp);
  head.hidden = true;
  track.appendChild(intro);
  items.forEach((a, k) => {
    a.classList.remove("w-a", "w-b", "w-c", "w-d", "w-e", "w-f", "rv"); a.classList.add("in");
    a.style.setProperty("--ar", fit[k] || 1.5);
    track.appendChild(a);
  });
  const bar = doc.createElement("div"); bar.className = "hz-bar"; bar.innerHTML = `<span class="hz-n">01</span><i></i><span>${String(items.length).padStart(2, "0")}</span>`;
  stick.append(track, bar); pin.appendChild(stick);
  works.replaceWith(pin);
  // Las tarjetas en dientes de sierra necesitan espacio vertical: el bloque «sec-head» ya no ocupa sitio
  let dist = 0;
  function size() { dist = Math.max(0, track.scrollWidth - innerWidth); pin.style.height = (dist + innerHeight) + "px"; frame(); }
  const n = $(".hz-n", bar);
  function frame() {
    const r = pin.getBoundingClientRect(), t = clamp(-r.top / (dist || 1));
    track.style.transform = `translate3d(${(-t * dist).toFixed(1)}px,0,0)`;
    bar.style.setProperty("--hz", t.toFixed(4));
    let cur = 0;
    items.forEach((a, k) => {
      const f = a.firstElementChild, b = f.getBoundingClientRect();
      if (b.right < -200 || b.left > innerWidth + 200) return;
      const d = (b.left + b.width / 2 - innerWidth / 2) / innerWidth;
      f.firstElementChild.style.setProperty("--x", (d * -b.width * 0.12).toFixed(1) + "px");
      if (b.left < innerWidth * 0.6) cur = k;
    });
    n.textContent = String(cur + 1).padStart(2, "0");
  }
  let tk = false;
  addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; frame(); }); } }, { passive: true });
  addEventListener("resize", size);
  $$("img", track).forEach(i => i.complete || i.addEventListener("load", size, { once: true }));
  size();
}

/* ================= Cursor de cotas ================= */
function cad() {
  if (!fine || still) return;
  const c = doc.createElement("div"); c.className = "cad off"; c.setAttribute("aria-hidden", "true");
  c.innerHTML = '<i class="h"></i><i class="v"></i><i class="o"></i><span></span>';
  doc.body.appendChild(c); html.classList.add("has-cad");
  const lab = $("span", c);
  let x = -50, y = -50;
  const fmt = v => (v / 100).toFixed(2).replace(".", ",");
  addEventListener("mousemove", e => {
    x = e.clientX; y = e.clientY;
    c.style.transform = `translate(${x}px,${y}px)`;
    c.classList.remove("off");
    const hot = e.target.closest && e.target.closest("a,button,[data-cursor],[data-open],input,label");
    c.classList.toggle("hot", !!hot);
    const tag = hot && hot.closest("[data-cursor]") ? (hot.closest("[data-cursor]").getAttribute("data-cursor") || "Ver").toUpperCase() : "";
    lab.textContent = tag || `X ${fmt(e.pageX)}\nY ${fmt(e.pageY)}`;
    const host = (e.target.closest && e.target.closest("dialog[open]")) || doc.body;
    if (c.parentNode !== host) host.appendChild(c);
  }, { passive: true });
  html.addEventListener("mouseleave", () => c.classList.add("off"));
}

/* ================= Modo «Planos» ================= */
function planos() {
  const b = $(".bp-btn"); if (!b) return;
  b.addEventListener("click", () => {
    const on = !html.classList.contains("plano");
    const r = b.getBoundingClientRect();
    if (still) { set(on); return; }
    const w = doc.createElement("div"); w.className = "bp-wipe" + (on ? "" : " back");
    w.style.setProperty("--cx", (r.left + r.width / 2) + "px"); w.style.setProperty("--cy", (r.top + r.height / 2) + "px");
    doc.body.appendChild(w); void w.offsetWidth; w.classList.add("go");
    setTimeout(() => set(on), 480);
    setTimeout(() => w.remove(), 950);
  });
  function set(on) {
    html.classList.toggle("plano", on); b.setAttribute("aria-pressed", String(on));
    doc.querySelector('meta[name="theme-color"]').content = on ? "#0F3558" : "#F5F3EE";
    doc.dispatchEvent(new CustomEvent("irca:plano", { detail: on }));
  }
}

/* ================= Estudio solar en 3D ================= */
async function sun3d() {
  const fig = $(".sun-fig"); if (!fig) return;
  const t0 = doc.createElement("canvas");
  if (!(t0.getContext("webgl2") || t0.getContext("webgl"))) return;
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js");

  const wrap = doc.createElement("div"); wrap.className = "sun3d";
  wrap.innerHTML = '<div class="cards"><b>N</b><b>E</b><b>S</b><b>O</b></div><p class="hint">Arrastra para girar</p>';
  fig.appendChild(wrap); fig.classList.add("is3d");
  const cards = $$(".cards b", wrap);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  wrap.prepend(renderer.domElement);
  renderer.domElement.setAttribute("aria-label", "Maqueta 3D de una casa con la luz del sol según la hora y la época del año");
  renderer.domElement.setAttribute("role", "img");

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

  const C = { ground: 0x4b4943, wall: 0xEAE6DD, roof: 0x3a3833, glass: 0x24272a, edge: 0x000000, ring: 0x55534c };
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, metalness: 0 });
  const mGround = mat(C.ground), mWall = mat(C.wall), mRoof = mat(C.roof), mGlass = new THREE.MeshStandardMaterial({ color: C.glass, roughness: 0.25, metalness: 0.1 });
  const mFront = new THREE.MeshStandardMaterial({ color: 0x8d897f, roughness: 0.6, emissive: 0xE6B878, emissiveIntensity: 0 });
  const mEdge = new THREE.LineBasicMaterial({ color: C.edge, transparent: true, opacity: 0.18 });

  const ground = new THREE.Mesh(new THREE.CircleGeometry(15, 96), mGround);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const ring = new THREE.Mesh(new THREE.RingGeometry(14.2, 14.28, 128), new THREE.MeshBasicMaterial({ color: C.ring }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; scene.add(ring);
  const north = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 3), new THREE.MeshBasicMaterial({ color: 0xE6B878 }));
  north.rotation.x = -Math.PI / 2; north.position.set(0, 0.02, -13.4); scene.add(north);

  // La casa: dos volúmenes en «T», cubierta a dos aguas, voladizo sobre la fachada principal
  const house = new THREE.Group(); scene.add(house);
  const edges = [];
  function box(w, h, d, x, y, z, m = mWall) {
    const g = new THREE.BoxGeometry(w, h, d), mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; house.add(mesh);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), mEdge); e.position.copy(mesh.position); house.add(e); edges.push(e);
    return mesh;
  }
  function gable(w, h, d, x, y, z) {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    const mesh = new THREE.Mesh(g, mRoof); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; house.add(mesh);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), mEdge); e.position.copy(mesh.position); house.add(e); edges.push(e);
  }
  // Volumen de día, abierto a la fachada principal (que mira a -z antes de girar)
  box(9, 3.2, 5, 0, 1.6, -1.2);
  gable(9.6, 2.2, 5.6, 0, 3.2, -1.2);
  // Volumen de noche, más bajo, hacia atrás
  box(4.2, 2.8, 7, 1.6, 1.4, 4.6);
  box(4.6, 0.25, 7.4, 1.6, 2.92, 4.6, mRoof);
  // Fachada principal: gran ventanal y voladizo
  const front = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.3), mFront);
  front.position.set(-0.6, 1.35, -3.72); front.rotation.y = Math.PI; house.add(front);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.0), mGlass);
  glass.position.set(-0.6, 1.3, -3.73); glass.rotation.y = Math.PI; house.add(glass);
  box(7.2, 0.18, 1.5, -0.6, 2.75, -4.4, mRoof);
  // Muro de piedra y un árbol para leer las sombras
  box(0.35, 1.1, 6, -6.4, 0.55, 2, mat(0x8a8478));
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 8), mat(0x4a4339)); trunk.position.set(6.2, 0.8, -5); trunk.castShadow = true; scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshStandardMaterial({ color: 0x5c6a4a, roughness: 1, flatShading: true })); crown.position.set(6.2, 2.6, -5); crown.castShadow = true; scene.add(crown);

  const hemi = new THREE.HemisphereLight(0xdfe7ff, 0x24221e, 0.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun); scene.add(sun.target);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 16), new THREE.MeshBasicMaterial({ color: 0xFFD79A }));
  scene.add(orb);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 16), new THREE.MeshBasicMaterial({ color: 0xE6B878, transparent: true, opacity: 0.18 }));
  scene.add(halo);
  let pathLine = null;
  const pathMat = new THREE.LineDashedMaterial({ color: 0xE6B878, dashSize: 0.5, gapSize: 0.45, transparent: true, opacity: 0.7 });

  const R = 19, LAT = 40.66 * Math.PI / 180;
  const dir = (alt, az) => { const a = alt * Math.PI / 180, z = az * Math.PI / 180; return new THREE.Vector3(Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a)); };
  function solar(h, dec) {
    const d = dec * Math.PI / 180, H = (h - 12) * 15 * Math.PI / 180;
    const alt = Math.asin(Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H));
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(d) * Math.cos(LAT)) * 180 / Math.PI + 180;
    return { alt: alt * 180 / Math.PI, az: (az + 360) % 360 };
  }
  let lastDec = null;
  function drawPath(dec) {
    if (dec === lastDec) return; lastDec = dec;
    if (pathLine) { scene.remove(pathLine); pathLine.geometry.dispose(); }
    const pts = [];
    for (let h = 0; h <= 24; h += 0.1) { const q = solar(h, dec); if (q.alt > 0) pts.push(dir(q.alt, q.az).multiplyScalar(R)); }
    pathLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), pathMat); pathLine.computeLineDistances(); scene.add(pathLine);
  }

  let rotTarget = Math.PI, rot = Math.PI, state = null, camAz = 318, camEl = 27, dirty = true;
  const warm = new THREE.Color(0xff9a52), white = new THREE.Color(0xfff1dc);
  function apply(d) {
    state = d; drawPath(d.dec);
    rotTarget = -d.turn * Math.PI / 180;
    const v = dir(d.alt, d.az);
    orb.position.copy(v).multiplyScalar(R); halo.position.copy(orb.position);
    orb.visible = halo.visible = d.up;
    sun.position.copy(v).multiplyScalar(30);
    const low = clamp(d.alt / 25);
    sun.color.copy(warm).lerp(white, low);
    sun.intensity = d.up ? 0.6 + 2.6 * clamp(d.alt / 12) : 0;
    hemi.intensity = d.up ? 0.35 + 0.35 * low : 0.12;
    mFront.emissiveIntensity = d.lit ? 0.55 : 0;
    dirty = true;
  }
  doc.addEventListener("irca:sol", e => apply(e.detail));
  doc.dispatchEvent(new Event("irca:sol?"));

  doc.addEventListener("irca:plano", e => {
    const on = e.detail;
    mGround.color.set(on ? 0x0B2A47 : C.ground);
    mWall.color.set(on ? 0x163E63 : C.wall);
    mRoof.color.set(on ? 0x12385A : C.roof);
    mEdge.color.set(on ? 0xE4EFFA : C.edge); mEdge.opacity = on ? 0.9 : 0.18;
    dirty = true;
  });

  // Arrastrar para girar la cámara alrededor de la casa
  let drag = null;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, az: camAz, el: camEl }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!drag) return; camAz = drag.az - (e.clientX - drag.x) * 0.35; camEl = clamp(drag.el + (e.clientY - drag.y) * 0.2, 8, 80); dirty = true; });
  const end = () => { drag = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);

  function resize() {
    const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true;
  }
  new ResizeObserver(resize).observe(wrap); resize();

  let visible = false;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) loop(); }, { rootMargin: "100px" }).observe(wrap);
  const tmp = new THREE.Vector3(), cardPos = [[0, -16], [16, 0], [0, 16], [-16, 0]];
  let raf = 0, idle = 0;
  function loop() {
    if (raf) return;
    raf = requestAnimationFrame(function step(now) {
      raf = 0; if (!visible) return;
      if (!drag && !still) { idle += 1; if (idle > 240) { camAz += 0.04; dirty = true; } } else idle = 0;
      const dr = rotTarget - rot; if (Math.abs(dr) > 0.0005) { rot += dr * (still ? 1 : 0.08); dirty = true; }
      if (dirty) {
        house.rotation.y = rot;
        const a = camAz * Math.PI / 180, e = camEl * Math.PI / 180, dist = 52;
        cam.position.set(Math.sin(a) * Math.cos(e) * dist, Math.sin(e) * dist, -Math.cos(a) * Math.cos(e) * dist);
        cam.lookAt(0, 3.6, 0);
        renderer.render(scene, cam);
        const w = wrap.clientWidth, h = wrap.clientHeight;
        cardPos.forEach(([x, z], k) => { tmp.set(x, 0, z).project(cam); cards[k].style.left = ((tmp.x + 1) / 2 * w) + "px"; cards[k].style.top = ((1 - tmp.y) / 2 * h) + "px"; });
        dirty = false;
      }
      raf = requestAnimationFrame(step);
    });
  }
  loop();
}
