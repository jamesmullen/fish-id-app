// Synthesised sound effects (Web Audio). No audio files.
(function () {
  let ctx = null;
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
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
  const Sound = {
    unlock() { ac(); },
    flip() {
      const c = ac(); if (!c) return;
      const t = c.currentTime, len = 0.22;
      const buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
      f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(3200, t + len);
      const g = c.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      src.connect(f).connect(g).connect(c.destination); src.start(t);
    },
    correct() {
      const c = ac(); if (!c) return;
      const t = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, f, t + i * 0.08, 0.32, "triangle", 0.22));
    },
    wrong() {
      const c = ac(); if (!c) return;
      const t = c.currentTime;
      tone(c, 220, t, 0.28, "sawtooth", 0.09, 150);
      tone(c, 165, t + 0.16, 0.36, "square", 0.06, 110);
    },
  };
  window.Sound = Sound;
})();
