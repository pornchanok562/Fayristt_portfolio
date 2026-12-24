// Little extras (their ask, Dec 24): stars burst out where you click or tap, and the
// rocket from the boarding pass zips across the screen when you change page.
// Both are decoration only: they never block a click or delay a page change.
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

  // ---------- Rocket fly-by ----------
  const ROCKET =
    '<svg viewBox="0 0 24 24" width="40" height="40"><path d="M12 2c3.3 2.2 5 5.6 5 9.6 0 1.5-.3 3-.8 4.4H7.8c-.5-1.4-.8-2.9-.8-4.4C7 7.6 8.7 4.2 12 2Z" fill="#fff" stroke="#1d3557" stroke-width=".9"/><circle cx="12" cy="9.6" r="2" fill="#7cc8f2" stroke="#1d3557" stroke-width=".7"/><path d="M7.6 13.2 4.5 16.4l3.6.4M16.4 13.2l3.1 3.2-3.6.4" fill="#ff9ce3" stroke="#1d3557" stroke-width=".7" stroke-linejoin="round"/><path d="M10 17h4l-.7 3.6h-2.6Z" fill="#ffd36e"/></svg>';

  function flyBy(dir) {
    if (reduce.matches || typeof Element.prototype.animate !== "function") return;
    const ltr = dir >= 0; // forward: left to right; back: right to left
    const w = window.innerWidth;
    const h = window.innerHeight;
    const el = document.createElement("div");
    el.className = "fun-rocket";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<span class="fun-rocket-trail"></span>' + ROCKET;
    getLayer().appendChild(el);
    const y0 = h * (0.62 + Math.random() * 0.12);
    const y1 = h * (0.22 + Math.random() * 0.1);
    const x0 = ltr ? -80 : w + 80;
    const x1 = ltr ? w + 80 : -80;
    const tilt = ltr ? 62 : -62; // the rocket points the way it flies
    const a = el.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) rotate(${tilt}deg)` },
        { transform: `translate(${(x0 + x1) / 2}px, ${(y0 + y1) / 2 - 30}px) rotate(${tilt}deg)`, offset: 0.5 },
        { transform: `translate(${x1}px, ${y1}px) rotate(${tilt}deg)` }
      ],
      { duration: 850, easing: "cubic-bezier(0.45, 0, 0.35, 1)", fill: "forwards" }
    );
    a.onfinish = () => el.remove();
  }

  // Changing part on the projects page (js/hub.js tells us)
  window.addEventListener("fayristt:pagechange", (e) => flyBy(e.detail && e.detail.dir));

  // Opening another page of the site: remember it, and fly in on the new page,
  // so the page change itself is never held up
  const KEY = "fayristt-fly";
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || e.defaultPrevented) return;
    const href = a.getAttribute("href") || "";
    if (!/^[\w-]+\.html(?:[?#].*)?$/.test(href)) return;
    if (a.pathname === location.pathname) return; // same page: the hub handles it
    try { sessionStorage.setItem(KEY, "1"); } catch (err) {}
  });
  const arrive = () => {
    let go = false;
    try { go = sessionStorage.getItem(KEY) === "1"; sessionStorage.removeItem(KEY); } catch (err) {}
    if (go) setTimeout(() => flyBy(1), 120);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrive);
  else arrive();
})();
