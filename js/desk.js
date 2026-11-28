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

  /* realismo: caja con bordes redondeados (extrusión de un rectángulo redondeado) */
  function rgeo(w, h, d, rad) {
    var b = Math.min(0.004, d / 4);
    w -= 2 * b; h -= 2 * b;                                   // el bisel suma b por lado: se descuenta
    rad = Math.max(0.0005, Math.min(rad - b, w / 2 - 1e-4, h / 2 - 1e-4));
    var sh = new T.Shape(), x = -w / 2, y = -h / 2;
    sh.moveTo(x + rad, y); sh.lineTo(x + w - rad, y); sh.quadraticCurveTo(x + w, y, x + w, y + rad);
    sh.lineTo(x + w, y + h - rad); sh.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    sh.lineTo(x + rad, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - rad);
    sh.lineTo(x, y + rad); sh.quadraticCurveTo(x, y, x + rad, y);
    var g = new T.ExtrudeGeometry(sh, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 });
    g.center(); return g;
  }
  function rbox(w, h, d, rad, m, x, y, z, parent, flat) {
    var g = flat ? rgeo(w, d, h, rad) : rgeo(w, h, d, rad);
    if (flat) g.rotateX(-Math.PI / 2);
    var o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0);
    o.castShadow = o.receiveShadow = true; (parent || scene).add(o); return o;
  }
  /* texturas procedurales */
  function noiseTex(size, base, amp, rep, draw) {
    var c = document.createElement("canvas"); c.width = c.height = size;
    var g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, size, size);
    if (draw) draw(g, size);
    var id = g.getImageData(0, 0, size, size), d = id.data;
    for (var i = 0; i < d.length; i += 4) { var n = (Math.random() - 0.5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(id, 0, 0);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t;
  }
  function woodTex(base, dark, rep) {
    return noiseTex(1024, base, 10, rep, function (g, n) {
      for (var i = 0; i < 260; i++) {
        var y = Math.random() * n, a = 0.05 + Math.random() * 0.14, amp = 3 + Math.random() * 10, f = 0.004 + Math.random() * 0.01;
        g.strokeStyle = "rgba(" + dark + "," + a + ")"; g.lineWidth = 0.6 + Math.random() * 2.4; g.beginPath();
        for (var x = 0; x <= n; x += 8) g.lineTo(x, y + Math.sin(x * f + i) * amp + Math.sin(x * f * 3.1) * amp * 0.3);
        g.stroke();
      }
    });
  }
  function glowSprite(color, size) {
    var c = document.createElement("canvas"); c.width = c.height = 128;
    var g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    return new T.MeshBasicMaterial({ map: t, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  }

  /* ---------- entorno (reflejos) y luces ---------- */
  (function () {
    var env = new T.Scene(), em = function (c, i) { return new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.BackSide }); };
    env.add(new T.Mesh(new T.BoxGeometry(10, 5, 10), em(0x0b1220, 1)));
    var top = new T.Mesh(new T.PlaneGeometry(3, 1.5), new T.MeshBasicMaterial({ color: new T.Color(0xffe2c0).multiplyScalar(3) }));
    top.position.set(-1, 2.4, 1); top.rotation.x = Math.PI / 2; env.add(top);
    var tl = new T.Mesh(new T.PlaneGeometry(4, 0.3), new T.MeshBasicMaterial({ color: new T.Color(0x2dd4bf).multiplyScalar(2) }));
    tl.position.set(0, 2, -4.9); env.add(tl);
    var vl = new T.Mesh(new T.PlaneGeometry(1.2, 2), new T.MeshBasicMaterial({ color: new T.Color(0x7c3aed).multiplyScalar(1.4) }));
    vl.position.set(4.9, 1.2, 0); vl.rotation.y = -Math.PI / 2; env.add(vl);
    var pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.04).texture; pm.dispose();
  })();
  scene.add(new T.HemisphereLight(0x8fb4ff, 0x0a0c12, 0.18));
  var key = new T.SpotLight(0xffe7cc, 2.6, 7.5, 0.7, 0.85, 1.4);
  key.position.set(-1.6, 2.9, 1.6); key.target.position.set(0, 0.75, -0.1);
  key.castShadow = !mobile; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.radius = 4;
  scene.add(key, key.target);
  var tealL = new T.PointLight(0x2dd4bf, 1.4, 3.2, 1.8); tealL.position.set(-0.4, 1.9, -0.8); scene.add(tealL);
  var rgbL = new T.PointLight(0x7c3aed, 1.0, 1.2, 2); rgbL.position.set(0.99, 1.06, -0.13); scene.add(rgbL);
  var monL = new T.PointLight(0x5ecfff, 0.7, 1.6, 2); monL.position.set(-0.05, 1.15, 0.15); scene.add(monL);

  /* ---------- habitación ---------- */
  var floorM = mat(0xffffff, 0.62, 0, { map: woodTex("#2a1d14", "10,6,3", [6, 6]) });
  var floor = plane(14, 14, floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  var rug = plane(3.4, 2.3, mat(0xffffff, 1, 0, { map: noiseTex(512, "#151a24", 26, [5, 4]) }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.05, 0.003, 0.35); rug.receiveShadow = true;
  var wallTex = noiseTex(512, "#121a26", 14, [10, 4]);
  var wall = plane(14, 5, mat(0xffffff, 0.95, 0, { map: wallTex })); wall.position.set(0, 2.5, -1.25); wall.receiveShadow = true;
  var wallL = plane(6, 5, mat(0xd8dde6, 0.95, 0, { map: wallTex })); wallL.position.set(-3.2, 2.5, 1.5); wallL.rotation.y = Math.PI / 2;
  box(14, 0.08, 0.015, mat(0x0d1119, 0.6), 0, 0.04, -1.24); // zócalo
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
  var neonP = plane(1.3, 0.325, neonM); neonP.position.set(-0.35, 1.74, -1.205);
  var neonGlow = plane(2.2, 0.9, glowSprite("rgba(45,212,191,.35)")); neonGlow.position.set(-0.35, 1.74, -1.235);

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
  var deskM = mat(0xffffff, 0.48, 0, { map: woodTex("#4a3020", "20,10,4", [1, 1]) });
  rbox(2.6, 0.045, 0.92, 0.03, deskM, 0, DY - 0.0225, -0.02, null, true);
  var legM = mat(0x16181d, 0.3, 0.85);
  [-1.15, 1.15].forEach(function (x) {
    box(0.06, DY - 0.08, 0.06, legM, x, (DY - 0.08) / 2 + 0.02, -0.02);
    rbox(0.07, 0.03, 0.78, 0.012, legM, x, 0.015, -0.02, null, true);
    box(0.06, 0.03, 0.8, legM, x, DY - 0.06, -0.02);
  });
  box(2.24, 0.03, 0.04, legM, 0, DY - 0.06, -0.38);

  // pad con borde RGB
  var pad = new T.Group(); pad.position.set(0.12, DY + 0.002, 0.2); scene.add(pad);
  rbox(1.12, 0.004, 0.42, 0.02, mat(0xffffff, 1, 0, { map: noiseTex(512, "#14161c", 22, [3, 1.2]) }), 0, 0, 0, pad, true).castShadow = false;
  var padEdges = [box(1.12, 0.005, 0.006, glow(0xffffff), 0, 0.001, 0.21, pad), box(1.12, 0.005, 0.006, glow(0xffffff), 0, 0.001, -0.21, pad),
    box(0.006, 0.005, 0.42, glow(0xffffff), 0.56, 0.001, 0, pad), box(0.006, 0.005, 0.42, glow(0xffffff), -0.56, 0.001, 0, pad)];

  // teclado mecánico RGB
  var kb = new T.Group(); kb.position.set(-0.04, DY + 0.008, 0.2); kb.rotation.x = 0.04; scene.add(kb);
  rbox(0.46, 0.022, 0.16, 0.008, mat(0x1a1d24, 0.35, 0.8), 0, 0.006, 0, kb, true);
  var COLS = 15, ROWS = 5, KN = COLS * ROWS;
  var caps = new T.InstancedMesh(rgeo(0.0285, 0.0285, 0.011, 0.006).rotateX(-Math.PI / 2), mat(0x060709, 0.85, 0, { envMapIntensity: 0.2 }), KN);
  caps.castShadow = true;
  var keys = new T.InstancedMesh(new T.BoxGeometry(0.0272, 0.009, 0.0272), new T.MeshBasicMaterial({ toneMapped: false }), KN);
  var dummy = new T.Object3D(), kc = new T.Color();
  for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
    var i = r * COLS + c;
    dummy.position.set(-0.196 + c * 0.028, 0.022, -0.056 + r * 0.028);
    if (r === 4 && c >= 4 && c <= 9) { dummy.scale.set(c === 4 ? 6.6 : 0.001, 1, 1); dummy.position.x = -0.196 + 6.5 * 0.028; }
    else dummy.scale.set(1, 1, 1);
    dummy.updateMatrix(); caps.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 0.0165; dummy.updateMatrix(); keys.setMatrixAt(i, dummy.matrix); keys.setColorAt(i, kc.setHSL(c / COLS, 0.9, 0.5));
  }
  kb.add(keys); kb.add(caps);

  // mouse
  var mouse3 = new T.Group(); mouse3.position.set(0.46, DY + 0.018, 0.21); scene.add(mouse3);
  var mbody = new T.Mesh(new T.CapsuleGeometry(0.03, 0.05, 6, 16), mat(0x11131a, 0.35, 0.4));
  mbody.rotation.x = Math.PI / 2; mbody.scale.set(1, 1, 0.55); mbody.castShadow = true; mouse3.add(mbody);
  var mled = box(0.004, 0.003, 0.05, glow(0x2dd4bf), 0, 0.017, -0.005, mouse3);

  // monitor principal
  var mon = new T.Group(); mon.position.set(-0.05, DY, -0.24); scene.add(mon);
  var monM = mat(0x1b1e25, 0.28, 0.85);
  rbox(0.3, 0.012, 0.2, 0.05, monM, 0, 0.006, 0, mon, true);
  rbox(0.05, 0.34, 0.025, 0.01, monM, 0, 0.18, -0.04, mon);
  var SW = 1.0, SH = 0.5625, SY = 0.43;
  rbox(SW + 0.024, SH + 0.024, 0.03, 0.012, mat(0x0b0c10, 0.35, 0.4), 0, SY, 0, mon);
  var scr = canvasTex(1280, 720, drawScreen);
  var screen = plane(SW, SH, new T.MeshBasicMaterial({ map: scr.t, toneMapped: false }), mon);
  screen.position.set(0, SY, 0.0185);
  var gloss = plane(SW, SH, new T.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, clearcoat: 1 }), mon);
  gloss.position.set(0, SY, 0.019);
  var bias = plane(2.6, 1.5, glowSprite("rgba(45,212,191,.32)"), mon); bias.position.set(0, SY + 0.05, -0.995);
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
  rbox(0.37, 0.64, 0.03, 0.012, mat(0x0b0c10, 0.35, 0.4), 0, 0.46, 0, mon2);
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

  // torre gamer: gabinete de vidrio templado (frente y costado) con componentes detallados
  var TOWER_HOME = { p: new T.Vector3(1.04, DY, -0.13), ry: -0.22 };
  var TOWER_SHOW = { p: new T.Vector3(0.98, DY, 0.06), ry: 1.38 };   // en la orilla, con el vidrio lateral hacia la cámara
  var tower = new T.Group(); tower.position.copy(TOWER_HOME.p); tower.rotation.y = TOWER_HOME.ry; scene.add(tower);
  var TW = 0.24, TH = 0.5, TD = 0.46;
  var caseM = mat(0x121419, 0.28, 0.85), darkM = mat(0x08090c, 0.65, 0.2), inM = mat(0x0b0c10, 0.8, 0.2);
  var fans = [], fanRings = [], fanBlades = [];
  function stripeTex(a, b, n, vertical) {
    var c = document.createElement("canvas"); c.width = c.height = 128; var g = c.getContext("2d");
    for (var i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; if (vertical) g.fillRect(i * 128 / n, 0, 128 / n, 128); else g.fillRect(0, i * 128 / n, 128, 128 / n); }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  function labelTex(text, w, h, font, color, bg) {
    return canvasTex(w, h, function (g) { g.clearRect(0, 0, w, h); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(text, w / 2, h / 2); }).t;
  }
  var finM = mat(0xffffff, 0.35, 0.9, { map: stripeTex("#8b929c", "#2a2e35", 24, true) });
  function meshHoles() {
    var c = document.createElement("canvas"); c.width = c.height = 128; var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#000";
    for (var y = 4; y < 128; y += 8) for (var x = (y % 16 ? 4 : 8); x < 128; x += 8) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 1.3); return t;
  }
  // estructura del gabinete
  box(0.008, TH, TD, inM, TW / 2 - 0.004, TH / 2, 0, tower);                   // panel derecho (interior negro)
  rbox(TW, 0.016, TD, 0.012, caseM, 0, TH - 0.008, 0, tower, true);             // techo
  var topMesh = plane(TW - 0.04, TD - 0.06, mat(0x202329, 0.5, 0.7, { alphaMap: (function () {
    var c = document.createElement("canvas"); c.width = c.height = 128; var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#000";
    for (var y = 3; y < 128; y += 6) for (var x = 3; x < 128; x += 6) g.fillRect(x, y, 3, 3);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 5); return t; })(), transparent: true }), tower);
  topMesh.rotation.x = -Math.PI / 2; topMesh.position.set(0, TH + 0.0005, 0);
  rbox(TW, 0.016, TD, 0.012, caseM, 0, 0.008, 0, tower, true);                  // base
  box(TW, TH, 0.008, inM, 0, TH / 2, -TD / 2 + 0.004, tower);                   // panel trasero
  [[-TW / 2 + 0.006, TD / 2 - 0.006], [-TW / 2 + 0.006, -TD / 2 + 0.006], [TW / 2 - 0.006, TD / 2 - 0.006]].forEach(function (q) {
    rbox(0.012, TH, 0.012, 0.004, caseM, q[0], TH / 2, q[1], tower);           // columnas de aluminio
  });
  [[-0.06], [0.06]].forEach(function (q) { rbox(0.04, 0.012, TD - 0.05, 0.005, darkM, q[0], -0.005, 0, tower, true); });
  var pwr = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.004, 20), glow(0x2dd4bf)); pwr.position.set(0.07, TH + 0.002, TD / 2 - 0.03); tower.add(pwr);
  var glassM = new T.MeshPhysicalMaterial({ color: 0x9fb4c8, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.13, clearcoat: 1, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
  var gSide = plane(TD - 0.016, TH - 0.03, glassM, tower); gSide.rotation.y = -Math.PI / 2; gSide.position.set(-TW / 2, TH / 2, 0);
  var gFront = plane(TW - 0.016, TH - 0.03, glassM, tower); gFront.position.set(0, TH / 2, TD / 2);

  // placa madre: PCB negro con serigrafía, ranuras y conectores
  var pcb = canvasTex(512, 512, function (g, w, h) {
    g.fillStyle = "#0d0f12"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(150,160,175,.18)"; g.lineWidth = 1.2;
    for (var i = 0; i < 140; i++) { var x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); x += (Math.random() - 0.5) * 120; g.lineTo(x, y); y += (Math.random() - 0.5) * 120; g.lineTo(x, y); g.stroke(); }
    g.strokeStyle = "rgba(200,210,220,.35)"; g.lineWidth = 2; g.strokeRect(150, 70, 120, 120);         // zócalo CPU
    g.fillStyle = "rgba(170,180,190,.22)"; for (var k = 0; k < 40; k++) g.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 3); // componentes SMD
  });
  var mbX = TW / 2 - 0.012;
  box(0.004, 0.36, 0.32, mat(0xffffff, 0.55, 0.3, { map: pcb.t }), mbX, 0.31, -0.06, tower);
  var MBX = mbX - 0.002;                                                        // cara de la placa que mira al vidrio
  var sinkM = mat(0x3a3f48, 0.28, 0.9);
  rbox(0.02, 0.04, 0.11, 0.006, finM, MBX - 0.01, 0.44, -0.04, tower);         // disipadores VRM con aletas
  rbox(0.02, 0.12, 0.035, 0.006, finM, MBX - 0.01, 0.36, -0.12, tower);
  rbox(0.03, 0.07, 0.04, 0.005, sinkM, MBX - 0.015, 0.43, -0.19, tower);        // cubierta del panel de I/O
  box(0.002, 0.004, 0.3, glow(0xffffff), MBX - 0.031, 0.402, -0.19, tower).castShadow = false; // franja RGB de la cubierta de I/O
  fanRings.push(tower.children[tower.children.length - 1]);
  rbox(0.008, 0.026, 0.09, 0.004, sinkM, MBX - 0.004, 0.268, -0.04, tower);     // SSD M.2 con disipador
  rbox(0.016, 0.07, 0.075, 0.006, sinkM, MBX - 0.008, 0.15, 0.04, tower);       // chipset
  for (var ds = 0; ds < 4; ds++) box(0.006, 0.14, 0.006, mat(0x1a1c21, 0.5, 0.3), MBX - 0.003, 0.355, 0.05 + ds * 0.011, tower); // ranuras DIMM
  rbox(0.004, 0.05, 0.05, 0.003, mat(0x8a909a, 0.25, 0.95), MBX - 0.002, 0.36, -0.035, tower);                                  // zócalo AM5
  for (var ps = 0; ps < 2; ps++) box(0.008, 0.007, 0.13, mat(0x1d2026, 0.4, 0.5), MBX - 0.004, 0.24 - ps * 0.08, -0.03, tower); // ranuras PCIe
  for (var cp2 = 0; cp2 < 8; cp2++) {                                           // capacitores
    var cap = new T.Mesh(new T.CylinderGeometry(0.0035, 0.0035, 0.008, 10), mat(0x2a2d33, 0.3, 0.9)); cap.rotation.z = Math.PI / 2;
    cap.position.set(MBX - 0.004, 0.395 - (cp2 % 2) * 0.01, -0.09 + Math.floor(cp2 / 2) * 0.012); tower.add(cap);
  }
  box(0.012, 0.05, 0.016, mat(0x16181c, 0.5), MBX - 0.006, 0.3, 0.1, tower);     // conector de 24 pines
  box(0.01, 0.012, 0.022, mat(0x16181c, 0.5), MBX - 0.005, 0.475, -0.17, tower);  // conector EPS de 8 pines de la CPU

  // ventiladores con aspas translúcidas que toman el color del RGB
  function fan(parent, x, y, z, rx, ry, size) {
    var f = new T.Group(); f.position.set(x, y, z); f.rotation.set(rx || 0, ry || 0, 0); parent.add(f);
    var sz = size || 0.12;
    var fr = rbox(sz, sz, 0.025, 0.012, darkM, 0, 0, 0, f); fr.castShadow = false;
    var ring = new T.Mesh(new T.TorusGeometry(sz * 0.44, 0.0045, 10, 48), glow(0xffffff)); ring.position.z = 0.0135; f.add(ring); fanRings.push(ring);
    var inner = new T.Mesh(new T.RingGeometry(sz * 0.38, sz * 0.46, 48), glowSprite("rgba(255,255,255,.35)")); inner.position.z = 0.0136; f.add(inner);
    var bm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, transparent: true, opacity: 0.6, emissive: 0xffffff, emissiveIntensity: 0.55 });
    fanBlades.push({ m: bm, ring: ring, inner: inner });
    var blades = new T.Group(); blades.position.z = 0.012; f.add(blades);
    var hub = new T.Mesh(new T.CylinderGeometry(sz * 0.15, sz * 0.15, 0.013, 24), mat(0x1a1d22, 0.45, 0.4)); hub.rotation.x = Math.PI / 2; blades.add(hub);
    var bladeS = new T.Shape(); bladeS.moveTo(0, 0); bladeS.quadraticCurveTo(sz * 0.12, sz * 0.18, sz * 0.05, sz * 0.4); bladeS.quadraticCurveTo(-sz * 0.06, sz * 0.25, 0, 0);
    var bladeG = new T.ShapeGeometry(bladeS);
    for (var b = 0; b < 9; b++) {
      var piv = new T.Group(); piv.rotation.z = b / 9 * Math.PI * 2; blades.add(piv);
      var bl = new T.Mesh(bladeG, bm); bl.position.y = sz * 0.1; bl.rotation.y = 0.35; piv.add(bl);
    }
    fans.push(blades); return f;
  }
  [0.385, 0.255, 0.125].forEach(function (y) { fan(tower, 0, y + 0.015, TD / 2 - 0.03, 0, 0, 0.12); });
  fan(tower, 0.005, 0.37, -TD / 2 + 0.024, 0, Math.PI, 0.11);
  // radiador de 240 mm con aletas y dos ventiladores
  rbox(0.12, 0.026, 0.27, 0.004, finM, -0.005, TH - 0.03, 0.035, tower);
  fan(tower, -0.005, TH - 0.056, 0.1, Math.PI / 2, 0, 0.11); fan(tower, -0.005, TH - 0.056, -0.025, Math.PI / 2, 0, 0.11);
  // bomba de la refrigeración líquida con pantalla
  var pumpX = MBX - 0.016;
  var pump = new T.Mesh(new T.CylinderGeometry(0.033, 0.033, 0.028, 40), mat(0x1c1f26, 0.22, 0.9)); pump.rotation.z = Math.PI / 2; pump.position.set(pumpX, 0.36, -0.035); tower.add(pump);
  var pRing = new T.Mesh(new T.TorusGeometry(0.03, 0.0035, 10, 48), glow(0xffffff)); pRing.rotation.y = Math.PI / 2; pRing.position.set(pumpX - 0.0145, 0.36, -0.035); tower.add(pRing); fanRings.push(pRing);
  var pcLoad = 0.3;
  var lcd = canvasTex(256, 256, function (g, w, h) {
    var tt = performance.now() / 1000, L = Math.max(0, Math.min(1, pcLoad));
    var gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, "#0b2a33"); gr.addColorStop(0.7, "#081018"); gr.addColorStop(1, "#05070a");
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
    g.lineCap = "round"; g.lineWidth = 14; g.strokeStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.arc(128, 128, 96, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    var hot = L > 0.75, ag = g.createLinearGradient(30, 0, 226, 0);
    ag.addColorStop(0, hot ? "#fbbf24" : "#2dd4bf"); ag.addColorStop(1, hot ? "#f2786b" : "#a78bfa");
    g.strokeStyle = ag; g.beginPath(); g.arc(128, 128, 96, Math.PI * 0.75, Math.PI * (0.78 + L * 1.47)); g.stroke();
    g.fillStyle = hot ? "#f2786b" : "#2dd4bf";
    for (var k = 0; k < 9; k++) { var hgt = 10 + (0.35 + 0.65 * L) * (18 + Math.abs(Math.sin(k * 1.7 + tt * (2 + L * 6))) * 40); g.fillRect(70 + k * 13, 162 - hgt, 8, hgt); }
  });
  var lcdP = new T.Mesh(new T.CircleGeometry(0.025, 40), new T.MeshBasicMaterial({ map: lcd.t, toneMapped: false })); lcdP.rotation.y = -Math.PI / 2; lcdP.position.set(pumpX - 0.0146, 0.36, -0.035); tower.add(lcdP);
  [[-0.012], [0.012]].forEach(function (o) {
    var cv = new T.CatmullRomCurve3([new T.Vector3(pumpX - 0.005, 0.385, -0.035 + o[0]), new T.Vector3(pumpX - 0.04, 0.43, 0.0 + o[0]), new T.Vector3(-0.03, TH - 0.04, 0.06 + o[0])]);
    var hose = new T.Mesh(new T.TubeGeometry(cv, 32, 0.0065, 10), mat(0x0c0d10, 0.85)); hose.castShadow = true; tower.add(hose);
  });
  // memorias DDR5 RGB: disipador de aluminio con corte en ángulo y difusor alto iluminado
  var ramDark = mat(0x17191e, 0.32, 0.85), ramEdge = mat(0x2f333b, 0.22, 0.95);
  for (var rm = 0; rm < 4; rm++) {
    var rz = 0.05 + rm * 0.011, rx = MBX - 0.018;
    rbox(0.033, 0.1, 0.0055, 0.002, ramDark, rx, 0.335, rz, tower);
    var cut = box(0.026, 0.004, 0.0058, ramEdge, rx - 0.003, 0.35, rz, tower); cut.rotation.z = 0.35; cut.castShadow = false;
    var diff = new T.Mesh(new T.BoxGeometry(0.031, 0.022, 0.0052), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.92 }));
    diff.position.set(rx, 0.396, rz); tower.add(diff); fanRings.push(diff);
    box(0.033, 0.003, 0.0056, ramDark, rx, 0.4085, rz, tower).castShadow = false;
  }
  // placa de video de triple ventilador en montaje vertical (diseño propio, sin marcas):
  // carcasa negra con detalles plateados, ventiladores con aro, aletas y heatpipes a la vista
  var gx = -0.07, gy = 0.218, gz = -0.035, GL = 0.305, GH = 0.125, GT = 0.05;
  var gpu = new T.Group(); gpu.position.set(gx, gy, gz); tower.add(gpu);
  rbox(GT, GH, GL, 0.01, mat(0x15171b, 0.4, 0.7), 0, 0, 0, gpu);                               // cuerpo
  var fins = box(0.002, GH - 0.012, GL - 0.02, finM, -GT / 2 + 0.008, 0, 0, gpu); fins.castShadow = false;
  var FR = 0.0455, FZ = [-0.096, 0, 0.096];
  function faceShape(w, h, rr, holes) {
    var sp = new T.Shape(), x = -w / 2, y = -h / 2;
    sp.moveTo(x + rr, y); sp.lineTo(x + w - rr, y); sp.quadraticCurveTo(x + w, y, x + w, y + rr); sp.lineTo(x + w, y + h - rr);
    sp.quadraticCurveTo(x + w, y + h, x + w - rr, y + h); sp.lineTo(x + rr, y + h); sp.quadraticCurveTo(x, y + h, x, y + h - rr);
    sp.lineTo(x, y + rr); sp.quadraticCurveTo(x, y, x + rr, y);
    (holes || []).forEach(function (z) { var hp = new T.Path(); hp.absarc(z, 0, FR, 0, Math.PI * 2, true); sp.holes.push(hp); });
    return sp;
  }
  function facePlate(shape, m, x, depth) {
    var g = new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 2, curveSegments: 56 });
    var o = new T.Mesh(g, m); o.rotation.y = -Math.PI / 2; o.position.set(x, 0, 0); o.castShadow = true; gpu.add(o); return o;
  }
  // cara principal negra con los tres huecos
  facePlate(faceShape(GL, GH, 0.012, FZ), mat(0x17191e, 0.42, 0.6), -GT / 2 - 0.0005, 0.004);
  // detalle plateado: banda inferior con cortes en ángulo, por fuera de los huecos
  var silverM = mat(0xc9cdd3, 0.28, 0.95);
  var band = new T.Shape(); band.moveTo(-GL / 2 + 0.01, -GH / 2 + 0.004);
  band.lineTo(GL / 2 - 0.01, -GH / 2 + 0.004); band.lineTo(GL / 2 - 0.01, -GH / 2 + 0.016); band.lineTo(GL / 2 - 0.03, -GH / 2 + 0.016);
  band.lineTo(GL / 2 - 0.045, -GH / 2 + 0.01); band.lineTo(-GL / 2 + 0.045, -GH / 2 + 0.01); band.lineTo(-GL / 2 + 0.03, -GH / 2 + 0.016);
  band.lineTo(-GL / 2 + 0.01, -GH / 2 + 0.016); band.closePath();
  facePlate(band, silverM, -GT / 2 - 0.0048, 0.0012);
  // cuñas plateadas en los extremos
  [-1, 1].forEach(function (sd) {
    var w = new T.Shape(), ex = sd * (GL / 2 - 0.004), ix = sd * (GL / 2 - 0.013);
    w.moveTo(ex, GH / 2 - 0.02); w.lineTo(ex, -GH / 2 + 0.02); w.lineTo(ix, -GH / 2 + 0.035); w.lineTo(ix, GH / 2 - 0.035); w.closePath();
    facePlate(w, silverM, -GT / 2 - 0.0048, 0.0012);
  });
  // barra superior negra con franja RGB
  box(0.006, 0.012, GL - 0.03, mat(0x0d0e11, 0.35, 0.7), -GT / 2 - 0.002, GH / 2 - 0.004, 0, gpu);
  var gpuLed = box(0.002, 0.0035, GL - 0.12, glow(0xffffff), -GT / 2 - 0.0055, GH / 2 - 0.004, 0.01, gpu); gpuLed.castShadow = false;
  // ventiladores: 9 aspas anchas unidas por un aro, centro oscuro liso
  var bladeM = mat(0x1d2026, 0.5, 0.2, { side: T.DoubleSide });
  var gbS = new T.Shape(); gbS.moveTo(-0.004, 0); gbS.quadraticCurveTo(0.012, 0.006, 0.016, 0.03); gbS.lineTo(0.004, 0.031); gbS.quadraticCurveTo(0.002, 0.014, -0.008, 0.004); gbS.closePath();
  var gbG = new T.ShapeGeometry(gbS, 8);
  var gpuFans = [];
  FZ.forEach(function (z) {
    var fg = new T.Group(); fg.position.set(-GT / 2 + 0.0035, 0, z); fg.rotation.y = -Math.PI / 2; gpu.add(fg);
    var rot = new T.Group(); fg.add(rot);
    var hub = new T.Mesh(new T.CylinderGeometry(0.0145, 0.0145, 0.008, 36), mat(0x0b0c0e, 0.35, 0.4)); hub.rotation.x = Math.PI / 2; hub.position.z = 0.002; rot.add(hub);
    var cap = new T.Mesh(new T.CircleGeometry(0.0125, 36), mat(0x16181c, 0.18, 0.6)); cap.position.z = 0.0062; rot.add(cap);
    var rim = new T.Mesh(new T.TorusGeometry(0.0425, 0.0016, 8, 64), bladeM); rim.position.z = 0.001; rot.add(rim);
    for (var b = 0; b < 9; b++) {
      var piv = new T.Group(); piv.rotation.z = b / 9 * Math.PI * 2; rot.add(piv);
      var bl = new T.Mesh(gbG, bladeM); bl.position.y = 0.012; bl.rotation.y = 0.28; piv.add(bl);
    }
    gpuFans.push(rot);
  });
  // heatpipes niquelados asomando por arriba y aletas visibles
  var pipeM = mat(0xd5d9de, 0.22, 1);
  for (var hpp = 0; hpp < 4; hpp++) {
    var pc = new T.CatmullRomCurve3([new T.Vector3(0.004 - hpp * 0.008, GH / 2 - 0.006, -GL / 2 + 0.06 + hpp * 0.012), new T.Vector3(0.004 - hpp * 0.008, GH / 2 + 0.006, -GL / 2 + 0.08 + hpp * 0.012),
      new T.Vector3(0.004 - hpp * 0.008, GH / 2 + 0.006, GL / 2 - 0.08 - hpp * 0.012), new T.Vector3(0.004 - hpp * 0.008, GH / 2 - 0.006, GL / 2 - 0.06 - hpp * 0.012)]);
    gpu.add(new T.Mesh(new T.TubeGeometry(pc, 24, 0.0028, 8), pipeM));
  }
  var topFins = box(GT - 0.012, 0.003, GL - 0.03, finM, 0, GH / 2 + 0.0005, 0, gpu); topFins.castShadow = false;
  box(0.003, GH, GL, mat(0x2c3038, 0.25, 0.95), GT / 2 + 0.0015, 0, 0, gpu);                     // backplate
  box(0.003, 0.02, 0.014, mat(0x0b0c0f, 0.6), 0.004, GH / 2 + 0.01, 0.07, gpu);                 // conector de 16 pines
  // soporte PCIe perforado y soporte vertical
  var brk = box(0.05, GH + 0.03, 0.004, mat(0xb8bdc4, 0.3, 0.95, { alphaMap: meshHoles(), transparent: true, side: T.DoubleSide }), 0.004, 0, -GL / 2 - 0.006, gpu); brk.castShadow = false;
  var riser = box(MBX - gx - GT / 2 - 0.01, 0.003, 0.09, mat(0x0d0e11, 0.7), (MBX - gx + GT / 2) / 2, -0.02, -0.05, gpu); riser.castShadow = false;
  // cubierta de la fuente, con ventana a la fuente y rejilla
  rbox(TW - 0.02, 0.09, TD - 0.02, 0.006, mat(0x0d0e12, 0.5, 0.6), 0, 0.058, 0, tower, true);
  var vent = plane(0.12, 0.05, mat(0x15171c, 0.4, 0.8, { alphaMap: meshHoles(), transparent: true }), tower);
  vent.rotation.y = -Math.PI / 2; vent.position.set(-TW / 2 + 0.0095, 0.058, 0.12);
  var psuWin = box(0.002, 0.05, 0.14, mat(0x1c1f25, 0.3, 0.9), -TW / 2 + 0.0098, 0.058, -0.07, tower); psuWin.castShadow = false;   // lateral de la fuente
  var psuLed = box(0.002, 0.003, TD - 0.06, glow(0xffffff), -TW / 2 + 0.0095, 0.1, 0, tower); psuLed.castShadow = false; fanRings.push(psuLed);
  // pasacables de goma en la bandeja
  var gromM = mat(0x050506, 0.9);
  rbox(0.004, 0.08, 0.022, 0.008, gromM, MBX + 0.003, 0.3, 0.135, tower);          // al lado del 24 pines
  rbox(0.022, 0.004, 0.05, 0.008, gromM, 0.02, 0.1045, 0.085, tower, true);          // en la cubierta (GPU)
  // cableado prolijo: cables mallados paralelos, con peines
  var slvW = mat(0xe8eaee, 0.6), slvB = mat(0x16181d, 0.6), slvT = mat(0x2dd4bf, 0.55);
  function wire(pts, m, rad) {
    var cv = new T.CatmullRomCurve3(pts.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }), false, "catmullrom", 0.15);
    var w = new T.Mesh(new T.TubeGeometry(cv, 30, rad || 0.0026, 6), m); tower.add(w); return w;
  }
  for (var c24 = 0; c24 < 8; c24++) {                                              // 24 pines: sale del pasacables y entra recto
    var yy = 0.279 + c24 * 0.006, mm = c24 % 2 ? slvB : slvW;
    wire([[MBX + 0.001, yy, 0.135], [MBX - 0.012, yy, 0.135], [MBX - 0.016, yy, 0.124], [MBX - 0.016, yy, 0.112], [MBX - 0.012, yy, 0.108]], mm);
  }
  box(0.006, 0.052, 0.004, mat(0x0b0c0f, 0.5), MBX - 0.016, 0.3, 0.124, tower);   // peine
  for (var cg = 0; cg < 4; cg++) {                                                 // alimentación de la GPU: vertical y paralela
    var wz = 0.027 + cg * 0.005;
    wire([[0.02, 0.105, wz + 0.04], [0.02, 0.2, wz + 0.04], [0.02, 0.305, wz], [-0.02, 0.305, wz], [gx + 0.004, 0.3, wz], [gx + 0.002, gy + GH / 2 + 0.016, wz]], cg % 3 ? slvB : slvT);
  }
  for (var ce = 0; ce < 4; ce++) {                                                 // EPS de la CPU, por arriba
    var ez = -0.18 + ce * 0.006;
    wire([[MBX + 0.002, 0.49, ez], [MBX - 0.006, 0.49, ez], [MBX - 0.006, 0.482, ez]], ce % 2 ? slvB : slvW, 0.0022);
  }
  var pwrCable = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0.04, 0.045, -TD / 2 - 0.002), new T.Vector3(0.04, 0.03, -TD / 2 - 0.03),
    new T.Vector3(0.03, 0.006, -TD / 2 - 0.07), new T.Vector3(-0.02, 0.006, -TD / 2 - 0.12)]), 30, 0.0045, 8), mat(0x0c0d10, 0.6)); pwrCable.castShadow = true; tower.add(pwrCable);
  box(0.03, 0.02, 0.006, mat(0x0c0d10, 0.6), 0.04, 0.045, -TD / 2 - 0.002, tower);   // ficha de la fuente
  var topLed = box(0.003, 0.003, TD - 0.06, glow(0xffffff), -TW / 2 + 0.014, TH - 0.018, 0, tower); topLed.castShadow = false; fanRings.push(topLed);

  // animación: llevar la torre a la orilla y girarla para ver adentro
  var towerAnim = null, towerOut = false;
  function moveTower(out) {
    if (out === towerOut && !towerAnim) return;
    towerOut = out;
    var to = out ? TOWER_SHOW : TOWER_HOME;
    if (reduce) { tower.position.copy(to.p); tower.rotation.y = to.ry; towerAnim = null; return; }
    towerAnim = { p0: tower.position.clone(), r0: tower.rotation.y, p1: to.p, r1: to.ry, s: performance.now(), d: 1000 };
  }
  function updTower(now) {
    if (!towerAnim) return;
    var k = Math.min(1, (now - towerAnim.s) / towerAnim.d), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    tower.position.lerpVectors(towerAnim.p0, towerAnim.p1, e);
    tower.position.y = DY + Math.sin(Math.PI * e) * 0.035;               // se levanta apenas al moverse
    tower.rotation.y = towerAnim.r0 + (towerAnim.r1 - towerAnim.r0) * e;
    rgbL.position.set(tower.position.x - 0.05, DY + 0.32, tower.position.z);
    if (k >= 1) towerAnim = null;
  }

  // celular
  var phone = new T.Group(); phone.position.set(1.12, DY + 0.005, 0.33); phone.rotation.y = -0.5; scene.add(phone);
  rbox(0.075, 0.009, 0.155, 0.012, mat(0x0b0c10, 0.25, 0.7), 0, 0, 0, phone, true);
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
  rbox(0.11, 0.006, 0.11, 0.05, mat(0x3b2a1e, 0.8), 0, 0.003, 0, mug, true);
  var mugB = new T.Mesh(new T.CylinderGeometry(0.04, 0.036, 0.1, 32, 1, true), mat(0xe8ecef, 0.18, 0, { side: T.DoubleSide })); mugB.position.y = 0.05; mugB.castShadow = true; mug.add(mugB);
  var hdl = new T.Mesh(new T.TorusGeometry(0.026, 0.007, 8, 16, Math.PI), mat(0x0f766e, 0.4)); hdl.position.set(0.042, 0.05, 0); hdl.rotation.z = -Math.PI / 2; mug.add(hdl);
  var cof = new T.Mesh(new T.CircleGeometry(0.036, 20), mat(0x2b160b, 0.3)); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.092; mug.add(cof);

  // planta
  var plant = new T.Group(); plant.position.set(-1.72, 0, -0.75); plant.scale.setScalar(3.6); scene.add(plant);
  var pot = new T.Mesh(new T.CylinderGeometry(0.06, 0.045, 0.11, 32), mat(0xd6d0c4, 0.85)); pot.position.y = 0.055; pot.castShadow = true; plant.add(pot);
  var soil = new T.Mesh(new T.CircleGeometry(0.055, 24), mat(0x24170f, 1)); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.105; plant.add(soil);
  var leafG = new T.SphereGeometry(0.05, 12, 8); leafG.scale(0.32, 1, 0.08); leafG.translate(0, 0.05, 0);
  var leafM = mat(0x2f6b3a, 0.55, 0, { side: T.DoubleSide });
  for (var lf = 0; lf < 14; lf++) {
    var L = new T.Mesh(leafG, leafM); L.castShadow = true;
    L.position.y = 0.1; L.rotation.y = lf * 2.4; L.rotation.z = 0.35 + (lf % 4) * 0.18; L.scale.setScalar(0.8 + (lf % 5) * 0.12);
    plant.add(L);
  }
  // cables detrás del monitor y de la torre
  var cableM = mat(0x0c0d10, 0.6);
  [[[-0.05, DY + 0.2, -0.3], [-0.1, DY + 0.05, -0.36], [-0.3, DY + 0.005, -0.38], [-0.4, DY - 0.05, -0.44]],
  ].forEach(function (pts) {
    var cv = new T.CatmullRomCurve3(pts.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }));
    var cb = new T.Mesh(new T.TubeGeometry(cv, 40, 0.005, 8), cableM); cb.castShadow = true; scene.add(cb);
  });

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
  rbox(0.32, 0.014, 0.21, 0.012, mat(0x2a2d35, 0.3, 0.85), 0, 0.007, 0, laptop, true);
  box(0.28, 0.002, 0.1, mat(0x0b0c10, 0.8), 0, 0.015, 0.025, laptop).castShadow = false;
  var lid = new T.Group(); lid.position.set(0, 0.014, -0.103); lid.rotation.x = -0.28; laptop.add(lid);
  rbox(0.32, 0.2, 0.008, 0.01, mat(0x2a2d35, 0.3, 0.85), 0, 0.1, 0, lid);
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
    { id: "tower", label: "Torre", hint: "Ver por dentro", obj: [tower], cam: [1.13, DY + 0.43, 0.98], tgt: [1.1, DY + 0.25, 0.04], card: cardTower, before: function () { moveTower(true); } },
    { id: "phone", label: "Celular", hint: "Contacto", obj: [phone], cam: [1.05, DY + 0.55, 0.72], tgt: [1.12, DY, 0.33], card: cardPhone },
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
    stopAttack(); moveTower(false); hideCard(); OS.hide(); document.body.classList.remove("in-screen", "focused");
    orbit.az = HOME.az; orbit.pol = HOME.pol; orbit.r = HOME.r; orbit.tgt.copy(HOME.tgt);
    flyTo(orbitPos(orbit, new T.Vector3()), HOME.tgt, function () { mode = "orbit"; });
    SPOTS.forEach(function (s) { s.btn.classList.remove("on"); });
  }
  OS.on("exit", goHome);
  $("dkReset").addEventListener("click", goHome);

  function activate(s) {
    stopAttack();
    if (s.before) s.before(); else moveTower(false);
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
  var clock = new T.Clock(), lastScr = 0, lastLog = 0, lastLcd = 0, hueC = new T.Color(), tmp = new T.Vector3();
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
      pcLoad += ((atk.on ? 1 : towerOut ? 0.6 : 0.3) - pcLoad) * 0.02;
      var spin = 0.06 + pcLoad * 0.3;
      fans.forEach(function (f, i) { f.rotation.z -= spin + i * 0.004; });
      gpuFans.forEach(function (f, i) { f.rotation.z -= spin * 1.1 + i * 0.006; });
      if (now - lastLcd > 120) { lcd.redraw(); lastLcd = now; }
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
    updTower(now);
    for (var fb = 0; fb < fanBlades.length; fb++) {
      fanBlades[fb].m.emissive.copy(fanBlades[fb].ring.material.color);
      fanBlades[fb].inner.material.color.copy(fanBlades[fb].ring.material.color);
    }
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
