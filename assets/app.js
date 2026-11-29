/* 303 Loader — star field, spotlight, music */
(function () {
  "use strict";

  var config = window.LOADER_CONFIG || {};

  var canvas = document.getElementById("bg");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var twinkles = [], meteors = [];
  var width = 0, height = 0, dpr = 1, raf = 0, lastTime = 0;
  var clock = 0, nextMeteorAt = 1.4;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeMeteor() {
    var speed = rand(720, 1020);
    var slant = rand(-0.075, 0.075);
    var len = rand(150, 250);
    return {
      x: rand(width * 0.15, width * 0.85),
      y: -len - 40,
      vx: speed * slant,
      vy: speed,
      len: len,
      w: rand(1.3, 2.3),
      a: rand(0.7, 0.95),
      slant: slant
    };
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
    buildField();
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

      ctx.strokeStyle = "rgba(255,47,146," + (m.a * 0.13).toFixed(3) + ")";
      ctx.lineWidth = m.w * 5;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      var grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
      grad.addColorStop(0, "rgba(255,47,146,0)");
      grad.addColorStop(0.55, "rgba(255,47,146," + (m.a * 0.32).toFixed(3) + ")");
      grad.addColorStop(0.88, "rgba(255,150,200," + (m.a * 0.9).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(255,235,245," + m.a.toFixed(3) + ")");
      ctx.strokeStyle = grad;
      ctx.lineWidth = m.w;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      var halo = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.w * 8);
      halo.addColorStop(0, "rgba(255,235,245," + m.a.toFixed(3) + ")");
      halo.addColorStop(0.32, "rgba(255,80,165," + (m.a * 0.42).toFixed(3) + ")");
      halo.addColorStop(1, "rgba(255,47,146,0)");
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

  function frame(now) {
    if (!ctx) return;
    var dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
    lastTime = now;
    clock += dt;

    if (clock >= nextMeteorAt && meteors.length === 0) {
      meteors.push(makeMeteor());
      nextMeteorAt = clock + 4 + rand(-0.25, 0.25);
    }

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    drawMeteors(dt);
    drawTwinkles(clock);
    ctx.globalCompositeOperation = "source-over";
    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (!ctx) return;
    resize();
    window.cancelAnimationFrame(raf);
    lastTime = 0;
    clock = 0;
    nextMeteorAt = 1.4;
    meteors = [];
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

  /* ------------------------------------------------------------------ */
  /* music                                                               */
  /* ------------------------------------------------------------------ */
  (function initMusic() {
    var btn = document.getElementById("musicBtn");
    var label = document.getElementById("musicLabel");
    if (!btn) return;

    var VOLUME = 0.36;
    var wanted = true; // every visit tries to start with music on
    var actx = null, buffer = null, source = null, gainNode = null;
    var loading = false, fallback = null;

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

    function playBuffer() {
      var c = audioContext();
      if (!c || !buffer) return false;
      if (!gainNode) {
        gainNode = c.createGain();
        gainNode.gain.value = 0;
        gainNode.connect(c.destination);
      }
      if (!source) {
        source = c.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gainNode);
        source.start(0);
      }
      gainNode.gain.cancelScheduledValues(c.currentTime);
      gainNode.gain.setTargetAtTime(VOLUME, c.currentTime, 0.6);

      var resumed = c.resume();
      if (resumed && resumed.then) {
        resumed.then(function () {
          if (c.state === "running" && wanted) ui(true);
        }).catch(function () { ui(false); });
      }
      if (c.state === "running" && wanted) ui(true);
      return true;
    }

    function loadTrack() {
      if (loading || buffer) return;
      var c = audioContext();
      if (!c || !window.fetch) { startFallback(); return; }
      loading = true;
      window.fetch("assets/music.mp3?v=4")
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
          buffer = decoded;
          loading = false;
          if (wanted) playBuffer();
        })
        .catch(function () {
          loading = false;
          startFallback();
        });
    }

    function startFallback() {
      if (fallback) {
        if (wanted) fallback.play().catch(function () { ui(false); });
        return;
      }
      fallback = new Audio("assets/music.mp3?v=4");
      fallback.loop = true;
      fallback.volume = VOLUME;
      fallback.addEventListener("playing", function () { if (wanted) ui(true); });
      fallback.addEventListener("pause", function () { ui(false); });
      if (wanted) fallback.play().catch(function () { ui(false); });
    }

    function stop() {
      if (gainNode && actx) {
        gainNode.gain.cancelScheduledValues(actx.currentTime);
        gainNode.gain.setTargetAtTime(0, actx.currentTime, 0.18);
        var c = actx;
        window.setTimeout(function () {
          if (!wanted && c.state === "running") c.suspend().catch(function () {});
        }, 500);
      }
      if (fallback) fallback.pause();
      ui(false);
    }

    function play() {
      if (buffer) { playBuffer(); return; }
      if (fallback) {
        fallback.play().then(function () { ui(true); }).catch(function () { ui(false); });
        return;
      }
      loadTrack();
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

    // Browsers block sound until the first interaction. Start on the first one.
    function unlock() {
      if (!wanted) return;
      if (fallback && fallback.paused) {
        fallback.play().then(function () { ui(true); }).catch(function () {});
        return;
      }
      if (actx && actx.state === "suspended" && buffer) {
        playBuffer();
      }
    }
    ["pointerdown", "keydown", "touchstart"].forEach(function (name) {
      window.addEventListener(name, unlock, { passive: true });
    });

    // Some browsers allow sound again once the tab is focused.
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && wanted && buffer && actx && actx.state === "suspended") {
        playBuffer();
      }
    });

    if (wanted) loadTrack();
  })();

  start();
})();
