/* Efectos "glass" con anime.js (v3.2.2, local). Respeta el nivel de movimiento (body.m-full / m-soft / m-off). */
(function () {
  "use strict";
  if (typeof anime === "undefined") return;
  var body = document.body;
  function lvl() { return body.classList.contains("m-off") ? "off" : body.classList.contains("m-soft") ? "soft" : "full"; }
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* 1) Esferas de vidrio que flotan detrás del contenido */
  var orbs = document.createElement("div");
  orbs.className = "g-orbs"; orbs.setAttribute("aria-hidden", "true");
  var specs = [["g-o1", 420, 12, 18], ["g-o2", 340, 70, 40], ["g-o3", 300, 30, 78]];
  specs.forEach(function (s) {
    var o = document.createElement("i");
    o.className = "g-orb " + s[0];
    o.style.width = o.style.height = s[1] + "px";
    o.style.left = s[2] + "%"; o.style.top = s[3] + "%";
    orbs.appendChild(o);
  });
  body.insertBefore(orbs, body.firstChild);
  var orbAnims = [];
  function startOrbs() {
    if (orbAnims.length || lvl() !== "full") return;
    $$(".g-orb", orbs).forEach(function (o, i) {
      orbAnims.push(anime({
        targets: o, translateX: [0, (i % 2 ? -1 : 1) * 90], translateY: [0, (i === 1 ? -1 : 1) * 70], scale: [1, 1.18],
        duration: 9000 + i * 2500, direction: "alternate", loop: true, easing: "easeInOutSine"
      }));
    });
  }
  function stopOrbs() { orbAnims.forEach(function (a) { a.pause(); }); orbAnims = []; }
  function syncOrbs() { orbs.style.display = lvl() === "full" ? "" : "none"; if (lvl() === "full") startOrbs(); else stopOrbs(); }
  syncOrbs();
  new MutationObserver(syncOrbs).observe(body, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", function () { orbAnims.forEach(function (a) { document.hidden ? a.pause() : a.play(); }); });

  /* 2) Entrada escalonada de pasos y fases al llegar a pantalla */
  if ("IntersectionObserver" in window) {
    [[".flow .fl-step", ".flow"], [".chain li", ".chain"]].forEach(function (g) {
      var items = $$(g[0]), host = document.querySelector(g[1]);
      if (!items.length || !host || lvl() === "off") return;
      items.forEach(function (it) { it.style.opacity = "0"; });
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        if (lvl() === "off") { items.forEach(function (it) { it.style.opacity = ""; }); return; }
        anime({ targets: items, opacity: [0, 1], translateY: [22, 0], scale: [.96, 1], delay: anime.stagger(110), duration: 650, easing: "easeOutCubic",
          complete: function () { items.forEach(function (it) { it.style.opacity = ""; it.style.transform = ""; }); } });
      }, { threshold: .25 });
      io.observe(host);
    });
  }

  /* 3) Tarjetas de vidrio: inclinación suave + brillo que sigue al mouse */
  var fine = window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  if (fine) {
    $$(".glass").forEach(function (card) {
      var busy = false;
      card.addEventListener("pointermove", function (e) {
        if (lvl() !== "full" || card.offsetHeight > 460) return;
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.classList.add("g-tilt");
        card.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
        if (busy) return; busy = true;
        requestAnimationFrame(function () { busy = false; });
        anime({ targets: card, rotateX: (0.5 - y) * 5, rotateY: (x - 0.5) * 6, duration: 250, easing: "easeOutQuad" });
      });
      card.addEventListener("pointerleave", function () {
        if (!card.classList.contains("g-tilt")) return;
        anime({ targets: card, rotateX: 0, rotateY: 0, duration: 600, easing: "easeOutElastic(1, .7)",
          complete: function () { card.classList.remove("g-tilt"); card.style.transform = ""; } });
      });
    });
  }
})();
