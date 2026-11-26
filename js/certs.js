/* Galería de certificados: abre cada uno en tamaño completo. */
(function () {
  "use strict";
  var lb = document.getElementById("lb");
  if (!lb) return;
  var img = document.getElementById("lbImg"), title = document.getElementById("lbTitle"),
      meta = document.getElementById("lbMeta"), verify = document.getElementById("lbVerify"),
      x = document.getElementById("lbX"), last = null;

  function open(card, btn) {
    var id = card.getAttribute("data-cert"), r = parseFloat(card.getAttribute("data-ratio")) || 1.3;
    img.src = "assets/certificado-" + id + ".webp";
    img.width = 1600; img.height = Math.round(1600 / r);
    img.alt = "Certificado: " + card.getAttribute("data-title") + ". " + card.getAttribute("data-meta") + ".";
    title.textContent = card.getAttribute("data-title");
    meta.textContent = "· " + card.getAttribute("data-meta");
    var v = card.getAttribute("data-verify");
    verify.hidden = !v; if (v) verify.href = v;
    last = btn;
    lb.hidden = false; document.documentElement.classList.add("lb-open");
    requestAnimationFrame(function () { lb.classList.add("on"); });
    x.focus({ preventScroll: true });
  }
  function close() {
    lb.classList.remove("on"); lb.hidden = true; document.documentElement.classList.remove("lb-open");
    if (last) last.focus({ preventScroll: true });
  }
  [].forEach.call(document.querySelectorAll(".cert"), function (card) {
    var b = card.querySelector(".cert-view");
    if (b) b.addEventListener("click", function () { open(card, b); });
  });
  x.addEventListener("click", close);
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") { e.stopPropagation(); close(); }
    if (e.key === "Tab") { e.preventDefault(); (document.activeElement === x && !verify.hidden ? verify : x).focus(); }
  }, true);
})();
