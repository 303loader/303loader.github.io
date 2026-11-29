/* 303 Loader — falling stars, spotlight, music */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var config = window.LOADER_CONFIG || {};

  var canvas = document.getElementById("bg");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var stars = [], twinkles = [], dust = [];
  var width = 0, height = 0, dpr = 1, raf = 0, lastTime = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeStar(initial) {
    var speed = rand(760, 1850);
    return {
      x: rand(-140, width + 140),
      y: initial ? rand(0, height) : rand(-height * 0.9, -60),
      speed: speed,
      len: rand(36, 118) * (0.6 + speed / 1900),
      w: rand(0.6, 1.9),
      a: rand(0.32, 0.92),
      slant: rand(0.1, 0.26),
      pink: Math.random() > 0.2
    };
  }

  function buildField() {
    var count = Math.max(34, Math.min(130, Math.round((width * height) / 15000)));
    stars = [];
    for (var i = 0; i < count; i++) stars.push(makeStar(true));

    var tw = Math.max(40, Math.min(130, Math.round((width * height) / 17000)));
    twinkles = [];
    for (var j = 0; j < tw; j++) {
      twinkles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.5, 2.0),
        base: rand(0.18, 0.7),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.5, 2.1),
        pink: Math.random() > 0.28,
        flare: Math.random() > 0.84
      });
    }

    dust = [];
    for (var k = 0; k < 70; k++) {
      dust.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.4, 1.1),
        vx: rand(-5, 5),
        vy: rand(7, 22),
        a: rand(0.05, 0.16)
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

  function drawStars(dt) {
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (!reduced) {
        s.x += s.speed * s.slant * dt;
        s.y += s.speed * dt;
        if (s.y - s.len > height + 40 || s.x - s.len > width + 80) {
          stars[i] = makeStar(false);
          continue;
        }
      }

      var tx = s.x - s.len * s.slant;
      var ty = s.y - s.len;
      var col = s.pink ? "255,47,146" : "225,205,245";
      var head = s.pink ? "255,205,232" : "255,255,255";

      ctx.strokeStyle = "rgba(" + col + "," + (s.a * 0.16).toFixed(3) + ")";
      ctx.lineWidth = s.w * 3.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      ctx.strokeStyle = "rgba(" + col + "," + s.a.toFixed(3) + ")";
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      ctx.fillStyle = "rgba(" + head + "," + s.a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.w * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTwinkles(t) {
    for (var i = 0; i < twinkles.length; i++) {
      var s = twinkles[i];
      var pulse = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      var a = s.base * (0.35 + 0.65 * pulse);
      var col = s.pink ? "255,64,152" : "235,225,255";

      if (s.flare && pulse > 0.55) {
        var len = s.r * (5 + 7 * pulse);
        ctx.strokeStyle = "rgba(" + col + "," + (a * 0.5).toFixed(3) + ")";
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
      ctx.arc(s.x, s.y, s.r * (0.8 + 0.5 * pulse), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDust() {
    for (var i = 0; i < dust.length; i++) {
      var d = dust[i];
      ctx.fillStyle = "rgba(255,120,185," + d.a + ")";
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function advanceDust(dt) {
    for (var i = 0; i < dust.length; i++) {
      var d = dust[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y > height + 6) { d.y = -6; d.x = Math.random() * width; }
      if (d.x < -6) d.x = width + 6;
      if (d.x > width + 6) d.x = -6;
    }
  }

  function frame(now) {
    if (!ctx) return;
    var t = now / 1000;
    var dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
    lastTime = now;

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    advanceDust(dt);
    drawDust();
    drawStars(dt);
    drawTwinkles(t);
    ctx.globalCompositeOperation = "source-over";
    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (!ctx) return;
    resize();
    window.cancelAnimationFrame(raf);
    lastTime = 0;

    if (reduced) {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      drawDust();
      drawStars(0);
      drawTwinkles(0);
      ctx.globalCompositeOperation = "source-over";
      return;
    }
    raf = window.requestAnimationFrame(frame);
  }

  window.addEventListener("resize", function () {
    window.clearTimeout(window.__303resize);
    window.__303resize = window.setTimeout(start, 160);
  });

  /* mouse spotlight */
  var spotlight = document.getElementById("spotlight");
  if (spotlight && !reduced && window.matchMedia("(pointer: fine)").matches) {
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
    var wanted = true;
    try { wanted = window.localStorage.getItem("303_music") !== "off"; } catch (e) {}

    var actx = null, buffer = null, source = null, gainNode = null;
    var loading = false, fallback = null;

    function ui(on) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (label) label.textContent = on ? "Music on" : "Play music";
    }
    ui(false);

    function remember(on) {
      try { window.localStorage.setItem("303_music", on ? "on" : "off"); } catch (e) {}
    }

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
      window.fetch("assets/music.mp3")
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
      fallback = new Audio("assets/music.mp3");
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
        remember(false);
        stop();
      } else {
        wanted = true;
        remember(true);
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

    if (wanted) {
      loadTrack();
      // Try to start right away in case the browser allows it.
      if (actx && actx.state === "running" && buffer) playBuffer();
    }
  })();

  start();
})();
