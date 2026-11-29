// Synthesised sound effects (Web Audio). No audio files.
// iOS may suspend or interrupt the AudioContext after a screen lock;
// we resume (or recreate) before every sound and on visibility/focus.
(function () {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  let ctx = null;

  function create() {
    if (!Ctor) return null;
    try { ctx = new Ctor(); } catch (e) { ctx = null; }
    return ctx;
  }

  function ensure() {
    if (!ctx || ctx.state === "closed") create();
    return ctx;
  }

  async function ready() {
    let c = ensure();
    if (!c) return null;
    if (c.state === "closed") c = create();
    if (!c) return null;
    if (c.state !== "running") {
      try {
        await c.resume();
      } catch (e) {
        c = create();
        if (c && c.state !== "running") {
          try { await c.resume(); } catch (e2) { /* may need a later gesture */ }
        }
      }
    }
    if (c && c.state === "closed") c = create();
    return c;
  }

  function resumeSoft() {
    const p = ready();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }

  function tone(c, freq, start, dur, type, vol, endFreq) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(c.destination);
    o.start(start); o.stop(start + dur + 0.02);
  }

  async function withCtx(play) {
    const c = await ready();
    if (!c || c.state !== "running") return;
    play(c, c.currentTime);
  }

  const Sound = {
    unlock() { return ready(); },
    flip() {
      return withCtx((c, t) => {
        const len = 0.22;
        const buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
        const src = c.createBufferSource(); src.buffer = buf;
        const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
        f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(3200, t + len);
        const g = c.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
        src.connect(f).connect(g).connect(c.destination); src.start(t);
      });
    },
    correct() {
      return withCtx((c, t) => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, f, t + i * 0.08, 0.32, "triangle", 0.22));
      });
    },
    wrong() {
      return withCtx((c, t) => {
        tone(c, 220, t, 0.28, "sawtooth", 0.09, 150);
        tone(c, 165, t + 0.16, 0.36, "square", 0.06, 110);
      });
    },
    splash(level) {
      const boost = level >= 3 ? 1.15 : level >= 2 ? 1 : 0.85;
      return withCtx((c, t) => {
        const len = 0.42;
        const buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
          const env = Math.pow(1 - i / d.length, 1.6);
          d[i] = (Math.random() * 2 - 1) * env;
        }
        const src = c.createBufferSource(); src.buffer = buf;
        const lp = c.createBiquadFilter(); lp.type = "lowpass";
        lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(400, t + len);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16 * boost, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
        src.connect(lp).connect(g).connect(c.destination); src.start(t);
        tone(c, 520, t + 0.04, 0.12, "sine", 0.05 * boost, 240);
        tone(c, 780, t + 0.11, 0.1, "sine", 0.035 * boost, 360);
        tone(c, 240, t, 0.22, "triangle", 0.04 * boost, 90);
      });
    },
    _ready: ready,
    _ctx() { return ctx; },
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") resumeSoft();
  });
  window.addEventListener("pageshow", resumeSoft);
  window.addEventListener("focus", resumeSoft);
  window.addEventListener("pointerdown", resumeSoft, { passive: true });
  window.addEventListener("touchend", resumeSoft, { passive: true });

  window.Sound = Sound;
})();
