/* Project Armageddon 2027
   Everything from data/*.json is written with textContent, never as HTML. */
(function () {
  "use strict";

  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var IST = 5.5 * 3600 * 1000; // India has no daylight saving, so a fixed offset is safe

  /* ---- Opening hit: start once the art is ready ---- */
  var art = Array.prototype.slice.call(document.querySelectorAll(".art .headline, .art .burst, .art .logo"));
  Promise.all(art.map(function (i) { return i.decode ? i.decode().catch(function () {}) : 0; }))
    .then(function () { root.classList.add("hit"); });

  /* ---- The reel: nothing downloads until someone asks for it ---- */
  var reel = $("reel"), reelVideo = $("reel-v");
  if (reel.showModal) {
    $("reel-open").addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // still a normal link for a new tab
      e.preventDefault();
      if (!reelVideo.src) reelVideo.src = this.href;
      reel.showModal();
      var playing = reelVideo.play();
      if (playing) playing.catch(function () {}); // the controls are there if autoplay is refused
    });
    $("reel-close").addEventListener("click", function () { reel.close(); });
    reel.addEventListener("click", function (e) { if (e.target === reel) reel.close(); });
    reel.addEventListener("close", function () { reelVideo.pause(); reelVideo.currentTime = 0; });
  }

  /* ---- Time ---- */
  // ?now=2027-07-15T12:00:00+05:30 pretends it is another date. In a URL the + arrives as a space.
  var offset = (function () {
    var raw = new URLSearchParams(location.search).get("now");
    if (!raw) return 0;
    raw = raw.trim().replace(/ (\d\d:?\d\d)$/, "+$1").replace(" ", "T");
    if (/^\d{4}-\d\d-\d\d$/.test(raw)) raw += "T00:00:00";
    if (!/(Z|[+-]\d\d:?\d\d)$/i.test(raw)) raw += "+05:30";
    var t = Date.parse(raw);
    if (isNaN(t)) { console.warn("Ignoring ?now=, it is not a date:", raw); return 0; }
    return t - Date.now();
  })();
  function now() { return Date.now() + offset; }

  function parts(ms) { var d = new Date(ms + IST); return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() }; }
  function day(ms) { var p = parts(ms); return p.d + " " + MONTHS[p.mo]; }
  function clockTime(ms) { var p = parts(ms); return ((p.h % 12) || 12) + ":" + ("0" + p.mi).slice(-2) + (p.h < 12 ? " am" : " pm") + " IST"; }
  function dayStart(date) { return Date.parse(date + "T00:00:00+05:30"); }
  function dayEnd(date) { return dayStart(date) + 86400000; }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function safeUrl(u) {
    if (typeof u !== "string" || !/^https?:\/\//i.test(u.trim())) return "";
    try { return new URL(u.trim()).href; } catch (e) { return ""; }
  }
  function list(x) { return Array.isArray(x) ? x : []; }
  function people(team) { return list(team).filter(Boolean).join(", "); }

  /* ---- Season ---- */
  var season = null, results = null, selected = null, shownKey = "", resultsFailed = false;

  function phase(t) {
    var rs = season.rounds;
    for (var i = 0; i < rs.length; i++) {
      if (t < rs[i].o) return { kind: "wait", r: rs[i] };
      if (t < rs[i].c) return { kind: "open", r: rs[i] };
    }
    return { kind: t < dayEnd(season.winnersAnnounced) ? "closed" : "over" };
  }

  function setClock(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    var v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
    Array.prototype.forEach.call($("clock").querySelectorAll("[data-t]"), function (b) {
      var k = b.getAttribute("data-t"), txt = k === "d" ? String(v.d) : ("0" + v[k]).slice(-2);
      if (b.textContent !== txt) b.textContent = txt;
    });
  }

  function tick() {
    var t = now(), p = phase(t), key = p.kind + (p.r ? p.r.n : "");
    if (key !== shownKey) { shownKey = key; renderHero(p); renderStrip(p); renderEmpty(); renderPodium(); }
    if (p.kind === "open") setClock(p.r.c - t);
    if (p.kind === "wait") setClock(p.r.o - t);
  }

  function renderHero(p) {
    var status = $("status"), closes = $("closes"), clock = $("clock"), go = $("go"), note = $("go-note");
    status.classList.toggle("is-open", p.kind === "open");
    clock.hidden = !p.r;
    closes.textContent = "";

    if (p.kind === "open") {
      status.textContent = "Round " + p.r.n + " is open.";
      closes.textContent = "Closes " + day(p.r.c) + ", " + clockTime(p.r.c);
    } else if (p.kind === "wait") {
      status.textContent = "Round " + p.r.n + " is next.";
      closes.textContent = "Opens " + day(p.r.o) + ", " + clockTime(p.r.o);
    } else if (p.kind === "closed") {
      status.textContent = "All " + season.rounds.length + " rounds are closed.";
      closes.textContent = "The top three projects of " + season.season + " are announced on " + day(dayStart(season.winnersAnnounced)) + ".";
    } else {
      status.textContent = season.season + " is done.";
      var a = el("a", "", champions().length ? "Meet the champions" : "Go to the champions");
      a.href = "#champions";
      closes.appendChild(a);
    }

    // Submitting only makes sense while there is still a round to submit to.
    var url = p.r ? safeUrl((window.SITE_CONFIG || {}).submitUrl) : "";
    go.textContent = url ? "Submit your project" : "See the rules";
    go.href = url || "#rules";
    note.textContent = url ? "Check the rules before you send it."
      : p.r ? "The submission link is posted with each round's announcement."
      : "Entries for " + season.season + " are closed.";
  }

  function stateOf(r, t) { return t >= r.c ? "past" : t >= r.o ? "now" : "next"; }
  var WORD = { past: "Closed", now: "Open now", next: "Upcoming" };

  function renderStrip(p) {
    var t = now(), strip = $("strip"), rs = season.rounds;
    if (selected === null) selected = p.r ? p.r.n : rs[rs.length - 1].n;
    if (!strip.children.length) {
      rs.forEach(function (r) {
        var b = el("button", "round");
        b.type = "button";
        b.dataset.n = r.n;
        b.append(el("span", "m", r.label), el("small", "w"));
        b.addEventListener("click", function () { selected = r.n; renderStrip(phase(now())); });
        strip.appendChild(b);
      });
      $("picker").hidden = false;
      $("all-dates").open = false;
    }
    rs.forEach(function (r, i) {
      var s = stateOf(r, t), b = strip.children[i];
      b.className = "round " + s + (r.summer ? " summer" : "");
      b.setAttribute("aria-pressed", String(r.n === selected));
      b.setAttribute("aria-label", "Round " + r.n + ", " + r.label + ", " + WORD[s].toLowerCase());
      b.querySelector(".w").textContent = WORD[s];
      if (r.n === selected) {
        $("pick-t").textContent = "Round " + r.n + (r.summer ? ", summer" : "");
        $("pick-s").textContent = r.label + ". " + WORD[s] + ".";
        $("pick-o").textContent = day(r.o);
        $("pick-c").textContent = day(r.c) + ", " + clockTime(r.c);
        $("pick-r").textContent = day(dayStart(r.rankingBy));
      }
    });
  }

  /* ---- Rankings ---- */
  function posted() {
    return list(results && results.rounds).filter(function (r) { return r && list(r.entries).length; })
      .sort(function (a, b) { return a.n - b.n; });
  }
  function champions() { return list(results && results.champions).filter(function (c) { return c && c.project; }); }

  function renderEmpty() {
    if (resultsFailed || posted().length) return;
    var t = now(), next = season.rounds.filter(function (r) { return t < dayEnd(r.rankingBy); })[0];
    $("rankings-say").textContent = next
      ? "The Round " + next.n + " ranking will be posted by " + day(dayStart(next.rankingBy)) + "."
      : "The " + season.season + " rankings haven't been added to this page.";
  }

  function link(url, text, project) {
    var href = safeUrl(url);
    if (!href) return null;
    var a = el("a", "", text);
    a.href = href; a.rel = "noopener";
    a.setAttribute("aria-label", text + " for " + project);
    return a;
  }

  function roundName(n) {
    var r = season && season.rounds.filter(function (x) { return x.n === n; })[0];
    return r ? r.label : "Round " + n;
  }

  function renderBoard(n) {
    var r = posted().filter(function (x) { return x.n === n; })[0], board = $("board");
    Array.prototype.forEach.call($("tabs").children, function (b) { b.setAttribute("aria-pressed", String(Number(b.dataset.n) === n)); });
    $("board-t").textContent = "Round " + n + " ranking, " + roundName(n);
    board.textContent = "";
    var ranked = r.entries.slice().sort(function (a, b) { return a.rank - b.rank; });
    ranked.forEach(function (e) {
      var li = el("li", "entry" + (e.rank === 1 ? " first" : ""));
      var rank = el("div", "rank", e.rank);
      rank.setAttribute("aria-label", "Rank " + e.rank);
      if (ranked.filter(function (x) { return x.rank === e.rank; }).length > 1) rank.appendChild(el("small", "", "tied"));
      var main = el("div", "main");
      main.appendChild(el("h4", "", e.project));
      if (e.summary) main.appendChild(el("p", "", e.summary));
      if (people(e.team)) main.appendChild(el("p", "team", people(e.team)));
      var side = el("div", "side");
      if (e.score !== undefined && e.score !== null && e.score !== "") {
        var sc = el("p", "score", e.score); sc.appendChild(el("small", "", " / 100")); side.appendChild(sc);
      }
      var links = el("p", "links");
      [link(e.code, "Code", e.project), link(e.demo, "Demo", e.project)].forEach(function (a) { if (a) links.appendChild(a); });
      if (links.children.length) side.appendChild(links);
      li.append(rank, main, side);
      board.appendChild(li);
    });
  }

  function renderResults() {
    var rs = posted(), tabs = $("tabs");
    $("rankings-empty").hidden = rs.length > 0;
    $("rankings-live").hidden = !rs.length;
    if (rs.length) {
      tabs.textContent = "";
      rs.forEach(function (r) {
        var b = el("button", "", roundName(r.n));
        b.type = "button"; b.dataset.n = r.n;
        b.setAttribute("aria-label", "Round " + r.n + ", " + roundName(r.n));
        b.addEventListener("click", function () { renderBoard(r.n); });
        tabs.appendChild(b);
      });
      renderBoard(rs[rs.length - 1].n);
    }

    var halves = list(results.halves).filter(function (h) { return h && h.project; }), box = $("halves");
    box.hidden = !halves.length;
    box.textContent = "";
    halves.forEach(function (h) {
      var d = el("div", "half");
      d.append(el("h3", "which", "Project of the Half, " + h.label), el("h4", "", h.project));
      if (people(h.team)) d.appendChild(el("p", "", people(h.team)));
      box.appendChild(d);
    });
  }

  function renderPodium() {
    var cs = champions(), over = season && phase(now()).kind === "over";
    Array.prototype.forEach.call($("podium").children, function (li) {
      var c = cs.filter(function (x) { return Number(x.place) === Number(li.dataset.place); })[0], box = li.lastElementChild;
      box.textContent = "";
      box.appendChild(el("h3", "", c ? c.project : over ? "To be posted" : "Unclaimed"));
      if (c && people(c.team)) box.appendChild(el("p", "", people(c.team)));
    });
  }

  /* ---- Load ---- */
  function load(path) {
    return fetch(path, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(path + " returned " + r.status);
      return r.json();
    });
  }

  var gotSeason = load("data/rounds.json").then(function (d) {
    d.rounds.forEach(function (r) { r.o = Date.parse(r.opens); r.c = Date.parse(r.closes); });
    season = d;
    tick();
    setInterval(tick, 1000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });
  }).catch(function (e) { console.error("Round dates did not load, so the page is showing the fixed text.", e); });

  load("data/results.json").then(function (d) {
    return gotSeason.then(function () {
      results = d;
      renderResults();
      renderPodium();
      shownKey = "";
      if (season) tick();
    });
  }).catch(function (e) {
    console.error("data/results.json did not load. Check it for a missing comma or quote.", e);
    resultsFailed = true;
    $("rankings-say").textContent = "The rankings didn't load. Refresh the page to try again.";
  });
})();
