// Gentle canvas-2D water ripple on the card front (row/column slice warp).
// Pauses while the card is flipping, when the back is showing, and when the
// document is hidden. Off under prefers-reduced-motion. Falls back to the
// static CSS scene if canvas setup or a draw fails.
(function () {
  const PERIOD = 5;
  const AMP_AT_400 = 4.2;
  const MAX_DPR = 1.5;
  const MAX_EDGE = 640;
  const FPS = 30;
  const FRAME = 1000 / FPS;

  const reduce = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false, addEventListener: function () {} };

  let scene, img, card, canvas, ctx, src, srcCtx, mid, midCtx, layer;
  let mouthAnchor = [16, 50];
  let bgImg = null, bgKey = "";
  let raf = 0, lastTs = 0, running = false, ready = false, failed = false;
  let cssW = 0, cssH = 0, dpr = 1, bufW = 0, bufH = 0, pad = 0, amp = 0, step = 1;
  let t0 = 0, gen = 0;
  const frameMs = [];
  const frameTs = [];
  let lastFrameMs = 0, avgFrameMs = 0;

  function shouldRun() {
    if (failed || reduce.matches || document.hidden) return false;
    if (!ready || !scene || !card) return false;
    if (card.classList.contains("flipped")) return false;
    const quiz = document.getElementById("quiz");
    if (quiz && !quiz.classList.contains("active")) return false;
    return true;
  }

  function mouthHome() {
    const mouth = document.getElementById("mouth");
    const swimmer = document.getElementById("swimmer");
    if (mouth && swimmer && mouth.parentNode !== swimmer) swimmer.appendChild(mouth);
  }

  function hideOverlay() {
    if (layer) layer.classList.remove("on");
    mouthHome();
  }

  function hideCanvas() {
    running = false;
    ready = false;
    hideOverlay();
  }

  function fail() {
    failed = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    hideCanvas();
  }

  function sizeBuffers() {
    const r = scene.getBoundingClientRect();
    cssW = Math.max(1, r.width);
    cssH = Math.max(1, r.height);
    dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    const long = Math.max(cssW, cssH) * dpr;
    if (long > MAX_EDGE) dpr *= MAX_EDGE / long;
    bufW = Math.max(1, Math.round(cssW * dpr));
    bufH = Math.max(1, Math.round(cssH * dpr));
    amp = AMP_AT_400 * (cssW / 400) * dpr;
    amp = Math.max(2.8 * dpr, Math.min(6 * dpr, amp));
    pad = Math.ceil(amp) + 3;
    canvas.width = bufW;
    canvas.height = bufH;
    src.width = bufW + pad * 2;
    src.height = bufH + pad * 2;
    mid.width = bufW + pad * 2;
    mid.height = bufH + pad * 2;
  }

  function layoutOverlay() {
    if (!layer || !scene) return;
    const wrap = layer.parentElement;
    if (!wrap) return;
    const sr = scene.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    layer.style.left = (sr.left - wr.left) + "px";
    layer.style.top = (sr.top - wr.top) + "px";
    layer.style.width = sr.width + "px";
    layer.style.height = sr.height + "px";
  }

  function placeLayerMouth() {
    const mouth = document.getElementById("mouth");
    if (!mouth || !layer || !img) return;
    if (mouth.parentNode !== layer) layer.appendChild(mouth);
    const box = fishBox();
    if (!box) return;
    const mx = mouthAnchor[0], my = mouthAnchor[1];
    mouth.style.left = (box.x + box.w * mx / 100) + "px";
    mouth.style.top = (box.y + box.h * my / 100) + "px";
    if (!mouth.classList.contains("on")) {
      mouth.classList.add("on");
    }
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      const i = new Image();
      i.onload = function () { resolve(i); };
      i.onerror = reject;
      i.src = url;
    });
  }

  function fishBox() {
    const sr = scene.getBoundingClientRect();
    const ir = img.getBoundingClientRect();
    const nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !ir.width) return null;
    const scale = Math.min(ir.width / nw, ir.height / nh);
    const rw = nw * scale, rh = nh * scale;
    return {
      x: ir.left + (ir.width - rw) / 2 - sr.left,
      y: ir.top + (ir.height - rh) / 2 - sr.top,
      w: rw,
      h: rh,
    };
  }

  function composite() {
    const W = bufW, H = bufH, p = pad;
    const sw = src.width, sh = src.height;
    srcCtx.setTransform(1, 0, 0, 1, 0, 0);
    srcCtx.clearRect(0, 0, sw, sh);
    if (bgImg && bgImg.naturalWidth) {
      const scale = Math.max(sw / bgImg.naturalWidth, sh / bgImg.naturalHeight);
      const bw = bgImg.naturalWidth * scale, bh = bgImg.naturalHeight * scale;
      srcCtx.drawImage(bgImg, (sw - bw) / 2, (sh - bh) / 2, bw, bh);
    }
    const box = fishBox();
    if (box && img.naturalWidth) {
      srcCtx.save();
      srcCtx.shadowOffsetY = 10 * dpr;
      srcCtx.shadowBlur = 10 * dpr;
      srcCtx.shadowColor = "rgba(0,0,0,0.28)";
      srcCtx.drawImage(img, p + box.x * dpr, p + box.y * dpr, box.w * dpr, box.h * dpr);
      srcCtx.restore();
    }
  }

  function warp(now) {
    const t = (now - t0) / 1000;
    const w = bufW, h = bufH, p = pad, a = amp, st = step;
    const tw = Math.PI * 2 / PERIOD;
    const fy1 = Math.PI * 2 / (h * 0.55);
    const fy2 = Math.PI * 2 / (h * 0.28);
    const fx1 = Math.PI * 2 / (w * 0.62);
    const srcW = src.width;

    midCtx.clearRect(0, 0, mid.width, mid.height);
    for (let y = 0; y < h; y += st) {
      const dx = a * Math.sin(y * fy1 + t * tw) + a * 0.35 * Math.sin(y * fy2 + t * tw * 1.27);
      let sy = p + y + a * 0.45 * Math.sin(y * fy1 * 0.7 + t * tw * 0.86);
      if (sy < 0) sy = 0;
      if (sy > src.height - st) sy = src.height - st;
      midCtx.drawImage(src, 0, sy, srcW, st, dx, p + y, srcW, st);
    }

    const midH = mid.height;
    if (ctx.fillStyle !== "#000") ctx.fillStyle = "#0a2030";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += st) {
      const dy = a * 0.55 * Math.sin(x * fx1 + t * tw * 0.92) + a * 0.2 * Math.sin(x * fx1 * 1.7 + t * tw * 1.15);
      ctx.drawImage(mid, p + x, 0, st, midH, x, dy - p, st, midH);
    }
  }

  function drawStatic() {
    composite();
    ctx.fillStyle = "#0a2030";
    ctx.fillRect(0, 0, bufW, bufH);
    ctx.drawImage(src, pad, pad, bufW, bufH, 0, 0, bufW, bufH);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (!shouldRun()) {
      running = false;
      if (card && card.classList.contains("flipped")) hideOverlay();
      return;
    }
    if (now - lastTs < FRAME - 2) return;
    lastTs = now;
    const t1 = performance.now();
    try {
      composite();
      warp(now);
    } catch (e) {
      fail();
      return;
    }
    lastFrameMs = performance.now() - t1;
    frameMs.push(lastFrameMs);
    if (frameMs.length > 45) frameMs.shift();
    avgFrameMs = 0;
    for (let i = 0; i < frameMs.length; i++) avgFrameMs += frameMs[i];
    avgFrameMs /= frameMs.length;
    frameTs.push(now);
    if (frameTs.length > 60) frameTs.shift();
    if (avgFrameMs > 20 && step === 1 && frameMs.length > 12) step = 2;
    layoutOverlay();
    placeLayerMouth();
    if (layer && !layer.classList.contains("on")) layer.classList.add("on");
    running = true;
  }

  function ensureCanvas() {
    if (canvas && ctx) return true;
    canvas = document.getElementById("wave-canvas");
    layer = document.getElementById("wave-layer");
    if (!canvas || !layer) return false;
    try {
      ctx = canvas.getContext("2d");
      src = document.createElement("canvas");
      srcCtx = src.getContext("2d");
      mid = document.createElement("canvas");
      midCtx = mid.getContext("2d");
    } catch (e) {
      fail();
      return false;
    }
    if (!ctx || !srcCtx || !midCtx) { fail(); return false; }
    return true;
  }

  async function sync(opts) {
    if (failed || reduce.matches) {
      hideCanvas();
      return;
    }
    scene = opts.scene;
    img = opts.img;
    card = opts.card;
    if (opts.mouth) mouthAnchor = opts.mouth;
    const url = opts.bgSrc;
    if (!scene || !img) return;
    if (!ensureCanvas()) { fail(); return; }
    const my = ++gen;
    ready = false;
    hideOverlay();
    try {
      if (url && url !== bgKey) {
        bgKey = url;
        bgImg = await loadImage(url);
      } else if (!bgImg && url) {
        bgImg = await loadImage(url);
      }
      if (my !== gen) return;
      if (!img.complete || !img.naturalWidth) {
        await new Promise(function (res, rej) {
          img.addEventListener("load", res, { once: true });
          img.addEventListener("error", rej, { once: true });
        });
      }
      if (my !== gen) return;
      if (scene.getBoundingClientRect().width < 2) {
        await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
      }
      if (my !== gen) return;
      sizeBuffers();
      layoutOverlay();
      if (!t0) t0 = performance.now();
      drawStatic();
      ready = true;
      if (layer) layer.classList.add("on");
      placeLayerMouth();
      lastTs = 0;
      frameTs.length = 0;
      frameMs.length = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    } catch (e) {
      fail();
    }
  }

  function stop() {
    gen++;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    hideCanvas();
  }

  function pause() {
    running = false;
    hideOverlay();
  }

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && ready && !raf) raf = requestAnimationFrame(tick);
  });
  if (reduce.addEventListener) {
    reduce.addEventListener("change", function () {
      if (reduce.matches) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        hideCanvas();
      }
    });
  }
  window.addEventListener("resize", function () {
    if (!ready || !scene || failed) return;
    try {
      sizeBuffers();
      layoutOverlay();
      if (layer && layer.classList.contains("on")) drawStatic();
    } catch (e) { fail(); }
  });

  window.Wave = {
    sync: sync,
    stop: stop,
    pause: pause,
    isActive: function () { return running && !failed && !reduce.matches; },
    stats: function () {
      let fps = 0;
      if (frameTs.length >= 2) {
        const span = frameTs[frameTs.length - 1] - frameTs[0];
        if (span > 0) fps = (frameTs.length - 1) / span * 1000;
      }
      return {
        running: running,
        ready: ready,
        failed: failed,
        reduced: !!reduce.matches,
        fps: fps,
        avgFrameMs: avgFrameMs,
        lastFrameMs: lastFrameMs,
        bufW: bufW,
        bufH: bufH,
        dpr: dpr,
        step: step,
        mode: failed ? "fallback" : (reduce.matches ? "off" : (running ? "wave" : (ready ? "paused" : "idle"))),
      };
    },
  };
})();
