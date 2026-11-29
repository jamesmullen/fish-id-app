// Short celebratory splash on the results screen. Intensity follows the score.
// pointer-events: none, so Retry / Home / Practice stay clickable. Skipped
// under prefers-reduced-motion, and when no cards were answered.
(function () {
  const reduce = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  let canvas, ctx, raf = 0, running = false, start = 0, duration = 1800;
  let drops = [], fish = [], level = 0, dpr = 1, w = 0, h = 0;

  function intensity(pct, answered) {
    if (!answered || pct < 50) return 0;
    if (pct >= 100) return 3;
    if (pct >= 80) return 2;
    return 1;
  }

  function size() {
    const parent = canvas.parentElement || document.getElementById("results");
    const r = parent.getBoundingClientRect();
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(slugs, imgs) {
    drops = [];
    fish = [];
    const nDrop = level === 3 ? 42 : level === 2 ? 28 : 16;
    const nFish = level === 3 ? 5 : level === 2 ? 3 : 2;
    const originX = w / 2;
    const originY = Math.min(h * 0.62, h - 40);
    for (let i = 0; i < nDrop; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95;
      const spd = 180 + Math.random() * (level === 3 ? 320 : 240);
      drops.push({
        x: originX + (Math.random() - 0.5) * 50,
        y: originY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        r: 1.6 + Math.random() * (level === 3 ? 5.5 : 4),
        life: 0.55 + Math.random() * 0.7,
        born: Math.random() * 0.12,
        tint: Math.random() < 0.35 ? "rgba(200,230,230," : "rgba(255,255,255,",
      });
    }
    const picks = (imgs && imgs.length) ? imgs : [];
    for (let i = 0; i < nFish; i++) {
      const fromLeft = i % 2 === 0;
      const img = picks.length ? picks[i % picks.length] : null;
      const delay = 0.04 + i * 0.11;
      const x0 = fromLeft ? -40 - Math.random() * 30 : w + 40 + Math.random() * 30;
      const x1 = fromLeft ? w * (0.55 + Math.random() * 0.35) : w * (0.1 + Math.random() * 0.35);
      const y0 = h * (0.55 + Math.random() * 0.22);
      const peak = (level === 3 ? 0.46 : 0.38) + Math.random() * 0.1;
      fish.push({
        img: img,
        x0: x0, x1: x1, y0: y0,
        peak: peak * h,
        delay: delay,
        dur: 0.9 + Math.random() * 0.25,
        flip: fromLeft ? 1 : -1,
        scale: (level === 3 ? 0.42 : 0.34) + Math.random() * 0.08,
        spin: (fromLeft ? -1 : 1) * (10 + Math.random() * 18),
      });
    }
    return { originX: originX, originY: originY };
  }

  function drawCrown(ctx, ox, oy, t, level) {
    const k = Math.min(1, t / 0.35);
    const ease = 1 - (1 - k) * (1 - k);
    const spread = (level === 3 ? 130 : 90) * ease;
    const alpha = (1 - Math.min(1, t / 0.7)) * 0.55;
    if (alpha <= 0) return;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = "rgba(230,245,250," + alpha + ")";
    ctx.beginPath();
    ctx.ellipse(0, 8, spread * 1.15, 14 * ease + 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const jets = level === 3 ? 9 : 7;
    for (let i = 0; i < jets; i++) {
      const a = -Math.PI / 2 + (i - (jets - 1) / 2) * 0.22;
      const len = spread * (0.7 + (i % 3) * 0.12);
      ctx.strokeStyle = "rgba(255,255,255," + (alpha * 0.9) + ")";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 4);
      ctx.quadraticCurveTo(
        Math.cos(a) * len * 0.5,
        Math.sin(a) * len * 0.55,
        Math.cos(a) * len,
        Math.sin(a) * len * 0.85 - 10 * ease
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const t = (now - start) / 1000;
    const fade = t > duration / 1000 - 0.4 ? Math.max(0, 1 - (t - (duration / 1000 - 0.4)) / 0.4) : 1;
    ctx.clearRect(0, 0, w, h);
    if (t >= duration / 1000) { stop(); return; }
    ctx.globalAlpha = fade;
    drawCrown(ctx, w / 2, Math.min(h * 0.72, h - 24), t, level);
    const g = 980;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      const age = t - d.born;
      if (age < 0 || age > d.life) continue;
      const x = d.x + d.vx * age;
      const y = d.y + d.vy * age + 0.5 * g * age * age;
      const a = 1 - age / d.life;
      ctx.beginPath();
      ctx.fillStyle = d.tint + (0.85 * a) + ")";
      ctx.ellipse(x, y, d.r * 0.7, d.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "rgba(255,255,255," + (0.7 * a) + ")";
      ctx.ellipse(x - d.r * 0.2, y - d.r * 0.25, d.r * 0.25, d.r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      const u = (t - f.delay) / f.dur;
      if (u < 0 || u > 1) continue;
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const x = f.x0 + (f.x1 - f.x0) * e;
      const y = f.y0 - 4 * f.peak * u * (1 - u);
      const rot = (f.spin * (u - 0.4)) * Math.PI / 180;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(f.flip * f.scale, f.scale);
      if (f.img && f.img.naturalWidth) {
        const iw = f.img.naturalWidth, ih = f.img.naturalHeight;
        const maxW = 160;
        const sc = maxW / iw;
        ctx.drawImage(f.img, -iw * sc / 2, -ih * sc / 2, iw * sc, ih * sc);
      } else {
        ctx.fillStyle = "rgba(47,93,80,0.85)";
        ctx.beginPath();
        ctx.ellipse(0, 0, 36, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function loadSlugs(slugs) {
    const uniq = [];
    (slugs || []).forEach(function (s) {
      if (s && uniq.indexOf(s) === -1) uniq.push(s);
    });
    const take = uniq.slice(0, 5);
    return Promise.all(take.map(function (s) {
      return new Promise(function (res) {
        const i = new Image();
        i.onload = function () { res(i); };
        i.onerror = function () { res(null); };
        i.src = "img/fish/" + s + ".webp";
      });
    })).then(function (arr) { return arr.filter(Boolean); });
  }

  function play(opts) {
    stop();
    opts = opts || {};
    const answered = opts.answered || 0;
    const pct = opts.pct || 0;
    level = intensity(pct, answered);
    if (level === 0 || reduce.matches) return Promise.resolve();
    const host = document.getElementById("results");
    if (!host) return Promise.resolve();
    canvas = document.getElementById("splash-canvas");
    if (!canvas) return Promise.resolve();
    try {
      ctx = canvas.getContext("2d");
    } catch (e) {
      return Promise.resolve();
    }
    if (!ctx) return Promise.resolve();
    duration = level === 3 ? 2000 : level === 2 ? 1800 : 1600;
    size();
    running = true;
    canvas.classList.add("on");
    if (window.Sound && typeof Sound.splash === "function") {
      try { Sound.splash(level); } catch (e) { /* ignore */ }
    }
    return loadSlugs(opts.slugs).then(function (imgs) {
      if (!running) return;
      spawn(opts.slugs, imgs);
      start = performance.now();
      raf = requestAnimationFrame(tick);
    });
  }

  function stop() {
    running = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (ctx && canvas) ctx.clearRect(0, 0, w, h);
    if (canvas) canvas.classList.remove("on");
    drops = [];
    fish = [];
  }

  window.Splash = {
    play: play,
    stop: stop,
    isRunning: function () { return running; },
    levelFrom: intensity,
  };
})();
