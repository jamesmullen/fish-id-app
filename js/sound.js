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

  // End-of-session songs for the results screen (same synth as the approved previews).
  function successSong(c, t) {
    const master = c.createGain();
    master.gain.setValueAtTime(0.7, t);
    master.connect(c.destination);
  
    function tone(freq, start, dur, type, vol, attack) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + (attack || 0.012));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(master);
      o.start(start);
      o.stop(start + dur + 0.02);
    }
  
    // Bouncy rising run
    tone(783.99, t + 0.00, 0.22, "triangle", 0.26); // G5
    tone(1046.50, t + 0.14, 0.22, "triangle", 0.26); // C6
    tone(1318.51, t + 0.28, 0.22, "triangle", 0.26); // E6
    tone(1567.98, t + 0.42, 0.30, "triangle", 0.28); // G6
    tone(1318.51, t + 0.60, 0.16, "triangle", 0.18); // E6 (little turn)
  
    // Final bright C major chord, sustained
    const ch = t + 0.74;
    tone(523.25, ch, 1.35, "triangle", 0.20, 0.02); // C5
    tone(659.25, ch, 1.35, "triangle", 0.18, 0.02); // E5
    tone(783.99, ch, 1.35, "triangle", 0.18, 0.02); // G5
    tone(1046.50, ch, 1.30, "triangle", 0.16, 0.02); // C6
    tone(2093.00, ch, 1.10, "sine", 0.08, 0.02); // C7 shimmer
  
    // Light sparkle on top
    const sp = [2093.00, 2637.02, 3135.96, 2637.02, 3135.96, 4186.01];
    sp.forEach((f, i) => tone(f, t + 0.80 + i * 0.10, 0.18, "sine", 0.035));
  }

  function failSongV2(c, t) {
    const master = c.createGain();
    master.gain.setValueAtTime(0.7, t);
    master.connect(c.destination);
  
    // One brass note: two slightly detuned sawtooths into a lowpass filter,
    // with a pitch bend down over the note (the "wah" sag).
    function brass(freq, start, dur, vol, bendTo, opts) {
      opts = opts || {};
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = opts.q || 2.5;
      // filter opens quickly then closes: "wah" brass attack
      lp.frequency.setValueAtTime(300, start);
      lp.frequency.linearRampToValueAtTime(opts.bright || 1400, start + 0.06);
      lp.frequency.exponentialRampToValueAtTime(opts.dull || 500, start + dur);
  
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + 0.035);
      g.gain.setValueAtTime(vol, start + Math.max(0.05, dur - 0.12));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  
      lp.connect(g).connect(master);
  
      const oscs = [];
      [-7, 7].forEach((cents) => {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.detune.setValueAtTime(cents, start);
        o.frequency.setValueAtTime(freq, start);
        if (bendTo) {
          // hold pitch briefly, then bend down over the rest of the note
          o.frequency.setValueAtTime(freq, start + dur * 0.35);
          o.frequency.exponentialRampToValueAtTime(bendTo, start + dur);
        }
        o.connect(lp);
        o.start(start);
        o.stop(start + dur + 0.05);
        oscs.push(o);
      });
      return { oscs, lp };
    }
  
    // Three chromatic steps down, each with a clear sag
    brass(261.63, t + 0.00, 0.42, 0.34, 246.94, { bright: 1500 }); // C4  -> B3
    brass(246.94, t + 0.46, 0.42, 0.34, 233.08, { bright: 1400 }); // B3  -> Bb3
    brass(233.08, t + 0.92, 0.42, 0.34, 220.00, { bright: 1300 }); // Bb3 -> A3
  
    // Long final "wahhh": A3 drooping toward F3, with wobbling vibrato
    const fs = t + 1.40;
    const fd = 1.00;
    const fin = brass(220.00, fs, fd, 0.36, 174.61, { bright: 1200, dull: 380, q: 3 });
    fin.oscs.forEach((o) => {
      const lfo = c.createOscillator();
      const depth = c.createGain();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(5.5, fs);
      lfo.frequency.linearRampToValueAtTime(6.5, fs + fd); // wobble speeds up slightly
      depth.gain.setValueAtTime(0, fs);
      depth.gain.linearRampToValueAtTime(35, fs + 0.25);   // vibrato fades in, ±35 cents
      depth.gain.linearRampToValueAtTime(55, fs + fd);     // and widens toward the end
      lfo.connect(depth).connect(o.detune);
      lfo.start(fs);
      lfo.stop(fs + fd + 0.05);
    });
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
    success() { return withCtx((c, t) => successSong(c, t)); },
    fail() { return withCtx((c, t) => failSongV2(c, t)); },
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
