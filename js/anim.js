/* Animaciones con anime.js (v3.2.2): entrada del hero, tarjetas en cascada y microinteracción de botones.
   Solo se animan transform y opacity. Respeta prefers-reduced-motion y el selector de movimiento del sitio. */
(() => {
  "use strict";
  if (typeof anime === "undefined") return;

  const CONFIG = {
    hero: {
      root: "#inicio",
      // orden de aparición: título, descripción, botones
      items: ["h1", ".role", ".lead"],
      buttons: ".actions .btn",
      distance: 28,          // px desde abajo
      duration: 900,
      easing: "easeOutExpo"
    },
    cards: {
      selector: ".project-card, .project",
      distance: 36,
      duration: 800,
      stagger: 120,
      easing: "easeOutExpo",
      threshold: 0.15
    },
    buttons: {
      selector: ".btn-primary",
      scale: 1.06,
      inEasing: "easeOutElastic(1, .6)",
      inDuration: 700,
      outEasing: "easeOutQuad",
      outDuration: 250
    }
  };

  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionOff = () => reduceQuery.matches || document.body.classList.contains("m-off");

  /* Deja el elemento sin estilos en línea al terminar, para no pisar el CSS del sitio. */
  const clean = (els) => els.forEach((el) => {
    el.style.opacity = "";
    el.style.transform = "";
    el.style.willChange = "";
  });
  const prepare = (els) => els.forEach((el) => {
    el.style.opacity = "0";
    el.style.willChange = "transform, opacity";
  });

  /* 1) Hero: título, descripción y botones suben con opacidad, en una línea de tiempo. */
  function animateHero({ root, items, buttons, distance, duration, easing } = CONFIG.hero) {
    const hero = document.querySelector(root);
    if (!hero) return null;
    const blocks = items.map((sel) => hero.querySelector(sel)).filter(Boolean);
    const btns = $$(buttons, hero);
    const all = [...blocks, ...btns];
    if (!all.length || motionOff()) return null;

    prepare(all);
    const tl = anime.timeline({ easing, duration, autoplay: false, complete: () => clean(all) });
    tl.add({ targets: blocks, opacity: [0, 1], translateY: [distance, 0], delay: anime.stagger(140) });
    // los botones empiezan antes de que termine el texto (solapamiento de 500 ms)
    tl.add({ targets: btns, opacity: [0, 1], translateY: [distance, 0], delay: anime.stagger(90) }, "-=500");

    // Si hay pantalla de entrada, espera a que termine; si no, arranca enseguida.
    const html = document.documentElement;
    const start = () => requestAnimationFrame(() => tl.play());
    if (html.classList.contains("intro-on")) {
      const mo = new MutationObserver(() => {
        if (!html.classList.contains("intro-hold")) { mo.disconnect(); start(); }
      });
      mo.observe(html, { attributes: true, attributeFilter: ["class"] });
    } else {
      start();
    }
    return tl;
  }

  /* 2) Tarjetas: al entrar en pantalla se animan en cascada, una sola vez cada una. */
  function animateCardsOnScroll({ selector, distance, duration, stagger, easing, threshold } = CONFIG.cards) {
    const cards = $$(selector);
    if (!cards.length) return null;
    if (motionOff() || !("IntersectionObserver" in window)) return null;

    cards.forEach((card) => card.classList.remove("reveal")); // evita doble animación con la del CSS
    prepare(cards);

    const io = new IntersectionObserver((entries, observer) => {
      // las tarjetas que entran juntas forman un lote y salen en cascada
      const batch = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      if (!batch.length) return;
      batch.forEach((card) => observer.unobserve(card)); // una sola vez por tarjeta
      if (motionOff()) { clean(batch); return; }
      anime({
        targets: batch,
        opacity: [0, 1],
        translateY: [distance, 0],
        scale: [0.98, 1],
        delay: anime.stagger(stagger),
        duration,
        easing,
        complete: () => clean(batch)
      });
    }, { threshold, rootMargin: "0px 0px -8% 0px" });

    cards.forEach((card) => io.observe(card));
    return io;
  }

  /* 3) Botones principales: escala elástica al entrar, vuelta suave al salir. */
  function bindButtonHover({ selector, scale, inEasing, inDuration, outEasing, outDuration } = CONFIG.buttons) {
    const grow = (el) => {
      if (motionOff()) return;
      anime.remove(el);
      anime({ targets: el, scale, duration: inDuration, easing: inEasing });
    };
    const shrink = (el) => {
      anime.remove(el);
      anime({
        targets: el, scale: 1, duration: outDuration, easing: outEasing,
        complete: () => { el.style.transform = ""; }
      });
    };
    $$(selector).forEach((el) => {
      el.classList.add("ax-btn");
      el.addEventListener("mouseenter", () => grow(el));
      el.addEventListener("mouseleave", () => shrink(el));
      el.addEventListener("focus", () => { if (el.matches(":focus-visible")) grow(el); });
      el.addEventListener("blur", () => shrink(el));
    });
  }

  const init = () => {
    animateHero();
    animateCardsOnScroll();
    bindButtonHover();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();

  // Disponible para reutilizar o reconfigurar desde otro script.
  window.PortfolioAnim = { CONFIG, animateHero, animateCardsOnScroll, bindButtonHover };
})();
