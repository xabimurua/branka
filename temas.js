/* En qué podemos ayudarte: los temas salen del mar con el scroll.
   Uso: Temas(section, alPulsar). La letra se ve oscura fuera del agua y clara dentro; el corte lo hace la propia ola. */
window.Temas = (section, pick) => {
  const view = section.querySelector(".tide-view"), canvas = view.querySelector("canvas"), dry = view.querySelector(".dry");
  const items = [...dry.querySelectorAll("article")], LAST = items.length - 1;
  items.forEach(a => a.querySelector("button").onclick = e => pick(e.currentTarget.textContent));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { section.classList.add("calm"); return () => {}; }

  const wet = dry.cloneNode(true); wet.className = "wet"; wet.setAttribute("aria-hidden", "true");
  wet.querySelectorAll("button").forEach(b => b.replaceWith(b.textContent)); dry.after(wet);
  const wetItems = [...wet.querySelectorAll("article")];
  const c = canvas.getContext("2d"), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const crest = v => (Math.exp(1.5 * v) - Math.exp(-1.5)) / (Math.exp(1.5) - Math.exp(-1.5)) * 2 - 1;
  /* Filas de atrás a delante. La primera es la que corta las letras */
  const ROWS = [
    { y: 0, a: 1, l: 128, v: .6, top: "#dc6a40", low: "#c04424" }, { y: .055, a: .9, l: 160, v: .8, top: "#c24825", low: "#a93019" },
    { y: .135, a: 1, l: 190, v: .95, top: "#ae351b", low: "#972712" }, { y: .24, a: 1.1, l: 225, v: 1.1, top: "#9c2a14", low: "#841f0e" },
    { y: .35, a: 1.2, l: 260, v: 1.25, top: "#8a2110", low: "#6b170a" }
  ], CUT = 0;
  let W = 0, H = 0, u = 1, line = 0, step = 0, tall = [], shown = 0, push = 0, run = 0, clock = 2, last = 0, lastY = scrollY, on = false, raf = 0;

  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1); W = view.clientWidth; H = view.clientHeight; u = clamp(W / 1264, .5, 1.3);
    canvas.width = W * d; canvas.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    line = H * .63; tall = items.map(a => a.offsetHeight); step = Math.max(...tall) + H * .17;
  };
  const read = () => { const r = section.getBoundingClientRect(); return clamp((parseFloat(getComputedStyle(view).top) - r.top) / Math.max(1, r.height - H)) * LAST; };
  /* Cada tema descansa un momento fuera del agua antes de que suba el siguiente */
  const rest = t => { const i = Math.min(LAST - 1, Math.floor(t)); return i + smooth((t - i - .2) / .6); };
  const profile = (r, id, x) => {
    const L = r.l * u, X = x + run * r.v * 60 * u * (id % 2 ? 1 : -.7);
    return crest(Math.sin(X / L + id * 2.2)) * (.5 + .5 * Math.sin(X / (L * 2.7) + id + clock * .3)) * .85 + Math.sin(X / (L * .37) + clock * 1.3 + id * 3) * .13;
  };

  const draw = () => {
    let g = c.createLinearGradient(0, 0, 0, line); g.addColorStop(0, "#fdeadb"); g.addColorStop(1, "#f8bd92");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const amp = Math.max(24, 44 * u) * (1 + push * 1.5), n = Math.ceil(W / 8) + 2, pts = [];
    ROWS.forEach((r, id) => {
      const base = line + r.y * H, hs = [], ys = [];
      for (let i = 0; i < n; i++) { hs[i] = profile(r, id, i * 8); ys[i] = base - hs[i] * amp * r.a; }
      g = c.createLinearGradient(0, base - amp * r.a, 0, base + H * .2); g.addColorStop(0, r.top); g.addColorStop(1, r.low);
      c.beginPath(); c.moveTo(0, H); ys.forEach((y, i) => c.lineTo(i * 8, y)); c.lineTo(W + 8, H); c.fillStyle = g; c.fill();
      c.beginPath(); ys.forEach((y, i) => i ? c.lineTo(i * 8, y) : c.moveTo(0, y)); c.strokeStyle = `rgba(255,226,208,${[.6, .34, .24, .18, .14][id]})`; c.lineWidth = 1.4; c.stroke();
      if (id < 2) {
        const fat = i => Math.max(0, hs[i] - .22) * amp * r.a * .4 * (.65 + .35 * Math.sin(i * 8 / (11 * u) + id * 3 + clock));
        c.beginPath(); ys.forEach((y, i) => i ? c.lineTo(i * 8, y) : c.moveTo(0, y)); for (let i = n - 1; i >= 0; i--) c.lineTo(i * 8, ys[i] + fat(i));
        c.fillStyle = `rgba(255,247,239,${id ? .3 : .95})`; c.fill();
      }
      if (id === CUT) ys.forEach((y, i) => pts.push(`${i * 8}px ${y.toFixed(1)}px`));
    });
    dry.style.clipPath = `polygon(0 0,${pts.join(",")},${W + 8}px 0)`;
    wet.style.clipPath = `polygon(0 ${H}px,${pts.join(",")},${W + 8}px ${H}px)`;
    const s = rest(shown);
    items.forEach((a, i) => {
      const d = i - s, y = line - H * .115 - tall[i] + d * step, o = clamp(1 + (d + .1) * 3.4), hide = !o || y > H;
      [a, wetItems[i]].forEach(e => { e.style.transform = `translateY(${y.toFixed(1)}px)`; e.style.opacity = o; e.style.visibility = hide ? "hidden" : "visible"; });
    });
  };
  const frame = ms => {
    raf = 0; if (!canvas.isConnected) return stop();
    const dt = Math.min(.05, (ms - last) / 1000 || .016), t = read(); last = ms;
    shown += (t - shown) * (1 - Math.exp(-dt * 9));
    push += (clamp(Math.abs(scrollY - lastY) / dt / 1700) - push) * (1 - Math.exp(-dt * 3.4)); lastY = scrollY;
    clock += dt; run += dt * (.6 + push * 3); draw();
    if (on && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && on && !document.hidden) { last = performance.now(); lastY = scrollY; raf = requestAnimationFrame(frame); } };
  const resize = new ResizeObserver(() => { size(); draw(); }), watch = new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; wake(); });
  const stop = () => { cancelAnimationFrame(raf); resize.disconnect(); watch.disconnect(); document.removeEventListener("visibilitychange", wake); };
  /* Con teclado: al llegar a un tema, el scroll lo saca del agua */
  items.forEach((a, i) => a.querySelector("button").addEventListener("focus", e => {
    if (!e.target.matches(":focus-visible")) return;
    const r = section.getBoundingClientRect(); view.scrollTop = 0;
    scrollTo({ top: scrollY + r.top - parseFloat(getComputedStyle(view).top) + (r.height - H) * i / LAST, behavior: "instant" });
  }));
  size(); shown = read(); draw(); resize.observe(view); watch.observe(view); document.addEventListener("visibilitychange", wake);
  document.fonts && document.fonts.ready.then(() => { if (canvas.isConnected) { size(); draw(); } });
  return stop;
};
