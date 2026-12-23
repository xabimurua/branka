/* Portada de Branka: una trainera (trece remeros y su patrón) que avanza con el scroll, del amanecer al día.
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
    { s: .86, fx: 0, sx: .56, wl: .83, hz: .66, swell: 7, sun: .80, sunY: .34, top: "#fdeccd", low: "#fbd3a0", sea: "#7c4038", deep: "#43222a", sol: "#f7a53c" },
    { s: .82, fx: 0, sx: .58, wl: .83, hz: .64, swell: 30, sun: .82, sunY: .24, top: "#dcebee", low: "#f6e3c6", sea: "#2f6272", deep: "#17394a", sol: "#fbc766" },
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

  /* Costa: montes, espigón y faro que quedan atrás */
  const ridge = (hz, k, h, seed, fill) => {
    c.beginPath(); c.moveTo(-5, hz + 2);
    for (let x = -5; x <= W + 12; x += 12) {
      const X = x / u + dist * k + seed;
      c.lineTo(x, hz - h * u * Math.max(0, .42 + .36 * Math.sin(X / 260) + .24 * Math.sin(X / 113 + 1) + .07 * Math.sin(X / 41)));
    }
    c.lineTo(W + 5, hz + 2); c.fillStyle = fill; c.fill();
  };
  const harbour = (hz, sea, dawn) => {
    const x = W * (small ? .9 : .89) - shown * W * .3 - dist * .02 * u, q = u * 1.1;
    c.save(); c.translate(x, hz + 3); c.scale(q, q);
    c.fillStyle = css(blend(sea, [20, 12, 10], .45));
    c.beginPath(); c.moveTo(-90, 0); c.lineTo(-66, -15); c.lineTo(400, -19); c.lineTo(400, 0); c.fill();
    if (dawn > .05) {
      const g = c.createRadialGradient(-38, -92, 2, -38, -92, 90);
      g.addColorStop(0, `rgba(255,248,220,${.75 * dawn * (.65 + .35 * Math.sin(clock * 1.6))})`); g.addColorStop(1, "rgba(255,240,200,0)");
      c.fillStyle = g; c.fillRect(-130, -184, 184, 184);
    }
    c.fillStyle = "#fff6ee"; c.beginPath(); c.moveTo(-49, -15); c.lineTo(-44, -82); c.lineTo(-32, -82); c.lineTo(-27, -15); c.fill();
    c.fillStyle = "#a52b17"; c.fillRect(-46.5, -52, 17, 13); c.fillRect(-47, -84, 18, 4); c.fillRect(-42, -98, 8, 14);
    c.beginPath(); c.moveTo(-45, -97); c.lineTo(-38, -108); c.lineTo(-31, -97); c.fill();
    [[40, 34, 30], [76, 26, 40], [104, 38, 32], [146, 30, 46], [180, 40, 34]].forEach(([a, w, h], i) => {
      c.fillStyle = i % 2 ? "#f3dccb" : "#fff6ee"; c.fillRect(a, -17 - h, w, h);
      c.fillStyle = "#a52b17"; c.beginPath(); c.moveTo(a - 3, -17 - h); c.lineTo(a + w / 2, -30 - h); c.lineTo(a + w + 3, -17 - h); c.fill();
      c.fillStyle = "#5c2a20"; c.fillRect(a + w / 2 - 3, -8 - h, 6, 8);
    });
    c.restore();
  };

  /* Trainera, en centímetros: proa a la derecha, patrón de pie en popa a la izquierda */
  const sheer = x => x > 0 ? -46 - 70 * (x / 624) ** 2.4 : -46 - 42 * (-x / 612) ** 2.2;
  const SKIN = ["#f0b98f", "#c98a5e", "#e8a87c", "#8c5a3c", "#f0b98f", "#d59a6d", "#e8a87c"], HAIR = ["#2a1510", "#5a2d18", "#1b0f0c", "#120a08", "#7a4522", "#2a1510", "#3a1d12"];
  const line = (w, col, ...p) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const stroke = f => { /* f 0-.42 palada, resto recuperación */
    f = ((f % 1) + 1) % 1;
    return f < .42 ? { a: mix(.78, -.62, smooth(f / .42)), lift: 0, pull: smooth(f / .42) } : { a: mix(-.62, .78, smooth((f - .42) / .58)), lift: Math.sin((f - .42) / .58 * Math.PI), pull: 1 - smooth((f - .42) / .58) };
  };
  const bench = i => -392 + i * 126;
  const pose = (i, off = 0) => {
    const k = stroke(phase - i * .006), x = bench(i), P = [x - 34, sheer(x - 34) - 8];
    const hands = [P[0] - Math.sin(k.a) * 88, P[1] - 34 + k.lift * 9];
    const lean = mix(.62, -.42, k.pull), hip = [x + 6 + off, sheer(x) + 12], sh = [hip[0] - Math.sin(lean) * 66, hip[1] - Math.cos(lean) * 66];
    const tip = [P[0] + Math.sin(k.a) * 268, 50 - k.lift * 44];
    return { k, P, hands, hip, sh, lean, tip };
  };
  const rower = (i, far) => {
    const q = pose(i, far ? 17 : 0), dy = far ? -9 : 0, S = q.sh;
    c.save(); c.translate(0, dy);
    line(27, far ? "#c06a1f" : "#ec8f35", q.hip, S);
    const n = [S[0] - Math.sin(q.lean) * 24, S[1] - Math.cos(q.lean) * 24];
    line(10, SKIN[(i + (far ? 3 : 0)) % 7], S, n);
    c.fillStyle = SKIN[(i + (far ? 3 : 0)) % 7]; c.beginPath(); c.arc(n[0] - 1, n[1] - 3, 12.5, 0, TAU); c.fill();
    c.fillStyle = HAIR[(i + (far ? 2 : 0)) % 7]; c.beginPath(); c.arc(n[0] + 1, n[1] - 5, 13, -Math.PI * .92, Math.PI * .28); c.fill();
    if (!far) {
      const bend = 22 * q.k.pull, el = [(S[0] + q.hands[0]) / 2 + bend, (S[1] + q.hands[1]) / 2 + 9 + bend * .5];
      line(12, "#d87a22", S, [mix(S[0], el[0], .55), mix(S[1], el[1], .55)]);
      line(9, SKIN[i], [mix(S[0], el[0], .5), mix(S[1], el[1], .5)], el, q.hands);
    }
    c.restore();
  };
  const cox = point => {
    const b = Math.sin(phase * TAU) * 3, f = sheer(-512) + 6, hip = [-510 + b * .5, f - 78], sh = [-500 + b * 1.6, f - 137];
    const ap = [mix(-468, sh[0] + 92, point), mix(f - 96, sh[1] - 20, point)];
    line(7, "#f1cba2", [-478, f - 92], [-590, sheer(-590) - 4], [-770, 30]); line(17, "#f1cba2", [-722, 12], [-768, 30]);
    line(15, "#1f100c", [-526, f], [-520, f - 40], hip); line(15, "#1f100c", [-494, f], [-496, f - 40], hip);
    line(31, "#fff6ee", hip, sh); c.lineCap = "butt"; line(33, "#a52b17", [mix(hip[0], sh[0], -.08), mix(hip[1], sh[1], -.08)], [mix(hip[0], sh[0], .16), mix(hip[1], sh[1], .16)]); c.lineCap = "round";
    line(10, "#e8a87c", sh, [sh[0] + 3, sh[1] - 25]);
    c.fillStyle = "#e8a87c"; c.beginPath(); c.arc(sh[0] + 5, sh[1] - 32, 14, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(sh[0] + 17, sh[1] - 35); c.lineTo(sh[0] + 23, sh[1] - 29); c.lineTo(sh[0] + 16, sh[1] - 27); c.fill();
    c.fillStyle = "#1f100c"; c.beginPath(); c.ellipse(sh[0] + 2, sh[1] - 43, 20, 8, -.12, 0, TAU); c.fill(); line(3, "#1f100c", [sh[0], sh[1] - 49], [sh[0] - 1, sh[1] - 55]);
    line(12, "#fff6ee", sh, [mix(sh[0], ap[0], .5), mix(sh[1], ap[1], .5) + 5 * (1 - point)]); line(10, "#e8a87c", [mix(sh[0], ap[0], .5), mix(sh[1], ap[1], .5) + 5 * (1 - point)], ap);
    line(12, "#f0ded0", [sh[0] - 2, sh[1] + 5], [-492, f - 104]); line(10, "#e8a87c", [-492, f - 104], [-480, f - 92]);
  };
  const hull = () => {
    const path = () => { c.beginPath(); c.moveTo(-612, sheer(-612)); for (let x = -600; x <= 624; x += 24) c.lineTo(x, sheer(x)); c.quadraticCurveTo(600, -20, 530, 44); c.lineTo(-540, 44); c.quadraticCurveTo(-598, 0, -612, sheer(-612)); c.closePath(); };
    path(); c.fillStyle = "#fff6ee"; c.fill();
    c.save(); path(); c.clip();
    c.fillStyle = "rgba(60,20,10,.13)"; c.fillRect(-620, -2, 1250, 60);
    c.lineWidth = 27; c.strokeStyle = "#a52b17"; c.beginPath(); for (let x = -612; x <= 624; x += 24) c.lineTo(x, sheer(x)); c.stroke();
    c.restore();
    c.lineWidth = 4; c.strokeStyle = "#1f100c"; c.beginPath(); for (let x = -612; x <= 624; x += 12) c.lineTo(x, sheer(x)); c.stroke();
    c.save(); c.translate(452, -40); c.rotate(-.1); c.fillStyle = "#1f100c"; c.font = "500 37px Newsreader, Georgia, serif"; c.fillText("Branka", 0, 12); c.restore();
  };
  const oar = i => {
    const q = pose(i), d = [q.tip[0] - q.P[0], q.tip[1] - q.P[1]], b = [q.tip[0] - d[0] * .24, q.tip[1] - d[1] * .24];
    line(6, "#f1cba2", q.hands, q.P, b); line(q.k.lift > .05 ? 9 : 14, "#fff6ee", b, q.tip);
    line(4, "#1f100c", [q.P[0] - 5, q.P[1] + 2], [q.P[0] + 5, q.P[1] + 2]);
  };

  const draw = () => {
    const k = shotAt(shown), dawn = clamp(1 - shown / 2);
    if (small) { k.s *= shown < 1.5 ? .82 : .9; k.sx = mix(.5, .56, clamp(1 - Math.abs(shown - 1))); if (shown < .8) k.fx = mix(-40, k.fx, shown / .8); else if (shown > 1.5) k.fx = mix(k.fx, -210, clamp((shown - 1.5) * 2)); k.sunY = Math.max(k.sunY, .47); }
    const hz = k.hz * H, wl = k.wl * H, S = k.s * u;
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, css(k.top)); g.addColorStop(1, css(k.low));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sx = k.sun * W - pxs * 10, sy = k.sunY * H, sr = mix(118, 62, clamp(shown / 3)) * u;
    g = c.createRadialGradient(sx, sy, sr * .8, sx, sy, sr * 3.4); g.addColorStop(0, css(k.sol, .42)); g.addColorStop(1, css(k.sol, 0));
    c.fillStyle = g; c.fillRect(0, 0, W, hz); c.fillStyle = css(k.sol); c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
    c.save(); c.translate(-pxs * 16, 0);
    ridge(hz, .05, 150, 40, css(blend(k.low, k.sea, .28))); ridge(hz, .1, 92, 700, css(blend(k.low, k.sea, .5))); harbour(hz, k.sea, dawn);
    c.restore();
    if (shown > 2.3) { /* gaviotas */
      c.strokeStyle = `rgba(31,16,12,${clamp((shown - 2.3) * 1.5) * .75})`; c.lineWidth = 2 * u; c.lineCap = "round";
      for (let i = 0; i < 6; i++) { const a0 = small ? 0 : W * .5, x = a0 + ((i * 233 + clock * (16 + i * 3)) % (W - a0 + 120)) - 20, y = H * ((small ? .43 : .30) + .035 * ((i * 7) % 5)) + Math.sin(clock + i) * 6, f = Math.sin(clock * 5 + i * 2) * 5 * u, w = (10 + i % 3 * 3) * u; c.beginPath(); c.moveTo(x - w, y - f); c.quadraticCurveTo(x - w * .4, y - f - 4 * u, x, y); c.quadraticCurveTo(x + w * .4, y - f - 4 * u, x + w, y - f); c.stroke(); }
    }
    g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, css(blend(k.sea, k.low, .22))); g.addColorStop(.5, css(k.sea)); g.addColorStop(1, css(k.deep));
    c.fillStyle = g; c.fillRect(0, hz, W, H - hz);
    c.lineCap = "round"; /* brillo del sol sobre el agua */
    for (let i = 0; i < 11; i++) { const y = hz + 5 + i * i * .9 * u + i * 4 * u; if (y > wl + 60 * u) break; const w = sr * (.95 - i * .06) * (.65 + .35 * Math.sin(clock * 1.5 + i * 2.1)); line((1.4 + i * .28) * u, css(k.sol, .75 - i * .05), [sx - w + Math.sin(clock + i) * 7, y], [sx + w + Math.sin(clock * .8 + i) * 7, y]); }
    water(mix(hz, wl, .42), k.swell * .45, 1.7, css(k.sea, .5), css(k.low, .16));

    const bx = k.sx * W - k.fx * S - pxs * 6, L = 380 * S, h1 = wave(bx - L, k.swell, 0), h2 = wave(bx + L, k.swell, 0), surge = stroke(phase);
    const by = wl + (h1 + h2) / 2 * .8, rot = clamp(Math.atan2(h2 - h1, 2 * L) * .8, -.12, .12) - (surge.pull - .5) * .008;
    const at = f => { c.save(); c.translate(bx, by); c.rotate(rot); c.scale(S, S); c.lineCap = "round"; c.lineJoin = "round"; f(); c.restore(); };
    at(() => { for (let i = 0; i < 6; i++) rower(i, true); cox(smooth(1 - Math.abs(shown - 1) * 2.2)); for (let i = 0; i < 7; i++) rower(i); hull(); });
    water(wl + 7 * S, k.swell, 0, css(blend(k.sea, k.deep, .3)), css([255, 246, 238], .34));
    /* estela, remolinos y salpicaduras, en coordenadas de la trainera */
    at(() => {
      for (let i = 0; i < 7; i++) { const y = 16 + i * 7, o = .5 - i * .06; line(4 - i * .3, `rgba(255,246,238,${o})`, [-590 - i * 26, y], [-720 - i * 95 - Math.sin(clock * 2 + i) * 26, y + 5]); }
      line(5, "rgba(255,246,238,.7)", [566, 15], [486, 20], [404, 17]);
      rings.forEach(r => { c.strokeStyle = `rgba(255,246,238,${.6 * (1 - r.a)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(r.x, r.y, 10 + r.a * 42, 3 + r.a * 10, 0, 0, TAU); c.stroke(); });
      for (let i = 0; i < 7; i++) oar(i);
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
    if (now < before) for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) drops.push({ x: pose(i).tip[0], y: 42, vx: (Math.random() - .3) * 90, vy: -70 - Math.random() * 120, r: 2 + Math.random() * 3.5, a: 0 });
    if (before < .4 && now >= .4) for (let i = 0; i < 7; i++) rings.push({ x: pose(i).tip[0], y: 48, a: 0 });
    if (swell > 14 && Math.random() < dt * swell * 1.5) for (let j = 0; j < 4; j++) drops.push({ x: 560 + Math.random() * 40, y: 5, vx: -60 - Math.random() * 190, vy: -110 - Math.random() * 230, r: 3 + Math.random() * 5, a: 0 });
    drops.forEach(d => { d.a += dt * 1.3; d.vy += 420 * dt; d.x += d.vx * dt - drift * .3; d.y += d.vy * dt; }); drops = drops.filter(d => d.a < 1 && d.y < 62);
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
