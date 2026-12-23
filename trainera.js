/* Portada de Branka: una trainera abstracta (trece remeros y su patrón) que avanza con el scroll, del amanecer al día.
   Uso: Trainera(section) donde section contiene .stage-view, canvas y varios .leg.  Sin librerías. */
window.Trainera = section => {
  const view = section.querySelector(".stage-view"), canvas = section.querySelector("canvas");
  const legs = [...section.querySelectorAll(".leg")], hint = section.querySelector(".hint");
  const c = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2, LAST = legs.length - 1;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const mix = (a, b, f) => a + (b - a) * f;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const blend = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const css = (a, o = 1) => `rgba(${a.map(Math.round)},${o})`;

  /* Un plano por parada. fx: punto de la trainera (cm) que se coloca en sx (fracción del ancho). */
  const SHOTS = [
    { s: .70, fx: 0, sx: .5, wl: .85, hz: .70, swell: 5, sun: .70, sunY: .67, top: "#fdeadb", low: "#f7b98a", sea: "#a52b17", deep: "#6f190c", sol: "#ec8f35" },
    { s: 1.85, fx: -520, sx: .69, wl: .87, hz: .64, swell: 7, sun: .80, sunY: .50, top: "#fbdcc0", low: "#f5a56c", sea: "#96301f", deep: "#5c1a12", sol: "#f0762c" },
    { s: .80, fx: 0, sx: .56, wl: .83, hz: .66, swell: 28, sun: .80, sunY: .34, top: "#fdeccd", low: "#fbd3a0", sea: "#7c4038", deep: "#43222a", sol: "#f7a53c" },
    { s: .78, fx: 0, sx: .56, wl: .83, hz: .64, swell: 8, sun: .82, sunY: .24, top: "#dcebee", low: "#f6e3c6", sea: "#2f6272", deep: "#17394a", sol: "#fbc766" },
    { s: .60, fx: 0, sx: .52, wl: .80, hz: .60, swell: 9, sun: .82, sunY: .20, top: "#c8e4f0", low: "#eef6f4", sea: "#1f7288", deep: "#114a60", sol: "#ffe39a" }
  ].map(k => ({ ...k, top: rgb(k.top), low: rgb(k.low), sea: rgb(k.sea), deep: rgb(k.deep), sol: rgb(k.sol) }));
  const shotAt = t => {
    const i = Math.min(LAST - 1, Math.floor(t)), f = smooth((t - i - .2) / .6), a = SHOTS[i], b = SHOTS[i + 1], o = {};
    for (const k in a) o[k] = Array.isArray(a[k]) ? blend(a[k], b[k], f) : mix(a[k], b[k], f);
    return o;
  };

  let W = 0, H = 0, u = 1, small = false, t = 0, shown = 0, phase = .1, dist = 0, clock = 0, push = 0, last = 0, on = false, raf = 0, px = 0, pxs = 0, lastY = scrollY;
  let drops = [], rings = [];
  const size = () => {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; small = W < 700; u = Math.min(clamp(W / 1264, .56, 1.3), small ? H / 1240 : H / 690);
    canvas.width = W * d; canvas.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
  };

  /* Mar */
  const wave = (x, a, z) => {
    const k = 1 / (150 * u), X = x + dist * u * (.5 + z * .5);
    return a * u * (Math.sin(X * k + clock * .7 + z) * .7 + Math.sin(X * k * 2.3 - clock * 1.1 + z * 4) * .22 + Math.sin(X * k * 5.1 + clock * 1.7) * .08);
  };
  const water = (y, a, z, fill, crest) => {
    c.beginPath(); c.moveTo(-5, H + 5);
    for (let x = -5; x <= W + 10; x += 9) c.lineTo(x, y + wave(x, a, z));
    c.lineTo(W + 5, H + 5); c.fillStyle = fill; c.fill();
    if (crest) { c.beginPath(); for (let x = -5; x <= W + 10; x += 9) c.lineTo(x, y + wave(x, a, z)); c.strokeStyle = crest; c.lineWidth = 1.6 * u; c.stroke(); }
  };

  /* Costa: dos lomas de un solo trazo que quedan atrás */
  const dune = (hz, x, w, h, fill) => { c.beginPath(); c.moveTo(x - w, hz + 1); c.bezierCurveTo(x - w * .45, hz + 1, x - w * .4, hz - h, x, hz - h); c.bezierCurveTo(x + w * .4, hz - h, x + w * .45, hz + 1, x + w, hz + 1); c.fillStyle = fill; c.fill(); };

  /* Trainera, en centímetros: proa a la derecha, patrón en popa a la izquierda. Cada remero es una hoja; el patrón, una hoja y un punto. */
  const sheer = x => x > 0 ? -24 - 58 * (x / 690) ** 2.2 : -24 - 40 * (-x / 668) ** 2.2;
  const SUIT = Array.from({ length: 13 }, (_, i) => css(blend(rgb("#ffdcae"), rgb("#ec8f35"), 1 - i / 12)));
  const line = (w, col, ...p) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const stroke = f => { /* f 0-.42 palada, resto recuperación */
    f = ((f % 1) + 1) % 1;
    return f < .42 ? { a: mix(.78, -.62, smooth(f / .42)), lift: 0, pull: smooth(f / .42) } : { a: mix(-.62, .78, smooth((f - .42) / .58)), lift: Math.sin((f - .42) / .58 * Math.PI), pull: 1 - smooth((f - .42) / .58) };
  };
  const bench = i => -396 + i * 66;
  const pose = (i, off = 0) => {
    const k = stroke(phase - i * .009), x = bench(i), P = [x - 16, sheer(x - 16) - 16];
    const hands = [P[0] - Math.sin(k.a) * 88, P[1] - 34 + k.lift * 9];
    const lean = mix(.62, -.42, k.pull), hip = [x + 6 + off, sheer(x) + 12], sh = [hip[0] - Math.sin(lean) * 66, hip[1] - Math.cos(lean) * 66];
    const tip = [P[0] + Math.sin(k.a) * 250, 74 - k.lift * 50];
    return { k, P, hands, hip, sh, lean, tip };
  };
  const leaf = (x, y, lean, h, w, fill) => {
    c.save(); c.translate(x, y); c.rotate(-lean); c.fillStyle = fill;
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w * 1.25, -h * .34, -w * 1.1, -h * .8, 0, -h); c.bezierCurveTo(w * 1.1, -h * .8, w * 1.25, -h * .34, 0, 0); c.fill(); c.restore();
  };
  const rower = i => { const x = bench(i), k = stroke(phase - i * .009); leaf(x + 4, sheer(x) + 10, mix(.66, -.46, k.pull), 112, 21, SUIT[i]); };
  const HEAD = [-520, -222];
  const cox = () => {
    line(6, "#fff6ee", [-516, sheer(-516) - 50], [-800, 34]);
    leaf(-520, sheer(-520) + 10, Math.sin(phase * TAU) * .02, 146, 25, "#1f100c");
    c.fillStyle = "#1f100c"; c.beginPath(); c.arc(HEAD[0], HEAD[1], 22, 0, TAU); c.fill();
  };
  /* La mirada del patrón: el cono del logo, abierto hacia lo que viene */
  const gaze = o => {
    const g = c.createLinearGradient(HEAD[0], 0, HEAD[0] + 1500, 0); g.addColorStop(0, `rgba(255,250,240,${o})`); g.addColorStop(1, "rgba(255,250,240,0)");
    c.fillStyle = g; c.beginPath(); c.moveTo(HEAD[0], HEAD[1]); c.lineTo(HEAD[0] + 1500, HEAD[1] - 250); c.lineTo(HEAD[0] + 1500, HEAD[1] + 200); c.fill();
  };
  const hull = () => {
    c.beginPath(); c.moveTo(-668, sheer(-668)); for (let x = -656; x < 690; x += 12) c.lineTo(x, sheer(x)); c.lineTo(690, sheer(690));
    c.bezierCurveTo(560, -6, 380, 22, 0, 22); c.bezierCurveTo(-380, 22, -550, 6, -668, sheer(-668)); c.closePath();
  };
  const oar = (i, col) => { const q = pose(i); line(q.k.lift > .05 ? 4.5 : 6, col, q.P, q.tip); };

  const draw = () => {
    const k = shotAt(shown);
    if (small) { k.s *= shown < 1.5 ? .82 : .9; k.sx = mix(.5, .56, clamp(1 - Math.abs(shown - 1))); if (shown < .8) k.fx = mix(-40, k.fx, shown / .8); else if (shown > 1.5) k.fx = mix(k.fx, -210, clamp((shown - 1.5) * 2)); k.sunY = Math.max(k.sunY, .47); }
    const hz = k.hz * H, wl = k.wl * H, S = k.s * u;
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, css(k.top)); g.addColorStop(1, css(k.low));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sx = k.sun * W - pxs * 10, sy = k.sunY * H, sr = mix(118, 62, clamp(shown / 3)) * u;
    g = c.createRadialGradient(sx, sy, sr * .8, sx, sy, sr * 3.4); g.addColorStop(0, css(k.sol, .42)); g.addColorStop(1, css(k.sol, 0));
    c.fillStyle = g; c.fillRect(0, 0, W, hz); c.fillStyle = css(k.sol); c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
    const slip = shown * W * .13 + dist * .02 * u + pxs * 16;
    dune(hz, W * .2 - slip, W * .5, 120 * u, css(blend(k.low, k.sea, .24))); dune(hz, W * 1.02 - slip * 1.5, W * .46, 82 * u, css(blend(k.low, k.sea, .42))); dune(hz, W * 1.75 - slip * 1.5, W * .5, 120 * u, css(blend(k.low, k.sea, .3)));
    g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, css(blend(k.sea, k.low, .22))); g.addColorStop(.5, css(k.sea)); g.addColorStop(1, css(k.deep));
    c.fillStyle = g; c.fillRect(0, hz, W, H - hz);
    c.lineCap = "round"; /* brillo del sol sobre el agua */
    for (let i = 0; i < 11; i++) { const y = hz + 5 + i * i * .9 * u + i * 4 * u; if (y > wl + 60 * u) break; const w = sr * (.95 - i * .06) * (.65 + .35 * Math.sin(clock * 1.5 + i * 2.1)); line((1.4 + i * .28) * u, css(k.sol, .75 - i * .05), [sx - w + Math.sin(clock + i) * 7, y], [sx + w + Math.sin(clock * .8 + i) * 7, y]); }
    water(mix(hz, wl, .42), k.swell * .45, 1.7, css(k.sea, .5), css(k.low, .16));

    const bx = k.sx * W - k.fx * S - pxs * 6, L = 380 * S, h1 = wave(bx - L, k.swell, 0), h2 = wave(bx + L, k.swell, 0), surge = stroke(phase);
    const by = wl + (h1 + h2) / 2 * .8, rot = clamp(Math.atan2(h2 - h1, 2 * L) * .8, -.12, .12) - (surge.pull - .5) * .008;
    const at = f => { c.save(); c.translate(bx, by); c.rotate(rot); c.scale(S, S); c.lineCap = "round"; c.lineJoin = "round"; f(); c.restore(); };
    at(() => { gaze(.14 + .62 * smooth(1 - Math.abs(shown - 1) * 2)); cox(); for (let i = 0; i < 13; i++) rower(i); hull(); c.fillStyle = "#fff6ee"; c.fill(); });
    water(wl + 19 * S, k.swell, 0, css(blend(k.sea, k.deep, .3)), css([255, 246, 238], .34));
    /* estela, remolinos y salpicaduras, en coordenadas de la trainera */
    at(() => {
      for (let i = 0; i < 4; i++) { const y = 30 + i * 12, o = .55 - i * .11; line(4 - i * .4, `rgba(255,246,238,${o})`, [-590 - i * 26, y], [-720 - i * 95 - Math.sin(clock * 2 + i) * 26, y + 5]); }
      rings.forEach(r => { c.strokeStyle = `rgba(255,246,238,${.6 * (1 - r.a)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(r.x, r.y, 10 + r.a * 42, 3 + r.a * 10, 0, 0, TAU); c.stroke(); });
      for (let i = 0; i < 13; i++) oar(i, "#fff6ee");
      c.save(); hull(); c.clip(); for (let i = 0; i < 13; i++) oar(i, css(blend(k.sea, k.deep, .3))); c.restore(); /* al cruzar el casco, el remo cambia de color */
      c.fillStyle = "rgba(255,248,242,.9)"; drops.forEach(d => { c.beginPath(); c.arc(d.x, d.y, d.r * (1 - d.a * .6), 0, TAU); c.fill(); });
    });
    water(mix(wl, H, .45), k.swell * 1.1, 2.6, css(k.deep, .5), css([255, 246, 238], .12));
    water(mix(wl, H, .8), k.swell * 1.2, 4.2, css(k.deep, .85));
  };

  const step = dt => {
    clock += dt;
    const before = ((phase % 1) + 1) % 1, rate = .42 + push * .75;
    phase += dt * rate; const now = ((phase % 1) + 1) % 1, k = stroke(phase);
    dist += dt * (70 + 190 * push) * (k.lift ? 1.05 : .8 + k.pull * .5);
    const drift = dt * (120 + 260 * push), swell = shotAt(shown).swell;
    if (now < before) for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) drops.push({ x: pose(i).tip[0], y: 66, vx: (Math.random() - .3) * 90, vy: -70 - Math.random() * 120, r: 2 + Math.random() * 3.5, a: 0 });
    if (before < .4 && now >= .4) for (let i = 0; i < 13; i += 2) rings.push({ x: pose(i).tip[0], y: 74, a: 0 });
    if (swell > 14 && Math.random() < dt * swell * 1.5) for (let j = 0; j < 4; j++) drops.push({ x: 600 + Math.random() * 50, y: 0, vx: -60 - Math.random() * 190, vy: -110 - Math.random() * 230, r: 3 + Math.random() * 5, a: 0 });
    drops.forEach(d => { d.a += dt * 1.3; d.vy += 420 * dt; d.x += d.vx * dt - drift * .3; d.y += d.vy * dt; }); drops = drops.filter(d => d.a < 1 && d.y < 84);
    rings.forEach(r => { r.a += dt * .55; r.x -= drift; }); rings = rings.filter(r => r.a < 1);
  };

  const legsAt = () => legs.forEach((l, i) => {
    const d = shown - i, o = clamp(1.75 - Math.abs(d) * 3.9);
    l.style.opacity = o; l.style.transform = `translateY(${(-d * 70).toFixed(1)}px)`; l.style.visibility = o ? "visible" : "hidden";
  });
  const read = () => { const r = section.getBoundingClientRect(), top = view.getBoundingClientRect(); return clamp((parseFloat(getComputedStyle(view).top) - r.top) / Math.max(1, r.height - top.height)) * LAST; };

  const frame = ms => {
    raf = 0; if (!canvas.isConnected) return stop();
    const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms;
    t = read(); shown += (t - shown) * (1 - Math.exp(-dt * 7)); if (Math.abs(t - shown) < .0005) shown = t;
    push += (clamp(Math.abs(scrollY - lastY) / dt / 1500) - push) * (1 - Math.exp(-dt * 3.2)); lastY = scrollY;
    pxs += (px - pxs) * (1 - Math.exp(-dt * 3));
    step(dt); draw(); legsAt(); if (hint) hint.style.opacity = clamp(1 - shown * 4);
    if (on && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && on && !document.hidden && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const still = () => { size(); draw(); };
  const resize = new ResizeObserver(still), watch = new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; wake(); });
  const move = e => { px = e.pointerType === "touch" ? 0 : e.clientX / innerWidth * 2 - 1; };
  const stop = () => { cancelAnimationFrame(raf); resize.disconnect(); watch.disconnect(); removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", wake); };

  if (calm) section.classList.add("calm");
  size(); t = shown = calm ? 0 : read();
  still(); if (!calm) legsAt();
  document.fonts && document.fonts.ready.then(() => { if (calm && canvas.isConnected) draw(); });
  resize.observe(view);
  if (!calm) { watch.observe(view); addEventListener("pointermove", move, { passive: true }); document.addEventListener("visibilitychange", wake); }
  return stop;
};
