/* Nieve de Navidad: copos suaves sobre toda la página, del 1 de diciembre al 6 de enero.
   No bloquea clics y no arranca si se pide menos movimiento.
   Para probarla fuera de temporada: branka.es/?nieve  ·  Sin librerías. */
(() => {
  const now = new Date(), month = now.getMonth(), day = now.getDate();
  const season = month === 11 || (month === 0 && day <= 6);
  if (!season && !new URLSearchParams(location.search).has("nieve")) return;

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const style = document.createElement("style");
  style.textContent = `
    .nieve { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 40; pointer-events: none; }
    @media print { .nieve { display: none; } }`;
  document.head.append(style);

  const canvas = document.createElement("canvas");
  canvas.className = "nieve";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  /* Copo difuminado, dibujado una sola vez por color: blanco sobre el mar, azul muy claro sobre las zonas blancas. */
  const dot = rgb => {
    const s = document.createElement("canvas");
    s.width = s.height = 32;
    const d = s.getContext("2d"), g = d.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(.5, `rgba(${rgb},.85)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    d.fillStyle = g;
    d.fillRect(0, 0, 32, 32);
    return s;
  };
  const white = dot("255,255,255"), blue = dot("190,210,226");

  const c = canvas.getContext("2d");
  let W = 0, H = 0, flakes = [], raf = 0, last = 0, clock = 0, scrolled = scrollY;
  const flake = () => {
    const z = Math.random() ** 1.6; /* 0 lejos, 1 cerca */
    return { x: Math.random() * W, y: Math.random() * H, z, r: 1.8 + z * 4, v: 20 + z * 42, a: .5 + z * .45, sway: 8 + Math.random() * 16, w: .3 + Math.random() * .6, p: Math.random() * 6.28 };
  };
  const size = () => {
    const w = innerWidth, h = innerHeight, k = Math.min(2, devicePixelRatio || 1);
    if (W) flakes.forEach(f => { f.x *= w / W; f.y *= h / H; });
    W = w; H = h;
    canvas.width = W * k; canvas.height = H * k;
    c.setTransform(k, 0, 0, k, 0, 0);
    const n = Math.round(Math.min(130, Math.max(40, W * H / 9000)));
    while (flakes.length < n) flakes.push(flake());
    flakes.length = n;
  };
  const wrap = (v, max) => ((v % max) + max) % max;
  const frame = ms => {
    const dt = Math.min(.05, (ms - last) / 1000 || 0);
    last = ms; clock += dt;
    const dy = scrollY - scrolled, wind = Math.sin(clock * .13) * 12;
    scrolled = scrollY;
    c.clearRect(0, 0, W, H);
    const sea = document.querySelector(".stage-view"), b = sea && sea.getBoundingClientRect();
    for (const f of flakes) {
      f.y = wrap(f.y + f.v * dt - dy * f.z * .25 + 10, H + 20) - 10;
      f.x = wrap(f.x + wind * (.4 + f.z) * dt + 30, W + 60) - 30;
      c.globalAlpha = f.a;
      const x = f.x + Math.sin(clock * f.w + f.p) * f.sway;
      const inSea = b && x > b.left && x < b.right && f.y > b.top && f.y < b.bottom;
      c.drawImage(inSea ? white : blue, x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    raf = requestAnimationFrame(frame);
  };
  const play = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { last = performance.now(); scrolled = scrollY; raf = requestAnimationFrame(frame); }
  };
  document.addEventListener("visibilitychange", play);
  addEventListener("resize", size);
  size();
  play();
})();
