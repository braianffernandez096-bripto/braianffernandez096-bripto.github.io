/* Portfolio de Braian Fernandez - comportamiento
   Sin dependencias, sin red, compatible con CSP (script-src 'self'). */
(function () {
  "use strict";

  var doc = document.documentElement;
  var body = document.body;
  doc.classList.add("js");

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var norm = function (s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); };
  var store = function (k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
    return null;
  };
  var osReduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---------- tema ---------- */
  var THEMES = ["auto", "light", "dark"];
  var THEME_TXT = { auto: "◐ Auto", light: "☀ Claro", dark: "☾ Oscuro" };
  var theme = THEMES.indexOf(store("pf-theme")) > -1 ? store("pf-theme") : "auto";
  var btnTheme = $("#btnTheme");
  function applyTheme() {
    doc.setAttribute("data-theme", theme);
    btnTheme.textContent = THEME_TXT[theme];
    btnTheme.setAttribute("aria-label", "Tema: " + THEME_TXT[theme].slice(2) + ". Cambiar");
  }
  btnTheme.addEventListener("click", function () {
    theme = THEMES[(THEMES.indexOf(theme) + 1) % 3];
    store("pf-theme", theme);
    applyTheme();
  });
  applyTheme();

  /* ---------- movimiento: completo / suave / apagado ---------- */
  var MOTIONS = ["full", "soft", "off"];
  var MOT_TXT = { full: "Completo", soft: "Suave", off: "Apagado" };
  var motion = MOTIONS.indexOf(store("pf-motion")) > -1 ? store("pf-motion") : (osReduce ? "soft" : "full");
  var btnMotion = $("#btnMotion");
  function applyMotion() {
    MOTIONS.forEach(function (m) {
      body.classList.toggle("m-" + m, m === motion);
      doc.classList.toggle("m-" + m, m === motion);
    });
    btnMotion.textContent = "✦ " + MOT_TXT[motion];
    btnMotion.setAttribute("aria-label", "Nivel de movimiento: " + MOT_TXT[motion] + ". Cambiar");
  }
  btnMotion.addEventListener("click", function () {
    motion = MOTIONS[(MOTIONS.indexOf(motion) + 1) % 3];
    store("pf-motion", motion);
    applyMotion();
    if (motion === "off" && chainTimer) stopChain();
    toast(motion === "full" ? "Movimiento completo: animaciones y fondo." :
      motion === "soft" ? "Movimiento suave: solo animaciones que explican." :
      "Movimiento apagado: los cambios son instantáneos.");
  });
  applyMotion();

  /* ---------- aviso breve ---------- */
  var toastEl = $("#toast"), toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.hidden = true; }, 2600);
  }

  /* ---------- barra de progreso de lectura ---------- */
  var bar = $("#progressBar");
  function onScroll() {
    var h = doc.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, window.scrollY / h) : 0).toFixed(3) + ")";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- aparición al hacer scroll ---------- */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && motion !== "off") {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    reveals.forEach(function (r) { io.observe(r); });
  } else {
    reveals.forEach(function (r) { r.classList.add("in"); });
  }

  /* ---------- sección activa en el menú ---------- */
  var navLinks = $$(".nav-list a");
  var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute("href") === "#" + e.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- contadores ---------- */
  $$("[data-count]").forEach(function (el) {
    var to = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (motion === "off") { el.textContent = String(to); return; }
    var t0 = performance.now(), dur = 900;
    function f(now) {
      var k = Math.min(1, (now - t0) / dur);
      el.textContent = String(Math.round(to * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)));
      if (k < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  });

  /* ---------- cadena de ataque interactiva ---------- */
  var CHAIN = [
    { t: "Fuerza bruta", ev: "Event ID 4625", tech: "T1110",
      d: "Intentos de inicio de sesión fallidos y repetidos contra la cuenta del endpoint Windows. Es la primera señal que ve el SOC." },
    { t: "Autenticación exitosa", ev: "Event ID 4624", tech: "T1078",
      d: "Un inicio de sesión exitoso después de los fallos: el atacante usa credenciales obtenidas. Correlacionar 4625 con 4624 es la clave." },
    { t: "Escalación de privilegios", ev: "Event ID 4672", tech: "",
      d: "Se asignan privilegios especiales a la sesión que acaba de autenticarse." },
    { t: "Persistencia", ev: "Event ID 4720 / 4732", tech: "T1136",
      d: "Se crea una cuenta local y se agrega al grupo de administradores, para conservar el acceso." },
    { t: "Movimiento lateral", ev: "SMB, TCP/445", tech: "T1021.002",
      d: "Tráfico SMB hacia otros equipos, validado con capturas de Wireshark: la evidencia de red complementa la del endpoint." },
    { t: "Ejecución remota", ev: "Event ID 4688 / 7045", tech: "T1059",
      d: "Creación de procesos e instalación de servicios para ejecutar comandos en el equipo remoto." }
  ];
  var chainList = $("#chain"), chainCap = $("#chainCap"), chainBar = $("#chainBar"), btnChain = $("#btnChain");
  var chainBtns = [], chainIdx = -1, chainTimer = 0;
  CHAIN.forEach(function (c, i) {
    var li = document.createElement("li");
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Fase " + (i + 1) + ": " + c.t + ". " + c.ev);
    var n = document.createElement("span"); n.className = "n"; n.textContent = "Fase " + (i + 1);
    var s = document.createElement("span"); s.className = "step"; s.textContent = c.t;
    var e = document.createElement("code"); e.className = "ev"; e.textContent = c.ev;
    b.appendChild(n); b.appendChild(s); b.appendChild(e);
    b.addEventListener("click", function () { stopChain(); showChain(i); });
    li.appendChild(b); chainList.appendChild(li); chainBtns.push(b);
  });
  function showChain(i) {
    chainIdx = i;
    chainBtns.forEach(function (b, k) {
      b.classList.toggle("lit", k <= i);
      b.parentNode.classList.toggle("done", k < i);
      b.classList.toggle("cur", k === i);
      b.setAttribute("aria-pressed", String(k === i));
    });
    chainBar.style.transform = "scaleX(" + ((i + 1) / CHAIN.length).toFixed(3) + ")";
    var c = CHAIN[i];
    chainCap.textContent = "";
    var h = document.createElement("h3"); h.textContent = "Fase " + (i + 1) + " de " + CHAIN.length + ": " + c.t;
    var p = document.createElement("p");
    p.textContent = c.d + " Evidencia: " + c.ev + (c.tech ? ". Técnica MITRE ATT&CK: " + c.tech : "") + ".";
    chainCap.appendChild(h); chainCap.appendChild(p);
    chainCap.classList.remove("swap"); void chainCap.offsetWidth; chainCap.classList.add("swap");
    document.dispatchEvent(new CustomEvent("chain:phase", { detail: { i: i, tech: c.tech } }));
  }
  function stopChain() {
    clearTimeout(chainTimer); chainTimer = 0;
    btnChain.textContent = "▶ Reproducir ataque";
    btnChain.setAttribute("aria-pressed", "false");
  }
  function stepChain() {
    if (chainIdx >= CHAIN.length - 1) { stopChain(); return; }
    showChain(chainIdx + 1);
    chainTimer = setTimeout(stepChain, motion === "full" ? 4800 : 4000);
  }
  btnChain.addEventListener("click", function () {
    if (chainTimer) { stopChain(); return; }
    if (chainIdx >= CHAIN.length - 1) chainIdx = -1;
    btnChain.textContent = "❚❚ Pausar";
    btnChain.setAttribute("aria-pressed", "true");
    stepChain();
  });
  chainCap.textContent = "";
  (function () {
    var h = document.createElement("h3"); h.textContent = "Cadena de ataque reconstruida en el laboratorio";
    var p = document.createElement("p"); p.textContent = "Presioná Reproducir o elegí una fase para ver la evidencia que la respalda.";
    chainCap.appendChild(h); chainCap.appendChild(p);
  })();

  /* ---------- proyectos: detalle ---------- */
  var projects = $$("[data-project]");
  function setDetail(p, open) {
    var btn = $("[data-toggle]", p), det = $("[data-detail]", p);
    det.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    btn.firstChild.nodeValue = open ? "Ocultar detalle" : "Ver detalle";
  }
  projects.forEach(function (p) {
    setDetail(p, false);
    $("[data-toggle]", p).addEventListener("click", function () {
      setDetail(p, $("[data-detail]", p).hidden);
    });
  });
  /* abrir el detalle si se llega con un hash a un proyecto */
  function openFromHash() {
    var id = location.hash.slice(1);
    var p = id && projects.filter(function (x) { return x.id === id; })[0];
    if (p) { p.hidden = false; setDetail(p, true); }
  }
  window.addEventListener("hashchange", openFromHash);
  openFromHash();

  /* ---------- wordmark pixelado del pie (SVG generado, sin imágenes ni fuentes externas) ---------- */
  (function () {
    var svg = $("#pxMark");
    if (!svg) return;
    var NS = "http://www.w3.org/2000/svg";
    var G = {
      A: ["01110","10001","10001","11111","10001","10001","10001"],
      B: ["11110","10001","10001","11110","10001","10001","11110"],
      D: ["11110","10001","10001","10001","10001","10001","11110"],
      E: ["11111","10000","10000","11110","10000","10000","11111"],
      F: ["11111","10000","10000","11110","10000","10000","10000"],
      I: ["11111","00100","00100","00100","00100","00100","11111"],
      N: ["10001","11001","10101","10101","10011","10001","10001"],
      R: ["11110","10001","10001","11110","10100","10010","10001"],
      Z: ["11111","00001","00010","00100","01000","10000","11111"]
    };
    var TEXT = "BRAIAN FERNANDEZ", PITCH = 6, W = TEXT.length * PITCH - 1, H = 7;
    function el(n, a) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); return e; }
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var defs = el("defs", {}), clip = el("clipPath", { id: "pxClip" });
    TEXT.split("").forEach(function (ch, i) {
      var g = G[ch]; if (!g) return;
      g.forEach(function (row, y) {
        for (var x = 0; x < 5; x++) if (row.charAt(x) === "1") {
          clip.appendChild(el("rect", { x: i * PITCH + x, y: y, width: 1, height: 1 }));
        }
      });
    });
    var grad = el("linearGradient", { id: "pxGrad", x1: "0", y1: "0", x2: "1", y2: "0" });
    [["0", "0"], ["0.5", "0.95"], ["1", "0"]].forEach(function (s) {
      var st = el("stop", { offset: s[0], "stop-color": "#ffffff", "stop-opacity": s[1] }); grad.appendChild(st);
    });
    defs.appendChild(clip); defs.appendChild(grad); svg.appendChild(defs);
    var layer = el("g", { "clip-path": "url(#pxClip)" });
    layer.appendChild(el("rect", { "class": "pxmark-base", x: 0, y: 0, width: W, height: H }));
    layer.appendChild(el("rect", { "class": "pxmark-shine", x: 0, y: 0, width: 30, height: H, fill: "url(#pxGrad)" }));
    svg.appendChild(layer);
  })();

  /* ---------- lluvia de código estilo Matrix (canvas, sin red) ---------- */
  (function () {
    var cv = $("#matrixCv");
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d"), box = cv.parentNode;
    var CH = "01ABCDEF<>{}[]()=#$/\\|;:+-*".split("");
    var FS = 16, cols = 0, drops = [], W = 0, H = 0, dpr = 1;
    var visible = false, last = 0, raf = 0;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = box.clientWidth; H = box.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#050c16"; ctx.fillRect(0, 0, W, H);
      cols = Math.ceil(W / FS);
      drops = [];
      for (var i = 0; i < cols; i++) drops.push(Math.random() * -H / FS);
    }
    function step() {
      ctx.fillStyle = "rgba(5,12,22,0.14)"; ctx.fillRect(0, 0, W, H);
      ctx.font = FS - 2 + "px ui-monospace,Menlo,Consolas,monospace";
      for (var i = 0; i < cols; i++) {
        var y = drops[i] * FS;
        if (y > 0) {
          var ch = CH[(Math.random() * CH.length) | 0];
          ctx.fillStyle = Math.random() < 0.12 ? "#3dff8a" : "rgba(34,200,190,0.75)";
          ctx.fillText(ch, i * FS, y);
        }
        if (y > H && Math.random() > 0.965) drops[i] = Math.random() * -12;
        else drops[i] += 1;
      }
    }
    function interval() { return body.classList.contains("m-soft") ? 140 : 70; }
    function frame(t) {
      raf = 0;
      if (!visible || document.hidden || body.classList.contains("m-off") || osReduce) return;
      if (t - last >= interval()) { last = t; step(); }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf) raf = requestAnimationFrame(frame); }
    size();
    if (osReduce || body.classList.contains("m-off")) { for (var k = 0; k < 40; k++) step(); }
    if (window.ResizeObserver) new ResizeObserver(function () { size(); }).observe(box);
    window.addEventListener("resize", size);
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }).observe(box);
    } else { visible = true; start(); }
    document.addEventListener("visibilitychange", start);
    new MutationObserver(function () { if (!body.classList.contains("m-off")) start(); }).observe(body, { attributes: true, attributeFilter: ["class"] });
  })();

  /* ---------- al pasar el cursor: parallax, brillo y ondas sobre la lluvia y el nombre ---------- */
  (function () {
    var box = $(".matrix"), rain = $("#matrixCv"), hot = $("#mxHot"), pulse = $("#mxPulse"), name = $("#pxMark");
    if (!box || !rain || !hot || !pulse || !name) return;
    var hx = hot.getContext("2d"), px2 = pulse.getContext("2d");
    var CYCLE = 7.8, EASE = 0.08, SCALE = 1.08, MOVE_BG = 0.012, MOVE_NAME = 0.03, TILT_X = 7, TILT_Y = 11;
    var ease = function (p) { return 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, p))); };
    var tx = 0, ty = 0, cx = 0, cy = 0, gx = 0.5, gy = 0.5, on = false, raf = 0, t0 = 0;
    var still = function () { return osReduce || body.classList.contains("m-off"); };

    function target(e) {
      var r = box.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      gx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      gy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    }
    function phase(t) {
      var c = t % CYCLE;
      if (c < 3.6) return { dir: -1, p: (c / 3.6) * 1.09 };
      if (c >= 3.9 && c < 7.5) return { dir: 1, p: ((c - 3.9) / 3.6) * 1.09 };
      return null;
    }
    function copy() {
      [hot, pulse].forEach(function (c) { if (c.width !== rain.width || c.height !== rain.height) { c.width = rain.width; c.height = rain.height; } });
      hx.clearRect(0, 0, hot.width, hot.height); hx.drawImage(rain, 0, 0);
      px2.clearRect(0, 0, pulse.width, pulse.height); px2.drawImage(rain, 0, 0);
    }
    function reset() {
      [rain, hot, pulse, name].forEach(function (n) { n.style.transform = ""; });
      pulse.style.opacity = 0; name.style.filter = "";
    }
    function frame(now) {
      raf = 0;
      if (!on) return;
      var t = (now - t0) / 1000, W = box.clientWidth, H = box.clientHeight;
      cx += (tx - cx) * EASE; cy += (ty - cy) * EASE;
      var bgT = "translate3d(" + (cx * MOVE_BG * W).toFixed(2) + "px," + (cy * MOVE_BG * W).toFixed(2) + "px,0) scale(" + SCALE + ")";
      rain.style.transform = bgT; hot.style.transform = bgT; pulse.style.transform = bgT;
      copy();
      box.style.setProperty("--gx", (gx * 100).toFixed(2) + "%");
      box.style.setProperty("--gy", (gy * 100).toFixed(2) + "%");

      var flash = 0, ph = phase(t);
      if (ph) {
        var Rmax = Math.hypot(W, H) / 2, rName = name.clientHeight * 1.1, w = Rmax * 0.075;
        var rS = ph.dir < 0 ? Rmax * 1.02 : rName, rE = ph.dir < 0 ? rName : Rmax * 1.02, grads = [];
        for (var k = 0; k < 2; k++) {
          var pk = ph.p - k * 0.09;
          if (pk <= 0 || pk >= 1) continue;
          var r = rS + (rE - rS) * ease(pk), a = Math.min(1, pk / 0.08, (1 - pk) / 0.08) * (k ? 0.55 : 1);
          var inner = ph.dir < 0 ? w * 0.5 : w, outer = ph.dir < 0 ? w : w * 0.5;
          grads.push("radial-gradient(circle at 50% 50%, transparent " + Math.max(0, r - inner).toFixed(1) + "px, rgba(0,0,0," + a.toFixed(3) + ") " + r.toFixed(1) + "px, transparent " + (r + outer).toFixed(1) + "px)");
          var d = (r - rName) / (Rmax * 0.09); flash = Math.max(flash, Math.exp(-d * d) * a);
        }
        if (grads.length) { var m = grads.join(","); pulse.style.webkitMaskImage = m; pulse.style.maskImage = m; pulse.style.opacity = 1; }
        else pulse.style.opacity = 0;
      } else pulse.style.opacity = 0;

      // el nombre: parallax más cercano, inclinación 3D y destello al pasar una onda
      var bob = Math.sin(t * 1.4) * W * 0.0015;
      name.style.transform = "perspective(900px) translate3d(" + (cx * MOVE_NAME * W).toFixed(2) + "px," + (cy * MOVE_NAME * W * 0.4 + bob).toFixed(2) + "px,0) rotateX(" + (-cy * TILT_X).toFixed(2) + "deg) rotateY(" + (cx * TILT_Y).toFixed(2) + "deg)";
      name.style.filter = "drop-shadow(0 0 " + (6 + 22 * flash).toFixed(1) + "px rgba(40,255,200," + (0.35 + 0.55 * flash).toFixed(3) + "))";
      raf = requestAnimationFrame(frame);
    }
    function setOn(v) {
      if (v && still()) return;
      on = v; box.classList.toggle("is-live", v);
      if (v) { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(frame); }
      else { reset(); }
    }
    box.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") setOn(true); });
    box.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") { if (!on) setOn(true); target(e); } });
    box.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") setOn(false); });
    box.addEventListener("pointerup", function (e) { if (e.pointerType === "touch") { target(e); setOn(!on); } });
  })();

  /* ---------- lluvia de código en el fondo de la página ---------- */
  (function () {
    var cv = $("#pageRain");
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var CH = "01ABCDEF<>{}[]()=#$/\\|;:+-*".split("");
    var FS = 18, cols = 0, drops = [], W = 0, H = 0, last = 0, raf = 0;
    var isLight = function () {
      var t = doc.getAttribute("data-theme");
      return t === "light" || (t !== "dark" && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
    };
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / FS);
      drops = [];
      for (var i = 0; i < cols; i++) drops.push(Math.random() * -H / FS);
    }
    function step() {
      var light = isLight();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.10)"; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.font = FS - 4 + "px ui-monospace,Menlo,Consolas,monospace";
      for (var i = 0; i < cols; i++) {
        var y = drops[i] * FS;
        if (y > 0) {
          var ch = CH[(Math.random() * CH.length) | 0];
          ctx.fillStyle = Math.random() < 0.1 ? (light ? "#0a8f4a" : "#3dff8a") : (light ? "rgba(10,120,110,0.9)" : "rgba(34,200,190,0.8)");
          ctx.fillText(ch, i * FS, y);
        }
        if (y > H && Math.random() > 0.975) drops[i] = Math.random() * -14;
        else drops[i] += 1;
      }
    }
    function interval() { return body.classList.contains("m-soft") ? 150 : 80; }
    function frame(t) {
      raf = 0;
      if (document.hidden || osReduce || body.classList.contains("m-off")) return;
      if (t - last >= interval()) { last = t; step(); }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf) raf = requestAnimationFrame(frame); }
    size();
    if (osReduce || body.classList.contains("m-off")) { for (var k = 0; k < 60; k++) step(); }
    window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", start);
    new MutationObserver(function () { if (!body.classList.contains("m-off")) start(); }).observe(body, { attributes: true, attributeFilter: ["class"] });
    start();
  })();

  /* ---------- pantalla de entrada: radar, escáneres y despliegue del sitio ---------- */
  (function () {
    var ov = $("#intro");
    if (!ov) return;
    doc.setAttribute("data-intro-ready", "1");
    if (!doc.classList.contains("intro-on")) { ov.setAttribute("hidden", ""); return; }
    var go = $("#introGo"), slot = $("#introRadar"), welcome = $("#welcome");
    var src = $(".hero .radar") || $(".radar");
    if (src && slot) slot.innerHTML = src.outerHTML.replace(/rd(Orb|Ring|Sweep|Shield)/g, "in$1");
    var parts = [$("header.site-header"), $("#contenido"), $("footer.site-footer")].filter(Boolean);
    var done = false;
    function setInert(v) { parts.forEach(function (p) { if (v) p.setAttribute("inert", ""); else p.removeAttribute("inert"); }); }
    setInert(true);
    window.scrollTo(0, 0);

    function showWelcome() {
      if (!welcome) return;
      if (!welcome.firstChild) {
        var NS = "http://www.w3.org/2000/svg";
        var ic = document.createElementNS(NS, "svg");
        ic.setAttribute("viewBox", "0 0 24 24"); ic.setAttribute("class", "wl-ic"); ic.setAttribute("aria-hidden", "true");
        var sh = document.createElementNS(NS, "path"); sh.setAttribute("d", "M12 2.5 4.5 5.5v6c0 4.6 3.1 8.4 7.5 10 4.4-1.6 7.5-5.4 7.5-10v-6z");
        var ck = document.createElementNS(NS, "path"); ck.setAttribute("d", "m8.6 12.2 2.4 2.4 4.6-4.9"); ck.setAttribute("class", "wl-ck");
        ic.appendChild(sh); ic.appendChild(ck);
        var box = document.createElement("span"); box.className = "wl-tx";
        var k = document.createElement("small"); k.textContent = "ACCESO CONCEDIDO";
        var d = document.createElement("i"); d.className = "wl-dot"; k.insertBefore(d, k.firstChild);
        var b = document.createElement("b"); b.textContent = "Bienvenido/a";
        var s = document.createElement("em"); s.textContent = "Portafolio de Braian Fernandez";
        box.appendChild(k); box.appendChild(b); box.appendChild(s);
        welcome.appendChild(ic); welcome.appendChild(box);
      }
      welcome.classList.add("on");
      setTimeout(function () { welcome.classList.remove("on"); }, 3200);
    }
    function finish() {
      doc.classList.remove("wiping", "intro-on");
      ov.classList.remove("leaving");
      ov.setAttribute("hidden", "");
      var m = $("#contenido");
      if (m) { m.setAttribute("tabindex", "-1"); m.focus({ preventScroll: true }); }
    }
    function enter() {
      if (done) return;
      done = true;
      try { sessionStorage.setItem("pf-intro", "1"); } catch (e) {}
      setInert(false);
      doc.classList.remove("intro-hold");
      window.scrollTo(0, 0);
      if (osReduce || body.classList.contains("m-off")) { showWelcome(); finish(); return; }
      doc.classList.add("wiping");
      ov.classList.add("leaving");
      setTimeout(showWelcome, 350);
      var ended = false;
      function end(e) {
        if (ended || (e && e.animationName !== "pfWipe")) return;
        ended = true; doc.removeEventListener("animationend", end); finish();
      }
      doc.addEventListener("animationend", end);
      setTimeout(function () { end(); }, 2200);
    }
    /* terminal animada: whoami, ls, ls -a, cd portafolio + contraseña, y luego entra al sitio */
    var term = $("#term"), tout = $("#termOut"), running = false, timers = [];
    var PACE = 1.5; /* 1 = velocidad original; mayor = más lento (1.5 = 50 % más lento) */
    function later(fn, ms) { var t = setTimeout(function () { if (!done) fn(); }, ms * PACE); timers.push(t); }
    function runTerm() {
      if (running) return; running = true;
      ov.classList.add("term-on");
      setTimeout(function () { term.classList.add("show"); }, 30);
      var PROMPT = "C:\\Users\\Braian>";
      var cur = document.createElement("span"); cur.className = "term-cur";
      var line = null, t = 250;
      function put(text, cls) {
        later(function () {
          var d = document.createElement("div"); if (cls) d.className = cls; d.textContent = text;
          tout.appendChild(d); tout.scrollTop = tout.scrollHeight;
        }, t);
      }
      function newLine(prefix) {
        later(function () {
          line = document.createElement("div");
          var p = document.createElement("span"); p.textContent = prefix;
          line.appendChild(p); line.appendChild(cur); tout.appendChild(line); tout.scrollTop = tout.scrollHeight;
        }, t);
      }
      function typeText(txt, speed) {
        for (var i = 0; i < txt.length; i++) {
          (function (ch) { later(function () { cur.insertAdjacentText("beforebegin", ch); }, t); })(txt.charAt(i));
          t += speed;
        }
      }
      function cmd(txt) { newLine(PROMPT); t += 350; typeText(txt, 55); t += 350; later(function () { cur.remove(); }, t); t += 10; }
      put("Microsoft Windows [Versión 10.0.26300.9818]", ""); t += 40;
      put("(c) Microsoft Corporation. Todos los derechos reservados.", ""); t += 40; put(" ", ""); t += 500;
      cmd("whoami"); put("Braian Fernandez", ""); t += 300; put(" ", ""); t += 350;
      cmd("ls");
      function cols(a) { return a.map(function (s) { return s + new Array(Math.max(1, 16 - s.length)).join(" ") + " "; }).join("").replace(/\s+$/, ""); }
      put(cols(["Descargas", "Documentos", "Escritorio", "Imágenes"]), ""); t += 30;
      put(cols(["Música", "Videos"]), ""); t += 300; put(" ", ""); t += 350;
      cmd("ls -a");
      put(cols([".", "..", ".config", ".ssh"]), ""); t += 30;
      put(cols(["certificaciones", "Descargas", "Documentos", "Escritorio"]), ""); t += 30;
      put(cols(["Imágenes", "labs", "Música", "portafolio"]), ""); t += 30;
      put(cols(["proyectos", "Videos"]), ""); t += 300; put(" ", ""); t += 450;
      cmd("cd portafolio"); t += 200;
      newLine("Contraseña: "); t += 500; typeText("***************", 85); t += 450; later(function () { cur.remove(); }, t); t += 10;
      put("Cargando portafolio...", "dim"); t += 750;
      later(enter, t);
    }
    function start() { if (osReduce || body.classList.contains("m-off")) enter(); else runTerm(); }
    if (go) go.addEventListener("click", start);
    if (term) term.addEventListener("click", enter);
    document.addEventListener("keydown", function (e) { if (!done && (e.key === "Escape" || (running && e.key === "Enter"))) enter(); });
  })();

  /* ---------- paleta de comandos ---------- */
  var pal = $("#palette"), palIn = $("#palIn"), palList = $("#palList");
  var items = [], sel = 0, lastFocus = null;
  var ALL = [];
  [["#inicio", "Inicio"], ["#sobre-mi", "Sobre mí"], ["#flujo", "Cómo trabajo un incidente"], ["#proyectos", "Proyectos"], ["#habilidades", "Habilidades"],
   ["#formacion", "Formación"], ["#experiencia", "Experiencia"], ["#contacto", "Contacto"]].forEach(function (s) {
    ALL.push({ ty: "Sección", label: s[1], go: function () { location.hash = s[0]; } });
  });
  projects.forEach(function (p) {
    ALL.push({ ty: "Proyecto", label: $("h3", p).textContent, sub: $(".domain", p).textContent, go: function () {
      p.hidden = false; setDetail(p, true); p.scrollIntoView({ behavior: motion === "off" ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", "#" + p.id);
    }});
  });
  $$("[data-skill-group]").forEach(function (g) {
    ALL.push({ ty: "Habilidades", label: $("h3", g).textContent, go: function () { g.scrollIntoView({ block: "center" }); } });
  });
  [["GitHub", "https://github.com/braianffernandez096-bripto"], ["LinkedIn", "https://www.linkedin.com/in/braian-fernandez96/"]].forEach(function (l) {
    ALL.push({ ty: "Enlace", label: l[0], go: function () { window.open(l[1], "_blank", "noopener,noreferrer"); } });
  });
  ALL.push({ ty: "Acción", label: "Cambiar tema (auto / claro / oscuro)", go: function () { btnTheme.click(); } });
  ALL.push({ ty: "Acción", label: "Cambiar nivel de movimiento", go: function () { btnMotion.click(); } });
  ALL.push({ ty: "Acción", label: "Reproducir la cadena de ataque", go: function () { location.hash = "#inicio"; if (!chainTimer) btnChain.click(); } });

  function palRender() {
    var q = norm(palIn.value.trim());
    items = ALL.filter(function (x) { return !q || norm(x.label + " " + (x.sub || "") + " " + x.ty).indexOf(q) > -1; }).slice(0, 30);
    sel = Math.min(sel, Math.max(0, items.length - 1));
    palList.textContent = "";
    items.forEach(function (x, i) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(i === sel));
      var ty = document.createElement("span"); ty.className = "ty"; ty.textContent = x.ty;
      var lb = document.createElement("span"); lb.textContent = x.label;
      b.appendChild(ty); b.appendChild(lb);
      b.addEventListener("click", function () { palGo(i); });
      li.appendChild(b); palList.appendChild(li);
    });
    if (!items.length) { var n = document.createElement("li"); n.className = "none"; n.textContent = "Sin resultados."; palList.appendChild(n); }
  }
  function palOpen() { lastFocus = document.activeElement; pal.hidden = false; palIn.value = ""; sel = 0; palRender(); palIn.focus(); }
  function palClose() { pal.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function palGo(i) { var x = items[i]; palClose(); if (x) x.go(); }
  palIn.addEventListener("input", function () { sel = 0; palRender(); });
  palIn.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); palRender(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); palRender(); }
    else if (e.key === "Enter") { e.preventDefault(); palGo(sel); }
    else if (e.key === "Escape") { palClose(); }
    else if (e.key === "Tab") { e.preventDefault(); }
  });
  pal.addEventListener("click", function (e) { if (e.target === pal) palClose(); });
  $("#btnPal").addEventListener("click", palOpen);
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); pal.hidden ? palOpen() : palClose(); return; }
    if (!pal.hidden && e.key === "Escape") { palClose(); return; }
    var tg = e.target.tagName;
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tg) && pal.hidden) { e.preventDefault(); palOpen(); }
  });

  if (osReduce && !store("pf-motion")) setTimeout(function () { toast("Tu sistema pide reducir animaciones: se usa movimiento suave."); }, 1200);
})();

