/* Fursay Uravation-Style Scroll Story Controller (2026-12-19 v1)
   Zero-dependency progressive enhancement. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("fs-js-ready");

  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /* ------------------------------------------------------------------------
     1. Homepage Story Stage Controller (body.fs-story-home)
     ------------------------------------------------------------------------ */
  function initStoryStage() {
    if (!document.body || !document.body.classList.contains("fs-story-home")) {
      return;
    }

    var acts = Array.prototype.slice.call(
      document.querySelectorAll(".fs-stage-act[data-story-act]")
    );
    var plates = Array.prototype.slice.call(
      document.querySelectorAll(".fs-stage-plate[data-plate]")
    );
    if (!acts.length) return;

    var hudEl = document.querySelector(".fs-story-hud");
    var counterEl = document.getElementById("fs-hud-counter");
    var titleEl = document.getElementById("fs-hud-title");
    var nextBtn = document.getElementById("fs-hud-next");
    var playBtn = document.getElementById("fs-hud-play");
    var dots = Array.prototype.slice.call(document.querySelectorAll(".fs-hud-dot"));
    var parallaxItems = Array.prototype.slice.call(
      document.querySelectorAll(".fs-parallax-layer")
    );

    var totalActs = acts.length;
    var activeAct = 1;
    var autoPlayTimer = null;
    var isPlaying = false;

    function pad2(n) {
      return n < 10 ? "0" + n : String(n);
    }

    function setActiveAct(num) {
      var clamped = Math.max(1, Math.min(totalActs, Number(num) || 1));
      if (clamped === activeAct && acts[clamped - 1].classList.contains("is-active")) {
        return;
      }
      activeAct = clamped;

      acts.forEach(function (act) {
        var idx = Number(act.getAttribute("data-story-act"));
        act.classList.toggle("is-active", idx === activeAct);
      });

      plates.forEach(function (plate) {
        var idx = Number(plate.getAttribute("data-plate"));
        plate.classList.toggle("is-active", idx === activeAct);
      });

      dots.forEach(function (dot) {
        var idx = Number(dot.getAttribute("data-target-act"));
        var isCurrent = idx === activeAct;
        dot.classList.toggle("is-active", isCurrent);
        if (isCurrent) {
          dot.setAttribute("aria-current", "step");
        } else {
          dot.removeAttribute("aria-current");
        }
      });

      if (counterEl) {
        counterEl.textContent = pad2(activeAct) + " / " + pad2(totalActs);
      }

      if (titleEl) {
        var currentEl = acts[activeAct - 1];
        var label = currentEl ? currentEl.getAttribute("data-act-label") || "" : "";
        titleEl.textContent = label;
      }
    }

    function scrollToAct(num) {
      var idx = Math.max(1, Math.min(totalActs, Number(num) || 1));
      var target = acts[idx - 1];
      if (!target) return;
      setActiveAct(idx);
      target.scrollIntoView({
        behavior: isReducedMotion() ? "auto" : "smooth",
        block: "start"
      });
    }

    function updatePlayButton() {
      if (!playBtn) return;
      playBtn.setAttribute("aria-pressed", isPlaying ? "true" : "false");
      var playLabel = playBtn.getAttribute("data-label-play") || "▶ Play";
      var pauseLabel = playBtn.getAttribute("data-label-pause") || "❚❚ Pause";
      playBtn.textContent = isPlaying ? pauseLabel : playLabel;
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        window.clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
      if (isPlaying) {
        isPlaying = false;
        updatePlayButton();
      }
    }

    function startAutoPlay() {
      if (isReducedMotion()) {
        stopAutoPlay();
        return;
      }
      stopAutoPlay();
      isPlaying = true;
      updatePlayButton();
      autoPlayTimer = window.setInterval(function () {
        if (isReducedMotion()) {
          stopAutoPlay();
          return;
        }
        if (activeAct >= totalActs) {
          stopAutoPlay();
          return;
        }
        scrollToAct(activeAct + 1);
      }, 5500);
    }

    // Initialize Act 1 state
    setActiveAct(1);
    updatePlayButton();

    // IntersectionObserver for active act detection
    if ("IntersectionObserver" in window) {
      var actObserver = new IntersectionObserver(
        function (entries) {
          var bestEntry = null;
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
                bestEntry = entry;
              }
            }
          });
          if (bestEntry) {
            var num = Number(bestEntry.target.getAttribute("data-story-act"));
            if (num) setActiveAct(num);
          }
        },
        { rootMargin: "-35% 0px -35% 0px", threshold: [0, 0.15, 0.35, 0.6] }
      );

      acts.forEach(function (act) {
        actObserver.observe(act);
      });
    }

    // HUD controls
    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        stopAutoPlay();
        var num = Number(dot.getAttribute("data-target-act"));
        if (num) scrollToAct(num);
      });
    });

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        stopAutoPlay();
        var nextNum = activeAct >= totalActs ? 1 : activeAct + 1;
        scrollToAct(nextNum);
      });
    }

    if (playBtn) {
      playBtn.addEventListener("click", function () {
        if (isReducedMotion()) {
          stopAutoPlay();
          return;
        }
        if (isPlaying) {
          stopAutoPlay();
        } else {
          if (activeAct >= totalActs) {
            scrollToAct(1);
          }
          startAutoPlay();
        }
      });
    }

    // Pause autoplay on manual interaction
    window.addEventListener("wheel", stopAutoPlay, { passive: true });
    window.addEventListener("touchstart", stopAutoPlay, { passive: true });
    window.addEventListener("keydown", function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") {
        stopAutoPlay();
        return;
      }
      if (e.key !== " " && e.key.indexOf("Arrow") !== 0) {
        stopAutoPlay();
      }
    });

    // Lightweight rAF scroll handler: fallback act sync + bounded parallax (+/-18px)
    var rafPending = false;
    function onScrollFrame() {
      rafPending = false;
      var vh = window.innerHeight || 800;
      var midY = vh * 0.5;

      // Fallback active act check for fast scrolls
      var closestAct = activeAct;
      var closestDist = Infinity;
      for (var i = 0; i < acts.length; i++) {
        var rect = acts[i].getBoundingClientRect();
        var center = rect.top + rect.height * 0.5;
        var dist = Math.abs(center - midY);
        if (dist < closestDist) {
          closestDist = dist;
          closestAct = Number(acts[i].getAttribute("data-story-act")) || i + 1;
        }
      }
      if (closestAct !== activeAct) {
        setActiveAct(closestAct);
      }

      if (isReducedMotion()) return;

      // Backdrop plate subtle parallax (-14px..+14px)
      var docHeight = Math.max(1, document.documentElement.scrollHeight - vh);
      var progress = Math.max(0, Math.min(1, window.scrollY / docHeight));
      var plateShift = ((progress - 0.5) * -24).toFixed(2) + "px";
      var activePlate = plates[activeAct - 1];
      if (activePlate) {
        activePlate.style.setProperty("--fs-parallax-y", plateShift);
      }

      // Bounded +/-18px parallax on .fs-parallax-layer elements
      for (var j = 0; j < parallaxItems.length; j++) {
        var el = parallaxItems[j];
        var r = el.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) continue;
        var rel = (r.top + r.height * 0.5 - midY) / Math.max(1, vh);
        var shift = Math.max(-18, Math.min(18, rel * -22));
        el.style.setProperty("--fs-shift", shift.toFixed(2) + "px");
      }
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!rafPending) {
          rafPending = true;
          window.requestAnimationFrame(onScrollFrame);
        }
      },
      { passive: true }
    );

    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", function () {
        if (isReducedMotion()) stopAutoPlay();
      });
    }

    // Mobile (<=640px): temporarily collapse bottom HUD while scrolling
    var mobileHudQuery = window.matchMedia
      ? window.matchMedia("(max-width: 640px)")
      : null;

    if (hudEl && mobileHudQuery) {
      var hudScrollTimer = null;

      function clearHudScrollState() {
        if (hudScrollTimer) {
          window.clearTimeout(hudScrollTimer);
          hudScrollTimer = null;
        }
        hudEl.classList.remove("is-scrolling");
      }

      window.addEventListener(
        "scroll",
        function () {
          if (!mobileHudQuery.matches) {
            clearHudScrollState();
            return;
          }
          hudEl.classList.add("is-scrolling");
          if (hudScrollTimer) {
            window.clearTimeout(hudScrollTimer);
          }
          hudScrollTimer = window.setTimeout(function () {
            hudScrollTimer = null;
            hudEl.classList.remove("is-scrolling");
          }, 220);
        },
        { passive: true }
      );

      if (typeof mobileHudQuery.addEventListener === "function") {
        mobileHudQuery.addEventListener("change", function () {
          if (!mobileHudQuery.matches) {
            clearHudScrollState();
          }
        });
      }
    }

    // 2026-12-20 audit polish (mobile <=640px): hide the fixed HUD whenever its dock area
    // would cover a link, button, input, summary or the footer, while a form field has focus,
    // or while the subscribe dialog is open. Desktop HUD is unchanged.
    if (hudEl && mobileHudQuery) {
      var awayTargets = Array.prototype.slice.call(
        document.querySelectorAll(
          "body a[href], body button, body input, body select, body textarea, body summary, footer"
        )
      ).filter(function (el) {
        return !hudEl.contains(el);
      });
      var modalEl = document.getElementById("subscribeModal");
      var awayPending = false;

      function isFormField(el) {
        if (!el || !el.tagName) return false;
        var tag = el.tagName.toLowerCase();
        return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
      }

      function modalIsOpen() {
        return Boolean(modalEl && modalEl.getAttribute("aria-hidden") === "false");
      }

      function dockRect() {
        // Layout box ignores the hide/show transform, so the check is stable while hidden.
        // Measure the resting dock box: neutralize transforms (centering + hide animations) first.
        var prevTransition = hudEl.style.transition;
        var prevTransform = hudEl.style.transform;
        hudEl.style.transition = "none";
        hudEl.style.transform = "none";
        var r = hudEl.getBoundingClientRect();
        hudEl.style.transform = prevTransform;
        hudEl.style.transition = prevTransition;
        var centeredLeft = r.left - r.width / 2;
        return { left: centeredLeft - 4, right: centeredLeft + r.width + 4, top: r.top - 4, bottom: r.bottom + 4 };
      }

      function updateHudAway() {
        awayPending = false;
        if (!mobileHudQuery.matches) {
          hudEl.classList.remove("is-away");
          hudEl.removeAttribute("aria-hidden");
          hudEl.inert = false;
          return;
        }
        var away = modalIsOpen() || isFormField(document.activeElement);
        if (!away) {
          var dock = dockRect();
          var vh = window.innerHeight || 800;
          for (var i = 0; i < awayTargets.length; i++) {
            var r = awayTargets[i].getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.bottom < 0 || r.top > vh) continue;
            if (r.left < dock.right && r.right > dock.left && r.top < dock.bottom && r.bottom > dock.top) {
              away = true;
              break;
            }
          }
        }
        hudEl.classList.toggle("is-away", away);
        if (away) {
          hudEl.setAttribute("aria-hidden", "true");
          hudEl.inert = true;
        } else {
          hudEl.removeAttribute("aria-hidden");
          hudEl.inert = false;
        }
      }

      function scheduleHudAway() {
        if (!awayPending) {
          awayPending = true;
          window.requestAnimationFrame(updateHudAway);
        }
      }

      window.addEventListener("scroll", scheduleHudAway, { passive: true });
      window.addEventListener("resize", scheduleHudAway);
      document.addEventListener("focusin", scheduleHudAway);
      document.addEventListener("focusout", function () {
        window.setTimeout(scheduleHudAway, 0);
      });
      if (modalEl && "MutationObserver" in window) {
        new MutationObserver(scheduleHudAway).observe(modalEl, { attributes: true, attributeFilter: ["aria-hidden", "class"] });
      }
      if (typeof mobileHudQuery.addEventListener === "function") {
        mobileHudQuery.addEventListener("change", scheduleHudAway);
      }
      window.addEventListener("load", scheduleHudAway);
      scheduleHudAway();
    }
  }

  /* ------------------------------------------------------------------------
     2. Inner Pages Scroll-Reveal (Progressive Enhancement)
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    var candidates = Array.prototype.slice.call(
      document.querySelectorAll(
        "main > section:not(.fs-stage-act), .guide-card, .booklist-sec, .brand-section"
      )
    );
    if (!candidates.length) return;

    if (isReducedMotion() || !("IntersectionObserver" in window)) {
      candidates.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var vh = window.innerHeight || 800;
    var toObserve = [];

    candidates.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top > vh * 0.92) {
        el.classList.add("fs-reveal");
        toObserve.push(el);
      }
    });

    if (!toObserve.length) return;

    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );

    toObserve.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initStoryStage();
      initScrollReveal();
    });
  } else {
    initStoryStage();
    initScrollReveal();
  }
})();
