/* Escena animada de la cadena de ataque: se sincroniza con las fases de script.js
   (evento "chain:phase"). Es ilustrativa y no usa red. */
(function () {
  "use strict";
  var sim = document.getElementById("chainSim");
  if (!sim) return;
  var $ = function (id) { return document.getElementById(id); };
  var slA = $("slA"), slB = $("slB"), lblA = $("lblA"), rows = $("simRows"), head = $("simHead"), techEl = $("simTech");
  var nAtk = $("snAtk"), nWin = $("snWin"), nSiem = $("snSiem"), tAtk = $("tagAtk"), tWin = $("tagWin"), tSiem = $("tagSiem");
  var timers = [], seen = 0, last = -1;

  /* tono: bad = rojo, warn = ámbar, net = turquesa */
  var PH = [
    { head: "Kali prueba contraseñas contra la cuenta del endpoint", atk: "enviando intentos", win: "intentos fallidos", lbl: "inicio de sesión",
      burst: { n: 7, tone: "red" }, hot: true,
      rows: [["4625", "Fallo de inicio de sesión", "bad"], ["4625", "Fallo de inicio de sesión", "bad"], ["4625", "Fallo de inicio de sesión", "bad"]] },
    { head: "Un intento funciona: credenciales válidas", atk: "credenciales obtenidas", win: "sesión iniciada", lbl: "inicio de sesión",
      burst: { n: 1, tone: "amber" }, hot: true,
      rows: [["4624", "Inicio de sesión exitoso", "warn"]] },
    { head: "La sesión recibe privilegios especiales", atk: "", win: "privilegios elevados", lbl: "",
      burst: { n: 0 }, hot: true,
      rows: [["4672", "Privilegios especiales asignados a la sesión", "warn"]] },
    { head: "Se deja una puerta abierta: cuenta nueva con permisos de administrador", atk: "", win: "cuenta local nueva", lbl: "",
      burst: { n: 0 }, hot: true,
      rows: [["4720", "Cuenta de usuario local creada", "bad"], ["4732", "Miembro agregado al grupo de administradores", "bad"]] },
    { head: "El atacante se mueve por la red con SMB", atk: "SMB", win: "recibe SMB", lbl: "SMB · TCP/445",
      burst: { n: 6, tone: "amber" }, hot: true,
      rows: [["TCP/445", "Tráfico SMB entre atacante y víctima", "net"], ["Wireshark", "Captura de red que lo confirma", "net"]] },
    { head: "Se ejecutan comandos en el equipo remoto", atk: "comandos", win: "ejecución remota", lbl: "comandos",
      burst: { n: 3, tone: "red" }, hot: true,
      rows: [["4688", "Proceso creado", "bad"], ["7045", "Servicio instalado en el sistema", "bad"]] }
  ];

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearAll() { timers.forEach(clearTimeout); timers = []; }
  function full() { return document.body.classList.contains("m-full"); }
  function still() {
    return document.body.classList.contains("m-off") ||
      (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function tag(el, txt) { el.textContent = txt || ""; el.classList.toggle("on", !!txt); }

  function packet(line, tone) {
    if (!full() || still()) return;
    var p = document.createElement("span");
    p.className = "pk " + tone;
    p.style.setProperty("--w", Math.max(0, line.clientWidth - 8) + "px");
    line.appendChild(p);
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 1100);
  }
  function addRow(r) {
    var li = document.createElement("li");
    li.className = r[2];
    var a = document.createElement("span"); a.className = "rid"; a.textContent = r[0];
    var b = document.createElement("span"); b.textContent = r[1];
    li.appendChild(a); li.appendChild(b); rows.appendChild(li);
    while (rows.children.length > 5) rows.removeChild(rows.firstChild);
    // el evento viaja de Windows al SIEM
    packet(slB, "teal"); seen++;
    nSiem.classList.add("rx"); tag(tSiem, "recibe " + r[0]);
    later(function () { nSiem.classList.remove("rx"); }, 700);
  }

  function play(i, tech) {
    clearAll();
    if (i <= last) seen = 0;
    last = i;
    var ph = PH[i], quiet = still();
    rows.textContent = "";
    head.textContent = "Fase " + (i + 1) + " · " + ph.head;
    techEl.textContent = tech || "";
    techEl.hidden = !tech;
    lblA.textContent = ph.lbl;
    nAtk.classList.toggle("hot", !!ph.atk);
    nWin.classList.toggle("hot", ph.hot);
    tag(tAtk, ph.atk); tag(tWin, ph.win); tag(tSiem, "");
    if (quiet) { ph.rows.forEach(addRow); return; }
    for (var k = 0; k < ph.burst.n; k++) {
      (function (kk) { later(function () { packet(slA, ph.burst.tone); }, 120 + kk * 170); })(k);
    }
    var base = ph.burst.n ? 900 : 350;
    ph.rows.forEach(function (r, k) { later(function () { addRow(r); }, base + k * 800); });
  }

  document.addEventListener("chain:phase", function (e) {
    var i = e.detail && e.detail.i;
    if (typeof i === "number" && PH[i]) play(i, e.detail.tech);
  });
})();
