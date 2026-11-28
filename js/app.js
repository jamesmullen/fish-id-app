(function () {
  const $ = (id) => document.getElementById(id);
  const ALL = [];
  COLLECTIONS.forEach((c) => c.fish.forEach(([slug, name, fact]) => ALL.push({ slug, name, fact, bg: c.bg })));
  const SESSION = 10;
  const RANDOM = [
    { id: "random-5", title: "Random 5", emoji: "🎲", bg: "ocean", random: 5 },
    { id: "random-10", title: "Random 10", emoji: "🎲", bg: "tropical", random: 10 },
  ];
  const LIST = COLLECTIONS.concat(RANDOM);

  let deck = [], idx = 0, right = 0, current = null, flipped = false, busy = false;

  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function show(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    window.scrollTo(0, 0);
  }

  // Home
  const ul = $("collections");
  LIST.forEach((c) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.className = "coll"; b.dataset.id = c.id;
    const sample = c.random ? "clownfish" : c.fish[0][0];
    const label = c.random
      ? `${c.random} random cards from all 85 fish`
      : `${Math.min(SESSION, c.fish.length)} of ${c.fish.length} fish`;
    b.innerHTML =
      `<span class="coll-art" style="background-image:url(img/bg/${c.bg}.webp)">` +
      (c.random ? `<span class="dice">${c.random}</span>` : `<img src="img/fish/${sample}.webp" alt="" loading="lazy">`) +
      `</span><span class="coll-text"><span class="coll-title">${c.title}</span>` +
      `<span class="coll-count">${label}</span></span>` +
      `<span class="chev" aria-hidden="true">›</span>`;
    b.addEventListener("click", () => { Sound.unlock(); start(c); });
    li.appendChild(b); ul.appendChild(li);
  });

  function deal(c) {
    if (c.random) return shuffle(ALL).slice(0, c.random);
    const pool = c.fish.map(([slug, name, fact]) => ({ slug, name, fact, bg: c.bg }));
    return shuffle(pool).slice(0, Math.min(SESSION, pool.length));
  }

  function start(c) {
    current = c;
    deck = deal(c);
    idx = 0; right = 0;
    $("quiz-name").textContent = c.title;
    show("quiz");
    render();
  }

  function preload(i) {
    const f = deck[i]; if (!f) return;
    new Image().src = `img/fish/${f.slug}.webp`;
  }

  function render() {
    const f = deck[idx];
    const card = $("card");
    card.classList.add("no-anim"); card.classList.remove("flipped");
    void card.offsetWidth; card.classList.remove("no-anim");
    flipped = false; busy = false;
    $("answer").classList.remove("show"); $("answer").setAttribute("aria-hidden", "true");
    $("scene").style.backgroundImage = `url(img/bg/${f.bg}.webp)`;
    $("scene").className = "scene bg-" + f.bg;
    $("fish-img").src = `img/fish/${f.slug}.webp`;
    $("fish-thumb").src = `img/fish/${f.slug}.webp`;
    $("fish-name").textContent = f.name;
    $("fish-fact").textContent = f.fact;
    $("progress").textContent = `${idx + 1} / ${deck.length}`;
    $("bar-fill").style.width = `${(idx / deck.length) * 100}%`;
    card.classList.remove("enter"); void card.offsetWidth; card.classList.add("enter");
    preload(idx + 1);
  }

  function flip() {
    if (flipped || busy) return;
    flipped = true;
    Sound.flip();
    $("card").classList.add("flipped");
    setTimeout(() => { $("answer").classList.add("show"); $("answer").setAttribute("aria-hidden", "false"); }, 350);
  }
  $("card").addEventListener("click", flip);
  $("card").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });

  function answer(ok) {
    if (!flipped || busy) return;
    busy = true;
    if (ok) { right++; Sound.correct(); } else Sound.wrong();
    const card = $("card");
    card.classList.add(ok ? "good" : "bad");
    $("answer").classList.remove("show");
    setTimeout(() => {
      card.classList.remove("good", "bad");
      idx++;
      if (idx >= deck.length) finish(); else render();
    }, 650);
  }
  $("btn-right").addEventListener("click", () => answer(true));
  $("btn-wrong").addEventListener("click", () => answer(false));

  function finish() {
    $("bar-fill").style.width = "100%";
    const pct = Math.round((right / deck.length) * 100);
    $("score-pct").textContent = pct + "%";
    $("score-detail").textContent = `${right} of ${deck.length} correct · ${current.title}`;
    $("score-msg").textContent =
      pct === 100 ? "Perfect! A true fish expert 🏆" :
      pct >= 80 ? "Excellent spotting! 🎣" :
      pct >= 50 ? "Nice work. Keep practising! 🐟" : "Every expert started somewhere. Try again! 🌊";
    show("results");
  }
  $("btn-retry").addEventListener("click", () => start(current));
  $("btn-home").addEventListener("click", () => show("home"));
  $("btn-back").addEventListener("click", () => show("home"));

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
