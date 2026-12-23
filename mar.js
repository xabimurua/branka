/* Portada de Branka: el mar, del amanecer al día, que avanza con el scroll.
   Uso: Mar(section) donde section contiene .stage-view, canvas y varios .leg.  Sin librerías. */
window.Mar = section => {
  const view = section.querySelector(".stage-view"), canvas = section.querySelector("canvas");
  const legs = [...section.querySelectorAll(".leg")], hint = section.querySelector(".hint");
  const c = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2, LAST = legs.length - 1, ROWS = 15;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const mix = (a, b, f) => a + (b - a) * f;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const blend = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const css = (a, o = 1) => `rgba(${a.map(Math.round)},${o})`;
  const FOAM = [255, 247, 239];

  /* Un estado del mar por parada. hz: horizonte; swell: altura de ola; peak: 0 redonda, 1 picada; r: radio del sol */
  const SEAS = [
    { hz: .67, swell: 78, peak: .7, sun: .5, sunY: .67, r: 120, top: "#fdeadb", low: "#f7b587", far: "#d9603a", sea: "#a52b17", deep: "#5f140a", sol: "#f08a35" },
    { hz: .62, swell: 86, peak: .75, sun: .74, sunY: .54, r: 178, top: "#fbdcc0", low: "#f59f66", far: "#c9512f", sea: "#8f2716", deep: "#4a120c", sol: "#f0702a" },
    { hz: .60, swell: 128, peak: 1, sun: .80, sunY: .30, r: 88, top: "#f3e3cd", low: "#eec49a", far: "#96656a", sea: "#4f3a4f", deep: "#1f1c33", sol: "#f3a254" },
    { hz: .60, swell: 78, peak: .7, sun: .80, sunY: .25, r: 74, top: "#dcebee", low: "#f8e6c8", far: "#7fa9ab", sea: "#2f6b7a", deep: "#143a4c", sol: "#fbc766" },
    { hz: .58, swell: 64, peak: .6, sun: .80, sunY: .22, r: 66, top: "#bfe0ef", low: "#f0f8f6", far: "#8accd0", sea: "#23859a", deep: "#0f5068", sol: "#ffe08e" }
  ].map(k => ({ ...k, top: rgb(k.top), low: rgb(k.low), far: rgb(k.far), sea: rgb(k.sea), deep: rgb(k.deep), sol: rgb(k.sol) }));
  const seaAt = t => {
    const i = Math.min(LAST - 1, Math.floor(t)), f = smooth((t - i - .12) / .76), a = SEAS[i], b = SEAS[i + 1], o = {};
    for (const k in a) o[k] = Array.isArray(a[k]) ? blend(a[k], b[k], f) : mix(a[k], b[k], f);
    return o;
  };

  let W = 0, H = 0, u = 1, small = false, t = 0, shown = 0, clock = 3, run = 0, roll = 0, push = 0, last = 0, on = false, raf = 0, lastY = scrollY;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, force: 0 };
  const size = () => {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; small = W < 700; u = Math.min(clamp(W / 1264, .56, 1.35), small ? H / 1100 : H / 640);
    canvas.width = W * d; canvas.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
  };

  /* Perfil de una ola (-1 a 1): valle ancho y cresta afilada, que se desplaza de lado mientras la fila viene hacia la orilla */
  const crest = (v, q) => (Math.exp(q * v) - Math.exp(-q)) / (Math.exp(q) - Math.exp(-q)) * 2 - 1;
  const height = (x, d, id, k) => {
    const L = mix(38, 250, d) * u, X = x + run * mix(10, 150, d) * u * (id % 2 ? 1 : .72);
    const set = .5 + .5 * Math.sin(X / (L * 2.9) + id * 1.9 + clock * .22);
    return crest(Math.sin(X / L + id * 2.4 + clock * .55), mix(.8, 2.3, k.peak)) * (.45 + .55 * set) * .82 + Math.sin(X / (L * .39) - clock * 1.5 + id * 4.1) * .13 + Math.sin(X / (L * .15) + clock * 2.3 + id) * .04;
  };

  const draw = () => {
    const k = seaAt(shown);
    if (small) { k.sunY = shown < .5 ? k.sunY : Math.max(k.sunY, .525); k.r *= .8; if (shown > .5 && shown < 1.5) k.sunY = .6; }
    const hz = k.hz * H, sx = k.sun * W, sy = k.sunY * H, sr = k.r * u;
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, css(k.top)); g.addColorStop(1, css(k.low));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(sx, sy, sr * .85, sx, sy, sr * 3.6); g.addColorStop(0, css(k.sol, .45)); g.addColorStop(1, css(k.sol, 0));
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = css(k.sol); c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();

    const n = Math.ceil(W / 7) + 3, ys = new Float32Array(n), hs = new Float32Array(n), at = i => i * 7 - 7;
    c.fillStyle = css(k.far); c.fillRect(0, hz, W, H - hz);
    c.lineCap = c.lineJoin = "round";
    const whole = Math.floor(roll), part = roll - whole;
    for (let j = 0; j <= ROWS; j++) {
      const d = (j + part) / ROWS, id = j - whole + 4000; /* cada fila conserva su ola mientras se acerca */
      const base = hz + (H * 1.16 - hz) * Math.pow(d, 1.7), amp = k.swell * u * Math.pow(d, 1.05) * (1 + push * .45) * (.86 + .14 * Math.sin(clock * .9 + id * 1.7));
      const near = mouse.force * Math.exp(-(((base - mouse.y) / (H * .13)) ** 2)) * 34 * u * (.3 + d);
      let top = 1e9;
      for (let i = 0; i < n; i++) {
        hs[i] = height(at(i), d, id, k); ys[i] = base - hs[i] * amp;
        if (near > .2) { const q = (at(i) - mouse.x) / (130 * u); ys[i] -= near * Math.exp(-q * q) * Math.cos(q * 3.2 - clock * 3); }
        if (ys[i] < top) top = ys[i];
      }
      const tone = d < .4 ? blend(k.far, k.sea, d / .4) : blend(k.sea, k.deep, clamp((d - .4) / .6));
      /* cuerpo: la cresta deja pasar la luz, la base se oscurece */
      const tall = Math.max(6, amp * 1.9 + (H - hz) * .035);
      g = c.createLinearGradient(0, top, 0, top + tall); g.addColorStop(0, css(blend(tone, blend(k.far, k.low, .3), .62))); g.addColorStop(.38, css(tone)); g.addColorStop(1, css(blend(tone, k.deep, .55)));
      c.beginPath(); c.moveTo(-7, H + 4); for (let i = 0; i < n; i++) c.lineTo(at(i), ys[i]); c.lineTo(W + 14, H + 4); c.fillStyle = g; c.fill();
      /* camino del sol sobre las caras de las olas */
      const wide = sr * mix(.95, 1.9, d); c.strokeStyle = css(blend(k.sol, FOAM, .25), mix(.95, .42, clamp(d))); c.lineWidth = mix(1.4, 6, d) * u; c.beginPath();
      for (let line = 0; line < 2; line++) for (let i = 1, pen = false; i < n; i++) {
        const x = at(i), far = Math.abs(x - sx) / wide, drop = (line * .32 + .1) * tall, lit = far < 1 && Math.sin(x / (mix(9, 42, d) * u) + id * 5.3 + line * 2.4 + clock * 1.7) * .5 + .5 > .36 + far * .6;
        if (lit) { if (!pen) c.moveTo(x - 7, ys[i - 1] + drop); c.lineTo(x, ys[i] + drop); } pen = lit;
      }
      c.stroke();
      /* filo de luz y espuma: gruesa arriba de la cresta, deshilachada por debajo */
      c.beginPath(); for (let i = 0; i < n; i++) i ? c.lineTo(at(i), ys[i]) : c.moveTo(at(i), ys[i]);
      c.strokeStyle = css(blend(k.low, FOAM, .4), .38); c.lineWidth = mix(.7, 1.8, d) * u; c.stroke();
      if (d > .1) {
        const th = mix(.5, .16, k.peak), fat = i => Math.max(0, hs[i] - th) * amp * .42 * (.62 + .38 * Math.sin(at(i) / (mix(5, 15, d) * u) + id * 3 + clock * 1.3));
        c.fillStyle = css(FOAM, mix(.55, .93, k.peak)); c.beginPath();
        for (let i = 0; i < n; i++) if (hs[i] > th) {
          const a = i; while (i < n - 1 && hs[i] > th) i++;
          c.moveTo(at(a), ys[a]); for (let q = a; q <= i; q++) c.lineTo(at(q), ys[q]); for (let q = i; q >= a; q--) c.lineTo(at(q), ys[q] + fat(q));
        }
        c.fill();
      }
    }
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
    clock += dt; run += dt * (.42 + push * 1.6); roll += dt * (.34 + push * 1.3);
    const f = 1 - Math.exp(-dt * 5); mouse.x += (mouse.tx - mouse.x) * f; mouse.y += (mouse.ty - mouse.y) * f; mouse.force *= Math.exp(-dt * .9);
    draw(); legsAt(); if (hint) hint.style.opacity = clamp(1 - shown * 4);
    if (on && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && on && !document.hidden && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const resize = new ResizeObserver(() => { size(); draw(); }), watch = new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; wake(); });
  const move = e => {
    const r = canvas.getBoundingClientRect(); mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top;
    if (mouse.force < .05) { mouse.x = mouse.tx; mouse.y = mouse.ty; } mouse.force = Math.min(1, mouse.force + .09);
  };
  const stop = () => { cancelAnimationFrame(raf); resize.disconnect(); watch.disconnect(); document.removeEventListener("visibilitychange", wake); };

  if (calm) section.classList.add("calm");
  size(); t = shown = calm ? 0 : read(); draw(); if (!calm) legsAt();
  resize.observe(view);
  if (!calm) { watch.observe(view); view.addEventListener("pointermove", move, { passive: true }); document.addEventListener("visibilitychange", wake); }
  return stop;
};
