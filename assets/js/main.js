/* OZ’N, interactions du site */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- En-tête et bouton « retour en haut » au défilement ---------- */
  var header = document.querySelector(".site-header");
  var toTop = document.querySelector(".to-top");
  var onScroll = function () {
    var y = window.scrollY;
    if (header) header.classList.toggle("is-scrolled", y > 60);
    if (toTop) toTop.classList.toggle("is-visible", y > window.innerHeight * 1.2);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function (e) {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      // Au clavier (detail = 0), le focus revient en haut de page
      var skip = document.querySelector(".skip-link");
      if (skip && e.detail === 0) skip.focus({ preventScroll: true });
    });
  }

  /* ---------- Menu mobile ---------- */
  var burger = document.querySelector(".burger");
  var mobileNav = document.getElementById("mobile-nav");

  if (burger && mobileNav) {
    var setMenu = function (open) {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
      if (open) {
        mobileNav.hidden = false;
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { mobileNav.classList.add("is-open"); });
        });
      } else {
        mobileNav.classList.remove("is-open");
        mobileNav.hidden = true;
      }
    };

    burger.addEventListener("click", function () {
      setMenu(burger.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        burger.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1000 && !mobileNav.hidden) setMenu(false);
    });
  }

  /* ---------- Carrousel du héros ---------- */
  $$("[data-carousel]").forEach(function (carousel) {
    var slides = $$(".hero__slide", carousel);
    var dots = $$(".hero__dot", carousel);
    var live = carousel.querySelector(".hero__slides");
    var pauseBtn = carousel.querySelector(".hero__pause");
    var current = 0;
    var stopped = reduceMotion;   // arrêt demandé par l’utilisateur (ou animations réduites)
    var hovered = false;
    var focused = false;

    var refresh = function () {
      carousel.classList.toggle("is-stopped", stopped);
      carousel.classList.toggle("is-paused", stopped || hovered || focused);
      live.setAttribute("aria-live", stopped ? "polite" : "off");
      pauseBtn.setAttribute("aria-label", stopped ? "Reprendre le défilement" : "Mettre en pause le défilement");
    };

    // dir = 1 : la nouvelle diapositive arrive par la droite ; dir = -1 : par la gauche
    var go = function (index, dir) {
      index = (index + slides.length) % slides.length;
      if (index === current) return;
      dir = dir || (index > current ? 1 : -1);
      var outgoing = slides[current];
      var incoming = slides[index];

      // On place la nouvelle diapositive hors champ, sans transition, puis on la fait glisser
      incoming.style.transition = "none";
      incoming.style.transform = "translateX(" + (dir * 100) + "%)";
      void incoming.offsetWidth;
      incoming.style.transition = "";
      incoming.style.transform = "translateX(0)";
      outgoing.style.transform = "translateX(" + (-dir * 100) + "%)";

      outgoing.classList.remove("is-active");
      outgoing.setAttribute("aria-hidden", "true");
      outgoing.inert = true;
      dots[current].classList.remove("is-active");
      dots[current].removeAttribute("aria-current");

      current = index;
      incoming.classList.add("is-active");
      incoming.removeAttribute("aria-hidden");
      incoming.inert = false;
      dots[current].classList.add("is-active");
      dots[current].setAttribute("aria-current", "true");
    };

    // La barre de progression sert de minuteur : à la fin de son animation, on passe à la suite.
    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () { go(i); });
      dot.querySelector(".hero__dot-fill").addEventListener("animationend", function () {
        if (dot.classList.contains("is-active") && !stopped) go(current + 1, 1);
      });
    });

    $$(".hero__arrow[data-dir]", carousel).forEach(function (btn) {
      btn.addEventListener("click", function () { var d = Number(btn.getAttribute("data-dir")); go(current + d, d); });
    });

    pauseBtn.addEventListener("click", function () {
      stopped = !stopped;
      refresh();
    });

    carousel.addEventListener("mouseenter", function () { hovered = true; refresh(); });
    carousel.addEventListener("mouseleave", function () { hovered = false; refresh(); });
    carousel.addEventListener("focusin", function () { focused = true; refresh(); });
    carousel.addEventListener("focusout", function (e) {
      if (!carousel.contains(e.relatedTarget)) { focused = false; refresh(); }
    });
    carousel.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") go(current + 1, 1);
      if (e.key === "ArrowLeft") go(current - 1, -1);
    });

    // Balayage sur écran tactile
    var startX = null;
    carousel.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    carousel.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) go(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      startX = null;
    });

    refresh();
  });

  /* ---------- Apparition des blocs au défilement ---------- */
  // [sélecteur, effet, décalage entre éléments (s)]
  var REVEAL = [
    [".quote-block .gold-bar", "bar", 0, 0.15],
    [".section-head", "up"],
    [".quick-links .grid > *", "up", 0.1],
    [".stack > *, .quote-block > *, .apply-aside > *, .faq-aside > *", "up", 0.08],
    [".section .grid > *, .logo-grid > *, .calendar > *, .event-list > *, .faq__item, .filters", "up", 0.07],
    [".key-figure", "up", 0.1],
    [".photo-collage__main, .framed-photo, .story-photo, .solidarity-photo, .territory-visual > img, .join-photo, .founder__photo", "photo"],
    [".territory-visual__card", "right", 0, 0.4],
    [".photo-collage__small", "up", 0, 0.35],
    [".photo-collage__badge", "right", 0, 0.55],
    [".partners-intro", "left"],
    [".founder, .notice, .form, .coords, .side-box, .cta-band__text", "up"],
    [".cta-band .btn-row", "fade", 0, 0.2]
  ];

  if (!reduceMotion && "IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        observer.unobserve(el);
        el.classList.add("is-visible");
        // Une fois l’effet terminé, on rend la main aux styles normaux (survols, etc.)
        var delay = parseFloat(el.style.getPropertyValue("--delay")) || 0;
        setTimeout(function () {
          el.removeAttribute("data-reveal");
          el.classList.remove("is-visible");
          el.style.removeProperty("--delay");
        }, (delay + 1.3) * 1000);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    REVEAL.forEach(function (rule) {
      var groups = new Map();
      $$(rule[0]).forEach(function (el) {
        if (el.hasAttribute("data-reveal") || el.closest(".hero, .page-hero, .site-footer")) return;
        var parent = el.parentElement;
        var n = groups.get(parent) || 0;
        groups.set(parent, n + 1);
        el.setAttribute("data-reveal", rule[1]);
        var d = (rule[3] || 0) + Math.min(n, 6) * (rule[2] || 0);
        if (d) el.style.setProperty("--delay", d.toFixed(2) + "s");
        observer.observe(el);
      });
    });
  }

  /* ---------- Carte de l’Aisne ---------- */
  $$(".territory-map svg, .side-box__map svg").forEach(function (svg) {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    var box = svg.parentElement;
    var outline = svg.querySelector("path");
    var length = outline.getTotalLength();
    outline.classList.add("map-outline");
    outline.style.strokeDasharray = length;
    outline.style.strokeDashoffset = length;
    box.classList.add("map-anim");

    $$("line", svg).forEach(function (l, i) { l.style.setProperty("--delay", (1.1 + i * 0.05) + "s"); });
    // Les villes : chaque point (2 cercles) et son nom apparaissent ensemble
    var step = 0;
    $$("circle, text", svg).forEach(function (el) {
      if (el.tagName === "circle" && el.getAttribute("fill") === "#FFFFFF") step++;
      el.style.setProperty("--delay", (0.6 + step * 0.12) + "s");
    });

    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      outline.style.strokeDashoffset = 0;
      box.classList.add("is-drawn");
    }, { threshold: 0.3 });
    io.observe(svg);
  });

  /* ---------- Compteurs ---------- */
  $$("[data-count]").forEach(function (el) {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    var target = Number(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var format = function (v) { return Math.round(v).toLocaleString("fr-FR") + suffix; };
    el.textContent = format(0);

    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      var start = null;
      var duration = 1400;
      var tick = function (t) {
        if (start === null) start = t;
        var p = Math.min((t - start) / duration, 1);
        el.textContent = format(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
  });

  /* ---------- Filtres des actualités ---------- */
  $$("[data-filter-group]").forEach(function (group) {
    var id = group.getAttribute("data-filter-group");
    var target = document.getElementById(id);
    if (!target) return;
    var buttons = $$("[data-filter]", group);
    var items = $$("[data-category]", target);
    var empty = document.getElementById(id + "-empty");

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var value = btn.getAttribute("data-filter");
        var visible = 0;
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        items.forEach(function (item) {
          var show = value === "all" || item.getAttribute("data-category") === value;
          item.hidden = !show;
          item.classList.remove("is-entering");
          if (show) {
            item.style.animationDelay = (visible * 0.06) + "s";
            void item.offsetWidth; // relance l’animation
            item.classList.add("is-entering");
            visible++;
          }
        });
        if (empty) empty.hidden = visible > 0;
      });
    });
  });

  /* ---------- FAQ : une seule réponse ouverte à la fois ---------- */
  $$("[data-accordion]").forEach(function (accordion) {
    var questions = $$(".faq__question", accordion);
    questions.forEach(function (q) {
      q.addEventListener("click", function () {
        var willOpen = q.getAttribute("aria-expanded") !== "true";
        questions.forEach(function (other) {
          other.setAttribute("aria-expanded", "false");
          document.getElementById(other.getAttribute("aria-controls")).classList.remove("is-open");
        });
        if (willOpen) {
          q.setAttribute("aria-expanded", "true");
          document.getElementById(q.getAttribute("aria-controls")).classList.add("is-open");
        }
      });
    });
  });

  /* ---------- Formulaires ----------
     Si l’attribut action du formulaire est renseigné (Formspree, script PHP…),
     les données y sont envoyées en POST. Sinon, on affiche simplement la confirmation. */
  function fieldError(input) {
    var v = input.validity;
    if (v.valid) return "";
    if (input.type === "checkbox") return "Merci d’accepter l’utilisation de vos données pour continuer.";
    if (v.valueMissing) return "Ce champ est obligatoire.";
    if (v.typeMismatch && input.type === "email") return "Merci de saisir une adresse e-mail valide.";
    if (input.type === "tel") return "Merci de saisir un numéro de téléphone valide.";
    return "Le format saisi n’est pas valide.";
  }

  function checkField(input) {
    var wrapper = input.closest(".field, .consent");
    var msg = fieldError(input);
    if (!wrapper) return msg === "";
    var out = wrapper.querySelector(".field__error");
    wrapper.classList.toggle("is-invalid", msg !== "");
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (out) out.textContent = msg;
    return msg === "";
  }

  $$("form[data-validate]").forEach(function (form) {
    var status = form.querySelector(".form__status");
    var submit = form.querySelector('[type="submit"]');
    var controls = $$("input, select, textarea", form);

    controls.forEach(function (input) {
      var evt = input.type === "checkbox" || input.tagName === "SELECT" ? "change" : "blur";
      input.addEventListener(evt, function () { checkField(input); });
      input.addEventListener("input", function () {
        if (input.closest(".is-invalid")) checkField(input);
      });
    });

    var setStatus = function (type, text) {
      status.hidden = false;
      status.className = "form__status form__full form__status--" + type;
      status.textContent = text;
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstInvalid = null;
      controls.forEach(function (input) {
        if (!checkField(input) && !firstInvalid) firstInvalid = input;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      var success = form.getAttribute("data-success") || "Merci, votre message a bien été envoyé.";
      var endpoint = form.getAttribute("action");
      if (!endpoint) {
        setStatus("success", success);
        form.reset();
        return;
      }

      submit.disabled = true;
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error(res.status);
          setStatus("success", success);
          form.reset();
        })
        .catch(function () {
          setStatus("error", "L’envoi n’a pas fonctionné. Merci de réessayer, ou de nous écrire directement à contact@oz-n.fr.");
        })
        .then(function () { submit.disabled = false; });
    });
  });

  /* ---------- Année du copyright ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
