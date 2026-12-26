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

// Case study pages: a pink highlighter draws under each section heading as you reach it (Dec 26)
(function () {
  const heads = document.querySelectorAll(".case-section-heading");
  if (!heads.length) return;
  heads.forEach((h) => {
    if (h.querySelector(".op-hl")) return;
    const span = document.createElement("span");
    span.className = "op-hl";
    while (h.firstChild) span.appendChild(h.firstChild);
    h.appendChild(span);
  });
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("op-hl-anim");
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-on"); io.unobserve(e.target); }
  }), { threshold: 1, rootMargin: "0px 0px -15% 0px" });
  document.querySelectorAll(".op-hl").forEach((el) => io.observe(el));
})();

// Footer: a Copy button beside Email; it says "Copied!" with a star (Dec 26)
(function () {
  document.querySelectorAll('.site-footer a[data-link="email"]').forEach((link) => {
    if (link.parentElement.querySelector(".op-copy")) return;
    const address = (link.getAttribute("href") || "").replace(/^mailto:/, "");
    if (!address) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "op-copy";
    btn.setAttribute("aria-label", "Copy email address");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>Copy</span><span class="op-copied" role="status" aria-live="polite"></span>';
    link.insertAdjacentElement("afterend", btn);
    const label = btn.querySelector(".op-copied");
    let timer = null;
    btn.addEventListener("click", async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(address); ok = true; }
      catch (e) {
        const ta = document.createElement("textarea");
        ta.value = address; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
        ta.remove();
      }
      label.textContent = ok ? "Copied!" : address;
      btn.classList.add("is-copied");
      clearTimeout(timer);
      timer = setTimeout(() => { btn.classList.remove("is-copied"); setTimeout(() => { label.textContent = ""; }, 250); }, ok ? 1600 : 4000);
    });
  });
})();
