/* Decide si se muestra la pantalla de entrada. Va en <head> para evitar parpadeos.
   Se muestra una vez por sesión de pestaña; con un ancla (#proyectos) o sin JS se omite.
   Forzar: agregá ?intro a la dirección. */
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  try {
    var force = /[?&]intro(?:[=&]|$)/.test(location.search);
    if (!force && (location.hash.length > 1 || sessionStorage.getItem("pf-intro") === "1")) return;
  } catch (e) {}
  d.classList.add("intro-hold", "intro-on");
  setTimeout(function () {
    if (!d.hasAttribute("data-intro-ready")) d.classList.remove("intro-hold", "intro-on");
  }, 6000);
})();
