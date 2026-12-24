// One long page: Project, then More Work, then Profile (their ask, Dec 24).
// Scrolling stays the browser's own, so nothing fights touch momentum on a phone.
// This file only: lights the right navbar item, keeps the address and tab title in step,
// and lets each part slide up a little as it comes into view.
(function () {
  const sections = Array.from(document.querySelectorAll(".hub-section"));
  if (!sections.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const links = Array.from(document.querySelectorAll(".main-nav-item[data-hub-link]"));
  const byId = new Map(links.map((a) => [a.dataset.hubLink, a]));
  let current = null;
  let lockUntil = 0; // after a navbar tap, keep that item lit while the page glides there

  function setActive(id, writeHash) {
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      const on = a.dataset.hubLink === id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
      const img = a.querySelector(".main-nav-icon");
      const activeSrc = img && img.getAttribute("data-active-src");
      const defaultSrc = img && img.getAttribute("data-default-src");
      if (img && activeSrc && defaultSrc) img.src = on ? activeSrc : defaultSrc;
    });
    const sec = document.getElementById(id);
    if (sec && sec.dataset.title) document.title = sec.dataset.title;
    if (writeHash && history.replaceState) {
      const url = id === "projects" ? location.pathname + location.search : "#" + id;
      // Keep a shelf link like #poster as it is while still inside More Work
      const hid = location.hash.slice(1);
      const inner = hid && hid !== id ? document.getElementById(hid) : null;
      const inside = inner && sec && sec.contains(inner);
      if (!inside) history.replaceState(null, "", url);
    }
  }

  // The part whose top has passed the line ~35% down the screen is the one being read.
  // At the very bottom, Profile wins even if it is short.
  function pick() {
    const line = window.innerHeight * 0.35;
    let id = sections[0].id;
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= line) id = s.id;
    }
    const doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) id = sections[sections.length - 1].id;
    return id;
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (Date.now() < lockUntil) return;
      setActive(pick(), true);
    });
  }

  // Navbar: tap still goes to that part, as before. The page glides there (smooth scroll in CSS).
  links.forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.dataset.hubLink;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      lockUntil = Date.now() + 900;
      setActive(id, false);
      if (id === "projects") window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      else target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      if (history.pushState) history.pushState(null, "", id === "projects" ? location.pathname : "#" + id);
      a.blur();
    });
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (byId.has(id)) { lockUntil = Date.now() + 900; setActive(id, false); }
  });

  // Opened at #more-work or #profile (old links land here too): go to that part once pictures settle.
  const startHash = location.hash.slice(1);
  if (startHash && document.getElementById(startHash)) {
    const goStart = () => {
      const el = document.getElementById(startHash);
      if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
    };
    if (document.readyState === "complete") goStart();
    else window.addEventListener("load", goStart, { once: true });
    if (byId.has(startHash)) setActive(startHash, false);
  }
  if (!current) setActive(pick(), false);

  // Slide-up as the next part arrives
  if (reduceMotion || !("IntersectionObserver" in window)) return;
  const risers = [];
  sections.forEach((s, i) => {
    if (i === 0) return; // the first part is already on screen
    s.querySelectorAll(":scope > .project-container > *, :scope > .profile-container > *").forEach((el, k) => {
      if (k > 3) return;
      el.classList.add("hub-rise");
      el.style.setProperty("--rise-delay", k * 80 + "ms");
      risers.push(el);
    });
  });
  document.documentElement.classList.add("hub-anim");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.01 }
  );
  risers.forEach((el) => {
    // Anything already above the screen (opened lower down) shows at once
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in");
    else io.observe(el);
  });

  // Keep-scrolling cue: the arrow fills as the next part gets near
  const cues = Array.from(document.querySelectorAll("[data-hub-next]"));
  function cueTick() {
    const vh = window.innerHeight;
    cues.forEach((c) => {
      const r = c.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.6)));
      c.style.setProperty("--pull", p.toFixed(3));
    });
  }
  let cueTicking = false;
  window.addEventListener("scroll", () => {
    if (cueTicking) return;
    cueTicking = true;
    requestAnimationFrame(() => { cueTicking = false; cueTick(); });
  }, { passive: true });
  cueTick();
})();
