// Project, More Work and Profile as three pages you can scroll between (their ask, Dec 24).
// One part shows at a time. At the end of a part the page holds: keep scrolling (or pulling
// with a finger) against some resistance until the ring fills, then the next part bounces in
// as a new page. Pulling down at the top of a part goes back the same way.
// The navbar still jumps straight to each part.
(function () {
  const sections = Array.from(document.querySelectorAll(".hub-section"));
  if (!sections.length) return;
  const ids = sections.map((s) => s.id);
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const links = Array.from(document.querySelectorAll(".main-nav-item[data-hub-link]"));

  const THRESHOLD_WHEEL = 520; // wheel/trackpad distance to pass a part's end
  const THRESHOLD_TOUCH = 150; // finger distance (px) to pass a part's end, summed over quick swipes
  const HOLD_MS = 320; // the page "holds" this long at the end before pulling counts
  const RESIST = 0.32; // how far the page moves for each unit of pull

  let current = null;
  let busy = false; // during a transition

  root.classList.add("hub-paged");

  // ---------- Small "back" cue at the top, shown while pulling down ----------
  const backCue = document.createElement("div");
  backCue.className = "hub-pull-back";
  backCue.setAttribute("aria-hidden", "true");
  backCue.innerHTML = '<span class="hub-pull-back-ring"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="hub-pull-back-text">Back to <b></b></span>';
  document.body.appendChild(backCue);

  const titleOf = (id) => {
    const a = links.find((l) => l.dataset.hubLink === id);
    const label = a && a.querySelector(".main-nav-label");
    return label ? label.textContent.trim() : id;
  };

  function lightNav(id) {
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
  }

  function partOf(el) {
    return el && el.closest ? el.closest(".hub-section") : null;
  }

  function jumpTo(y) {
    const was = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto"; // jump, not glide (the page's CSS asks for smooth)
    try { window.scrollTo({ top: y, left: 0, behavior: "instant" }); }
    catch (err) { window.scrollTo(0, y); }
    root.style.scrollBehavior = was;
  }

  function scrollMarginOf(el) {
    const m = parseFloat(getComputedStyle(el).scrollMarginTop);
    return isNaN(m) ? 0 : m;
  }

  // Show one part. dir: 1 = came from the part above, -1 = from below, 0 = no animation.
  function show(id, opts) {
    opts = opts || {};
    const next = document.getElementById(id);
    if (!next || !next.classList.contains("hub-section")) return;
    const prev = current ? document.getElementById(current) : null;
    const dir = opts.dir || 0;

    const finish = () => {
      // Show the new part invisibly first, put it at the right place, then reveal it.
      // (Before this, the new part could flash at the old scroll spot, then jump.)
      next.classList.add("hub-pre");
      sections.forEach((s) => {
        const on = s === next;
        s.classList.toggle("is-current", on);
        s.classList.remove("hub-leave", "hub-leave--up", "hub-leave--down");
        s.style.transform = "";
        if (on) s.removeAttribute("aria-hidden");
        else s.setAttribute("aria-hidden", "true");
      });
      current = id;
      document.body.dataset.part = id;
      lightNav(id);
      if (next.dataset.title) document.title = next.dataset.title;
      resetPull(true);

      const land = () => {
        if (opts.target && opts.target !== next) {
          jumpTo(opts.target.getBoundingClientRect().top + window.scrollY - scrollMarginOf(opts.target));
        } else if (opts.atBottom) {
          jumpTo(root.scrollHeight - window.innerHeight);
        } else {
          jumpTo(0);
        }
      };
      const wanted = () =>
        opts.target && opts.target !== next
          ? null
          : opts.atBottom
          ? Math.max(0, root.scrollHeight - window.innerHeight)
          : 0;
      land();

      let tries = 0;
      const reveal = () => {
        const w = wanted();
        if (w !== null && Math.abs(window.scrollY - w) > 2 && tries++ < 12) {
          land();
          requestAnimationFrame(reveal);
          return;
        }
        next.classList.remove("hub-pre");
        if (dir && !opts.noEnter) {
          next.classList.remove("hub-enter--up", "hub-enter--down");
          void next.offsetWidth; // restart the animation
          next.classList.add(dir > 0 ? "hub-enter--up" : "hub-enter--down");
          setTimeout(() => next.classList.remove("hub-enter--up", "hub-enter--down"), 800);
        }
        // let the page's own code start clips and slideshows in the new part
        window.dispatchEvent(new Event("scroll"));
        setTimeout(() => { busy = false; }, dir ? 560 : 0);
      };
      requestAnimationFrame(() => requestAnimationFrame(reveal));
    };

    if (opts.history !== false && history.pushState) {
      const url = "#" + (opts.hash || id);
      if (location.hash !== url) history[opts.replace ? "replaceState" : "pushState"](null, "", url);
    }

    if (prev && prev !== next && dir) {
      busy = true;
      window.dispatchEvent(new CustomEvent("fayristt:pagechange", { detail: { dir } }));
      prev.classList.add("hub-leave", dir > 0 ? "hub-leave--up" : "hub-leave--down");
      setTimeout(finish, reduceMotion ? 160 : 240);
    } else {
      finish();
    }
  }

  // ---------- Pull at the ends ----------
  let pull = 0; // + toward the next part, - toward the previous one
  let quietUntil = 0; // ignore wheel input until then (momentum after a page change)
  let lastInput = 0;
  let edgeSince = { bottom: 0, top: 0 };

  // iPhone Safari: the toolbar grows and shrinks at the ends of a page and scroll
  // positions can be fractions, so allow some slack and use the visible height.
  const viewH = () => Math.max(window.innerHeight, window.visualViewport ? window.visualViewport.height : 0);
  const maxScroll = () => Math.max(root.scrollHeight, document.body.scrollHeight) - viewH();
  const atBottom = () => window.scrollY >= maxScroll() - 12;
  const atTop = () => window.scrollY <= 4;
  const idx = () => ids.indexOf(current);
  const blocked = () =>
    busy ||
    document.body.classList.contains("mw-locked") ||
    document.body.classList.contains("zoom-locked") ||
    !!document.querySelector("dialog[open]");

  function cueFor(id) {
    const sec = document.getElementById(id);
    return sec ? sec.querySelector("[data-hub-next]") : null;
  }

  function paint(threshold) {
    const sec = document.getElementById(current);
    if (!sec) return;
    const p = Math.max(-1, Math.min(1, pull / threshold));
    // the part leans against the pull, like it is stuck for a moment
    sec.style.transform = p ? `translateY(${(-pull * RESIST).toFixed(1)}px)` : "";
    const cue = cueFor(current);
    if (cue) {
      cue.style.setProperty("--pull", Math.max(0, p).toFixed(3));
      cue.classList.toggle("is-pulling", p > 0.02);
    }
    const back = Math.max(0, -p);
    backCue.style.setProperty("--pull", back.toFixed(3));
    backCue.classList.toggle("is-on", back > 0.02);
    if (back > 0.02 && idx() > 0) backCue.querySelector("b").textContent = titleOf(ids[idx() - 1]);
  }

  function resetPull(instant) {
    const sec = current && document.getElementById(current);
    pull = 0;
    if (sec && !instant) {
      sec.classList.add("hub-spring");
      setTimeout(() => sec.classList.remove("hub-spring"), 450);
    }
    paint(1);
  }

  function tryPass(threshold) {
    if (Math.abs(pull) >= threshold) quietUntil = performance.now() + 900;
    if (pull >= threshold && idx() < ids.length - 1) {
      show(ids[idx() + 1], { dir: 1 });
      return true;
    }
    if (pull <= -threshold && idx() > 0) {
      show(ids[idx() - 1], { dir: -1, atBottom: true });
      return true;
    }
    return false;
  }

  // Mouse wheel and trackpad
  let springTimer = null;
  window.addEventListener(
    "wheel",
    (e) => {
      const now = performance.now();
      if (busy || now < quietUntil) {
        // a page change is running, or the scroll that caused it is still coasting:
        // keep it from scrolling the new page
        e.preventDefault();
        if (!busy) quietUntil = now + 180;
        return;
      }
      if (blocked() || e.ctrlKey) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const canNext = idx() < ids.length - 1;
      const canPrev = idx() > 0;

      if (dy > 0 && canNext && atBottom()) {
        if (!edgeSince.bottom) edgeSince.bottom = now;
        if (now - edgeSince.bottom < HOLD_MS) return; // hold for a moment first
        if (pull < 0) pull = 0;
        pull += Math.min(dy, 80);
      } else if (dy < 0 && canPrev && atTop()) {
        if (!edgeSince.top) edgeSince.top = now;
        if (now - edgeSince.top < HOLD_MS) return;
        if (pull > 0) pull = 0;
        pull += Math.max(dy, -80);
      } else {
        if (!atBottom()) edgeSince.bottom = 0;
        if (!atTop()) edgeSince.top = 0;
        if (pull) resetPull(false);
        return;
      }
      lastInput = now;
      e.preventDefault();
      if (!tryPass(THRESHOLD_WHEEL)) paint(THRESHOLD_WHEEL);
      clearTimeout(springTimer);
      // let go (no more wheel): spring back
      springTimer = setTimeout(() => {
        if (performance.now() - lastInput >= 220 && pull) resetPull(false);
      }, 240);
    },
    { passive: false }
  );

  window.addEventListener(
    "scroll",
    () => {
      if (!atBottom()) edgeSince.bottom = 0;
      if (!atTop()) edgeSince.top = 0;
    },
    { passive: true }
  );

  // Fingers (iPhone and other touch screens)
  // On a real phone people swipe in short flicks, not one long drag, so the pull is
  // added up over flicks that come close together, and a fast flick counts extra.
  // It springs back only after the finger has stayed off for a moment.
  let t = null;
  let touchSpring = null;
  const TOUCH_SPRING_MS = 700;

  window.addEventListener(
    "touchstart",
    (e) => {
      if (busy) { t = null; return; }
      if (blocked() || e.touches.length !== 1) { t = null; return; }
      if (e.target.closest && e.target.closest(".scratch-canvas")) { t = null; return; } // scratching, not paging
      const p = e.touches[0];
      clearTimeout(touchSpring);
      // carry on from the last flick if we are still at the same end
      let base = 0;
      if (pull > 0 && atBottom()) base = pull;
      else if (pull < 0 && atTop()) base = pull;
      else if (pull) { pull = 0; paint(1); }
      t = { x: p.clientX, y: p.clientY, anchor: null, dirLock: null, base, moves: [] };
    },
    { passive: true }
  );

  window.addEventListener(
    "touchmove",
    (e) => {
      if (busy) { if (e.cancelable) e.preventDefault(); return; }
      if (!t || blocked()) return;
      const p = e.touches[0];
      const dx = p.clientX - t.x;
      const dy = p.clientY - t.y;
      if (!t.dirLock) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        t.dirLock = Math.abs(dy) > Math.abs(dx) ? "y" : "x";
      }
      if (t.dirLock !== "y") return; // sideways swipes on shelves stay as they are

      const up = dy < 0; // finger moving up = going down the page
      const canNext = idx() < ids.length - 1;
      const canPrev = idx() > 0;
      if (t.anchor === null) {
        // start pulling only once the page is already at its end
        if (up && canNext && atBottom()) { t.anchor = p.clientY; t.edge = 1; }
        else if (!up && canPrev && atTop()) { t.anchor = p.clientY; t.edge = -1; }
        else return;
        if (t.base * t.edge < 0) t.base = 0;
      }
      const d = t.anchor - p.clientY; // + = toward next
      if (d * t.edge < 0) {
        // finger went back the other way: let the page scroll normally again
        if (pull) { pull = 0; paint(1); }
        t.anchor = null;
        t.base = 0;
        return;
      }
      if (e.cancelable) e.preventDefault(); // hold the page still while pulling
      pull = t.base + d;
      t.moves.push({ y: p.clientY, at: performance.now() });
      if (t.moves.length > 6) t.moves.shift();
      paint(THRESHOLD_TOUCH);
    },
    { passive: false }
  );

  const endTouch = () => {
    if (!t) return;
    const was = t;
    t = null;
    if (busy || !pull) return;
    // a fast flick at the end counts extra
    const m = was.moves;
    if (m.length >= 2) {
      const first = m[0], last = m[m.length - 1];
      const ms = Math.max(1, last.at - first.at);
      const v = (first.y - last.y) / ms; // px per ms, + = toward next
      if (performance.now() - last.at < 120 && Math.abs(v) > 0.5 && v * pull > 0) {
        pull += Math.sign(pull) * Math.min(60, Math.abs(v) * 40);
      }
    }
    if (tryPass(THRESHOLD_TOUCH)) return;
    paint(THRESHOLD_TOUCH);
    clearTimeout(touchSpring);
    touchSpring = setTimeout(() => { if (!t && pull && !busy) resetPull(false); }, TOUCH_SPRING_MS);
  };
  window.addEventListener("touchend", endTouch, { passive: true });
  window.addEventListener("touchcancel", endTouch, { passive: true });

  // ---------- Navbar, cues and links ----------
  links.forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.dataset.hubLink;
      if (!document.getElementById(id)) return;
      e.preventDefault();
      a.blur();
      if (id === current) {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        return;
      }
      show(id, { dir: ids.indexOf(id) > idx() ? 1 : -1 });
    });
  });

  document.querySelectorAll("[data-hub-next]").forEach((cue) => {
    cue.addEventListener("click", (e) => {
      e.preventDefault();
      const i = idx();
      if (i < ids.length - 1) show(ids[i + 1], { dir: 1 });
    });
  });

  // Any other link to #something on this page (footer, More Work shelf links)
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.matches(".main-nav-item[data-hub-link], [data-hub-next], [data-back-to-top]")) return;
    const href = a.getAttribute("href");
    const m = href && href.match(/^(?:project\.html)?#([\w-]+)$/);
    if (!m) return;
    const el = document.getElementById(m[1]);
    const part = el && (el.classList.contains("hub-section") ? el : partOf(el));
    if (!part) return;
    e.preventDefault();
    if (part.id === current) {
      (el === part ? window.scrollTo({ top: 0, behavior: "smooth" }) : el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }));
      if (history.replaceState) history.replaceState(null, "", "#" + m[1]);
      return;
    }
    show(part.id, { dir: ids.indexOf(part.id) > idx() ? 1 : -1, target: el, hash: m[1] });
  });

  // Back to top in the footer: top of the part you are on
  document.querySelectorAll("[data-back-to-top]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    })
  );

  // Browser back / forward between parts
  function fromHash(animate) {
    const h = location.hash.slice(1);
    const el = h && document.getElementById(h);
    const part = el ? (el.classList.contains("hub-section") ? el : partOf(el)) : null;
    const id = part ? part.id : ids[0];
    if (id === current && el && el !== part) { el.scrollIntoView({ behavior: "auto", block: "start" }); return; }
    if (id === current) return;
    show(id, { dir: animate && current ? (ids.indexOf(id) > idx() ? 1 : -1) : 0, target: el, history: false });
  }
  window.addEventListener("popstate", () => fromHash(true));

  // First view: the part the address points at (old more-work.html / profile.html links land here)
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  fromHash(false);
  if (!current) show(ids[0], { history: false });
  // pictures above an inner anchor can shift it; land again once everything has loaded
  window.addEventListener("load", () => {
    const h = location.hash.slice(1);
    const el = h && document.getElementById(h);
    if (el && !el.classList.contains("hub-section")) el.scrollIntoView({ block: "start" });
  }, { once: true });
})();
