// Synthesised sound effects (Web Audio). No audio files.
// iOS may suspend or interrupt the AudioContext (screen lock, calls, other
// apps). Before every sound we resume it with a short timeout; if it will
// not run, the old context is closed and a fresh one is made, so there is
// only ever one alive. Sounds asked for while audio is waking up wait
// briefly and play once it runs; stale ones are dropped.
(function () {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  const RESUME_TIMEOUT = 400; // ms to wait for resume() before replacing the context
  const STALE_AFTER = 600;    // ms a requested sound may wait before it is skipped
  const LEAD = 0.025;         // s after currentTime each sound starts, so the first note is not clipped
  let ctx = null;
  let inflight = null;
  let unlocked = false; // a context has run at least once (a user gesture allowed audio)

  const now = () => (window.performance && performance.now ? performance.now() : Date.now());

  function closeQuietly(c) {
    if (!c || c.state === "closed") return;
    try {
      const p = c.close();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) { /* ignore */ }
  }

  function create() {
    if (!Ctor) return null;
    closeQuietly(ctx);
    ctx = null;
    try { ctx = new Ctor(); } catch (e) { ctx = null; }
    return ctx;
  }

  function ensure() {
    if (!ctx || ctx.state === "closed") create();
    return ctx;
  }

  function resumeWithin(c, ms) {
    let p;
    try { p = c.resume(); } catch (e) { return Promise.resolve(false); }
    if (!p || typeof p.then !== "function") return Promise.resolve(c.state === "running");
    return Promise.race([
      p.then(() => true, () => false),
      new Promise((res) => setTimeout(() => res(false), ms)),
    ]);
  }

  // One shared attempt at a time, so concurrent callers never make several contexts.
  function ready() {
    if (inflight) return inflight;
    inflight = (async () => {
      let c = ensure();
      if (!c) return null;
      if (c.state === "running") { unlocked = true; return c; }
      await resumeWithin(c, RESUME_TIMEOUT);
      // Before the first gesture the browser simply won't start audio; a new context would not help.
      if (c.state !== "running" && unlocked) {
        // timed out, rejected, or still suspended/interrupted: start over
        c = create();
        if (!c) return null;
        if (c.state !== "running") await resumeWithin(c, RESUME_TIMEOUT);
      }
      if (c.state === "running") unlocked = true;
      return c;
    })().finally(() => { inflight = null; });
    return inflight;
  }

  function resumeSoft() {
    if (!ctx) return; // nothing to wake yet; the first tap creates it
    const p = ready();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }

  // Inside a user gesture: resume synchronously and play a one-sample silent buffer,
  // which is what makes iOS fully unlock Web Audio.
  function unlockInGesture() {
    const c = ensure();
    if (!c) return Promise.resolve(null);
    try {
      if (c.state !== "running") {
        const p = c.resume();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
      const src = c.createBufferSource();
      src.buffer = c.createBuffer(1, 1, c.sampleRate || 22050);
      src.connect(c.destination);
      src.start(0);
    } catch (e) { /* ignore */ }
    return ready();
  }

  function waitForState(c, ms) {
    return new Promise((res) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        try { c && c.removeEventListener && c.removeEventListener("statechange", finish); } catch (e) { /* ignore */ }
        res();
      };
      try { c && c.addEventListener && c.addEventListener("statechange", finish); } catch (e) { /* ignore */ }
      setTimeout(finish, ms);
    });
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

  // Play once audio is running; wait up to STALE_AFTER ms, otherwise skip.
  async function withCtx(play) {
    const asked = now();
    for (;;) {
      const c = await ready();
      const waited = now() - asked;
      if (c && c.state === "running") {
        if (waited > STALE_AFTER) return false;
        play(c, c.currentTime + LEAD);
        return true;
      }
      if (waited >= STALE_AFTER) return false;
      await waitForState(c, Math.min(150, STALE_AFTER - waited));
    }
  }

  const Sound = {
    unlock() { return unlockInGesture(); },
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
    _ready: ready,
    _ctx() { return ctx; },
  };

  let warmed = false;
  function firstGesture() {
    if (warmed && ctx && ctx.state === "running") return;
    warmed = true;
    unlockInGesture().catch(() => {});
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") resumeSoft();
  });
  window.addEventListener("pageshow", resumeSoft);
  window.addEventListener("focus", resumeSoft);
  window.addEventListener("pointerdown", firstGesture, { passive: true, capture: true });
  window.addEventListener("touchend", firstGesture, { passive: true, capture: true });

  window.Sound = Sound;
})();
