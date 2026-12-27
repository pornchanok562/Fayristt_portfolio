// One long page (Dec 26): navbar highlight, entrance animations, and the role chooser (hidden for now).
// the navbar lights up the part you are looking at
(function () {
  const links = Array.from(document.querySelectorAll(".main-nav-item[data-op]"));
  const parts = ["home", "projects", "more-work", "profile"].map((id) => document.getElementById(id)).filter(Boolean);
  function light(id) {
    links.forEach((a) => {
      const on = a.dataset.op === id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      const img = a.querySelector(".main-nav-icon");
      const act = img && img.getAttribute("data-active-src"), def = img && img.getAttribute("data-default-src");
      if (img && act && def) img.src = on ? act : def;
    });
  }
  function onScroll() {
    const y = window.innerHeight * 0.35;
    let cur = "home";
    parts.forEach((p) => { if (p.getBoundingClientRect().top <= y) cur = p.id; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = "profile";
    light(cur);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
})();

// entrance animations, each plays once when its part scrolls into view
// (runs after main.js, and takes over its plain fade-up on these elements)
document.addEventListener("DOMContentLoaded", function () {
  if (!("IntersectionObserver" in window) || typeof Element.prototype.animate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("op-anim");
  const once = (el, fn, threshold) => {
    if (!el) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: threshold || 0.25 });
    io.observe(el);
  };
  const center = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const COLORS = ["#ff9ce3", "#f472d0", "#ffd36e", "#7cc8f2", "#e255b8"];
  function sparks(host, x, y, n, dist, cls) {
    for (let i = 0; i < n; i++) {
      const st = document.createElement("span");
      st.className = cls;
      const size = 6 + Math.random() * 10;
      st.style.cssText += `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${COLORS[i % COLORS.length]}`;
      host.appendChild(st);
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.4, d = dist * (0.6 + Math.random() * 0.6);
      st.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1) rotate(160deg)`, opacity: 0 }], { duration: 600 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => st.remove();
    }
  }

  // 0) Hero: the letters of the name bounce in, then a star sticker lands beside it
  const nameEl = document.getElementById("landing-name");
  if (nameEl) {
    const dot = nameEl.querySelector(".landing-name-dot");
    const word = nameEl.firstChild && nameEl.firstChild.nodeType === 3 ? nameEl.firstChild.textContent : "";
    if (word) {
      nameEl.setAttribute("aria-label", word.trim());
      const frag = document.createDocumentFragment();
      const letters = [];
      for (const ch of word) { const sp = document.createElement("span"); sp.className = "op-letter"; sp.setAttribute("aria-hidden", "true"); sp.textContent = ch; frag.appendChild(sp); letters.push(sp); }
      nameEl.replaceChild(frag, nameEl.firstChild);
      if (dot) letters.push(dot);
      const sticker = document.createElement("span");
      sticker.className = "op-sticker"; sticker.setAttribute("aria-hidden", "true");
      nameEl.appendChild(sticker);
      letters.forEach((l, i) => {
        l.style.display = "inline-block";
        l.animate([
          { transform: "translateY(-0.9em) scale(.6, 1.3)", opacity: 0 },
          { transform: "translateY(0) scale(1.25, .75)", opacity: 1, offset: .5 },
          { transform: "translateY(-0.18em) scale(.95, 1.05)", offset: .72 },
          { transform: "translateY(0) scale(1)", opacity: 1 }
        ], { duration: 520, delay: 120 + i * 45, easing: "ease-out", fill: "backwards" });
      });
      sticker.animate([
        { transform: "rotate(-30deg) scale(0)", opacity: 0 },
        { transform: "rotate(22deg) scale(1.35, .7)", opacity: 1, offset: .55 },
        { transform: "rotate(10deg) scale(.9, 1.12)", offset: .78 },
        { transform: "rotate(14deg) scale(1)", opacity: 1 }
      ], { duration: 460, delay: 120 + letters.length * 45 + 160, easing: "ease-out", fill: "backwards" });
    }
  }

  // 0b) Hero space scene (desktop): it pops in once the name has landed
  const space = document.querySelector(".op-space svg");
  if (space && space.getBoundingClientRect().width > 0) {
    space.animate([
      { opacity: 0, transform: "translateY(30px) scale(.85) rotate(-6deg)" },
      { opacity: 1, transform: "translateY(-4px) scale(1.03) rotate(1deg)", offset: .7 },
      { opacity: 1, transform: "none" }
    ], { duration: 900, delay: 500, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "backwards" });
  }

  // 1) Project: the folder wiggles, opens, cards pop out with squash and stretch, then tape lands
  const folder = document.querySelector(".op-folder");
  const fimg = folder && folder.querySelector("img");
  const firstGrid = document.querySelector("#projects .project-grid");
  const cards = firstGrid ? Array.from(firstGrid.querySelectorAll(".project-card")) : [];
  const later = Array.from(document.querySelectorAll("#projects .project-card")).filter((c) => !cards.includes(c));
  const tapes = cards.map((c) => { c.classList.add("op-has-tape"); const t = document.createElement("span"); t.className = "op-tape"; t.setAttribute("aria-hidden", "true"); c.appendChild(t); return t; });
  cards.concat(later).forEach((c) => { c.classList.remove("reveal"); c.classList.add("op-wait"); });
  tapes.forEach((t) => t.classList.add("op-wait"));
  folder && folder.classList.add("op-wait");
  once(firstGrid, () => {
    folder.classList.remove("op-wait");
    folder.animate([
      { transform: "scale(.4)", opacity: 0 },
      { transform: "scale(1.1)", opacity: 1, offset: .25 },
      { transform: "scale(1) rotate(-9deg)", offset: .4 },
      { transform: "rotate(8deg)", offset: .55 },
      { transform: "rotate(-6deg)", offset: .7 },
      { transform: "rotate(4deg)", offset: .85 },
      { transform: "rotate(0)", opacity: 1 }
    ], { duration: 520, easing: "ease-in-out" });
    setTimeout(() => {
      if (fimg && fimg.dataset.open) fimg.src = fimg.dataset.open;
      folder.animate([{ transform: "scale(1)" }, { transform: "scale(1.18, .82)" }, { transform: "scale(.95, 1.06)" }, { transform: "scale(1)" }], { duration: 300 });
      const from = center(folder);
      cards.forEach((c, i) => {
        const to = center(c);
        const dx = from.x - to.x, dy = from.y - to.y;
        c.classList.remove("op-wait");
        c.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(.1)`, opacity: 0 },
          { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 40}px) scale(.8, 1.15)`, opacity: 1, offset: .45 },
          { transform: "translate(0, 0) scale(1.1, .88)", offset: .72 },
          { transform: "translate(0, -6px) scale(.97, 1.04)", offset: .86 },
          { transform: "translate(0, 0) scale(1)", opacity: 1 }
        ], { duration: 620, delay: i * 120, easing: "ease-out", fill: "backwards" });
        const t = tapes[i];
        setTimeout(() => {
          t.classList.remove("op-wait");
          const base = (i % 2) ? "rotate(4deg)" : "rotate(-3deg)";
          t.animate([
            { transform: `translateY(-26px) ${base} scale(1.5)`, opacity: 0 },
            { transform: `translateY(2px) ${base} scale(.95, 1.1)`, opacity: 1, offset: .7 },
            { transform: `translateY(0) ${base} scale(1)`, opacity: 1 }
          ], { duration: 280, easing: "ease-out" });
        }, 560 + i * 120);
      });
    }, 460);
  }, 0.2);
  later.forEach((c) => once(c, () => {
    c.classList.remove("op-wait");
    c.animate([{ transform: "translateY(24px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "ease-out" });
  }, 0.2));

  // 2) More Work: a pink star burst, then a clothesline: the string draws across,
  //    and each work hangs down on a wooden peg, swings, and settles
  const mw = document.getElementById("more-work");
  const mwTitle = document.getElementById("hub-morework-title");
  if (getComputedStyle(mw).position === "static") mw.style.position = "relative";
  once(mwTitle, () => {
    const hr = mw.getBoundingClientRect(), r = mwTitle.getBoundingClientRect();
    sparks(mw, r.left - hr.left + Math.min(r.width, 220) + 18, r.top - hr.top + r.height / 2, 14, 80, "op-burst-star");
  }, 0.6);
  document.querySelectorAll("#more-work .mw-row").forEach((row) => {
    const items = Array.from(row.querySelectorAll(".mw-item"));
    if (!items.length) return;
    const line = document.createElement("span");
    line.className = "op-line"; line.setAttribute("aria-hidden", "true");
    row.prepend(line);
    const fit = () => { line.style.width = row.scrollWidth + "px"; };
    fit(); window.addEventListener("resize", fit);
    items.forEach((it) => {
      const peg = document.createElement("span");
      peg.className = "op-peg"; peg.setAttribute("aria-hidden", "true");
      it.appendChild(peg);
      it.classList.remove("reveal"); it.classList.add("op-wait");
    });
    line.classList.add("op-wait");
    once(row, () => {
      fit();
      line.classList.remove("op-wait");
      line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 380, easing: "ease-out" });
      items.forEach((it, i) => {
        const dir = i % 2 ? -1 : 1;
        it.classList.remove("op-wait");
        it.animate([
          { transform: `translateY(-60px) rotate(${-14 * dir}deg)`, opacity: 0 },
          { transform: `translateY(4px) rotate(${9 * dir}deg)`, opacity: 1, offset: .35 },
          { transform: `translateY(0) rotate(${-5 * dir}deg)`, offset: .58 },
          { transform: `rotate(${2.5 * dir}deg)`, offset: .78 },
          { transform: "rotate(0)", opacity: 1 }
        ], { duration: 900, delay: 220 + Math.min(i, 6) * 70, easing: "ease-out", fill: "backwards" }).onfinish = () => it.classList.add("op-hung");
      });
    }, 0.2);
  });

  // 2b) Profile Highlights: the numbers count up from 0 when they come into view
  document.querySelectorAll(".pf-hl-big").forEach((el) => {
    const final = el.textContent;
    if (!/\d/.test(final)) return;
    el.setAttribute("aria-label", final);
    el.style.fontVariantNumeric = "tabular-nums";
    const parts = final.split(/(\d[\d,]*)/); // keeps "Top ", "+", " of " as they are
    const render = (t) => parts.map((pt) => {
      if (!/^\d[\d,]*$/.test(pt)) return pt;
      const n = parseInt(pt.replace(/,/g, ""), 10);
      const v = Math.round(n * t);
      return pt.includes(",") ? v.toLocaleString("en-US") : String(v);
    }).join("");
    el.textContent = render(0);
    once(el, () => {
      const start = performance.now(), dur = 1000;
      const step = (now) => {
        const k = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - k, 3);
        el.textContent = k < 1 ? render(eased) : final;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, 0.6);
  });

  // 3) Profile: the pass prints out of the slot, the stamp lands with sparks, the rocket wobbles
  const wrap = document.getElementById("profile-pass");
  const pass = wrap && wrap.querySelector(".pass");
  const stamp = wrap && wrap.querySelector(".op-stamp");
  const rocket = wrap && wrap.querySelector(".pass-rocket");
  if (pass && stamp) {
    pass.classList.add("op-wait"); stamp.classList.add("op-wait");
    once(wrap, () => {
      pass.classList.remove("op-wait");
      pass.animate([
        { clipPath: "inset(0 0 100% 0)", transform: "translateY(-40px)" },
        { clipPath: "inset(0 0 55% 0)", transform: "translateY(-20px)", offset: .45 },
        { clipPath: "inset(0 0 52% 0)", transform: "translateY(-19px)", offset: .55 },
        { clipPath: "inset(0 0 0 0)", transform: "translateY(0)" }
      ], { duration: 700, easing: "ease-out" });
      setTimeout(() => {
        stamp.classList.remove("op-wait");
        stamp.animate([{ transform: "rotate(-12deg) scale(2.4)", opacity: 0 }, { transform: "rotate(-12deg) scale(.9)", opacity: 1, offset: .65 }, { transform: "rotate(-12deg) scale(1)", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.34,1.56,.64,1)" });
        setTimeout(() => {
          const wr = wrap.getBoundingClientRect(), sr = stamp.getBoundingClientRect();
          sparks(wrap, sr.left - wr.left + sr.width / 2, sr.top - wr.top + sr.height / 2, 12, 60, "op-spark");
          wrap.animate([{ transform: "none" }, { transform: "translate(2px,1px)" }, { transform: "translate(-2px,-1px)" }, { transform: "none" }], { duration: 260 });
          if (rocket) rocket.animate([
            { transform: "rotate(90deg)" }, { transform: "rotate(74deg) translateY(-2px)" }, { transform: "rotate(104deg)" },
            { transform: "rotate(82deg)" }, { transform: "rotate(96deg)" }, { transform: "rotate(90deg)" }
          ], { duration: 700, easing: "ease-in-out" });
        }, 240);
      }, 680);
    }, 0.35);
  }
});

// "Looking for" chooser. Nothing is hidden: the matching work moves first,
// and the line under each card speaks to that role. The choice is remembered.
document.addEventListener("DOMContentLoaded", function () {
  const panel = document.querySelector(".op-look");
  const grid = document.querySelector("#projects .project-grid");
  if (!grid || !panel || panel.hidden) return; // kept hidden for now (their ask, Dec 26)
  const card = (page) => grid.querySelector(`.project-card[href="${page}"]`);
  const DATA = {
    "peterplan.html": {
      all: "Course planner for KMUTT students. 5 students tested it and found the planner easy to use.",
      ux: "A student survey, personas and a usability test with 5 students shaped the design.",
      ba: "Stakeholders, functional and non-functional requirements, and use case diagrams."
    },
    "glaigan.html": {
      all: "Neighbor help app built from 19 student interviews, made in The Hatch incubation program.",
      ux: "19 student interviews, a persona and a journey map led the redesign.",
      ba: "A business model and a points system for asking and helping."
    },
    "kongkrai.html": {
      all: "Canteen food queue website with a live queue, so diners stop walking back to check.",
      ux: "A customer persona and journey map, then mobile and desktop queue screens.",
      ba: "Features and a task flow for customers and sellers, from order to pickup."
    }
  };
  const ORDER = { all: ["peterplan.html", "glaigan.html", "kongkrai.html"], ux: ["glaigan.html", "kongkrai.html", "peterplan.html"], ba: ["peterplan.html", "glaigan.html", "kongkrai.html"] };
  const NAMES = { ux: "Design & Experience", ba: "Business & Product" };
  const btns = Array.from(document.querySelectorAll(".op-look-btn"));
  const text = document.querySelector(".op-look-text");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function apply(look, animate) {
    const cards = ORDER[look].map(card).filter(Boolean);
    const before = new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
    cards.forEach((c) => grid.appendChild(c));
    // rest of the grid (if any) stays after the three
    if (animate && !reduce && typeof Element.prototype.animate === "function") {
      cards.forEach((c) => {
        const a = before.get(c), b = c.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (dx || dy) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0) scale(1.03)", offset: .8 }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.3,.9,.4,1.1)" });
      });
    }
    Object.keys(DATA).forEach((page) => {
      const c = card(page); if (!c) return;
      const line = c.querySelector(".op-outcome"); if (!line) return;
      const next = DATA[page][look];
      if (line.textContent === next) return;
      if (animate && !reduce) { line.classList.add("is-swapping"); setTimeout(() => { line.textContent = next; line.classList.remove("is-swapping"); }, 200); }
      else line.textContent = next;
    });
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.look === look)));
    text.textContent = look === "all" ? "" : `Showing ${NAMES[look]} work first. Every project is still here.`;
    try { localStorage.setItem("fayristt-look", look); } catch (e) {}
  }
  btns.forEach((b) => b.addEventListener("click", () => apply(b.dataset.look, true)));
  let saved = "all";
  try { saved = localStorage.getItem("fayristt-look") || "all"; } catch (e) {}
  if (!ORDER[saved]) saved = "all";
  apply(saved, false);
});

// Hero space scene: with reduced motion, the rocket waits mid-flight instead of moving
document.addEventListener("DOMContentLoaded", function () {
  const svg = document.querySelector(".op-space svg");
  if (!svg || !window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof svg.pauseAnimations === "function") { svg.setCurrentTime(3); svg.pauseAnimations(); }
});
