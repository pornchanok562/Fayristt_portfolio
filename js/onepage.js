// One long page (Dec 26): navbar highlight, entrance animations, and the role chooser (open since Dec 31, 3 roles).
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

  // 2) More Work: plain shelves that fade up as before (their pick Dec 28, no clothesline)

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
// Opened Dec 31 with 3 roles (their ask, with the card order for each role):
//   Design & Experience: PeterPlan, Glaigan, KongKrai, then Data
//   Business & Product:  Glaigan, PeterPlan, KongKrai, then Data
//   Data & Insights:     Banking, TEDx (Data section moves up), then Glaigan, PeterPlan, KongKrai
// Cards stay inside their own section (UX Research & Design / Data); for Data the
// whole Data section moves above the product one.
document.addEventListener("DOMContentLoaded", function () {
  const panel = document.querySelector(".op-look");
  const root = document.querySelector("#projects");
  if (!root || !panel || panel.hidden) return;
  const card = (id) => root.querySelector(`.project-card[data-look-id="${id}"]`);
  const section = (name) => root.querySelector(`[data-look-section="${name}"]`);
  const DATA = {
    peterplan: {
      all: "Course planner for KMUTT students. 5 students tested it and found the planner easy to use.",
      ux: "A student survey, personas and a usability test with 5 students shaped the design.",
      ba: "Stakeholders, functional and non-functional requirements, and use case diagrams.",
      data: "A survey of 144 students and a usability test with 5 students backed each design choice."
    },
    glaigan: {
      all: "Neighbor help app built from 19 student interviews, made in The Hatch incubation program.",
      ux: "19 student interviews, a persona and a journey map led the redesign.",
      ba: "A business model and a points system for asking and helping.",
      data: "19 student interviews turned into the insights behind the redesign."
    },
    kongkrai: {
      all: "Canteen food queue website with a live queue, so diners stop walking back to check.",
      ux: "A customer persona and journey map, then mobile and desktop queue screens.",
      ba: "Features and a task flow for customers and sellers, from order to pickup.",
      data: "Canteen food queue website with a live queue, so diners stop walking back to check."
    },
    tedx: {
      all: "Facebook and Instagram insights for the Communications team, from weekly reports to a year-end summary.",
      ux: "Facebook and Instagram insights for the Communications team, from weekly reports to a year-end summary.",
      ba: "Facebook and Instagram insights for the Communications team, from weekly reports to a year-end summary.",
      data: "31 weekly Facebook and Instagram reports, then a year-end summary for the Communications team."
    },
    banking: {
      all: "7,446 Google Play reviews of 6 banking apps, tagged by problem and compared with SQL and Power BI.",
      ux: "7,446 app reviews sorted into what frustrates users of 6 banking apps most.",
      ba: "6 banking apps compared by complaint topic, with a priority score in a Power BI dashboard.",
      data: "Scraped 7,446 reviews, tagged 10 problem topics, then analysed them with SQL and Power BI."
    }
  };
  const ORDER = {
    all: { sections: ["product", "data"], product: ["peterplan", "glaigan", "kongkrai"], data: ["tedx", "banking"] },
    ux: { sections: ["product", "data"], product: ["peterplan", "glaigan", "kongkrai"], data: ["banking", "tedx"] },
    ba: { sections: ["product", "data"], product: ["glaigan", "peterplan", "kongkrai"], data: ["banking", "tedx"] },
    data: { sections: ["data", "product"], data: ["banking", "tedx"], product: ["glaigan", "peterplan", "kongkrai"] }
  };
  const NAMES = { ux: "Design & Experience", ba: "Business & Product", data: "Data & Insights" };
  const btns = Array.from(document.querySelectorAll(".op-look-btn"));
  const text = document.querySelector(".op-look-text");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const allCards = Object.keys(DATA).map(card).filter(Boolean);

  function apply(look, animate) {
    const plan = ORDER[look];
    const before = new Map(allCards.map((c) => [c, c.getBoundingClientRect()]));
    // sections in role order: append each after the previous one
    const secs = plan.sections.map(section).filter(Boolean);
    for (let i = 1; i < secs.length; i++) secs[i - 1].after(secs[i]);
    // cards in role order inside their own grid
    plan.sections.forEach((name) => {
      const sec = section(name); if (!sec) return;
      const grid = sec.querySelector(".project-grid"); if (!grid) return;
      plan[name].map(card).filter(Boolean).forEach((c) => grid.appendChild(c));
    });
    if (animate && !reduce && typeof Element.prototype.animate === "function") {
      allCards.forEach((c) => {
        const a = before.get(c), b = c.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (dx || dy) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0) scale(1.03)", offset: .8 }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.3,.9,.4,1.1)" });
      });
    }
    Object.keys(DATA).forEach((id) => {
      const c = card(id); if (!c) return;
      const line = c.querySelector(".op-outcome"); if (!line) return;
      const next = DATA[id][look];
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
