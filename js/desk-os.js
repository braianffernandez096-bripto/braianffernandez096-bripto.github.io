/* Sistema operativo simulado del monitor: ventanas, apps y terminal con mini CTF.
   Todo el texto se inserta con textContent: nada de lo que escribe el visitante se interpreta como HTML. */
(function () {
  "use strict";
  var D = window.DESK;
  var $ = function (id) { return document.getElementById(id); };
  var os = $("os"), desk = $("osDesk"), wins = $("osWins"), tasks = $("osTasks"), clock = $("osClock");
  var z = 10, open = {}, listeners = { exit: [], flag: [] };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(text, href, cls) {
    var a = el("a", cls, text); a.href = href;
    if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
    return a;
  }
  function toast(msg) {
    var t = $("dkToast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3800);
  }

  /* ---------- flags ---------- */
  var HASH = { f1: 3204840502, f2: 4177136950, f3: 1422909202 };
  function hash(s) {
    var b = new TextEncoder().encode(s), x = 5381;
    for (var i = 0; i < b.length; i++) x = ((x * 33) ^ b[i]) >>> 0;
    return x;
  }
  var found = {};
  try { found = JSON.parse(localStorage.getItem("desk-flags") || "{}") || {}; } catch (e) { found = {}; }
  function foundCount() { return D.FLAGS.filter(function (f) { return found[f.id]; }).length; }
  function submit(s) {
    var h = hash(String(s).trim());
    for (var k in HASH) {
      if (HASH[k] === h) {
        var isNew = !found[k];
        found[k] = true;
        try { localStorage.setItem("desk-flags", JSON.stringify(found)); } catch (e) {}
        listeners.flag.forEach(function (fn) { fn(foundCount()); });
        return isNew ? "nueva" : "repetida";
      }
    }
    return "";
  }

  /* ---------- apps ---------- */
  var APPS = {
    proyectos: { t: "Proyectos", ic: "📁", w: 640, h: 480, render: renderProjects },
    sobre: { t: "Sobre mí", ic: "👤", w: 520, h: 360, render: renderAbout },
    skills: { t: "Habilidades", ic: "🧩", w: 560, h: 440, render: renderSkills },
    terminal: { t: "Terminal", ic: "⌨", w: 640, h: 400, render: renderTerminal },
    formacion: { t: "Formación", ic: "🎓", w: 500, h: 300, render: renderEdu },
    contacto: { t: "Contacto", ic: "✉", w: 460, h: 290, render: renderContact },
    flags: { t: "Mini CTF", ic: "⚑", w: 500, h: 360, render: renderFlags },
    ataque: { t: "Cadena de ataque", ic: "⚔", scene: "attack" },
    cv: { t: "Versión clásica", ic: "📄", href: "index.html" }
  };

  Object.keys(APPS).forEach(function (id) {
    var a = APPS[id];
    var b = el("button", "os-icon");
    b.type = "button";
    b.appendChild(el("span", "os-icon-g", a.ic));
    b.appendChild(el("span", "os-icon-t", a.t));
    b.addEventListener("click", function () { if (a.scene) { if (window.DeskScene) window.DeskScene.activate(a.scene); } else if (a.href) location.href = a.href; else openApp(id); });
    desk.appendChild(b);
  });

  function openApp(id, opts) {
    var a = APPS[id];
    if (!a || a.href || a.scene) return;
    if (open[id]) { focus(open[id]); if (opts && opts.cmd && open[id].run) open[id].run(opts.cmd); return open[id]; }
    var w = el("section", "os-win");
    w.setAttribute("role", "dialog"); w.setAttribute("aria-label", a.t);
    var bar = el("header", "os-win-bar");
    bar.appendChild(el("span", "os-win-t", a.ic + "  " + a.t));
    var x = el("button", "os-win-x", "✕"); x.type = "button"; x.setAttribute("aria-label", "Cerrar " + a.t);
    x.addEventListener("click", function () { close(id); });
    bar.appendChild(x);
    var body = el("div", "os-win-body");
    w.appendChild(bar); w.appendChild(body);
    var n = Object.keys(open).length;
    var W = os.clientWidth, H = os.clientHeight - 40;
    var ww = Math.min(a.w, W - 24), hh = Math.min(a.h, H - 24);
    w.style.width = ww + "px"; w.style.height = hh + "px";
    w.style.left = Math.max(8, Math.min(W - ww - 8, (W - ww) / 2 + n * 26 - 40)) + "px";
    w.style.top = Math.max(8, Math.min(H - hh - 8, (H - hh) / 2 + n * 22 - 30)) + "px";
    wins.appendChild(w);
    var tb = el("button", "os-task", a.ic + " " + a.t); tb.type = "button";
    tb.addEventListener("click", function () { focus(open[id]); });
    tasks.appendChild(tb);
    var rec = { id: id, w: w, tb: tb, body: body };
    open[id] = rec;
    drag(w, bar);
    w.addEventListener("pointerdown", function () { focus(rec); });
    a.render(body, rec, opts || {});
    focus(rec);
    return rec;
  }
  function focus(rec) {
    rec.w.style.zIndex = ++z;
    Object.keys(open).forEach(function (k) { open[k].w.classList.toggle("on", open[k] === rec); open[k].tb.classList.toggle("on", open[k] === rec); });
    var f = rec.w.querySelector("input"); if (f) f.focus({ preventScroll: true });
  }
  function close(id) {
    var r = open[id]; if (!r) return;
    r.w.remove(); r.tb.remove(); delete open[id];
  }
  function drag(w, bar) {
    var sx, sy, ox, oy, on = false;
    bar.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button") || os.classList.contains("full-narrow")) return;
      on = true; sx = e.clientX; sy = e.clientY; ox = w.offsetLeft; oy = w.offsetTop;
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener("pointermove", function (e) {
      if (!on) return;
      var W = os.clientWidth, H = os.clientHeight - 40;
      w.style.left = Math.max(-w.offsetWidth + 80, Math.min(W - 80, ox + e.clientX - sx)) + "px";
      w.style.top = Math.max(0, Math.min(H - 34, oy + e.clientY - sy)) + "px";
    });
    bar.addEventListener("pointerup", function () { on = false; });
  }

  function renderProjects(body) {
    body.appendChild(el("p", "os-muted", "Cinco proyectos personales documentados en GitHub. Tocá uno para ver el resumen."));
    D.PROJECTS.forEach(function (p, i) {
      var d = el("details", "os-proj"); if (i === 0) d.open = true;
      var s = el("summary"); s.appendChild(el("b", "", p.t)); s.appendChild(el("span", "os-badge", p.badge));
      d.appendChild(s);
      d.appendChild(el("p", "", p.s));
      var ul = el("ul"); p.pts.forEach(function (t) { ul.appendChild(el("li", "", t)); }); d.appendChild(ul);
      d.appendChild(el("p", "os-tools", p.tools));
      var act = el("p", "os-acts");
      act.appendChild(link("Ver en GitHub ↗", p.gh, "os-a"));
      act.appendChild(link("Detalle completo", "index.html#" + p.id, "os-a os-a2"));
      d.appendChild(act);
      body.appendChild(d);
    });
  }
  function renderAbout(body) { D.ABOUT.forEach(function (t) { body.appendChild(el("p", "", t)); }); }
  function renderSkills(body) {
    body.appendChild(el("p", "os-muted", "Especificaciones del equipo: cada una aparece en al menos uno de mis laboratorios."));
    var dl = el("dl", "os-specs");
    D.SKILLS.forEach(function (s) { dl.appendChild(el("dt", "", s[0])); dl.appendChild(el("dd", "", s[1])); });
    body.appendChild(dl);
  }
  function renderEdu(body) {
    var dl = el("dl", "os-specs");
    D.EDU.forEach(function (s) { dl.appendChild(el("dt", "", s[0])); dl.appendChild(el("dd", "", s[1])); });
    body.appendChild(dl);
  }
  function renderContact(body) {
    var dl = el("dl", "os-specs");
    D.CONTACT.forEach(function (c) {
      dl.appendChild(el("dt", "", c[0]));
      var dd = el("dd"); dd.appendChild(c[2] ? link(c[1], c[2], "os-a3") : document.createTextNode(c[1]));
      dl.appendChild(dd);
    });
    body.appendChild(dl);
  }
  function renderFlags(body) {
    function draw() {
      body.textContent = "";
      body.appendChild(el("p", "", "Hay tres flags escondidas en el escritorio. Cuando encuentres una, enviala desde la terminal con: submit FLAG{...}"));
      var ul = el("ul", "os-flaglist");
      D.FLAGS.forEach(function (f, i) {
        var li = el("li", found[f.id] ? "ok" : "");
        li.appendChild(el("b", "", (found[f.id] ? "✔ " : "○ ") + (i + 1) + ". " + f.name));
        li.appendChild(el("span", "", found[f.id] ? "Encontrada" : "Pista: " + f.hint));
        ul.appendChild(li);
      });
      body.appendChild(ul);
      if (foundCount() === 3) body.appendChild(el("p", "os-win-msg", "¡Completaste el mini CTF! Gracias por explorar. Si te interesa mi perfil, escribime desde Contacto."));
    }
    draw();
    listeners.flag.push(function () { if (open.flags) draw(); });
  }

  /* ---------- terminal ---------- */
  function fileText(p) {
    return "# " + p.t + "\n\n" + p.s + "\n\n" + p.pts.map(function (t) { return "- " + t; }).join("\n") +
      "\n\nHerramientas: " + p.tools + "\nRepositorio: " + p.gh;
  }
  var AUTH = [
    "Nov 25 03:12:01 lab sshd[2211]: Failed password for root from 198.51.100.7 port 51022 ssh2",
    "Nov 25 03:14:40 lab sshd[2230]: Accepted publickey for braian from 192.168.56.10 port 50110 ssh2",
    "Nov 25 03:20:11 lab sshd[2302]: Failed password for admin from 203.0.113.45 port 40112 ssh2",
    "Nov 25 03:20:12 lab sshd[2302]: Failed password for admin from 203.0.113.45 port 40114 ssh2",
    "Nov 25 03:20:13 lab sshd[2302]: Failed password for admin from 203.0.113.45 port 40118 ssh2",
    "Nov 25 03:20:14 lab sshd[2302]: Failed password for soporte from 203.0.113.45 port 40121 ssh2",
    "Nov 25 03:20:15 lab sshd[2302]: Failed password for soporte from 203.0.113.45 port 40125 ssh2",
    "Nov 25 03:20:16 lab sshd[2302]: Failed password for backup from 203.0.113.45 port 40130 ssh2",
    "Nov 25 03:20:19 lab sshd[2302]: Accepted password for backup from 203.0.113.45 port 40133 ssh2",
    "Nov 25 03:21:02 lab sudo: backup : user NOT in sudoers ; TTY=pts/1 ; COMMAND=/bin/bash"
  ].join("\n");
  var HOME = "/home/braian";
  var FS = { "/": ["home", "var"], "/home": ["braian"], "/var": ["log"], "/var/log": ["auth.log", "alerts.log"] };
  var FILES = {};
  FS[HOME] = ["proyectos", "sobre-mi.txt", "habilidades.txt", "formacion.txt", "contacto.txt", "LEEME.txt", ".flag", ".bash_history"];
  FS[HOME + "/proyectos"] = D.PROJECTS.map(function (p) { return p.file; });
  D.PROJECTS.forEach(function (p) { FILES[HOME + "/proyectos/" + p.file] = fileText(p); });
  FILES[HOME + "/sobre-mi.txt"] = D.ABOUT.join("\n\n");
  FILES[HOME + "/habilidades.txt"] = D.SKILLS.map(function (s) { return s[0] + ": " + s[1]; }).join("\n");
  FILES[HOME + "/formacion.txt"] = D.EDU.map(function (s) { return s[0] + " (" + s[1] + ")"; }).join("\n");
  FILES[HOME + "/contacto.txt"] = D.CONTACT.map(function (c) { return c[0] + ": " + c[1]; }).join("\n");
  FILES[HOME + "/LEEME.txt"] = "Bienvenido/a a mi escritorio.\n\nEste equipo esconde tres flags con formato FLAG{...}.\nCuando encuentres una, enviala con: submit FLAG{...}\nEscribí 'flags' para ver tu progreso y 'help' para ver los comandos.\n\nEs un juego: todo lo que ves acá es una simulación en tu navegador.";
  FILES[HOME + "/.flag"] = "Los archivos ocultos también son evidencia.\nFLAG{archivos_ocultos}";
  FILES[HOME + "/.bash_history"] = "cat /var/log/auth.log\ngrep Failed /var/log/auth.log\nbase64 -d <texto>\nsubmit FLAG{...}";
  FILES["/var/log/auth.log"] = AUTH;
  FILES["/var/log/alerts.log"] = D.ALERTS.map(function (a) { return "[nivel " + a[0] + "] " + a[1] + ": " + a[2]; }).join("\n") +
    "\n(alertas de ejemplo inspiradas en mis laboratorios)";

  function norm(cwd, p) {
    if (!p || p === "~") return HOME;
    p = p.replace(/^~(?=\/|$)/, HOME);
    var parts = (p[0] === "/" ? p : cwd + "/" + p).split("/"), out = [];
    parts.forEach(function (s) { if (!s || s === ".") return; if (s === "..") out.pop(); else out.push(s); });
    return "/" + out.join("/");
  }

  function renderTerminal(body, rec, opts) {
    body.classList.add("os-term");
    var out = el("div", "os-term-out"), line = el("label", "os-term-line");
    var ps = el("span", "os-term-ps"), inp = el("input");
    inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("aria-label", "Comando");
    line.appendChild(ps); line.appendChild(inp);
    body.appendChild(out); body.appendChild(line);
    var cwd = HOME, hist = [], hi = 0;
    function prompt() { ps.textContent = "braian@soc-lab:" + (cwd.indexOf(HOME) === 0 ? "~" + cwd.slice(HOME.length) : cwd) + "$ "; }
    function print(t, cls) { out.appendChild(el("div", cls || "", t)); body.scrollTop = body.scrollHeight; }
    prompt();
    print("SOC-lab simulado · escribí 'help' para ver los comandos. Empezá por: cat LEEME.txt", "dim");

    var CMDS = {
      help: function () {
        return "Comandos: ls [-a] [ruta], cd, pwd, cat, grep <texto> <archivo>, base64 -d <texto>, echo,\n" +
          "whoami, id, hostname, uname -a, date, neofetch, history, clear,\n" +
          "open <proyectos|sobre|skills|formacion|contacto|flags>, attack (simular la cadena de ataque),\n" +
          "submit FLAG{...}, flags, exit";
      },
      ls: function (a) {
        var all = a.indexOf("-a") >= 0 || a.indexOf("-la") >= 0 || a.indexOf("-al") >= 0;
        var p = norm(cwd, a.filter(function (x) { return x[0] !== "-"; })[0] || ".");
        if (FILES[p]) return p.split("/").pop();
        if (!FS[p]) return "ls: no existe '" + p + "'";
        var list = FS[p].filter(function (n) { return all || n[0] !== "."; });
        if (all) list = [".", ".."].concat(list);
        return list.map(function (n) { return FS[p + "/" + n] || FS[norm(p, n)] && n !== "." && n !== ".." ? n + "/" : n; }).join("   ");
      },
      cd: function (a) {
        var p = norm(cwd, a[0]);
        if (!FS[p]) return "cd: no existe el directorio '" + (a[0] || "") + "'";
        cwd = p; prompt(); return "";
      },
      pwd: function () { return cwd; },
      cat: function (a) {
        if (!a.length) return "cat: falta el archivo";
        return a.map(function (x) { var p = norm(cwd, x); return FILES[p] != null ? FILES[p] : (FS[p] ? "cat: " + x + ": es un directorio" : "cat: " + x + ": no existe"); }).join("\n");
      },
      grep: function (a) {
        if (a.length < 2) return "uso: grep <texto> <archivo>";
        var p = norm(cwd, a[a.length - 1]), q = a.slice(0, -1).join(" ").replace(/^["']|["']$/g, "");
        if (FILES[p] == null) return "grep: " + a[a.length - 1] + ": no existe";
        var r = FILES[p].split("\n").filter(function (l) { return l.toLowerCase().indexOf(q.toLowerCase()) >= 0; });
        return r.length ? r.join("\n") : "(sin coincidencias)";
      },
      base64: function (a) {
        if (a[0] !== "-d" || !a[1]) return "uso: base64 -d <texto>";
        try { return decodeURIComponent(escape(atob(a[1]))); } catch (e) { return "base64: entrada inválida"; }
      },
      echo: function (a, raw) {
        var m = raw.match(/^echo\s+["']?([A-Za-z0-9+/=]+)["']?\s*\|\s*base64\s+-d\s*$/);
        if (m) return CMDS.base64(["-d", m[1]]);
        return a.join(" ");
      },
      whoami: function () { return "braian"; },
      id: function () { return "uid=1000(braian) gid=1000(braian) grupos=1000(braian),27(soc),998(wazuh)"; },
      hostname: function () { return "soc-lab"; },
      "uname": function () { return "Linux soc-lab 6.8.0-portfolio #1 SMP x86_64 GNU/Linux"; },
      date: function () { return new Date().toString(); },
      neofetch: function () {
        return "braian@soc-lab\n--------------\nOS: Portfolio OS (simulado)\nRol: Analista SOC L1 en formación\nSIEM: Wazuh · Elastic Stack\nRed: Suricata · Wireshark\nAutomatización: n8n · Python\nCertificación: Google Cybersecurity\nUbicación: Córdoba, Argentina\nFlags: " + foundCount() + "/3";
      },
      history: function () { return hist.map(function (h, i) { return (i + 1) + "  " + h; }).join("\n"); },
      clear: function () { out.textContent = ""; return ""; },
      open: function (a) {
        var m = { proyectos: "proyectos", sobre: "sobre", skills: "skills", habilidades: "skills", formacion: "formacion", contacto: "contacto", flags: "flags" }[a[0]];
        if (!m) return "uso: open <proyectos|sobre|skills|formacion|contacto|flags>";
        openApp(m); return "abriendo " + APPS[m].t + "…";
      },
      flags: function () {
        return D.FLAGS.map(function (f, i) { return (found[f.id] ? "[✔] " : "[ ] ") + (i + 1) + ". " + f.name + (found[f.id] ? "" : " · pista: " + f.hint); }).join("\n");
      },
      submit: function (a) {
        if (!a[0]) return "uso: submit FLAG{...}";
        var r = submit(a.join(" "));
        if (r === "nueva") { toast("⚑ ¡Flag correcta! " + foundCount() + "/3"); return "✔ Flag correcta. Llevás " + foundCount() + "/3." + (foundCount() === 3 ? "\n¡Completaste el mini CTF! Gracias por explorar." : ""); }
        if (r === "repetida") return "Esa flag ya la habías encontrado (" + foundCount() + "/3).";
        return "✘ Flag incorrecta. Probá con 'flags' para ver las pistas.";
      },
      attack: function () {
        setTimeout(function () { if (window.DeskScene) window.DeskScene.activate("attack"); }, 700);
        return "Iniciando la simulación de la cadena de ataque (SOC Full Attack Chain Lab)…";
      },
      sudo: function () { return "braian no está en el archivo sudoers. Este incidente será reportado. (Sí, al SOC.)"; },
      rm: function () { return "rm: operación no permitida en este equipo de demostración."; },
      nmap: function () { return "nmap: los escaneos los hago solo en mi laboratorio. 😉"; },
      exit: function () { close("terminal"); return ""; }
    };
    function run(raw) {
      raw = raw.trim();
      print(ps.textContent + raw, "cmd");
      if (!raw) return;
      hist.push(raw); hi = hist.length;
      var parts = raw.split(/\s+/), c = parts[0].toLowerCase(), a = parts.slice(1);
      var fn = CMDS[c];
      var r = fn ? fn(a, raw) : c + ": comando no encontrado. Escribí 'help'.";
      if (r) print(r);
    }
    rec.run = run;
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var v = inp.value; inp.value = ""; run(v); }
      else if (e.key === "ArrowUp") { if (hi > 0) inp.value = hist[--hi]; e.preventDefault(); }
      else if (e.key === "ArrowDown") { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ""; e.preventDefault(); }
      else if (e.key === "Tab") {
        e.preventDefault();
        var parts = inp.value.split(" "), last = parts.pop(), pool;
        if (!parts.length) pool = Object.keys(CMDS);
        else {
          var dir = last.lastIndexOf("/") >= 0 ? last.slice(0, last.lastIndexOf("/") + 1) : "";
          var p = norm(cwd, dir || ".");
          pool = (FS[p] || []).map(function (n) { return dir + n + (FS[norm(p, n)] ? "/" : ""); });
        }
        var m = pool.filter(function (n) { return n.indexOf(last) === 0; });
        if (m.length === 1) { parts.push(m[0]); inp.value = parts.join(" ") + (m[0].slice(-1) === "/" ? "" : " "); }
        else if (m.length > 1) print(m.join("   "), "dim");
      }
    });
    body.addEventListener("click", function () { if (!getSelection().toString()) inp.focus({ preventScroll: true }); });
    if (opts.cmd) setTimeout(function () { run(opts.cmd); }, 250);
  }

  /* ---------- reloj y salida ---------- */
  function tick() { clock.textContent = new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }); }
  tick(); setInterval(tick, 15000);
  $("osOff").addEventListener("click", function () { listeners.exit.forEach(function (fn) { fn(); }); });
  os.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { listeners.exit.forEach(function (fn) { fn(); }); }
  });

  window.DeskOS = {
    show: function (rect) {
      os.hidden = false;
      var narrow = !rect || rect.w < 720 || rect.h < 420;
      os.classList.toggle("full-narrow", narrow);
      if (narrow) { os.style.left = os.style.top = "0px"; os.style.width = "100%"; os.style.height = "100%"; }
      else { os.style.left = rect.x + "px"; os.style.top = rect.y + "px"; os.style.width = rect.w + "px"; os.style.height = rect.h + "px"; }
      requestAnimationFrame(function () { os.classList.add("on"); });
    },
    hide: function () { os.classList.remove("on"); os.hidden = true; },
    visible: function () { return !os.hidden; },
    open: openApp,
    on: function (ev, fn) { listeners[ev].push(fn); },
    found: foundCount,
    toast: toast
  };
})();
