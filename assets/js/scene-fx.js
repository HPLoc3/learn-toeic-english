/* Decorative effects for the still-image scene player. */
(function () {
  "use strict";

  const effects = new Map([["nam-pour", pour]]);
  const svgNS = "http://www.w3.org/2000/svg";
  let serial = 0;

  // Coordinates are in the original 1600 × 900 artwork.
  function pour(id) {
    return `
      <style>
        .scene-fx { position:absolute; inset:0; width:100%; height:100%;
          transform-origin:0 0; pointer-events:none; }
        .scene-fx .water { animation:scene-fx-flow .5s linear infinite; }
        .scene-fx .ripple { transform-origin:999.52px 740.25px;
          animation:scene-fx-ripple 1.45s ease-out infinite; }
        .scene-fx .steam { animation:scene-fx-steam 3.8s ease-in-out infinite; }
        .scene-fx .lamp { animation:scene-fx-lamp 5.8s ease-in-out infinite; }
        .scene-fx:not([data-running]) * { animation-play-state:paused; }
        @media (prefers-reduced-motion:reduce) { .scene-fx { display:none; } }
        @keyframes scene-fx-flow { to { stroke-dashoffset:-34; } }
        @keyframes scene-fx-ripple {
          0% { transform:scale(.18); opacity:0; }
          18% { opacity:.95; }
          100% { transform:scale(1); opacity:0; }
        }
        @keyframes scene-fx-steam {
          0% { transform:translate(-3px, 0); opacity:0; }
          27% { opacity:.9; }
          72% { opacity:.55; }
          100% { transform:translate(8px, -67px); opacity:0; }
        }
        @keyframes scene-fx-lamp {
          0%, 100% { opacity:.12; }
          50% { opacity:.5; }
        }
      </style>
      <defs>
        <clipPath id="${id}-coffee"><ellipse cx="993.6" cy="740.61" rx="44.48" ry="6.48"/></clipPath>
        <linearGradient id="${id}-vapor" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop stop-color="#ffffff" stop-opacity="0"/>
          <stop offset=".4" stop-color="#ffffff"/>
          <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
        <filter id="${id}-soften" x="-50%" y="-15%" width="200%" height="130%">
          <feGaussianBlur stdDeviation="1.65"/>
        </filter>
        <radialGradient id="${id}-light">
          <stop stop-color="#ffdd82"/>
          <stop offset=".45" stop-color="#ffe6a7" stop-opacity=".66"/>
          <stop offset="1" stop-color="#ffe6a7" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse class="lamp" cx="1316" cy="166" rx="54" ry="87" fill="url(#${id}-light)"/>
      <path class="water" d="M983.84 636.3 Q987 638.8 989.6 642.69
        Q991.8 646 993.12 652.77 T995.2 667.89 T996.48 683.19
        Q998.24 708 999.04 714.87 T999.84 740.61"
        fill="none" stroke="#7d93b8" stroke-opacity=".85" stroke-width="2.6"
        stroke-linecap="round" stroke-dasharray="5 12 2 15"/>
      <path class="water" d="M983.84 636.3 Q987 638.8 989.6 642.69
        Q991.8 646 993.12 652.77 T995.2 667.89 T996.48 683.19
        Q998.24 708 999.04 714.87 T999.84 740.61"
        fill="none" stroke="#ffffff" stroke-width="3"
        stroke-linecap="round" stroke-dasharray="9 25" style="animation-delay:-.21s"/>
      <g clip-path="url(#${id}-coffee)" fill="none" stroke="#fff3df" stroke-width="2.4">
        <ellipse class="ripple" cx="999.52" cy="740.25" rx="28" ry="5.8"/>
        <ellipse class="ripple" cx="999.52" cy="740.25" rx="23" ry="4.4" style="animation-delay:-.72s"/>
      </g>
      <g fill="none" stroke="url(#${id}-vapor)" stroke-linecap="round">
        <path class="steam" d="M1008 729 C1004 718 1017 712 1014 702 S1008 688 1018 680"
          filter="url(#${id}-soften)" stroke-width="9" style="animation-delay:-.8s"/>
        <path class="steam" d="M974 730 C968 719 980 712 975 701 S968 688 978 676"
          filter="url(#${id}-soften)" stroke-width="7" style="animation-delay:-1.75s"/>
        <path class="steam" d="M1026 729 C1030 720 1020 714 1025 704 S1036 691 1033 684"
          filter="url(#${id}-soften)" stroke-width="7.5" style="animation-delay:-2.65s"/>
      </g>`;
  }

  function imageName(url) {
    return (url.match(/\/([a-z0-9-]+)-(?:800|1600)\.webp$/) || [])[1];
  }

  function attach(host, api, def) {
    if (!def.scenes.some(scene => effects.has(scene.img)) && !effects.has(def.outro.img)) return;

    const doc = host.ownerDocument;
    const img = host.querySelector(".bss-img");
    const stage = img.parentElement;
    const ring = stage.querySelector(".bss-ring");
    const toggle = host.querySelector('[data-a="toggle"]');
    const panel = host.closest("[role=tabpanel]");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let overlay, name, failed = false, inView = false;

    function syncTransform() {
      if (overlay) overlay.style.transform = img.style.transform;
    }

    const transformObserver = new MutationObserver(syncTransform);

    function removeOverlay() {
      transformObserver.disconnect();
      overlay?.remove();
      overlay = null;
    }

    function update() {
      const next = imageName(img.src);
      if (next !== name) {
        removeOverlay();
        name = next;
        failed = false;
      }

      const draw = effects.get(name);
      if (!draw || reduced.matches || failed || stage.hidden ||
          !img.complete || !img.naturalWidth || imageName(img.currentSrc) !== name) {
        removeOverlay();
        return;
      }
      if (!overlay) {
        overlay = doc.createElementNS(svgNS, "svg");
        overlay.setAttribute("class", "scene-fx");
        overlay.setAttribute("viewBox", "0 0 1600 900");
        overlay.setAttribute("preserveAspectRatio", "xMidYMid slice");
        overlay.setAttribute("aria-hidden", "true");
        overlay.innerHTML = draw("scene-fx-" + ++serial);
        syncTransform();
        stage.insertBefore(overlay, ring);
        transformObserver.observe(img, { attributeFilter: ["style"] });
      }

      // The player only changes this label when its playback flag changes,
      // including at the end and when the lesson pauses it for Cam or a tab switch.
      const playing = !toggle.hidden && toggle.textContent === "Tạm dừng";
      overlay.toggleAttribute("data-running", playing && inView && !panel?.hidden &&
        !doc.hidden && !window.BS?.coach?.isOpen());
    }

    function onLoad() {
      failed = false;
      update();
    }

    function onError() {
      // Reconcile the requested name before marking it failed so retries
      // remain clear of effects until a new source actually loads.
      name = imageName(img.src);
      failed = true;
      update();
    }

    function onClose(event) {
      if (event.target.id === "cam-panel") update();
    }

    const stateObserver = new MutationObserver(update);
    stateObserver.observe(img, { attributeFilter: ["src", "srcset"] });
    stateObserver.observe(stage, { attributeFilter: ["hidden"] });
    if (panel) stateObserver.observe(panel, { attributeFilter: ["hidden"] });
    stateObserver.observe(toggle, { childList: true, attributeFilter: ["hidden"] });
    const intersection = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    intersection.observe(stage);
    img.addEventListener("load", onLoad);
    img.addEventListener("error", onError);
    reduced.addEventListener("change", update);
    doc.addEventListener("visibilitychange", update);
    doc.addEventListener("bs:cam-open", update);
    doc.addEventListener("close", onClose, true);

    // The player also calls destroy() when the same host is mounted again.
    const destroy = api.destroy;
    api.destroy = function () {
      stateObserver.disconnect();
      intersection.disconnect();
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onError);
      reduced.removeEventListener("change", update);
      doc.removeEventListener("visibilitychange", update);
      doc.removeEventListener("bs:cam-open", update);
      doc.removeEventListener("close", onClose, true);
      removeOverlay();
      return destroy.call(this);
    };
    update();
  }

  window.BSSceneFX = { attach };
})();
