// Little extras (their ask, Dec 24): stars burst out where you click or tap.
// Decoration only: it never blocks a click. (The rocket fly-by on page change was
// taken out at their ask, Dec 24.)
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const COLORS = ["#ff9ce3", "#f472d0", "#ffd36e", "#7cc8f2", "#ffffff"];

  // ---------- Star burst ----------
  let layer = null;
  function getLayer() {
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "fun-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
    }
    return layer;
  }

  let lastBurst = 0;
  function burst(x, y) {
    if (reduce.matches || typeof Element.prototype.animate !== "function") return;
    const now = performance.now();
    if (now - lastBurst < 90) return; // fast double taps: one burst
    lastBurst = now;
    const host = getLayer();
    const n = 9;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.className = "fun-star";
      const size = 7 + Math.random() * 9;
      s.style.width = s.style.height = size.toFixed(1) + "px";
      s.style.left = x + "px";
      s.style.top = y + "px";
      s.style.background = COLORS[i % COLORS.length];
      host.appendChild(s);
      const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.6;
      const dist = 34 + Math.random() * 38;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 10;
      const spin = (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 180);
      const ms = 650 + Math.random() * 450;
      const a = s.animate(
        [
          { transform: "translate(-50%, -50%) scale(0.2) rotate(0deg)", opacity: 1 },
          { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy * 0.7}px)) scale(1) rotate(${spin * 0.6}deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 18}px)) scale(0.4) rotate(${spin}deg)`, opacity: 0 }
        ],
        { duration: ms, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "forwards" }
      );
      a.onfinish = () => s.remove();
    }
  }

  document.addEventListener(
    "click",
    (e) => {
      // a click made with the keyboard has no spot to burst from
      if (!e.isTrusted || (e.clientX === 0 && e.clientY === 0 && e.detail === 0)) return;
      // scratching the ticket is a drag, leave it clean
      if (e.target.closest && e.target.closest(".scratch-canvas")) return;
      burst(e.clientX, e.clientY);
    },
    { passive: true, capture: true }
  );

})();
