/* 303 Loader — space / matrix backgrounds, spotlight, music */
(function () {
  "use strict";

  var config = window.LOADER_CONFIG || {};
  var canvas = document.getElementById("bg");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var width = 0, height = 0, dpr = 1, raf = 0, lastTime = 0, clock = 0;
  var storedMode = document.body.getAttribute("data-mode");
  var mode = (storedMode === "matrix" || storedMode === "space")
    ? storedMode : (Math.random() < 0.5 ? "matrix" : "space");
  document.body.classList.toggle("matrix", mode === "matrix");

  var twinkles = [], meteors = [], nextMeteorAt = 1.0;
  var matrixColumns = [], matrixFont = 17, matrixTick = -1;

  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---------------------------------------------------------------- */
  /* space                                                            */
  /* ---------------------------------------------------------------- */
  function makeMeteor() {
    var big = Math.random() < 0.16;
    var speed = big ? rand(950, 1250) : rand(680, 1050);
    var slant = rand(-0.06, 0.06);
    var len = big ? rand(240, 360) : rand(120, 220);
    return {
      x: rand(width * 0.12, width * 0.88),
      y: -len - 40,
      vx: speed * slant,
      vy: speed,
      len: len,
      w: big ? rand(2.2, 3.0) : rand(1.1, 2.0),
      a: big ? rand(0.9, 1.0) : rand(0.6, 0.9),
      slant: slant,
      pink: Math.random() > 0.12,
      phase: rand(0, Math.PI * 2),
      big: big
    };
  }

  function scheduleNext() {
    nextMeteorAt = clock + 2.0;
  }

  function buildField() {
    var count = Math.max(45, Math.min(90, Math.round((width * height) / 24000)));
    twinkles = [];
    for (var i = 0; i < count; i++) {
      twinkles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.5, 1.9),
        base: rand(0.18, 0.62),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.5, 2.0),
        pink: Math.random() > 0.3,
        flare: Math.random() > 0.85,
        halo: Math.random() > 0.7
      });
    }
  }

  function drawMeteors(dt) {
    for (var i = meteors.length - 1; i >= 0; i--) {
      var m = meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y - m.len > height + 60) {
        meteors.splice(i, 1);
        continue;
      }

      var tx = m.x - m.len * m.slant;
      var ty = m.y - m.len;
      var base = m.pink ? "255,47,146" : "205,195,255";
      var mid = m.pink ? "255,150,200" : "230,225,255";
      var head = m.pink ? "255,235,245" : "255,255,255";
      var flick = 0.86 + 0.14 * Math.sin(clock * 24 + m.phase);
      var a = m.a * flick;

      ctx.strokeStyle = "rgba(" + base + "," + (a * 0.13).toFixed(3) + ")";
      ctx.lineWidth = m.w * (m.big ? 7 : 5);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      var grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
      grad.addColorStop(0, "rgba(" + base + ",0)");
      grad.addColorStop(0.55, "rgba(" + base + "," + (a * 0.32).toFixed(3) + ")");
      grad.addColorStop(0.88, "rgba(" + mid + "," + (a * 0.9).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(" + head + "," + a.toFixed(3) + ")");
      ctx.strokeStyle = grad;
      ctx.lineWidth = m.w;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      var halo = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.w * 8);
      halo.addColorStop(0, "rgba(" + head + "," + a.toFixed(3) + ")");
      halo.addColorStop(0.32, "rgba(" + mid + "," + (a * 0.42).toFixed(3) + ")");
      halo.addColorStop(1, "rgba(" + base + ",0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.w * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTwinkles(t) {
    for (var i = 0; i < twinkles.length; i++) {
      var s = twinkles[i];
      var pulse = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      var a = s.base * (0.28 + 0.72 * pulse);
      var col = s.pink ? "255,64,152" : "235,225,255";

      if (s.halo) {
        ctx.fillStyle = "rgba(" + col + "," + (a * 0.1).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.flare && pulse > 0.5) {
        var len = s.r * (5 + 6 * pulse);
        ctx.strokeStyle = "rgba(" + col + "," + (a * 0.55).toFixed(3) + ")";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x - len, s.y);
        ctx.lineTo(s.x + len, s.y);
        ctx.moveTo(s.x, s.y - len);
        ctx.lineTo(s.x, s.y + len);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(" + col + "," + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.8 + 0.45 * pulse), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------------------------------------------------------------- */
  /* matrix                                                           */
  /* ---------------------------------------------------------------- */
  var GLYPHS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ<>[]{}$#@%&*+-=/\\";

  function randomGlyph() {
    return GLYPHS[(Math.random() * GLYPHS.length) | 0];
  }

  function buildMatrix() {
    matrixFont = width < 600 ? 14 : 17;
    var count = Math.ceil(width / matrixFont) + 1;
    matrixColumns = [];
    for (var i = 0; i < count; i++) {
      var y = rand(-height, height);
      matrixColumns.push({
        x: i * matrixFont + matrixFont / 2,
        y: y,
        speed: rand(160, 430),
        glyph: randomGlyph(),
        row: Math.floor(y / matrixFont),
        tick: -1,
        bright: Math.random() > 0.86
      });
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);

    // pre-draw short trails so the screen is already raining when it opens
    ctx.font = "bold " + matrixFont + "px Consolas, 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (var j = 0; j < matrixColumns.length; j++) {
      var c = matrixColumns[j];
      var trail = 6 + ((Math.random() * 9) | 0);
      for (var k = 0; k < trail; k++) {
        var py = c.y - k * matrixFont;
        if (py < 0 || py > height + matrixFont) continue;
        var alpha = (1 - k / trail) * 0.62;
        ctx.fillStyle = "rgba(255,47,146," + alpha.toFixed(3) + ")";
        ctx.fillText(randomGlyph(), c.x, py);
      }
    }
  }

  function drawMatrix(dt) {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(0,0,0,0.11)";
    ctx.fillRect(0, 0, width, height);

    ctx.font = "bold " + matrixFont + "px Consolas, 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    var tick = Math.floor(clock / 0.2);
    for (var i = 0; i < matrixColumns.length; i++) {
      var c = matrixColumns[i];
      c.y += c.speed * dt;
      if (c.y > height + matrixFont * 2) {
        c.y = rand(-matrixFont * 12, -matrixFont);
        c.speed = rand(160, 430);
        c.bright = Math.random() > 0.86;
        c.row = Math.floor(c.y / matrixFont);
        c.tick = -1;
      }

      var row = Math.floor(c.y / matrixFont);
      if (row !== c.row || tick !== c.tick) {
        c.row = row;
        c.tick = tick;
        c.glyph = randomGlyph();
        ctx.fillStyle = c.bright ? "#ffe3f1" : "#ff4fa3";
        ctx.fillText(c.glyph, c.x, row * matrixFont);
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* canvas lifecycle                                                 */
  /* ---------------------------------------------------------------- */
  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resetScene() {
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, width, height);
    if (mode === "matrix") {
      buildMatrix();
    } else {
      buildField();
      meteors = [];
      nextMeteorAt = 1.0;
    }
  }

  function frame(now) {
    if (!ctx) return;
    var dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
    lastTime = now;
    clock += dt;

    if (mode === "matrix") {
      drawMatrix(dt);
    } else {
      if (clock >= nextMeteorAt && meteors.length === 0) {
        meteors.push(makeMeteor());
        scheduleNext();
      }
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      drawMeteors(dt);
      drawTwinkles(clock);
      ctx.globalCompositeOperation = "source-over";
    }
    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (!ctx) return;
    resize();
    window.cancelAnimationFrame(raf);
    lastTime = 0;
    clock = 0;
    resetScene();
    raf = window.requestAnimationFrame(frame);
  }

  window.addEventListener("resize", function () {
    window.clearTimeout(window.__303resize);
    window.__303resize = window.setTimeout(start, 160);
  });

  /* mouse spotlight */
  var spotlight = document.getElementById("spotlight");
  if (spotlight && window.matchMedia("(pointer: fine)").matches) {
    var sx = window.innerWidth / 2, sy = window.innerHeight / 2;
    var tx = sx, ty = sy;
    window.addEventListener("mousemove", function (e) {
      tx = e.clientX;
      ty = e.clientY;
    }, { passive: true });
    (function follow() {
      sx += (tx - sx) * 0.09;
      sy += (ty - sy) * 0.09;
      spotlight.style.transform = "translate(" + sx + "px," + sy + "px) translate(-50%,-50%)";
      window.requestAnimationFrame(follow);
    })();
  } else if (spotlight) {
    spotlight.style.display = "none";
  }

  /* download */
  var download = document.getElementById("downloadBtn");
  if (download && config.downloadUrl) download.setAttribute("href", config.downloadUrl);

  /* loader information */
  var metaName = document.getElementById("loaderName");
  var metaUpdated = document.getElementById("loaderUpdated");
  var metaVersion = document.getElementById("loaderVersion");
  var metaStatus = document.getElementById("loaderStatus");
  if (metaName && config.loaderName) metaName.textContent = config.loaderName;
  if (metaUpdated && config.lastUpdate) metaUpdated.textContent = config.lastUpdate;
  if (metaVersion && config.version) metaVersion.textContent = config.version;
  if (metaStatus && config.status) metaStatus.textContent = config.status;

  /* ---------------------------------------------------------------- */
  /* music: two loops, crossfaded                                    */
  /* ---------------------------------------------------------------- */
  function initMusic() {
    var btn = document.getElementById("musicBtn");
    var label = document.getElementById("musicLabel");
    if (!btn) return { setActive: function () {} };

    var TRACKS = [
      { url: "assets/theme-space.mp3?v=8", volume: 0.32, buffer: null, source: null, gain: null, loading: false },
      { url: "assets/theme-matrix.mp3?v=8", volume: 0.30, buffer: null, source: null, gain: null, loading: false }
    ];
    var wanted = true;
    var active = mode === "matrix" ? 1 : 0;
    var actx = null, master = null;
    var fallbackEl = null;

    function ui(on) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (label) label.textContent = on ? "Music on" : "Play music";
    }
    ui(false);

    function audioContext() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!actx) actx = new AC();
      return actx;
    }

    function ensureMaster(c) {
      if (!master) {
        master = c.createGain();
        master.gain.value = 0;
        master.connect(c.destination);
      }
    }

    function startTrack(i) {
      var c = audioContext();
      var t = TRACKS[i];
      if (!c || !t.buffer) return;
      ensureMaster(c);
      if (!t.gain) {
        t.gain = c.createGain();
        t.gain.gain.value = 0;
        t.gain.connect(master);
      }
      if (!t.source) {
        t.source = c.createBufferSource();
        t.source.buffer = t.buffer;
        t.source.loop = true;
        t.source.connect(t.gain);
        t.source.start(0);
      }
    }

    function fadeActive() {
      if (!actx) return;
      var now = actx.currentTime;
      for (var i = 0; i < TRACKS.length; i++) {
        var t = TRACKS[i];
        if (!t.gain) continue;
        t.gain.gain.cancelScheduledValues(now);
        t.gain.gain.setTargetAtTime(i === active ? t.volume : 0, now, 0.35);
      }
    }

    function play() {
      var c = audioContext();
      if (!c) { startFallback(); return; }
      if (!TRACKS[active].buffer) loadTrack(active);
      ensureMaster(c);
      master.gain.cancelScheduledValues(c.currentTime);
      master.gain.setTargetAtTime(1, c.currentTime, 0.4);
      if (TRACKS[active].buffer) startTrack(active);
      fadeActive();
      var resumed = c.resume();
      if (resumed && resumed.then) {
        resumed.then(function () {
          if (c.state === "running" && wanted) ui(true);
        }).catch(function () { ui(false); });
      }
      if (c.state === "running" && wanted) ui(true);
    }

    function stop() {
      if (master && actx) {
        master.gain.cancelScheduledValues(actx.currentTime);
        master.gain.setTargetAtTime(0, actx.currentTime, 0.18);
        var c = actx;
        window.setTimeout(function () {
          if (!wanted && c.state === "running") c.suspend().catch(function () {});
        }, 600);
      }
      if (fallbackEl) fallbackEl.pause();
      ui(false);
    }

    function loadTrack(i) {
      var t = TRACKS[i];
      if (t.buffer || t.loading) return;
      var c = audioContext();
      if (!c || !window.fetch) { startFallback(); return; }
      t.loading = true;
      window.fetch(t.url)
        .then(function (r) {
          if (!r.ok) throw new Error("music " + r.status);
          return r.arrayBuffer();
        })
        .then(function (data) {
          return new Promise(function (resolve, reject) {
            c.decodeAudioData(data, resolve, reject);
          });
        })
        .then(function (decoded) {
          t.buffer = decoded;
          t.loading = false;
          if (wanted && i === active) startTrack(i);
          fadeActive();
        })
        .catch(function () {
          t.loading = false;
          startFallback();
        });
    }

    function startFallback() {
      if (!fallbackEl) {
        fallbackEl = new Audio();
        fallbackEl.loop = true;
        fallbackEl.addEventListener("playing", function () { if (wanted) ui(true); });
        fallbackEl.addEventListener("pause", function () { ui(false); });
      }
      fallbackEl.volume = TRACKS[active].volume;
      var url = TRACKS[active].url;
      if (fallbackEl.src.indexOf(url.split("?")[0]) === -1) fallbackEl.src = url;
      if (wanted) fallbackEl.play().catch(function () { ui(false); });
    }

    function setActive(index) {
      active = index;
      if (fallbackEl) {
        fallbackEl.volume = TRACKS[active].volume;
        if (wanted) startFallback();
      }
      if (!wanted) return;
      if (!TRACKS[index].buffer) { loadTrack(index); return; }
      play();
    }

    btn.addEventListener("click", function () {
      if (btn.getAttribute("aria-pressed") === "true") {
        wanted = false;
        stop();
      } else {
        wanted = true;
        play();
      }
    });

    function unlock() {
      if (!wanted) return;
      if (fallbackEl && fallbackEl.paused) { startFallback(); return; }
      if (actx && actx.state === "suspended") play();
    }
    ["pointerdown", "keydown", "touchstart"].forEach(function (name) {
      window.addEventListener(name, unlock, { passive: true });
    });

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && wanted && actx && actx.state === "suspended") play();
    });

    if (wanted) {
      loadTrack(active);
      play();
    }

    return { setActive: setActive };
  }

  var music = initMusic();

  /* ---------------------------------------------------------------- */
  /* screen switch                                                    */
  /* ---------------------------------------------------------------- */
  var spaceBtn = document.getElementById("spaceMode");
  var matrixBtn = document.getElementById("matrixMode");

  function paintModeUI() {
    document.body.setAttribute("data-mode", mode);
    document.body.classList.toggle("matrix", mode === "matrix");
    if (spaceBtn) spaceBtn.setAttribute("aria-pressed", mode === "space" ? "true" : "false");
    if (matrixBtn) matrixBtn.setAttribute("aria-pressed", mode === "matrix" ? "true" : "false");
  }
  paintModeUI();

  function setMode(next) {
    if (next === mode) return;
    mode = next;
    paintModeUI();
    window.cancelAnimationFrame(raf);
    lastTime = 0;
    clock = 0;
    resetScene();
    raf = window.requestAnimationFrame(frame);
    if (music) music.setActive(mode === "matrix" ? 1 : 0);
  }

  if (spaceBtn) spaceBtn.addEventListener("click", function () { setMode("space"); });
  if (matrixBtn) matrixBtn.addEventListener("click", function () { setMode("matrix"); });

  start();
})();
