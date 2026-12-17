// More Work page
// - Cards with several images play a slideshow (about 3s each, fade, loop).
//   Wide cards can also be swiped or stepped with arrows.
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
    if (imgs.length < 2) return;

    let index = 0;
    let timer = null;
    let hovered = false;
    // A card can ask for a longer hold per image, e.g. data-interval="3500"
    const hold = Number(figure.dataset.interval) || SLIDE_MS;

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
      !reduceMotion && !hovered && !modalOpen && !document.hidden && (io ? visible.get(figure) : true);

    const sync = () => {
      if (shouldRun()) {
        if (!timer) timer = window.setInterval(() => show(index + 1), hold);
      } else if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    // Step by hand (swipe or arrow), then give the new image a full hold
    const stepBy = (d) => {
      show(index + d);
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
      sync();
    };

    // Wide cards: swipe or drag left/right, plus arrow buttons
    if (figure.classList.contains("mw-item--wide")) {
      const prev = figure.querySelector(".mw-slide-prev");
      const next = figure.querySelector(".mw-slide-next");
      if (prev) prev.addEventListener("click", () => stepBy(-1));
      if (next) next.addEventListener("click", () => stepBy(1));

      const media = figure.querySelector(".mw-media");
      let startX = 0;
      let startY = 0;
      let tracking = false;
      let swiped = false;
      media.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        tracking = true;
        swiped = false;
        startX = e.clientX;
        startY = e.clientY;
      });
      media.addEventListener("pointerup", (e) => {
        if (!tracking) return;
        tracking = false;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          swiped = true;
          stepBy(dx < 0 ? 1 : -1);
        }
      });
      media.addEventListener("pointercancel", () => { tracking = false; });
      media.addEventListener("dragstart", (e) => e.preventDefault());
      // A swipe should not also open the pop up
      figure.addEventListener(
        "click",
        (e) => {
          if (swiped) {
            swiped = false;
            e.stopPropagation();
            e.preventDefault();
          }
        },
        true
      );
    }

    // Pause while a mouse rests on the card or the keyboard is on it.
    // Touch taps don't count, so a phone keeps playing after a swipe.
    figure.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") { hovered = true; sync(); }
    });
    figure.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") { hovered = false; sync(); }
    });
    figure.addEventListener("focusin", (e) => {
      const t = e.target;
      if (t.matches && t.matches(":focus-visible")) { hovered = true; sync(); }
    });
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
    prev: modal.querySelector(".mw-work-prev"),
    next: modal.querySelector(".mw-work-next"),
    imgPrev: modal.querySelector(".mw-img-prev"),
    imgNext: modal.querySelector(".mw-img-next"),
    shelf: modal.querySelector(".mw-modal-shelf"),
    title: modal.querySelector(".mw-modal-title"),
    facts: modal.querySelector(".mw-modal-facts"),
    desc: modal.querySelector(".mw-modal-desc"),
    close: modal.querySelector(".mw-modal-close"),
    info: modal.querySelector(".mw-modal-info"),
    sheet: modal.querySelector(".mw-sheet"),
    handle: modal.querySelector(".mw-sheet-handle"),
  };

  // Phones: the details are a sheet that peeks under the image. Drag it (or
  // swipe anywhere on it) up to read more; once it is up its text scrolls
  // inside, and dragging down from the top of the text lowers it again.
  // On desktop the sheet wrapper does nothing.
  const sheetOn = () => el.sheet && getComputedStyle(el.sheet).display === "block";
  let raised = false;
  const setRaised = (r) => {
    if (!el.sheet) return;
    raised = r;
    el.sheet.classList.toggle("is-raised", r);
    el.info.style.transform = "";
    el.info.style.transition = "";
    if (!r) el.info.scrollTop = 0;
  };
  const resetSheet = () => {
    if (!el.sheet) return;
    el.info.scrollTop = 0;
    setRaised(false);
  };
  // How far down the sheet sits when it only peeks (matches the CSS: 44%)
  const peekPx = () => el.info.offsetHeight * 0.44;

  if (el.sheet) {
    let startY = null;
    let dragging = false;
    let canDown = false;
    let base = 0;
    let lastY = 0;
    let lastT = 0;
    let speed = 0;
    let curY = 0;

    el.info.addEventListener("touchstart", (e) => {
      if (!sheetOn() || e.touches.length > 1) return;
      startY = lastY = e.touches[0].clientY;
      lastT = e.timeStamp;
      speed = 0;
      dragging = false;
      canDown = raised && el.info.scrollTop <= 0;
      base = raised ? 0 : peekPx();
      curY = base;
    }, { passive: true });

    el.info.addEventListener("touchmove", (e) => {
      if (startY === null) return;
      const y = e.touches[0].clientY;
      const dy = y - startY;
      if (!dragging) {
        if (Math.abs(dy) < 6) return;
        if (!raised || (canDown && dy > 0)) {
          dragging = true;
          el.info.style.transition = "none";
        } else {
          startY = null; // let the text scroll as usual
          return;
        }
      }
      e.preventDefault();
      const max = peekPx();
      curY = Math.min(max, Math.max(0, base + dy));
      el.info.style.transform = `translateY(${curY}px)`;
      const dt = e.timeStamp - lastT;
      if (dt > 0) speed = (y - lastY) / dt;
      lastY = y;
      lastT = e.timeStamp;
    }, { passive: false });

    const endDrag = () => {
      if (startY === null) return;
      startY = null;
      if (!dragging) return;
      dragging = false;
      const max = peekPx();
      let up;
      if (speed < -0.35) up = true;
      else if (speed > 0.35) up = false;
      else up = curY < max * (raised ? 0.3 : 0.7);
      setRaised(up);
    };
    el.info.addEventListener("touchend", endDrag, { passive: true });
    el.info.addEventListener("touchcancel", endDrag, { passive: true });

    // Mouse wheel or trackpad on a narrow window
    el.info.addEventListener("wheel", (e) => {
      if (!sheetOn()) return;
      if (!raised && e.deltaY > 0) setRaised(true);
      else if (raised && e.deltaY < 0 && el.info.scrollTop <= 0) setRaised(false);
    }, { passive: true });
  }
  if (el.handle) {
    el.handle.addEventListener("click", (e) => {
      e.stopPropagation();
      setRaised(!raised);
    });
  }
  // A plain tap anywhere on the lowered sheet also brings it up, so the
  // details open even where a swipe doesn't register.
  if (el.info) {
    el.info.addEventListener("click", () => {
      if (sheetOn() && !raised) setRaised(true);
    });
  }

  let list = [];
  let pos = 0;
  let opener = null;

  // Images (or clips) inside the open piece
  let cur = 0;
  let total = 0;
  let go = () => {};

  // Show only the arrow that has an image on its side
  const syncImgNav = () => {
    el.imgPrev.hidden = total < 2 || cur <= 0;
    el.imgNext.hidden = total < 2 || cur >= total - 1;
  };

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

  let shelfLabel = "";
  // Counter: which image of this piece is showing, then the shelf name
  const syncCount = () => {
    const n = total > 1 ? `${cur + 1} / ${total} ` : "";
    el.count.innerHTML = `${n}<small>${total > 1 ? "· " : ""}${shelfLabel}</small>`;
  };

  const markThumb = (i) => {
    cur = i;
    syncCount();
    Array.from(el.thumbs.children).forEach((b, k) =>
      b.setAttribute("aria-pressed", k === i ? "true" : "false")
    );
    syncImgNav();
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

    shelfLabel = shelfName;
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
    cur = 0;
    total = work.media.length;
    el.imgPrev.setAttribute("aria-label", work.kind === "video" ? "Previous clip" : "Previous image");
    el.imgNext.setAttribute("aria-label", work.kind === "video" ? "Next clip" : "Next image");

    if (work.kind === "video") {
      const v = document.createElement("video");
      v.controls = true;
      v.muted = true;
      v.playsInline = true;
      v.setAttribute("aria-label", alt);
      el.media.appendChild(v);
      const seq = playSequence(v, work.media, () => markThumb(seq ? seq.current : 0));
      go = (i) => {
        seq.load(i);
        markThumb(i);
        v.play().catch(() => {});
      };
      if (work.media.length > 1) {
        work.media.forEach((clip, i) => {
          el.thumbs.appendChild(thumbButton(`Clip ${i + 1}`, clip.poster, i === 0, () => go(i)));
        });
      }
      seq.load(0);
      markThumb(0);
      if (!reduceMotion) v.play().catch(() => {});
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
      go = pick;
      if (work.media.length > 1) {
        work.media.forEach((m, i) => {
          el.thumbs.appendChild(
            thumbButton(`Image ${i + 1} of ${work.media.length}`, m.src, i === 0, () => pick(i))
          );
        });
      }
      pick(0);
    }

    resetSheet();

    const many = list.length > 1;
    el.prev.hidden = !many;
    el.next.hidden = !many;
    // With one work on the shelf there are no work buttons up top,
    // so on a phone the card can start higher
    modal.classList.toggle("is-single", !many);
  };

  const open = (figure) => {
    const section = figure.closest(".mw-shelf");
    list = Array.from(section.querySelectorAll(".mw-item[data-work]"));
    pos = Math.max(0, list.indexOf(figure));
    opener = figure.querySelector(".mw-open");
    render();
    modal.showModal();
    setModalState(true);
    resetSheet();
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
  // If the pressed arrow hides at the first or last image, keep focus on the other one
  const stepImg = (d, self, other) => {
    const i = cur + d;
    if (i < 0 || i >= total) return;
    go(i);
    if (self.hidden && !other.hidden) other.focus();
  };
  el.imgPrev.addEventListener("click", () => stepImg(-1, el.imgPrev, el.imgNext));
  el.imgNext.addEventListener("click", () => stepImg(1, el.imgNext, el.imgPrev));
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