/* flujo de incidente: encendido secuencial + hover/foco */
(function () {
  var flow = document.getElementById("flow");
  if (!flow) return;
  var steps = [].slice.call(flow.querySelectorAll(".fl-step"));
  var links = [].slice.call(flow.querySelectorAll(".fl-link"));
  var cur = -1, user = false, visible = false, timer = null;
  function light(i) {
    steps.forEach(function (s, k) { s.classList.toggle("on", k === i); });
    links.forEach(function (l, k) { l.classList.toggle("on", i > 0 && k < i); });
    cur = i;
  }
  function off() { steps.forEach(function (s) { s.classList.remove("on"); }); links.forEach(function (l) { l.classList.remove("on"); }); cur = -1; }
  function tick() {
    if (user || !visible || document.body.classList.contains("m-off")) return;
    light((cur + 1) % steps.length);
  }
  steps.forEach(function (s, i) {
    var b = s.querySelector(".fl-node");
    s.addEventListener("mouseenter", function () { user = true; light(i); });
    s.addEventListener("mouseleave", function () { user = false; off(); });
    b.addEventListener("focus", function () { user = true; light(i); });
    b.addEventListener("blur", function () { user = false; off(); });
    b.addEventListener("click", function () { user = true; light(i); });
  });
  document.addEventListener("click", function (e) { if (!flow.contains(e.target)) { user = false; } });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (!visible) off(); }).observe(flow);
  } else { visible = true; }
  timer = setInterval(tick, 1800);
})();
