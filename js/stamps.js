// Visited stamps (their ask, Dec 24, from the compact mockup): a small boarding pass
// after "Thanks for reading" gets this project's stamp once you reach it. The reading
// bar at the top becomes a little rocket flying toward a tiny ticket, so readers know
// something waits at the end. Stamps stay in this browser only (localStorage).
(function () {
 function start() {
  // THE PROJECT LIST. To add a project (say a Data page), add one line here and give
  // that page <body class="page-ID ..."> plus <script src="js/stamps.js">. The pass,
  // its slots and the x/N counter follow this list; stamps already collected stay.
  // shape: "circle", "rect" or "oval". Banking (Dec 31) is the first Data project.
  const PROJECTS = [
    { id: "glaigan", name: "Glaigan", color: "#e0558a", shape: "circle" },
    { id: "kongkrai", name: "KongKrai", color: "#f07a3a", shape: "rect" },
    { id: "peterplan", name: "PeterPlan", color: "#2389e6", shape: "oval" },
    { id: "banking", name: "Banking", color: "#1fae96", shape: "circle" }
  ];
  const P = {};
  PROJECTS.forEach((p) => { P[p.id] = p; });
  const ORDER = PROJECTS.map((p) => p.id);
  const N = ORDER.length;
  const KEY = "fayristt-stamps";
  const body = document.body;
  const id = ORDER.find((k) => body.classList.contains("page-" + k));
  const endTitle = document.querySelector(".case-end-title");
  if (!id || !endTitle) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  let got = {};
  try { got = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { got = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) {} };

  function stampSVG(k, date) {
    const c = P[k].color, n = P[k].name.toUpperCase();
    const ring =
      P[k].shape === "circle"
        ? `<circle cx="50" cy="50" r="46" fill="none" stroke="${c}" stroke-width="3.5"/><circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="1.4"/><path id="vp-arc-${k}" d="M 16 50 A 34 34 0 0 1 84 50" fill="none"/><text font-size="10.5" font-weight="800" letter-spacing="2.2" fill="${c}"><textPath href="#vp-arc-${k}" startOffset="50%" text-anchor="middle">${n}</textPath></text>`
        : P[k].shape === "rect"
        ? `<rect x="4" y="18" width="92" height="64" rx="10" fill="none" stroke="${c}" stroke-width="3.5"/><rect x="10" y="24" width="80" height="52" rx="6" fill="none" stroke="${c}" stroke-width="1.4"/><text x="50" y="40" text-anchor="middle" font-size="10" font-weight="800" letter-spacing="1.6" fill="${c}">${n}</text>`
        : `<ellipse cx="50" cy="50" rx="47" ry="38" fill="none" stroke="${c}" stroke-width="3.5" stroke-dasharray="7 3"/><text x="50" y="38" text-anchor="middle" font-size="10" font-weight="800" letter-spacing="1.4" fill="${c}">${n}</text>`;
    const y = P[k].shape === "circle" ? [57, 72, 84] : [56, 69, 80];
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${ring}<text x="50" y="${y[0]}" text-anchor="middle" font-size="15" font-weight="800" letter-spacing="1.2" fill="${c}">VISITED</text><text x="50" y="${y[1]}" text-anchor="middle" font-size="7.5" font-weight="700" letter-spacing="1" fill="${c}">${date}</text><text x="50" y="${y[2]}" text-anchor="middle" font-size="7" fill="${c}">&#9733; &#9733; &#9733;</text></svg>`;
  }

  // ---------- The compact pass after "Thanks for reading" ----------
  const wrap = document.createElement("div");
  wrap.className = "vp-wrap";
  wrap.innerHTML =
    '<p class="vp-lead">Your pass gets a stamp for each project you finish.</p>' +
    '<article class="vp-pass" aria-label="Boarding pass with project stamps">' +
    '<div class="vp-main">' +
    '<div class="vp-top" aria-hidden="true"><span><span class="vp-star"></span>Fayristt Space Lines</span><span class="vp-route">HMN &rarr; TCH</span></div>' +
    '<div class="vp-slots">' +
    ORDER.map((k) => `<a class="vp-slot" data-slot="${k}"><div class="vp-stamp" data-vp="${k}"></div><span class="vp-name">${P[k].name}</span></a>`).join("") +
    "</div></div>" +
    '<div class="vp-stub"><span class="vp-label">Visited</span><span class="vp-count"></span><span class="vp-bar" aria-hidden="true"></span></div>' +
    "</article>" +
    '<p class="vp-caption" role="status" aria-live="polite"></p>';
  endTitle.insertAdjacentElement("afterend", wrap);
  const pass = wrap.querySelector(".vp-pass");
  const caption = wrap.querySelector(".vp-caption");

  function render(fresh) {
    let count = 0;
    ORDER.forEach((k) => {
      const el = wrap.querySelector(`[data-vp="${k}"]`);
      // A project not visited yet (and not this page) is a link straight to it
      // (Dec 28, their yes on the call "โอเค ได้ ทำเลย"). Visited ones stay plain stamps.
      const slot = wrap.querySelector(`[data-slot="${k}"]`);
      if (!got[k] && k !== id) {
        slot.href = k + ".html";
        slot.classList.add("vp-go");
        slot.setAttribute("aria-label", `Open ${P[k].name}, not visited yet`);
      } else {
        slot.removeAttribute("href");
        slot.classList.remove("vp-go");
        slot.removeAttribute("aria-label");
      }
      if (got[k]) {
        count++;
        el.innerHTML = stampSVG(k, got[k]);
        el.classList.add("is-on");
        el.setAttribute("aria-label", `${P[k].name}: visited`);
        if (k === fresh && !reduce.matches) {
          el.classList.remove("is-thump");
          void el.offsetWidth;
          el.classList.add("is-thump");
        }
      } else {
        el.innerHTML = "";
        el.classList.remove("is-on", "is-thump");
        el.setAttribute("aria-label", `${P[k].name}: not yet`);
      }
    });
    wrap.querySelector(".vp-count").textContent = count + "/" + N;
    pass.classList.toggle("is-complete", count === N);
    caption.textContent =
      count === N
        ? "Every stop visited. Thanks for flying with Fayristt!"
        : got[id]
        ? `${P[id].name} stamped. ${N - count} more to go`
        : "Read to here to get this project\u2019s stamp";
    if (fresh && !reduce.matches) {
      setTimeout(() => {
        pass.classList.remove("is-shake");
        void pass.offsetWidth;
        pass.classList.add("is-shake");
      }, 260);
    }
  }
  render();

  // ---------- Rocket on the reading bar ----------
  let tip = null;
  function setupBar() {
    const bar = document.querySelector(".read-progress");
    if (!bar) return null;
    document.documentElement.classList.add("has-vp");
    const rocket = document.createElement("span");
    rocket.className = "vp-rocket";
    rocket.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2c3.3 2.2 5 5.6 5 9.6 0 1.5-.3 3-.8 4.4H7.8c-.5-1.4-.8-2.9-.8-4.4C7 7.6 8.7 4.2 12 2Z" fill="#fff" stroke="#1d3557" stroke-width="1"/><circle cx="12" cy="9.6" r="2" fill="#7cc8f2" stroke="#1d3557" stroke-width=".8"/><path d="M7.6 13.2 4.5 16.4l3.6.4M16.4 13.2l3.1 3.2-3.6.4" fill="#ff9ce3" stroke="#1d3557" stroke-width=".8" stroke-linejoin="round"/><path d="M10 17h4l-.7 3.6h-2.6Z" fill="#ffd36e"/></svg>';
    const ticket = document.createElement("span");
    ticket.className = "vp-ticket";
    ticket.innerHTML =
      '<svg viewBox="0 0 24 18" width="22" height="17"><path class="vp-tk-body" d="M2 3h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4Z" fill="#fff" stroke="#1d3557" stroke-width="1.4" stroke-linejoin="round"/><path class="vp-tk-star" d="M12 5.3l1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3Z" fill="' + P[id].color + '"/></svg>';
    tip = document.createElement("span");
    tip.className = "vp-tip";
    tip.textContent = "Finish reading to get a stamp";
    bar.append(rocket, ticket, tip);
    bar.style.setProperty("--vp-color", P[id].color);
    return { bar, rocket };
  }
  const ui = setupBar();

  function onScroll() {
    if (!ui) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
    ui.rocket.style.left = (ratio * 100).toFixed(2) + "%";
    ui.bar.classList.toggle("is-done", !!got[id] || ratio > 0.995);
  }
  if (ui) {
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    if (!got[id]) {
      setTimeout(() => ui.bar.classList.add("is-tip"), 700);
      setTimeout(() => ui.bar.classList.remove("is-tip"), 4200);
    }
  }

  // ---------- Toast ----------
  function toast(msg) {
    const t = document.createElement("div");
    t.className = "vp-toast";
    t.setAttribute("role", "status");
    t.textContent = msg;
    body.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("is-show")));
    setTimeout(() => {
      t.classList.remove("is-show");
      setTimeout(() => t.remove(), 500);
    }, 2600);
  }

  // ---------- Stamp once the pass is on screen ----------
  if (!got[id] && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const date = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
        got[id] = date;
        save();
        setTimeout(() => {
          render(id);
          onScroll();
          toast(`Stamped! ${P[id].name} is on your boarding pass`);
        }, 250);
      },
      { threshold: 0.7 }
    );
    io.observe(pass);
  }
 }
  // run after main.js has built the reading bar
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
