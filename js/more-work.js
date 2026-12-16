// More Work page
// - Cards with several images play a slideshow (about 3s each, fade, loop).
// - Video cards play their clips one after another, then loop; the card
//   resizes to each clip's own frame so nothing is cropped.
// - Tapping a piece opens the pop up; ← → move along the same shelf.
document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SLIDE_MS = 3000;
  const modal = document.querySelector(".mw-modal");
  let modalOpen = false;

  const readWork = (figure) => {
    try {
      return JSON.parse(figure.dataset.work);
    } catch (e) {
      return null;
    }
  };

  // Play only what is on screen, so the page stays light.
  const visible = new WeakMap();
  const watchers = [];
  const io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              visible.set(entry.target, entry.isIntersecting);
              watchers.forEach((fn) => fn(entry.target));
            });
          },
          { threshold: 0.35 }
        )
      : null;

  // ---------- Card slideshows ----------
  document.querySelectorAll(".mw-item--slides").forEach((figure) => {
    const imgs = Array.from(figure.querySelectorAll(".mw-slides img"));
    const dots = Array.from(figure.querySelectorAll(".mw-dots i"));
    if (imgs.length < 2 || reduceMotion) return;

    let index = 0;
    let timer = null;
    let hovered = false;

    const show = (i) => {
      imgs[index].classList.remove("is-on");
      if (dots[index]) dots[index].classList.remove("is-on");
      index = (i + imgs.length) % imgs.length;
      // Load the next image only when it is about to show
      imgs[index].loading = "eager";
      imgs[index].classList.add("is-on");
      if (dots[index]) dots[index].classList.add("is-on");
    };

    const shouldRun = () =>
      !hovered && !modalOpen && !document.hidden && (io ? visible.get(figure) : true);

    const sync = () => {
      if (shouldRun()) {
        if (!timer) timer = window.setInterval(() => show(index + 1), SLIDE_MS);
      } else if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    figure.addEventListener("mouseenter", () => { hovered = true; sync(); });
    figure.addEventListener("mouseleave", () => { hovered = false; sync(); });
    figure.addEventListener("focusin", () => { hovered = true; sync(); });
    figure.addEventListener("focusout", () => { hovered = false; sync(); });
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("mw:modal", sync);
    watchers.push((target) => { if (target === figure) sync(); });
    if (io) io.observe(figure);
    sync();
  });

  // ---------- Video cards ----------
  // Plays clips[0] to the end, then clips[1] ... then back to the first.
  const playSequence = (video, clips, onClip) => {
    let current = 0;
    const load = (i) => {
      current = i;
      const clip = clips[i];
      video.poster = clip.poster || "";
      video.src = clip.src;
      if (onClip) onClip(clip);
    };
    if (clips.length > 1) {
      video.loop = false;
      video.addEventListener("ended", () => {
        load((current + 1) % clips.length);
        video.play().catch(() => {});
      });
    } else {
      video.loop = true;
    }
    return { load, get current() { return current; } };
  };

  document.querySelectorAll(".mw-item--video").forEach((figure) => {
    const video = figure.querySelector("video");
    const work = readWork(figure);
    if (!video || !work) return;
    const clips = work.media;
    const seq = playSequence(video, clips, (clip) => {
      figure.style.setProperty("--ar", (clip.w / clip.h).toFixed(4));
    });
    // Use the plain src so clip swaps work the same everywhere
    const source = video.querySelector("source");
    if (source) source.remove();
    seq.load(0);

    if (reduceMotion) return;

    const sync = () => {
      const run = !modalOpen && !document.hidden && (io ? visible.get(figure) : true);
      if (run && video.paused) video.play().catch(() => {});
      else if (!run && !video.paused) video.pause();
    };
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("mw:modal", sync);
    watchers.push((target) => { if (target === figure) sync(); });
    if (io) io.observe(figure);
    else sync();
  });

  // ---------- Pop up ----------
  if (!modal || typeof modal.showModal !== "function") return;

  const el = {
    count: modal.querySelector(".mw-modal-count"),
    media: modal.querySelector(".mw-modal-media"),
    thumbs: modal.querySelector(".mw-modal-thumbs"),
    prev: modal.querySelector(".mw-modal-prev"),
    next: modal.querySelector(".mw-modal-next"),
    shelf: modal.querySelector(".mw-modal-shelf"),
    title: modal.querySelector(".mw-modal-title"),
    facts: modal.querySelector(".mw-modal-facts"),
    desc: modal.querySelector(".mw-modal-desc"),
    close: modal.querySelector(".mw-modal-close"),
  };

  let list = [];
  let pos = 0;
  let opener = null;

  const setModalState = (open) => {
    modalOpen = open;
    document.body.classList.toggle("mw-locked", open);
    document.dispatchEvent(new CustomEvent("mw:modal"));
  };

  const thumbButton = (label, imgSrc, pressed, onPick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", label);
    b.setAttribute("aria-pressed", pressed ? "true" : "false");
    const t = document.createElement("img");
    t.src = imgSrc;
    t.alt = "";
    b.appendChild(t);
    b.addEventListener("click", onPick);
    return b;
  };

  const markThumb = (i) => {
    Array.from(el.thumbs.children).forEach((b, k) =>
      b.setAttribute("aria-pressed", k === i ? "true" : "false")
    );
  };

  const render = () => {
    const figure = list[pos];
    const work = readWork(figure);
    if (!work) return;
    const section = figure.closest(".mw-shelf");
    const shelfName = section ? section.dataset.shelf : "";
    const title = figure.querySelector(".mw-item-title").textContent;
    const descNode = figure.querySelector(".mw-desc");
    const alt = (figure.querySelector("img[alt]:not([alt=''])") || {}).alt ||
      (figure.querySelector("video") || {}).getAttribute?.("aria-label") || title;

    el.count.innerHTML = `${pos + 1} / ${list.length} <small>· ${shelfName}</small>`;
    el.shelf.textContent = shelfName;
    el.title.textContent = title;
    el.desc.innerHTML = descNode ? descNode.innerHTML : "";

    // Labelled details: who it was for, the event, then year, role and tools
    el.facts.innerHTML = "";
    [
      ["Made for", work.org, true],
      ["Event", work.event, true],
      ["Year", work.year, false],
      ["Role", work.role, false],
      ["Tools", work.tools, true],
    ].forEach(([k, v, wide]) => {
      if (!v) return;
      const row = document.createElement("div");
      row.className = wide ? "mw-fact mw-fact--wide" : "mw-fact";
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.innerHTML = v;
      row.append(dt, dd);
      el.facts.appendChild(row);
    });

    el.media.innerHTML = "";
    el.thumbs.innerHTML = "";

    if (work.kind === "video") {
      const v = document.createElement("video");
      v.controls = true;
      v.muted = true;
      v.playsInline = true;
      v.setAttribute("aria-label", alt);
      el.media.appendChild(v);
      const seq = playSequence(v, work.media, () => markThumb(seq ? seq.current : 0));
      seq.load(0);
      if (!reduceMotion) v.play().catch(() => {});
      if (work.media.length > 1) {
        work.media.forEach((clip, i) => {
          el.thumbs.appendChild(
            thumbButton(`Clip ${i + 1}`, clip.poster, i === 0, () => {
              seq.load(i);
              markThumb(i);
              v.play().catch(() => {});
            })
          );
        });
      }
    } else {
      const big = document.createElement("img");
      big.alt = alt;
      el.media.appendChild(big);
      const pick = (i) => {
        const m = work.media[i];
        big.src = m.src;
        big.width = m.w;
        big.height = m.h;
        markThumb(i);
      };
      if (work.media.length > 1) {
        work.media.forEach((m, i) => {
          el.thumbs.appendChild(
            thumbButton(`Image ${i + 1} of ${work.media.length}`, m.src, i === 0, () => pick(i))
          );
        });
      }
      pick(0);
    }

    const many = list.length > 1;
    el.prev.hidden = !many;
    el.next.hidden = !many;
  };

  const open = (figure) => {
    const section = figure.closest(".mw-shelf");
    list = Array.from(section.querySelectorAll(".mw-item[data-work]"));
    pos = Math.max(0, list.indexOf(figure));
    opener = figure.querySelector(".mw-open");
    render();
    modal.showModal();
    setModalState(true);
    el.close.focus();
  };

  const step = (d) => {
    if (list.length < 2) return;
    pos = (pos + d + list.length) % list.length;
    render();
  };

  // The image is the button; the caption under it opens the same piece
  document.querySelectorAll(".mw-item[data-work]").forEach((figure) => {
    figure.querySelector(".mw-open").addEventListener("click", () => open(figure));
    const caption = figure.querySelector("figcaption");
    if (caption) caption.addEventListener("click", () => open(figure));
  });

  el.prev.addEventListener("click", () => step(-1));
  el.next.addEventListener("click", () => step(1));
  el.close.addEventListener("click", () => modal.close());

  modal.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("video")) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  });

  // A click on the dark area around the panel closes the pop up
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });

  modal.addEventListener("close", () => {
    el.media.innerHTML = "";
    el.thumbs.innerHTML = "";
    setModalState(false);
    if (opener) opener.focus();
  });
});
