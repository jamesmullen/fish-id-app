(function () {
  const $ = (id) => document.getElementById(id);
  // An animal can appear in several decks (cross-listed by slug in data.js), so Random draws from the UNIQUE set:
  // each animal is added once, with the background of the first deck that lists it.
  const ALL = [];
  const allSeen = new Set();
  COLLECTIONS.forEach((c) => c.fish.forEach(([slug, name, fact]) => {
    if (allSeen.has(slug)) return;
    allSeen.add(slug);
    ALL.push({ slug, name, fact, bg: c.bg, mouth: (window.MOUTHS && MOUTHS[slug]) || [16, 50] });
  }));
  const RANDOM = { id: "random", title: "Random", emoji: "🎲", bg: "ocean", pool: "all" };
  const LIST = COLLECTIONS.concat([RANDOM]);

  let deck = [], idx = 0, right = 0, current = null, flipped = false, busy = false, advanceTimer = null;
  let missed = [];
  let retryFrom = null;

  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function show(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    window.scrollTo(0, 0);
    if (id !== "results") cancelResultSong();
    if (window.__fishIdConsiderUpdate) window.__fishIdConsiderUpdate();
  }

  // Results songs: success at 50% or better, the sad-trombone fail below 50%.
  // Delayed so the final ✓/✗ sound finishes first; one pending song at a time.
  const RESULT_SONG_DELAY = 300;
  let resultSongTimer = null;
  function cancelResultSong() {
    if (resultSongTimer) { clearTimeout(resultSongTimer); resultSongTimer = null; }
  }
  function paintStars(pct) {
    const n = pct == null ? 0 : pct >= 80 ? 3 : pct >= 50 ? 2 : 1;
    Array.from($("stars").children).forEach((s, i) => s.classList.toggle("on", i < n));
  }
  function scheduleResultSong(pct) {
    paintStars(pct);
    cancelResultSong();
    resultSongTimer = setTimeout(() => {
      resultSongTimer = null;
      if (!$("results").classList.contains("active")) return;
      if (pct >= 50) Sound.success(); else Sound.fail();
    }, RESULT_SONG_DELAY);
  }

  // Home: S2 grouped single-column rows under section headings. Tapping a row opens the "How many cards?" bottom sheet.
  const ul = $("collections");
  const appRoot = $("app");
  const picker = $("picker");
  const pickDialog = picker.querySelector(".pick");
  let pickOpener = null;
  let pickColl = null;

  function countText(c) {
    const isRandom = c.pool === "all";
    return isRandom ? ALL.length + " animals" : c.fish.length + " " + (c.unit || "fish");
  }

  // Section order and membership. Any deck not listed here is added to the last group, so new decks never disappear.
  const GROUPS = [
    { name: "Close to Home", cls: "g-home", ids: ["ns-salt", "ns-fresh", "rock-pool"] },
    { name: "Around the World", cls: "g-world", ids: ["amazon", "reef", "polar", "africa", "pacific", "asia", "tropical"] },
    { name: "Ocean Animals", cls: "g-ocean", ids: ["whales", "sharks", "sea-creatures", "deep"] },
    { name: "Pets", cls: "g-pets", ids: ["aquarium"] },
  ];
  const byId = {};
  LIST.forEach((c) => { byId[c.id] = c; });
  const placed = new Set(GROUPS.flatMap((g) => g.ids));
  COLLECTIONS.forEach((c) => { if (!placed.has(c.id)) GROUPS[GROUPS.length - 1].ids.push(c.id); });

  function makeRow(c, cls) {
    const li = document.createElement("li");
    const row = document.createElement("button");
    row.type = "button";
    row.className = "coll row" + (c.pool === "all" ? " random" : "") + (cls ? " " + cls : "");
    row.dataset.id = c.id;
    row.setAttribute("aria-haspopup", "dialog");
    row.setAttribute("aria-label", `${c.title}, ${countText(c)}. Choose how many cards.`);
    const isRandom = c.pool === "all";
    const n = isRandom ? ALL.length : c.fish.length;
    row.innerHTML =
      `<span class="row-ic" aria-hidden="true">${isRandom ? "🎲" : c.emoji}</span>` +
      `<span class="row-title" aria-hidden="true">${c.title}</span>` +
      `<span class="row-count" aria-hidden="true">${n}</span>` +
      `<span class="row-go" aria-hidden="true">›</span>`;
    row.addEventListener("click", () => openPicker(c, row));
    li.appendChild(row);
    return li;
  }

  GROUPS.forEach((g, i) => {
    const sec = document.createElement("section");
    sec.className = "coll-group " + g.cls;
    sec.setAttribute("aria-labelledby", `grp-${i}`);
    const h = document.createElement("h2");
    h.className = "grp"; h.id = `grp-${i}`; h.textContent = g.name;
    const list = document.createElement("ul");
    list.className = "grp-list";
    g.ids.forEach((id) => { if (byId[id]) list.appendChild(makeRow(byId[id])); });
    sec.appendChild(h); sec.appendChild(list); ul.appendChild(sec);
  });
  if (byId.random) {
    const list = document.createElement("ul");
    list.className = "grp-list random-list";
    list.setAttribute("aria-label", "Random");
    list.appendChild(makeRow(byId.random));
    ul.appendChild(list);
  }

  function pickFocusables() {
    return Array.from(pickDialog.querySelectorAll("button")).filter((b) => !b.disabled && b.offsetParent !== null);
  }
  function openPicker(c, opener) {
    pickColl = c;
    pickOpener = opener;
    const isRandom = c.pool === "all";
    const total = isRandom ? ALL.length : c.fish.length;
    $("pick-title").textContent = c.title;
    $("pick-sub").textContent = "How many cards?";
    const third = $("pick-third");
    third.dataset.n = String(isRandom ? 20 : total);
    third.textContent = isRandom ? "20" : "All";
    const btns = picker.querySelectorAll(".pick-lens .len-btn");
    btns[0].setAttribute("aria-label", "5 cards");
    btns[1].setAttribute("aria-label", "10 cards");
    third.setAttribute("aria-label", isRandom ? "20 cards" : `All ${total} cards`);
    const art = $("pick-art");
    art.style.backgroundImage = `url(img/bg/${c.bg}.webp)`;
    art.innerHTML = isRandom
      ? `<span class="dice">🎲</span>`
      : `<img src="img/fish/${c.fish[0][0]}.webp" alt="">`;
    picker.hidden = false;
    // Everything behind the sheet is out of reach for screen readers and the keyboard.
    appRoot.setAttribute("aria-hidden", "true");
    if ("inert" in appRoot) appRoot.inert = true;
    pickDialog.focus();
  }
  function closePicker(restoreFocus) {
    if (picker.hidden) return;
    picker.hidden = true;
    appRoot.removeAttribute("aria-hidden");
    if ("inert" in appRoot) appRoot.inert = false;
    const opener = pickOpener;
    pickColl = null; pickOpener = null;
    if (restoreFocus !== false && opener && opener.isConnected) opener.focus();
    if (window.__fishIdConsiderUpdate) window.__fishIdConsiderUpdate();
  }
  picker.addEventListener("click", (e) => { if (e.target === picker) closePicker(); });
  $("pick-close").addEventListener("click", () => closePicker());
  picker.querySelectorAll(".pick-lens .len-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = pickColl;
      if (!c) return;
      Sound.unlock();
      closePicker(false);
      start(c, Number(btn.dataset.n));
    });
  });
  document.addEventListener("keydown", (e) => {
    if (picker.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); closePicker(); return; }
    if (e.key === "Tab") {
      const f = pickFocusables();
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === pickDialog)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!pickDialog.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });

  function deal(c) {
    const n = Math.min(c.count, c.pool === "all" ? ALL.length : c.fish.length);
    if (c.pool === "all") return shuffle(ALL).slice(0, n);
    const seen = new Set();
    const pool = c.fish.filter(([slug]) => !seen.has(slug) && seen.add(slug))
      .map(([slug, name, fact]) => ({ slug, name, fact, bg: c.bg, mouth: (window.MOUTHS && MOUTHS[slug]) || [16, 50] }));
    return shuffle(pool).slice(0, n);
  }

  function start(c, n) {
    if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
    const count = n != null ? n : (c.count || 10);
    current = Object.assign({}, c, { count });
    retryFrom = { c: c, n: count };
    missed = [];
    deck = deal(current);
    idx = 0; right = 0; flipped = false; busy = false;
    $("quiz-name").textContent = current.title;
    show("quiz");
    render();
  }

  function practiceMissed() {
    const pool = shuffle(missed.slice());
    if (!pool.length) return;
    missed = [];
    const title = (retryFrom && retryFrom.c && retryFrom.c.title) || (current && current.title) || "";
    current = Object.assign({}, (retryFrom && retryFrom.c) || current || {}, { count: pool.length, title: title });
    deck = pool;
    idx = 0; right = 0; flipped = false; busy = false;
    $("quiz-name").textContent = title;
    show("quiz");
    render();
  }

  function updatePracticeBtn() {
    const btn = $("btn-practice");
    if (!btn) return;
    const n = missed.length;
    if (n > 0) {
      btn.hidden = false;
      btn.textContent = "Practice the ones I missed (" + n + ")";
      $("btn-retry").classList.remove("primary");
      btn.classList.add("primary");
    } else {
      btn.hidden = true;
      $("btn-retry").classList.add("primary");
    }
  }

  function placeMouth(mouth) {
    const img = $("fish-img");
    const el = $("mouth");
    if (!img || !el) return;
    const [mx, my] = mouth || [16, 50];
    const apply = () => {
      const nw = img.naturalWidth, nh = img.naturalHeight;
      if (!nw) return;
      const cw = img.clientWidth, ch = img.clientHeight;
      const scale = Math.min(cw / nw, ch / nh);
      const rw = nw * scale, rh = nh * scale;
      const ox = img.offsetLeft + (cw - rw) / 2;
      const oy = img.offsetTop + (ch - rh) / 2;
      el.style.left = ox + rw * mx / 100 + "px";
      el.style.top = oy + rh * my / 100 + "px";
      el.classList.remove("on");
      void el.offsetWidth;
      el.classList.add("on");
    };
    if (img.complete && img.naturalWidth) apply();
    else img.addEventListener("load", apply, { once: true });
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
    placeMouth(f.mouth);
    $("fish-name").textContent = f.name;
    $("fish-fact").textContent = f.fact;
    $("progress").textContent = `${idx + 1} of ${deck.length}`;
    const dots = $("dots");
    dots.classList.toggle("many", deck.length > 10);
    if (dots.children.length !== deck.length) dots.innerHTML = deck.map(() => '<span class="dot"></span>').join("");
    Array.from(dots.children).forEach((d, i) => { d.className = "dot" + (i < idx ? " done" : i === idx ? " now" : ""); });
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
    if (ok) { right++; Sound.correct(); } else { missed.push(deck[idx]); Sound.wrong(); }
    const card = $("card");
    card.classList.add(ok ? "good" : "bad");
    $("answer").classList.remove("show");
    advanceTimer = setTimeout(() => {
      advanceTimer = null;
      card.classList.remove("good", "bad");
      idx++;
      if (idx >= deck.length) finish(); else render();
    }, 650);
  }
  $("btn-right").addEventListener("click", () => answer(true));
  $("btn-wrong").addEventListener("click", () => answer(false));

  function scoreMsg(pct) {
    return pct === 100 ? "Perfect! A true fish expert 🏆" :
      pct >= 80 ? "Excellent spotting! 🎣" :
      pct >= 50 ? "Nice work. Keep practising! 🐟" : "Every expert started somewhere. Try again! 🌊";
  }

  function finish() {
    $("bar-fill").style.width = "100%";
    const pct = Math.round((right / deck.length) * 100);
    document.querySelector(".res-label").textContent = "You scored";
    $("score-pct").textContent = pct + "%";
    $("score-detail").textContent = `${right} of ${deck.length} correct · ${current.title}`;
    $("score-msg").textContent = scoreMsg(pct);
    show("results");
    updatePracticeBtn();
    scheduleResultSong(pct);
  }

  function finishEarly() {
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
      $("card").classList.remove("good", "bad");
    }
    const answered = busy ? idx + 1 : idx;
    if (answered === 0) {
      document.querySelector(".res-label").textContent = "Session ended";
      $("score-pct").textContent = "—";
      $("score-detail").textContent = "No cards answered yet";
      $("score-msg").textContent = "Retry for a fresh deal, or head home when you're ready.";
      show("results");
      updatePracticeBtn();
      paintStars(null); // nothing answered: no stars, no song
      return;
    }
    if (answered >= deck.length) { finish(); return; }
    const pct = Math.round((right / answered) * 100);
    document.querySelector(".res-label").textContent = "You scored";
    $("score-pct").textContent = pct + "%";
    $("score-detail").textContent = `${right} of ${answered} correct, ${pct}%`;
    $("score-msg").textContent = scoreMsg(pct);
    show("results");
    updatePracticeBtn();
    scheduleResultSong(pct);
  }
  $("btn-finish").addEventListener("click", finishEarly);
  $("btn-practice").addEventListener("click", practiceMissed);
  $("btn-retry").addEventListener("click", () => {
    if (retryFrom) start(retryFrom.c, retryFrom.n);
    else start(current);
  });
  $("btn-home").addEventListener("click", () => show("home"));
  $("btn-back").addEventListener("click", () => show("home"));

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    // Update reliability: one open should get the newest version.
    // When a new service worker takes over from an older one, reload once, but only while the
    // child is on the home or results screen. Mid-quiz the reload waits, and a small chip lets
    // them update straight away if they want to.
    // Was this page already controlled by a service worker when it loaded? If not, the first
    // controllerchange is the very first install and must not reload. (Updated on that first event.)
    let hadController = !!navigator.serviceWorker.controller;
    let updatePending = false;
    let reloading = false;
    const chip = $("update-chip");

    function onSafeScreen() {
      const active = document.querySelector(".screen.active");
      return !active || active.id === "home" || active.id === "results";
    }
    // Loop guard: if this page load is itself the automatic update reload (flag set just before
    // reloading), don't reload again. A fresh open or a later update is not blocked.
    let cameFromUpdateReload = false;
    try {
      cameFromUpdateReload = sessionStorage.getItem("fish-id-update-reload") === "1";
      sessionStorage.removeItem("fish-id-update-reload");
    } catch (e) {}
    // The guard only covers the moments right after the automatic reload, when the new worker
    // may still be settling. After that, a later update can reload normally.
    if (cameFromUpdateReload) setTimeout(() => { cameFromUpdateReload = false; considerUpdate(); }, 5000);
    function reloadForUpdate() {
      if (reloading || cameFromUpdateReload) return;
      reloading = true;
      try { sessionStorage.setItem("fish-id-update-reload", "1"); } catch (e) {}
      location.reload();
    }
    function considerUpdate() {
      if (!updatePending || reloading) return;
      // While the "How many cards?" sheet is open the child is choosing; wait until it closes.
      if (!$("picker").hidden) return;
      if (onSafeScreen()) reloadForUpdate();
      else if (chip) chip.hidden = false;
    }
    window.__fishIdConsiderUpdate = considerUpdate;

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      // The very first install (no previous controller) must not reload.
      if (!hadController) { hadController = true; return; }
      updatePending = true;
      considerUpdate();
    });
    if (chip) chip.addEventListener("click", reloadForUpdate);

    let registration = null;
    function checkForUpdate() {
      if (registration) registration.update().catch(() => {});
    }
    const register = () => {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
        registration = reg;
        checkForUpdate();
      }).catch(() => {});
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") checkForUpdate();
    });
    window.addEventListener("pageshow", checkForUpdate);
  }
})();
