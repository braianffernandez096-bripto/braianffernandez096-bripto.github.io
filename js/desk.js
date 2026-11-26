/* Escritorio 3D: escena hecha con código (sin modelos externos) usando three.js (MIT, vendorizado). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var D = window.DESK, OS = window.DeskOS;
  var canvas = $("scene"), intro = $("dkIntro"), enterBtn = $("dkEnter"), load = $("dkLoad").firstChild;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobile = Math.min(innerWidth, innerHeight) < 600 || /Mobi|Android/i.test(navigator.userAgent);

  function updFlags(n) { $("dkFlags").textContent = "⚑ " + n + "/3 flags"; }
  updFlags(OS.found());
  OS.on("flag", updFlags);

  /* ---------- sin WebGL: el SO funciona solo ---------- */
  function webgl() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  if (!window.THREE || !webgl()) {
    document.body.classList.add("no3d");
    load.style.transform = "scaleX(1)";
    enterBtn.disabled = false; enterBtn.textContent = "Entrar (versión sin 3D)";
    enterBtn.addEventListener("click", function () { intro.remove(); OS.show(null); OS.open("proyectos"); });
    OS.on("exit", function () { location.href = "index.html"; });
    return;
  }

  var T = THREE;
  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !mobile, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  var scene = new T.Scene();
  scene.background = new T.Color(0x05080d);
  scene.fog = new T.Fog(0x05080d, 4.5, 9);
  var camera = new T.PerspectiveCamera(40, 1, 0.05, 30);

  /* ---------- utilidades ---------- */
  function mat(color, rough, metal, extra) {
    var m = new T.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.6 : rough, metalness: metal || 0 });
    if (extra) for (var k in extra) m[k] = extra[k];
    return m;
  }
  function glow(color) { return new T.MeshBasicMaterial({ color: color, toneMapped: false }); }
  function box(w, h, d, m, x, y, z, parent) {
    var o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    o.position.set(x || 0, y || 0, z || 0);
    o.castShadow = o.receiveShadow = true;
    (parent || scene).add(o);
    return o;
  }
  function canvasTex(w, h, draw) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var g = c.getContext("2d"), t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    var api = { c: c, g: g, t: t, redraw: function () { draw(g, w, h); t.needsUpdate = true; } };
    api.redraw();
    return api;
  }
  function plane(w, h, material, parent) {
    var o = new T.Mesh(new T.PlaneGeometry(w, h), material);
    (parent || scene).add(o); return o;
  }
  var TEAL = new T.Color(0x2dd4bf), RED = new T.Color(0xf2786b);

  /* ---------- luces ---------- */
  scene.add(new T.HemisphereLight(0x8fb4ff, 0x0a0c12, 0.35));
  var key = new T.SpotLight(0xfff1dc, 2.2, 7, 0.65, 0.6, 1.4);
  key.position.set(-1.6, 2.9, 1.6); key.target.position.set(0, 0.75, -0.1);
  key.castShadow = !mobile; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
  scene.add(key, key.target);
  var tealL = new T.PointLight(0x2dd4bf, 1.4, 3.2, 1.8); tealL.position.set(-0.4, 1.9, -0.8); scene.add(tealL);
  var rgbL = new T.PointLight(0x7c3aed, 1.0, 2.0, 2); rgbL.position.set(1.05, 1.05, 0.1); scene.add(rgbL);
  var monL = new T.PointLight(0x5ecfff, 0.7, 1.6, 2); monL.position.set(-0.05, 1.15, 0.15); scene.add(monL);

  /* ---------- habitación ---------- */
  var floor = plane(14, 14, mat(0x0a0e15, 0.92)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  var wall = plane(14, 5, mat(0x0d131c, 0.95)); wall.position.set(0, 2.5, -1.25); wall.receiveShadow = true;
  var wallL = plane(6, 5, mat(0x0b1018, 0.95)); wallL.position.set(-3.2, 2.5, 1.5); wallL.rotation.y = Math.PI / 2;
  // paneles acústicos hexagonales
  var hexG = new T.CylinderGeometry(0.16, 0.16, 0.03, 6);
  var hexM = mat(0x121a26, 0.9), hexA = mat(0x0f3b38, 0.7);
  [[2.2, 1.45], [2.48, 1.61], [2.48, 1.29], [2.76, 1.45], [2.76, 1.77], [-2.1, 1.25], [-2.38, 1.41], [-2.1, 1.57]].forEach(function (p, i) {
    var h = new T.Mesh(hexG, i % 3 === 1 ? hexA : hexM);
    h.rotation.x = Math.PI / 2; h.rotation.y = Math.PI / 6; h.position.set(p[0], p[1], -1.23); scene.add(h);
  });
  // tira LED sobre la pared
  var ledTop = box(6, 0.012, 0.012, glow(0x2dd4bf), 0, 2.45, -1.22);
  var ledDesk = box(2.5, 0.01, 0.01, glow(0x2dd4bf), 0, 0.7, -0.42);

  // cartel de neón
  var neon = canvasTex(1024, 256, function (g, w, h) {
    g.clearRect(0, 0, w, h);
    g.font = "700 120px ui-monospace, Consolas, monospace"; g.textBaseline = "middle"; g.textAlign = "center";
    g.shadowColor = "#2dd4bf"; g.shadowBlur = 40; g.fillStyle = "#b9fff6";
    g.fillText("> whoami_", w / 2, h / 2);
    g.shadowBlur = 12; g.fillText("> whoami_", w / 2, h / 2);
  });
  var neonM = new T.MeshBasicMaterial({ map: neon.t, transparent: true, toneMapped: false });
  var neonP = plane(1.3, 0.325, neonM); neonP.position.set(-0.35, 1.74, -1.22);

  // estante con libros y escudo
  box(0.9, 0.03, 0.2, mat(0x1a1f29, 0.7), -1.65, 1.6, -1.12);
  [[0x2dd4bf, 0.22], [0x818cf8, 0.18], [0xf2786b, 0.24], [0x334155, 0.2], [0xfbbf24, 0.17]].forEach(function (b, i) {
    box(0.045, b[1], 0.15, mat(b[0], 0.7), -1.98 + i * 0.055, 1.615 + b[1] / 2, -1.12);
  });
  var shieldS = new T.Shape();
  shieldS.moveTo(0, 0.1); shieldS.lineTo(0.08, 0.07); shieldS.lineTo(0.08, 0); shieldS.quadraticCurveTo(0.07, -0.08, 0, -0.11);
  shieldS.quadraticCurveTo(-0.07, -0.08, -0.08, 0); shieldS.lineTo(-0.08, 0.07); shieldS.closePath();
  var shield = new T.Mesh(new T.ExtrudeGeometry(shieldS, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), mat(0x0fa596, 0.35, 0.6));
  shield.position.set(-1.45, 1.74, -1.12); scene.add(shield);

  // pared de certificados: el de Google grande y el resto en marcos chicos
  var CERTS = D.CERTS || [], certFrames = [], certSel = 0;
  var LAYOUT = [[1.0, 1.76, 0.402], [1.53, 1.97, 0.15], [1.53, 1.76, 0.15], [1.53, 1.55, 0.15], [1.86, 1.865, 0.15], [1.86, 1.655, 0.15]];
  CERTS.forEach(function (c, i) {
    var L = LAYOUT[i]; if (!L) return;
    var H = L[2], W = H * c.ratio, bd = i === 0 ? 0.03 : 0.016;
    var g = new T.Group(); g.position.set(L[0], L[1], -1.22); scene.add(g);
    box(W + 2 * bd, H + 2 * bd, 0.022, mat(i === 0 ? 0x1b1410 : 0x14161c, 0.5, i ? 0.4 : 0), 0, 0, 0, g);
    var m = new T.MeshBasicMaterial({ color: 0x2a3446, toneMapped: false });
    var p = plane(W, H, m, g); p.position.z = 0.0125;
    var src = window.DESK_CERTS && window.DESK_CERTS[c.id];
    if (src) new T.TextureLoader().load(src, function (tx) {
      tx.encoding = T.sRGBEncoding; tx.anisotropy = renderer.capabilities.getMaxAnisotropy();
      m.map = tx; m.color.setScalar(0.92); m.needsUpdate = true;
    });
    g.traverse(function (o) { o.userData.certIdx = i; });
    certFrames.push({ g: g, p: p, W: W, H: H });
  });
  function certFit() {
    var f = certFrames[certSel], c = new T.Vector3(); f.p.getWorldPosition(c);
    var tn = Math.tan(camera.fov * Math.PI / 360), narrow = camera.aspect < 0.8;
    var d = Math.max(f.H / ((narrow ? 0.4 : 0.6) * 2 * tn), f.W / (0.92 * 2 * tn * camera.aspect));
    var off = 2 * d * tn * (narrow ? 0.22 : 0.13);
    return { pos: new T.Vector3(c.x, c.y - off, c.z + d), tgt: new T.Vector3(c.x, c.y - off, c.z) };
  }


  /* ---------- escritorio ---------- */
  var DY = 0.74;
  var deskM = mat(0x16181e, 0.55, 0.1);
  box(2.6, 0.05, 0.92, deskM, 0, DY - 0.025, -0.02);
  var legM = mat(0x0c0d10, 0.35, 0.8);
  [[-1.22, -0.4], [1.22, -0.4], [-1.22, 0.36], [1.22, 0.36]].forEach(function (p) { box(0.05, DY - 0.05, 0.05, legM, p[0], (DY - 0.05) / 2, p[1]); });

  // pad con borde RGB
  var pad = new T.Group(); pad.position.set(0.12, DY + 0.002, 0.2); scene.add(pad);
  box(1.12, 0.004, 0.42, mat(0x0b0d12, 0.95), 0, 0, 0, pad).castShadow = false;
  var padEdges = [box(1.12, 0.005, 0.006, glow(0xffffff), 0, 0.001, 0.21, pad), box(1.12, 0.005, 0.006, glow(0xffffff), 0, 0.001, -0.21, pad),
    box(0.006, 0.005, 0.42, glow(0xffffff), 0.56, 0.001, 0, pad), box(0.006, 0.005, 0.42, glow(0xffffff), -0.56, 0.001, 0, pad)];

  // teclado mecánico RGB
  var kb = new T.Group(); kb.position.set(-0.04, DY + 0.008, 0.2); kb.rotation.x = 0.04; scene.add(kb);
  box(0.46, 0.022, 0.16, mat(0x101218, 0.4, 0.5), 0, 0.006, 0, kb);
  var COLS = 15, ROWS = 5, KN = COLS * ROWS;
  var keys = new T.InstancedMesh(new T.BoxGeometry(0.024, 0.012, 0.024), new T.MeshBasicMaterial({ toneMapped: false }), KN);
  var dummy = new T.Object3D(), kc = new T.Color();
  for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
    var i = r * COLS + c;
    dummy.position.set(-0.196 + c * 0.028, 0.022, -0.056 + r * 0.028);
    if (r === 4 && c >= 4 && c <= 9) { dummy.scale.set(c === 4 ? 6.6 : 0.001, 1, 1); dummy.position.x = -0.196 + 6.5 * 0.028; }
    else dummy.scale.set(1, 1, 1);
    dummy.updateMatrix(); keys.setMatrixAt(i, dummy.matrix); keys.setColorAt(i, kc.setHSL(c / COLS, 0.9, 0.5));
  }
  kb.add(keys);

  // mouse
  var mouse3 = new T.Group(); mouse3.position.set(0.46, DY + 0.018, 0.21); scene.add(mouse3);
  var mbody = new T.Mesh(new T.CapsuleGeometry(0.03, 0.05, 6, 16), mat(0x11131a, 0.35, 0.4));
  mbody.rotation.x = Math.PI / 2; mbody.scale.set(1, 1, 0.55); mbody.castShadow = true; mouse3.add(mbody);
  var mled = box(0.004, 0.003, 0.05, glow(0x2dd4bf), 0, 0.017, -0.005, mouse3);

  // monitor principal
  var mon = new T.Group(); mon.position.set(-0.05, DY, -0.24); scene.add(mon);
  box(0.28, 0.012, 0.18, mat(0x111318, 0.35, 0.7), 0, 0.006, 0, mon);
  box(0.045, 0.32, 0.03, mat(0x111318, 0.35, 0.7), 0, 0.17, -0.03, mon);
  var SW = 1.0, SH = 0.5625, SY = 0.43;
  box(SW + 0.03, SH + 0.03, 0.035, mat(0x0a0b0f, 0.3, 0.5), 0, SY, 0, mon);
  var scr = canvasTex(1280, 720, drawScreen);
  var screen = plane(SW, SH, new T.MeshBasicMaterial({ map: scr.t, toneMapped: false }), mon);
  screen.position.set(0, SY, 0.0185);
  box(0.5, 0.004, 0.02, glow(0x2dd4bf), 0, SY - SH / 2 - 0.006, 0.019, mon); // tira inferior

  function drawScreen(g, w, h) {
    var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#061a1f"); gr.addColorStop(1, "#0d0f24");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(45,212,191,.07)"; g.lineWidth = 1;
    for (var x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (var y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // radar
    g.save(); g.translate(w * 0.72, h * 0.44);
    g.strokeStyle = "rgba(45,212,191,.35)"; g.lineWidth = 2;
    [70, 130, 190].forEach(function (r) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); });
    var a = (performance.now() / 1000) % (Math.PI * 2);
    var sg = g.createRadialGradient(0, 0, 0, 0, 0, 190); sg.addColorStop(0, "rgba(45,212,191,.5)"); sg.addColorStop(1, "rgba(45,212,191,0)");
    g.fillStyle = sg; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 190, a - 0.6, a); g.closePath(); g.fill();
    g.fillStyle = "#f2786b"; g.beginPath(); g.arc(110, 60, 7, 0, 7); g.fill();
    g.restore();
    // íconos
    var icons = [["📁", "Proyectos"], ["👤", "Sobre mí"], ["🧩", "Habilidades"], ["⌨", "Terminal"], ["🎓", "Formación"], ["✉", "Contacto"], ["⚑", "Mini CTF"], ["⚔", "Ataque"]];
    g.textAlign = "center";
    icons.forEach(function (ic, i) {
      var x = 90 + (i % 2) * 130, y = 80 + Math.floor(i / 2) * 140;
      g.fillStyle = "rgba(255,255,255,.07)"; roundRect(g, x - 46, y - 40, 92, 82, 14); g.fill();
      g.font = "40px system-ui, 'Segoe UI Emoji', sans-serif"; g.fillStyle = "#e6fffb"; g.fillText(ic[0], x, y + 14);
      g.font = "600 19px system-ui, sans-serif"; g.fillStyle = "#cfe9e5"; g.fillText(ic[1], x, y + 66);
    });
    g.textAlign = "left";
    g.font = "700 44px system-ui, sans-serif"; g.fillStyle = "#ffffff"; g.fillText("Portfolio OS", 400, 110);
    g.font = "24px system-ui, sans-serif"; g.fillStyle = "#9fd8d0"; g.fillText("Hacé clic en la pantalla para usarla", 400, 152);
    // barra de tareas
    g.fillStyle = "rgba(5,10,16,.85)"; g.fillRect(0, h - 52, w, 52);
    g.fillStyle = "#2dd4bf"; g.font = "700 22px system-ui, sans-serif"; g.fillText("⏻ BFF", 20, h - 18);
    g.textAlign = "right"; g.fillStyle = "#cbd5e1";
    g.fillText(new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }), w - 24, h - 18);
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // post-it en el marco del monitor
  var post = canvasTex(256, 256, function (g, w, h) {
    g.fillStyle = "#fde68a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#78350f"; g.font = "700 30px 'Comic Sans MS', 'Segoe Print', cursive"; g.textAlign = "center";
    g.fillText("¡no olvidar!", w / 2, 60);
    g.font = "18px ui-monospace, Consolas, monospace";
    var s = D.POSTIT; g.fillText(s.slice(0, 12), w / 2, 120); g.fillText(s.slice(12, 24), w / 2, 148); g.fillText(s.slice(24), w / 2, 176);
    g.font = "16px 'Comic Sans MS', cursive"; g.fillText("(base64)", w / 2, 222);
  });
  var postit = plane(0.09, 0.09, new T.MeshStandardMaterial({ map: post.t, roughness: 0.9 }), mon);
  postit.position.set(SW / 2 - 0.04, SY - SH / 2 + 0.02, 0.0195); postit.rotation.z = -0.12;

  // monitor vertical con alertas
  var mon2 = new T.Group(); mon2.position.set(-0.98, DY, -0.12); mon2.rotation.y = 0.55; scene.add(mon2);
  box(0.2, 0.012, 0.15, mat(0x111318, 0.35, 0.7), 0, 0.006, 0, mon2);
  box(0.04, 0.12, 0.03, mat(0x111318, 0.35, 0.7), 0, 0.07, -0.02, mon2);
  box(0.37, 0.64, 0.03, mat(0x0a0b0f, 0.3, 0.5), 0, 0.46, 0, mon2);
  var logLines = [], logIdx = 0;
  var logS = canvasTex(400, 700, function (g, w, h) {
    g.fillStyle = "#04090e"; g.fillRect(0, 0, w, h);
    if (atk && atk.on) { drawSiem(g, w, h); return; }
    g.fillStyle = "#0b1722"; g.fillRect(0, 0, w, 54);
    g.fillStyle = "#2dd4bf"; g.font = "700 22px system-ui, sans-serif"; g.fillText("◆ Alertas (demo)", 16, 34);
    g.font = "15px ui-monospace, Consolas, monospace";
    logLines.forEach(function (l, i) {
      var y = 84 + i * 50;
      var lvl = +l[0];
      g.fillStyle = lvl >= 12 ? "#f2786b" : lvl >= 10 ? "#fbbf24" : "#2dd4bf";
      g.fillRect(14, y - 14, 5, 34);
      g.fillText("nivel " + l[0] + " · " + l[1], 28, y);
      g.fillStyle = "#a8b8c8";
      var t = l[2]; g.fillText(t.length > 38 ? t.slice(0, 37) + "…" : t, 28, y + 20);
    });
  });
  function pushLog() { logLines.push(D.ALERTS[logIdx++ % D.ALERTS.length]); if (logLines.length > 12) logLines.shift(); logS.redraw(); }
  for (var li = 0; li < 12; li++) pushLog();
  var scr2 = plane(0.34, 0.6, new T.MeshBasicMaterial({ map: logS.t, toneMapped: false }), mon2); scr2.position.set(0, 0.46, 0.016);

  // torre gamer
  var tower = new T.Group(); tower.position.set(1.02, DY, -0.12); tower.rotation.y = -0.35; scene.add(tower);
  box(0.24, 0.5, 0.46, mat(0x0d0f14, 0.35, 0.7), 0, 0.25, 0, tower);
  var glass = box(0.005, 0.44, 0.4, new T.MeshPhysicalMaterial({ color: 0x223040, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.35 }), -0.122, 0.25, 0, tower);
  glass.castShadow = false;
  var fans = [], fanRings = [];
  [0.38, 0.25, 0.12].forEach(function (y) {
    var f = new T.Group(); f.position.set(0, y, 0.232); tower.add(f);
    var ring = new T.Mesh(new T.TorusGeometry(0.052, 0.006, 8, 36), glow(0xffffff)); f.add(ring); fanRings.push(ring);
    var blades = new T.Group(); f.add(blades);
    for (var b = 0; b < 7; b++) { var bl = box(0.012, 0.045, 0.004, mat(0x1d2230, 0.5), 0, 0.024, 0, blades); bl.castShadow = false; var piv = new T.Group(); piv.rotation.z = b / 7 * Math.PI * 2; piv.add(bl); blades.add(piv); bl.rotation.y = 0.5; }
    fans.push(blades);
  });
  // placa y GPU visibles tras el vidrio
  box(0.004, 0.32, 0.3, mat(0x0d2b29, 0.6), -0.1, 0.27, -0.02, tower);
  var gpu = box(0.1, 0.05, 0.28, mat(0x1b1f29, 0.4, 0.6), -0.06, 0.2, -0.02, tower);
  var gpuLed = box(0.004, 0.008, 0.26, glow(0xffffff), -0.111, 0.222, -0.02, tower);

  // celular
  var phone = new T.Group(); phone.position.set(0.82, DY + 0.005, 0.24); phone.rotation.y = -0.4; scene.add(phone);
  box(0.075, 0.009, 0.155, mat(0x0b0c10, 0.3, 0.6), 0, 0, 0, phone);
  var ph = canvasTex(256, 512, function (g, w, h) {
    var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0e2b3a"); gr.addColorStop(1, "#1e1b4b");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "300 72px system-ui, sans-serif";
    g.fillText(new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }), w / 2, 150);
    g.fillStyle = "rgba(255,255,255,.14)"; roundRect(g, 18, 220, w - 36, 70, 16); g.fill(); roundRect(g, 18, 304, w - 36, 70, 16); g.fill();
    g.fillStyle = "#e2e8f0"; g.font = "600 19px system-ui, sans-serif"; g.textAlign = "left";
    g.fillText("✉ Nuevo mensaje", 34, 252); g.fillText("in  LinkedIn", 34, 336);
    g.font = "15px system-ui, sans-serif"; g.fillStyle = "#cbd5e1";
    g.fillText("¿Hablamos?", 34, 274); g.fillText("Tocá para contactarme", 34, 358);
  });
  var phS = plane(0.068, 0.145, new T.MeshBasicMaterial({ map: ph.t, toneMapped: false }), phone);
  phS.rotation.x = -Math.PI / 2; phS.position.y = 0.0048;

  // taza
  var mug = new T.Group(); mug.position.set(-0.62, DY, 0.24); scene.add(mug);
  var mugB = new T.Mesh(new T.CylinderGeometry(0.04, 0.036, 0.1, 24), mat(0x0f766e, 0.4)); mugB.position.y = 0.05; mugB.castShadow = true; mug.add(mugB);
  var hdl = new T.Mesh(new T.TorusGeometry(0.026, 0.007, 8, 16, Math.PI), mat(0x0f766e, 0.4)); hdl.position.set(0.042, 0.05, 0); hdl.rotation.z = -Math.PI / 2; mug.add(hdl);
  var cof = new T.Mesh(new T.CircleGeometry(0.036, 20), mat(0x2b160b, 0.3)); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.092; mug.add(cof);

  // lámpara
  var lamp = new T.Group(); lamp.position.set(-1.12, DY, -0.3); scene.add(lamp);
  var lm = mat(0x1a1c22, 0.4, 0.7);
  box(0.14, 0.015, 0.14, lm, 0, 0.008, 0, lamp);
  var arm1 = box(0.015, 0.42, 0.015, lm, 0, 0.21, 0, lamp); arm1.rotation.z = -0.25; arm1.position.x = 0.05;
  var arm2 = box(0.015, 0.3, 0.015, lm, 0.18, 0.47, 0, lamp); arm2.rotation.z = -1.1;
  var head = new T.Mesh(new T.ConeGeometry(0.06, 0.09, 20, 1, true), mat(0x1a1c22, 0.4, 0.7, { side: T.DoubleSide })); head.position.set(0.31, 0.53, 0); head.rotation.z = 0.5; lamp.add(head);
  var bulb = new T.Mesh(new T.SphereGeometry(0.02, 12, 8), glow(0xfff1c1)); bulb.position.set(0.3, 0.51, 0); lamp.add(bulb);
  var lampL = new T.PointLight(0xffd9a0, 0.9, 1.6, 2); lampL.position.set(0.3, 0.48, 0); lamp.add(lampL);


  /* ---------- cadena de ataque en 3D (SOC Full Attack Chain Lab) ---------- */
  // laptop del atacante
  var laptop = new T.Group(); laptop.position.set(-0.98, DY, 0.26); laptop.rotation.y = 0.55; scene.add(laptop);
  box(0.32, 0.014, 0.21, mat(0x1a1c24, 0.4, 0.6), 0, 0.007, 0, laptop);
  box(0.28, 0.002, 0.1, mat(0x0b0c10, 0.8), 0, 0.015, 0.025, laptop).castShadow = false;
  var lid = new T.Group(); lid.position.set(0, 0.014, -0.103); lid.rotation.x = -0.28; laptop.add(lid);
  box(0.32, 0.2, 0.008, mat(0x1a1c24, 0.4, 0.6), 0, 0.1, 0, lid);
  var atk = { on: false, i: -1, play: false, hot: false, rows: [], timers: [] };
  var kali = canvasTex(512, 320, function (g, w, h) {
    g.fillStyle = "#0b0610"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2a1020"; g.fillRect(0, 0, w, 36);
    g.fillStyle = "#f2786b"; g.font = "700 18px ui-monospace, Consolas, monospace"; g.fillText("kali@atacante: ~ (laboratorio)", 14, 24);
    g.font = "17px ui-monospace, Consolas, monospace";
    var c = atk.on && atk.i >= 0 ? D.CHAIN[atk.i] : null;
    var lines = c ? ["$ ./simulacion --fase " + (atk.i + 1), "> " + c.t, c.atk ? "> " + c.atk + "…" : "> (actividad en el endpoint)", "", "objetivo: Windows 10 (víctima)"]
      : ["$ esperando…", "", "Tocá la laptop para simular", "la cadena de ataque."];
    lines.forEach(function (l, i) { g.fillStyle = i === 0 ? "#fecaca" : "#e2e8f0"; g.fillText(l, 16, 72 + i * 28); });
    g.fillStyle = "#f2786b"; g.fillRect(16, 72 + lines.length * 28 - 14, 10, 18);
  });
  var kaliS = plane(0.3, 0.1875, new T.MeshBasicMaterial({ map: kali.t, toneMapped: false }), lid);
  kaliS.position.set(0, 0.1, 0.0045);

  function drawSiem(g, w, h) {
    var c = atk.i >= 0 ? D.CHAIN[atk.i] : null;
    g.fillStyle = "#0b1722"; g.fillRect(0, 0, w, 54);
    g.fillStyle = "#2dd4bf"; g.font = "700 21px system-ui, sans-serif"; g.fillText("◆ SIEM · Elastic (demo)", 16, 34);
    if (!c) return;
    g.fillStyle = "#f2786b"; g.font = "800 17px system-ui, sans-serif"; g.fillText("FASE " + (atk.i + 1) + " DE 6" + (c.tech ? "  ·  " + c.tech : ""), 16, 92);
    g.fillStyle = "#e2e8f0"; g.font = "700 22px system-ui, sans-serif";
    wrap(g, c.t, 16, 124, w - 32, 28);
    g.font = "15px ui-monospace, Consolas, monospace";
    atk.rows.forEach(function (rw, i) {
      var y = 200 + i * 64;
      g.fillStyle = rw[2] === "bad" ? "#f2786b" : rw[2] === "warn" ? "#fbbf24" : "#2dd4bf";
      g.fillRect(14, y - 16, 5, 44);
      g.font = "800 17px ui-monospace, Consolas, monospace"; g.fillText(rw[0], 28, y);
      g.fillStyle = "#a8b8c8"; g.font = "15px ui-monospace, Consolas, monospace"; wrap(g, rw[1], 28, y + 22, w - 44, 18);
    });
    g.fillStyle = "#64748b"; g.font = "13px system-ui, sans-serif"; g.fillText("Eventos de ejemplo, no registros reales.", 16, h - 18);
  }
  function wrap(g, text, x, y, mw, lh) {
    var words = text.split(" "), line = "";
    words.forEach(function (wd) {
      var t = line ? line + " " + wd : wd;
      if (g.measureText(t).width > mw && line) { g.fillText(line, x, y); y += lh; line = wd; } else line = t;
    });
    g.fillText(line, x, y);
  }

  // etiquetas flotantes
  function makeLabel(name, sub, pos) {
    var st = { tag: "", hot: false, rx: false };
    var cv = canvasTex(512, 200, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      g.fillStyle = "rgba(8,14,22,.9)"; roundRect(g, 6, 6, w - 12, h - 12, 26); g.fill();
      g.lineWidth = 5; g.strokeStyle = st.hot ? "#f2786b" : st.rx ? "#2dd4bf" : "rgba(148,163,184,.5)"; g.stroke();
      g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "700 44px system-ui, sans-serif"; g.fillText(name, w / 2, 66);
      g.fillStyle = "#94a3b8"; g.font = "28px system-ui, sans-serif"; g.fillText(sub, w / 2, 106);
      if (st.tag) {
        g.font = "700 28px system-ui, sans-serif"; var tw = g.measureText(st.tag).width + 40;
        g.fillStyle = st.hot ? "rgba(242,120,107,.22)" : "rgba(45,212,191,.2)"; roundRect(g, (w - tw) / 2, 128, tw, 46, 23); g.fill();
        g.fillStyle = st.hot ? "#f2786b" : "#5eead4"; g.fillText(st.tag, w / 2, 161);
      }
    });
    var spr = new T.Sprite(new T.SpriteMaterial({ map: cv.t, depthTest: false, transparent: true, toneMapped: false }));
    spr.scale.set(0.34, 0.133, 1); spr.position.copy(pos); spr.renderOrder = 10; spr.visible = false; scene.add(spr);
    return { spr: spr, set: function (tag, hot, rx) { st.tag = tag || ""; st.hot = !!hot; st.rx = !!rx; cv.redraw(); } };
  }
  var lbAtk = makeLabel("Kali Linux", "Atacante", new T.Vector3(-0.98, DY + 0.36, 0.26));
  var lbWin = makeLabel("Windows 10", "Víctima · Sysmon + Winlogbeat", new T.Vector3(1.02, DY + 0.64, -0.12));
  var lbSiem = makeLabel("Ubuntu · Elastic", "SIEM", new T.Vector3(-0.98, DY + 0.9, -0.12));
  var LABELS = [lbAtk, lbWin, lbSiem];

  // paquetes
  var packets = [], pkGeo = new T.SphereGeometry(0.014, 12, 8);
  var TONES = { red: 0xf2786b, amber: 0xfbbf24, teal: 0x2dd4bf };
  function wp(obj, x, y, z) { return obj.localToWorld(new T.Vector3(x, y, z)); }
  function pA() { return wp(kaliS, 0, 0, 0.01); }
  function pW() { return wp(tower, 0, 0.25, 0.24); }
  function pS() { return wp(scr2, 0, 0, 0.01); }
  function sendPacket(from, to, tone, dur, end) {
    if (reduce) { if (end) end(); return; }
    var m = new T.Mesh(pkGeo, glow(TONES[tone])); scene.add(m);
    var mid = from.clone().add(to).multiplyScalar(0.5); mid.y += 0.32;
    packets.push({ m: m, c: new T.QuadraticBezierCurve3(from, mid, to), s: performance.now(), d: dur || 900, end: end });
  }
  function updPackets(now) {
    for (var i = packets.length - 1; i >= 0; i--) {
      var p = packets[i], k = Math.min(1, (now - p.s) / p.d);
      p.m.position.copy(p.c.getPoint(k)); p.m.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.6);
      if (k >= 1) { scene.remove(p.m); p.m.material.dispose(); packets.splice(i, 1); if (p.end) p.end(); }
    }
  }

  function later(fn, ms) { atk.timers.push(setTimeout(function () { if (atk.on) fn(); }, ms)); }
  function phase(i) {
    atk.timers.forEach(clearTimeout); atk.timers = [];
    var c = D.CHAIN[i]; atk.i = i; atk.rows = []; atk.hot = true;
    lbAtk.set(c.atk, !!c.atk); lbWin.set(c.win, true); lbSiem.set("", false, false);
    kali.redraw(); logS.redraw(); updAttackCard();
    for (var k = 0; k < c.n; k++) (function (kk) { later(function () { sendPacket(pA(), pW(), c.tone, 950); }, 150 + kk * 180); })(k);
    var base = c.n ? 1150 : 400;
    c.rows.forEach(function (rw, k) {
      later(function () {
        sendPacket(pW(), pS(), "teal", 850, function () {
          if (!atk.on || atk.i !== i) return;
          atk.rows.push(rw); lbSiem.set("recibe " + rw[0], false, true); logS.redraw();
        });
      }, base + k * 850);
    });
    if (atk.play) later(function () {
      if (i < D.CHAIN.length - 1) phase(i + 1); else { atk.play = false; updAttackCard(); }
    }, 5400);
  }
  function startAttack() {
    atk.on = true; atk.play = true;
    LABELS.forEach(function (l) { l.spr.visible = true; });
    phase(0);
  }
  function stopAttack() {
    if (!atk.on) return;
    atk.on = false; atk.play = false; atk.hot = false; atk.i = -1;
    atk.timers.forEach(clearTimeout); atk.timers = [];
    LABELS.forEach(function (l) { l.spr.visible = false; });
    packets.forEach(function (p) { scene.remove(p.m); p.m.material.dispose(); }); packets = [];
    kali.redraw(); logS.redraw();
    card.classList.remove("wide");
  }
  var ak = {};
  function cardAttack(b) {
    card.classList.add("wide");
    var colA = el("div", "ak-col"), colB = el("div", "ak-col");
    b.appendChild(colA); b.appendChild(colB);
    b = colA;
    b.appendChild(el("h2", "", "Cadena de ataque"));
    b.appendChild(el("p", "dk-muted", "SOC Full Attack Chain Lab. La laptop (Kali) ataca a la torre (Windows) y los eventos viajan al monitor vertical (SIEM). Escena ilustrativa: las cantidades y el orden de los eventos son de ejemplo."));
    var steps = el("div", "ak-steps"); ak.steps = [];
    D.CHAIN.forEach(function (c, i) {
      var s = el("button", "ak-step", String(i + 1)); s.type = "button"; s.title = c.t;
      s.setAttribute("aria-label", "Fase " + (i + 1) + ": " + c.t);
      s.addEventListener("click", function () { atk.play = false; phase(i); });
      steps.appendChild(s); ak.steps.push(s);
    });
    b.appendChild(steps);
    var bar = el("div", "ak-bar"); ak.bar = el("i"); bar.appendChild(ak.bar); b.appendChild(bar);
    b = colB;
    var cur = el("div", "ak-cur"); ak.h = el("h3"); ak.d = el("p"); ak.ev = el("p", "ak-ev");
    cur.appendChild(ak.h); cur.appendChild(ak.d); cur.appendChild(ak.ev); b.appendChild(cur);
    var a = el("div", "dk-acts");
    ak.play = btn("⏸ Pausar", function () {
      if (atk.play) { atk.play = false; atk.timers.forEach(clearTimeout); atk.timers = []; updAttackCard(); }
      else { atk.play = true; phase(atk.i >= D.CHAIN.length - 1 ? 0 : atk.i + 1); }
    }, true);
    a.appendChild(ak.play);
    var gh = el("a", "dk-btn", "Ver el lab en GitHub ↗"); gh.href = D.CHAIN_GH; gh.target = "_blank"; gh.rel = "noopener noreferrer";
    a.appendChild(gh);
    b.appendChild(a);
  }
  function updAttackCard() {
    if (!ak.steps || atk.i < 0) return;
    var c = D.CHAIN[atk.i];
    ak.steps.forEach(function (s, i) { s.classList.toggle("cur", i === atk.i); s.classList.toggle("done", i < atk.i); });
    ak.bar.style.transform = "scaleX(" + ((atk.i + 1) / D.CHAIN.length).toFixed(3) + ")";
    ak.h.textContent = "Fase " + (atk.i + 1) + " de 6: " + c.t;
    ak.d.textContent = c.d;
    ak.ev.textContent = "Evidencia: " + c.ev + (c.tech ? " · MITRE ATT&CK: " + c.tech : "");
    ak.play.textContent = atk.play ? "⏸ Pausar" : (atk.i >= D.CHAIN.length - 1 ? "↻ Repetir" : "▶ Reproducir");
  }

  /* ---------- puntos interactivos ---------- */
  var SPOTS = [
    { id: "monitor", label: "Monitor", hint: "Usar el sistema operativo", obj: [screen, mon.children[2]], focus: "screen" },
    { id: "attack", label: "Ataque", hint: "Simular la cadena de ataque", obj: [laptop], cam: [0, DY + 1.2, 2.75], tgt: [0, DY + 0.02, -0.05], card: cardAttack, start: startAttack },
    { id: "keyboard", label: "Teclado", hint: "Abrir la terminal", obj: [kb], action: function () { goScreen(function () { OS.open("terminal"); }); } },
    { id: "postit", label: "Post-it", hint: "Leer la nota", obj: [postit], cam: [0.42, DY + 0.25, 0.2], tgt: [0.39, DY + 0.18, -0.2], card: cardPostit },
    { id: "alerts", label: "Alertas", hint: "Monitor de alertas", obj: [mon2], cam: [-0.45, DY + 0.5, 0.65], tgt: [-0.98, DY + 0.45, -0.12], card: cardAlerts },
    { id: "tower", label: "Torre", hint: "Ver especificaciones", obj: [tower], cam: [0.45, DY + 0.55, 1.05], tgt: [1.0, DY + 0.25, -0.12], card: cardTower },
    { id: "phone", label: "Celular", hint: "Contacto", obj: [phone], cam: [0.82, DY + 0.55, 0.62], tgt: [0.82, DY, 0.24], card: cardPhone },
    { id: "cert", label: "Certificados", hint: "Ver mis certificados", obj: certFrames.map(function (f) { return f.g; }), fit: certFit, card: cardCert },
    { id: "mug", label: "Café", hint: "Una pausa", obj: [mug], cam: [-0.45, DY + 0.35, 0.65], tgt: [-0.62, DY + 0.05, 0.24], card: cardMug }
  ];
  var pickables = [];
  SPOTS.forEach(function (s) {
    s.obj.forEach(function (o) { o.traverse(function (m) { if (m.isMesh) { m.userData.spot = s; pickables.push(m); } }); });
    var b = document.createElement("button"); b.type = "button"; b.className = "dk-spot"; b.textContent = s.label;
    b.title = s.hint; b.addEventListener("click", function () { activate(s); }); $("dkSpots").appendChild(b); s.btn = b;
  });

  /* ---------- cámara orbital simple ---------- */
  var HOME = { tgt: new T.Vector3(0, 1.0, -0.2), az: 0, pol: 1.2, r: 2.35 };
  var orbit = { az: HOME.az, pol: HOME.pol, r: HOME.r, tgt: HOME.tgt.clone() };
  var mode = "orbit"; // orbit | fly | focus | screen
  var fly = null;
  function orbitPos(o, out) {
    out.set(o.tgt.x + o.r * Math.sin(o.pol) * Math.sin(o.az), o.tgt.y + o.r * Math.cos(o.pol), o.tgt.z + o.r * Math.sin(o.pol) * Math.cos(o.az));
    return out;
  }
  var camPos = orbitPos(orbit, new T.Vector3()), camTgt = orbit.tgt.clone();
  camera.position.copy(camPos); camera.lookAt(camTgt);

  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function flyTo(pos, tgt, done, ms) {
    ms = reduce ? 0 : (ms || 1000);
    fly = { p0: camera.position.clone(), t0: camTgt.clone(), p1: pos.clone(), t1: tgt.clone(), s: performance.now(), d: ms, done: done };
    mode = "fly";
  }
  function screenFit() {
    var c = new T.Vector3(); screen.getWorldPosition(c);
    var fov = camera.fov * Math.PI / 180, aspect = camera.aspect;
    var dh = (SH / 2) / Math.tan(fov / 2), dw = (SW / 2) / (Math.tan(fov / 2) * aspect);
    var d = Math.max(dh, dw) * 1.03;
    return { pos: new T.Vector3(c.x, c.y, c.z + d), tgt: c };
  }
  function screenRect() {
    var pts = [[-SW / 2, SH / 2], [SW / 2, -SH / 2]].map(function (p) {
      var v = new T.Vector3(p[0], p[1], 0); screen.localToWorld(v); v.project(camera);
      return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
    });
    return { x: pts[0][0], y: pts[0][1], w: pts[1][0] - pts[0][0], h: pts[1][1] - pts[0][1] };
  }
  function goScreen(after) {
    hideCard();
    if (mode === "screen") { if (after) after(); return; }
    var f = screenFit();
    document.body.classList.add("in-screen");
    flyTo(f.pos, f.tgt, function () { mode = "screen"; OS.show(screenRect()); if (after) after(); });
  }
  function goHome() {
    stopAttack(); hideCard(); OS.hide(); document.body.classList.remove("in-screen", "focused");
    orbit.az = HOME.az; orbit.pol = HOME.pol; orbit.r = HOME.r; orbit.tgt.copy(HOME.tgt);
    flyTo(orbitPos(orbit, new T.Vector3()), HOME.tgt, function () { mode = "orbit"; });
    SPOTS.forEach(function (s) { s.btn.classList.remove("on"); });
  }
  OS.on("exit", goHome);
  $("dkReset").addEventListener("click", goHome);

  function activate(s) {
    stopAttack();
    SPOTS.forEach(function (x) { x.btn.classList.toggle("on", x === s); });
    if (s.focus === "screen") return goScreen();
    if (s.action) return s.action();
    OS.hide(); document.body.classList.remove("in-screen"); document.body.classList.add("focused");
    hideCard();
    var cp, tp;
    if (s.fit) { var f = s.fit(); cp = f.pos; tp = f.tgt; }
    else { cp = new T.Vector3().fromArray(s.cam); tp = new T.Vector3().fromArray(s.tgt); }
    if (!s.fit && camera.aspect < 0.8) { cp.sub(tp).multiplyScalar(1.6).add(tp); tp.y -= 0.42; }
    flyTo(cp, tp, function () { mode = "focus"; showCard(s.card); if (s.start) s.start(); }, 900);
  }

  /* ---------- tarjetas ---------- */
  var card = $("dkCard"), cardBody = $("dkCardBody");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, fn, main) { var b = el("button", "dk-btn" + (main ? " dk-btn-main" : ""), text); b.type = "button"; b.addEventListener("click", fn); return b; }
  function showCard(fill) { cardBody.textContent = ""; fill(cardBody); card.hidden = false; requestAnimationFrame(function () { card.classList.add("on"); }); }
  function hideCard() { card.classList.remove("on", "wide"); card.hidden = true; }
  $("dkCardX").addEventListener("click", goHome);

  function cardPostit(b) {
    b.appendChild(el("h2", "", "Post-it: ¡no olvidar!"));
    b.appendChild(el("p", "", "Alguien dejó esto pegado en el monitor. Parece codificado en base64."));
    var code = el("code", "dk-code", D.POSTIT); b.appendChild(code);
    b.appendChild(el("p", "dk-muted", "Pista: en la terminal, probá con base64 -d seguido del texto."));
    var a = el("div", "dk-acts");
    a.appendChild(btn("Decodificar en la terminal", function () { goScreen(function () { OS.open("terminal", { cmd: "base64 -d " + D.POSTIT }); }); }, true));
    b.appendChild(a);
  }
  function cardAlerts(b) {
    b.appendChild(el("h2", "", "Monitor de alertas"));
    b.appendChild(el("p", "", "Alertas de ejemplo inspiradas en las reglas de mis laboratorios: Sysmon, Suricata y reglas propias de Wazuh. No son datos en vivo."));
    var ul = el("ul", "dk-list");
    D.ALERTS.slice(0, 5).forEach(function (x) { ul.appendChild(el("li", "", "nivel " + x[0] + " · " + x[1] + ": " + x[2])); });
    b.appendChild(ul);
    var a = el("div", "dk-acts");
    a.appendChild(btn("Investigar auth.log en la terminal", function () { goScreen(function () { OS.open("terminal", { cmd: "cat /var/log/auth.log" }); }); }, true));
    b.appendChild(a);
  }
  function cardTower(b) {
    b.appendChild(el("h2", "", "Especificaciones del equipo"));
    var dl = el("dl", "dk-specs");
    D.SKILLS.slice(0, 5).forEach(function (s) { dl.appendChild(el("dt", "", s[0])); dl.appendChild(el("dd", "", s[1])); });
    b.appendChild(dl);
    var a = el("div", "dk-acts"); a.appendChild(btn("Ver todas las habilidades", function () { goScreen(function () { OS.open("skills"); }); }, true)); b.appendChild(a);
  }
  function cardPhone(b) {
    b.appendChild(el("h2", "", "Contacto"));
    var dl = el("dl", "dk-specs");
    D.CONTACT.forEach(function (c) {
      dl.appendChild(el("dt", "", c[0]));
      var dd = el("dd");
      if (c[2]) { var l = el("a", "", c[1]); l.href = c[2]; if (/^https/.test(c[2])) { l.target = "_blank"; l.rel = "noopener noreferrer"; } dd.appendChild(l); }
      else dd.textContent = c[1];
      dl.appendChild(dd);
    });
    b.appendChild(dl);
  }
  var ck = {};
  function cardCert(b) {
    card.classList.add("wide");
    var colA = el("div", "ak-col"), colB = el("div", "ak-col");
    b.appendChild(colA); b.appendChild(colB);
    ck.kind = el("span", "ck-kind"); ck.h = el("h2"); ck.meta = el("p"); ck.id = el("p", "dk-muted");
    colA.appendChild(ck.kind); colA.appendChild(ck.h); colA.appendChild(ck.meta); colA.appendChild(ck.id);
    var th = el("div", "ck-thumbs"); ck.thumbs = [];
    CERTS.forEach(function (c, i) {
      var t = el("button", "ck-thumb"); t.type = "button"; t.title = c.t; t.setAttribute("aria-label", "Ver " + c.t);
      var im = document.createElement("img"); im.src = "assets/cert-thumb-" + c.id + ".webp"; im.alt = ""; t.appendChild(im);
      t.addEventListener("click", function () { selectCert(i); });
      th.appendChild(t); ck.thumbs.push(t);
    });
    colB.appendChild(th);
    ck.acts = el("div", "dk-acts"); colB.appendChild(ck.acts);
    updCertCard();
  }
  function updCertCard() {
    if (!ck.h) return;
    var c = CERTS[certSel];
    ck.kind.textContent = c.kind + " · " + (certSel + 1) + " de " + CERTS.length;
    ck.h.textContent = c.t;
    ck.meta.textContent = c.org + " · " + c.date + " · " + c.extra;
    ck.id.textContent = c.cid ? "ID del certificado: " + c.cid : "";
    ck.thumbs.forEach(function (t, i) { t.classList.toggle("on", i === certSel); });
    ck.acts.textContent = "";
    ck.acts.appendChild(btn("Ver en tamaño completo", openLight, true));
    if (c.verify) { var v = el("a", "dk-btn", "Verificar ↗"); v.href = c.verify; v.target = "_blank"; v.rel = "noopener noreferrer"; ck.acts.appendChild(v); }
    if (c.pdf) { var pdf = el("a", "dk-btn", "Descargar PDF"); pdf.href = c.pdf; pdf.setAttribute("download", ""); ck.acts.appendChild(pdf); }
  }
  function selectCert(i) {
    certSel = i; updCertCard();
    var f = certFit();
    flyTo(f.pos, f.tgt, function () { mode = "focus"; }, 700);
  }
  var light = $("dkLight"), lImg = $("dkLightImg"), lCap = $("dkLightCap"), lLink = $("dkLightLink");
  function openLight() {
    var c = CERTS[certSel];
    lImg.src = "assets/certificado-" + c.id + ".webp";
    lImg.width = 1600; lImg.height = Math.round(1600 / c.ratio);
    lImg.alt = "Certificado: " + c.t + ". " + c.org + ", " + c.date + ".";
    lCap.textContent = c.t + " · " + c.org + " · " + c.date;
    lLink.hidden = !c.verify; if (c.verify) lLink.href = c.verify;
    light.setAttribute("aria-label", c.t);
    light.hidden = false; requestAnimationFrame(function () { light.classList.add("on"); });
    $("dkLightX").focus({ preventScroll: true });
  }
  function closeLight() { light.classList.remove("on"); light.hidden = true; }
  $("dkLightX").addEventListener("click", closeLight);
  light.addEventListener("click", function (e) { if (e.target === light) closeLight(); });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !light.hidden) { e.stopImmediatePropagation(); closeLight(); return; }
    if (mode === "focus" && ck.h && !card.hidden && card.classList.contains("wide") && ck.acts && (e.key === "ArrowRight" || e.key === "ArrowLeft") && light.hidden) {
      if (!ck.thumbs[0] || !ck.thumbs[0].isConnected) return;
      selectCert((certSel + (e.key === "ArrowRight" ? 1 : CERTS.length - 1)) % CERTS.length);
    }
  }, true);
  function cardMug(b) {
    b.appendChild(el("h2", "", "Café de guardia ☕"));
    b.appendChild(el("p", "", "El combustible del turno noche. Mientras se enfría: hay tres flags escondidas en este escritorio. ¿Ya las encontraste?"));
    var a = el("div", "dk-acts"); a.appendChild(btn("Ver el mini CTF", function () { goScreen(function () { OS.open("flags"); }); }, true)); b.appendChild(a);
  }

  /* ---------- puntero: arrastrar, zoom, hover y clic ---------- */
  var ray = new T.Raycaster(), ndc = new T.Vector2(), tip = $("dkTip");
  var drag = null, hover = null, pinch = null, pointers = {};
  var pickCert = null;
  function pick(e) {
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(pickables, false)[0];
    pickCert = h && h.object.userData.certIdx != null ? h.object.userData.certIdx : null;
    return h ? h.object.userData.spot : null;
  }
  canvas.addEventListener("pointerdown", function (e) {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (ids.length === 2) { var a = pointers[ids[0]], b = pointers[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), r: orbit.r }; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY, az: orbit.az, pol: orbit.pol, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (pointers[e.pointerId]) pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (pinch && mode === "orbit") {
      var ids = Object.keys(pointers); if (ids.length < 2) return;
      var a = pointers[ids[0]], b = pointers[ids[1]];
      orbit.r = clamp(pinch.r * pinch.d / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), 1.3, RMAX); return;
    }
    if (drag) {
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
      if (mode === "orbit" && drag.moved > 4) {
        orbit.az = clamp(drag.az - dx * 0.005, -0.75, 0.75);
        orbit.pol = clamp(drag.pol - dy * 0.004, 0.85, 1.42);
        canvas.classList.add("grab");
      }
      return;
    }
    if (e.pointerType !== "mouse") return;
    var s = mode === "orbit" || mode === "focus" ? pick(e) : null;
    hover = s;
    canvas.classList.toggle("pt", !!s);
    if (s) { tip.textContent = s.label + " · " + s.hint; tip.style.transform = "translate(" + (e.clientX + 16) + "px," + (e.clientY + 18) + "px)"; tip.classList.add("on"); }
    else tip.classList.remove("on");
  });
  function up(e) {
    delete pointers[e.pointerId];
    if (pinch) { if (Object.keys(pointers).length < 2) pinch = null; return; }
    if (!drag) return;
    var moved = drag.moved; drag = null; canvas.classList.remove("grab");
    if (moved < 6 && (mode === "orbit" || mode === "focus")) {
      var s = pick(e);
      if (s) { tip.classList.remove("on"); if (s.id === "cert" && pickCert != null) certSel = pickCert; activate(s); }
      else if (mode === "focus") goHome();
    }
  }
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", function (e) { delete pointers[e.pointerId]; drag = null; pinch = null; });
  canvas.addEventListener("wheel", function (e) {
    if (mode !== "orbit") return;
    e.preventDefault(); orbit.r = clamp(orbit.r * (1 + Math.sign(e.deltaY) * 0.08), 1.3, RMAX);
  }, { passive: false });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && (mode === "focus" || mode === "screen")) goHome(); });
  var RMAX = 3.2;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- tamaño ---------- */
  function resize() {
    var w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    var narrow = w / h < 0.8;
    camera.fov = narrow ? 62 : 40; camera.updateProjectionMatrix();
    HOME.r = narrow ? 3.5 : 2.35; RMAX = narrow ? 4.2 : 3.2;
    if (mode === "orbit") orbit.r = clamp(orbit.r, 1.3, RMAX);
    if (mode === "screen") {
      var f = screenFit(); camera.position.copy(f.pos); camTgt.copy(f.tgt); camera.lookAt(camTgt);
      camera.updateMatrixWorld(); OS.show(screenRect());
    }
  }
  addEventListener("resize", resize); resize();
  orbit.r = HOME.r;

  /* ---------- animación ---------- */
  var clock = new T.Clock(), lastScr = 0, lastLog = 0, hueC = new T.Color(), tmp = new T.Vector3();
  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    var t = clock.getElapsedTime(), now = performance.now();

    if (mode === "fly" && fly) {
      var k = fly.d ? Math.min(1, (now - fly.s) / fly.d) : 1, e = ease(k);
      camera.position.lerpVectors(fly.p0, fly.p1, e); camTgt.lerpVectors(fly.t0, fly.t1, e);
      if (k >= 1) { camera.position.copy(fly.p1); camTgt.copy(fly.t1); camera.lookAt(camTgt); camera.updateMatrixWorld(); var d = fly.done; fly = null; mode = "idle"; if (d) d(); }
    } else if (mode === "orbit") {
      orbitPos(orbit, tmp);
      camera.position.lerp(tmp, reduce ? 1 : 0.12); camTgt.lerp(orbit.tgt, reduce ? 1 : 0.12);
    }
    camera.lookAt(camTgt);

    if (!reduce) {
      fans.forEach(function (f, i) { f.rotation.z -= 0.18 + i * 0.01; });
      for (var i = 0; i < KN; i++) {
        var c = i % COLS, r = (i / COLS) | 0;
        keys.setColorAt(i, hueC.setHSL(((c / COLS) * 0.6 - t * 0.12 + r * 0.03) % 1 + 1, 0.85, 0.52));
      }
      keys.instanceColor.needsUpdate = true;
      var hue = (t * 0.06) % 1;
      padEdges.forEach(function (p, j) { p.material.color.setHSL((hue + j * 0.12) % 1, 0.9, 0.55); });
      fanRings.forEach(function (rg, j) { rg.material.color.setHSL((hue + j * 0.08) % 1, 0.9, 0.55); });
      gpuLed.material.color.setHSL((hue + 0.3) % 1, 0.9, 0.55);
      rgbL.color.setHSL(hue, 0.8, 0.55);
      neonM.opacity = 0.92 + Math.sin(t * 2.3) * 0.04 + (Math.random() < 0.004 ? -0.4 : 0);
      if (now - lastScr > 90 && mode !== "screen") { scr.redraw(); lastScr = now; }
      if (now - lastLog > 1600) { pushLog(); lastLog = now; }
    }
    updPackets(now);
    if (atk.on && atk.hot) {
      var pr = 0.45 + Math.sin(t * 5) * 0.12;
      fanRings.forEach(function (rg) { rg.material.color.setHSL(0.015, 0.9, pr); });
      gpuLed.material.color.setHSL(0.015, 0.9, pr); rgbL.color.setHSL(0.015, 0.9, 0.5);
    } else if (reduce) { fanRings.forEach(function (rg) { rg.material.color.copy(TEAL); }); gpuLed.material.color.copy(RED); }
    if (hover && mode === "orbit") {
      var p = 1 + Math.sin(t * 6) * 0.004;
      hover.obj[0].scale.setScalar(p);
    }
    SPOTS.forEach(function (s) { if (s !== hover) s.obj[0].scale.setScalar(1); });
    renderer.render(scene, camera);
  }

  /* RGB estático si se pide menos movimiento */
  if (reduce) {
    padEdges.forEach(function (p) { p.material.color.copy(TEAL); });
    fanRings.forEach(function (r) { r.material.color.copy(TEAL); });
    gpuLed.material.color.copy(RED);
  }

  /* ---------- carga y entrada ---------- */
  renderer.compile(scene, camera);
  load.style.transform = "scaleX(1)";
  setTimeout(function () {
    enterBtn.disabled = false; enterBtn.textContent = "Entrar al escritorio";
    enterBtn.focus({ preventScroll: true });
  }, reduce ? 0 : 500);
  enterBtn.addEventListener("click", function () {
    intro.classList.add("off");
    document.body.classList.add("ready");
    setTimeout(function () { intro.remove(); }, 700);
    if (!reduce) { orbit.az = -0.5; orbit.r = HOME.r + 0.6; camera.position.copy(orbitPos(orbit, tmp)); orbit.az = HOME.az; orbit.r = HOME.r; }
  });
  frame();

  window.DeskScene = { activate: function (id) { var s = SPOTS.filter(function (x) { return x.id === id; })[0]; if (s) activate(s); }, home: goHome };
})();
