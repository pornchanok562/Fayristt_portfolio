document.addEventListener("DOMContentLoaded", () => {
  // Subtle 3D tilt interaction on the landing boarding pass
  // (one setup per pass: the landing has one, and Profile has the same pass since Dec 24)
  document.querySelectorAll(".pass-wrapper").forEach((cardWrapper) => {
  const scratchCanvas = cardWrapper.querySelector(".scratch-canvas");
  let isScratching = false;

  if (cardWrapper) {
    const maxTilt = 5;

    cardWrapper.addEventListener("mousemove", (e) => {
      if (isScratching) return;

      const rect = cardWrapper.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;

      const rotateY = (x - 0.5) * maxTilt * 2;
      const rotateX = (0.5 - y) * maxTilt * 2;

      cardWrapper.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
    });

    cardWrapper.addEventListener("mouseleave", () => {
      cardWrapper.style.transform =
        "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)";
    });
  }

  // Scratch-off coating over the gate code on the boarding pass
  if (scratchCanvas) {
    const ctx = scratchCanvas.getContext("2d", { willReadFrequently: true });
    const scratchPrompt = cardWrapper.querySelector(".scratch-prompt");
    let isRevealed = false;
    let lastPoint = null;
    let strokeCount = 0;

    const initScratchLayer = () => {
      if (isRevealed) return;
      const rect = scratchCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      scratchCanvas.width = Math.round(rect.width);
      scratchCanvas.height = Math.round(rect.height);

      ctx.globalCompositeOperation = "source-over";
      // Silver foil with a few tiny stars, like a scratch card
      const w = scratchCanvas.width;
      const h = scratchCanvas.height;
      const foil = ctx.createLinearGradient(0, 0, w, h);
      foil.addColorStop(0, "#b8bfcc");
      foil.addColorStop(0.45, "#e9edf3");
      foil.addColorStop(0.55, "#cfd5df");
      foil.addColorStop(1, "#9aa3b2");
      ctx.fillStyle = foil;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      [[0.12, 0.28], [0.82, 0.22], [0.9, 0.78], [0.2, 0.8], [0.55, 0.12]].forEach(([fx, fy]) => {
        ctx.beginPath();
        ctx.arc(fx * w, fy * h, Math.max(1.2, h * 0.035), 0, Math.PI * 2);
        ctx.fill();
      });
    };

    initScratchLayer();
    window.addEventListener("resize", initScratchLayer);
    // The Profile pass starts hidden (one part shows at a time), so draw the foil once it has a size
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        if (scratchCanvas.width !== Math.round(scratchCanvas.getBoundingClientRect().width)) initScratchLayer();
      }).observe(scratchCanvas);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(initScratchLayer);
    }

    const getPointerPos = (e) => {
      const rect = scratchCanvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * scratchCanvas.width,
        y: ((e.clientY - rect.top) / rect.height) * scratchCanvas.height,
      };
    };

    const scratchTo = (point) => {
      const brushRadius = Math.max(12, scratchCanvas.height * 0.22);
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = brushRadius * 2;

      ctx.beginPath();
      if (lastPoint) {
        ctx.moveTo(lastPoint.x, lastPoint.y);
      } else {
        ctx.moveTo(point.x, point.y);
      }
      ctx.lineTo(point.x, point.y);
      ctx.stroke();

      lastPoint = point;
      strokeCount += 1;
    };

    const checkClearedRatio = () => {
      if (isRevealed) return;
      const { width, height } = scratchCanvas;
      const pixels = ctx.getImageData(0, 0, width, height).data;
      let cleared = 0;
      const step = 4 * 4; // Sample every 4th pixel for speed
      const totalSampled = Math.ceil(pixels.length / step);

      for (let i = 3; i < pixels.length; i += step) {
        if (pixels[i] < 128) cleared += 1;
      }

      if (cleared / totalSampled >= 0.65) {
        isRevealed = true;
        scratchCanvas.classList.add("is-revealed");
      }
    };

    scratchCanvas.addEventListener("pointerdown", (e) => {
      if (isRevealed) return;
      isScratching = true;
      if (scratchPrompt) {
        scratchPrompt.classList.add("is-hidden");
      }
      if (cardWrapper) {
        cardWrapper.style.transform =
          "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)";
      }
      scratchCanvas.setPointerCapture(e.pointerId);
      lastPoint = null;
      scratchTo(getPointerPos(e));
    });

    scratchCanvas.addEventListener("pointermove", (e) => {
      if (!isScratching || isRevealed) return;
      scratchTo(getPointerPos(e));
      if (strokeCount % 8 === 0) {
        checkClearedRatio();
      }
    });

    const stopScratching = () => {
      if (!isScratching) return;
      isScratching = false;
      lastPoint = null;
      checkClearedRatio();
    };

    scratchCanvas.addEventListener("pointerup", stopScratching);
    scratchCanvas.addEventListener("pointercancel", stopScratching);
  }
  });

  // Profile: "Don't know the code? Scratch the ticket" glides up to the pass,
  // then the foil gives a small shake so it's clear where to scratch
  document.querySelectorAll("[data-show-pass]").forEach((link) => {
    link.addEventListener("click", () => {
      const box = document.querySelector("#profile-pass .scratch-box");
      if (!box) return;
      setTimeout(() => {
        box.classList.remove("is-nudge");
        void box.offsetWidth;
        box.classList.add("is-nudge");
      }, 650);
    });
  });
  document.querySelectorAll(".scratch-box").forEach((box) =>
    box.addEventListener("animationend", (e) => {
      if (e.animationName === "scratchNudge" || e.animationName === "scratchGlow") box.classList.remove("is-nudge");
    })
  );

  // Profile page: enter the code scratched off the boarding pass on the landing
  // page. The right code flips the card over to the jackpot side.
  const codeCard = document.querySelector(".code-card");
  if (codeCard) {
    // Same digits as the gate code under the scratch area on the landing boarding pass (2-0-2-7)
    const CORRECT_CODE = "2027";
    const form = codeCard.querySelector(".code-face--front");
    const back = codeCard.querySelector(".code-face--back");
    const digits = Array.from(codeCard.querySelectorAll(".code-digit"));
    const message = codeCard.querySelector(".code-message");
    const flipBackBtn = codeCard.querySelector(".code-flip-back");
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const setMessage = (text) => {
      if (message) message.textContent = text;
    };

    const fillFrom = (startIndex, text) => {
      const chars = text.replace(/\D/g, "").split("");
      let i = startIndex;
      chars.forEach((ch) => {
        if (i < digits.length) {
          digits[i].value = ch;
          i += 1;
        }
      });
      const next = Math.min(i, digits.length - 1);
      digits[next].focus();
      digits[next].select();
    };

    digits.forEach((input, index) => {
      input.addEventListener("input", () => {
        const value = input.value.replace(/\D/g, "");
        if (value.length > 1) {
          fillFrom(index, value);
        } else {
          input.value = value;
          if (value && index < digits.length - 1) digits[index + 1].focus();
        }
        setMessage("");
      });

      input.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !input.value && index > 0) {
          digits[index - 1].focus();
          digits[index - 1].value = "";
          e.preventDefault();
        } else if (e.key === "ArrowLeft" && index > 0) {
          digits[index - 1].focus();
        } else if (e.key === "ArrowRight" && index < digits.length - 1) {
          digits[index + 1].focus();
        }
      });

      input.addEventListener("focus", () => input.select());

      input.addEventListener("paste", (e) => {
        const text = (e.clipboardData || window.clipboardData).getData("text");
        if (!text) return;
        e.preventDefault();
        fillFrom(index, text);
        setMessage("");
      });
    });

    const burstStars = () => {
      if (reduceMotion) return;
      const burst = document.createElement("div");
      burst.className = "jackpot-burst";
      for (let i = 0; i < 14; i += 1) {
        const star = document.createElement("span");
        star.className = "jackpot-star";
        const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
        const distance = 140 + Math.random() * 90;
        star.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
        star.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
        star.style.setProperty("--rot", `${Math.round(Math.random() * 360)}deg`);
        star.style.animationDelay = `${550 + Math.random() * 150}ms`;
        if (i % 3 === 0) star.style.backgroundColor = "#ffd84d";
        if (i % 3 === 1) star.style.backgroundColor = "#7cc8f2";
        burst.appendChild(star);
      }
      codeCard.appendChild(burst);
      window.setTimeout(() => burst.remove(), 2000);
    };

    const flip = (toBack) => {
      codeCard.classList.toggle("is-flipped", toBack);
      form.inert = toBack;
      form.setAttribute("aria-hidden", String(toBack));
      back.inert = !toBack;
      back.setAttribute("aria-hidden", String(!toBack));
    };
    back.inert = true;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = digits.map((d) => d.value).join("");
      if (code.length < digits.length) {
        setMessage("Please enter all 4 digits first.");
        const empty = digits.find((d) => !d.value);
        if (empty) empty.focus();
        return;
      }
      if (code !== CORRECT_CODE) {
        setMessage("Not quite. Scratch the pass on the home page and try again.");
        codeCard.classList.remove("is-wrong");
        void codeCard.offsetWidth; // restart the shake
        codeCard.classList.add("is-wrong");
        digits[0].focus();
        return;
      }
      setMessage("");
      codeCard.classList.remove("is-wrong");
      flip(true);
      burstStars();
      if (flipBackBtn) {
        window.setTimeout(() => flipBackBtn.focus({ preventScroll: true }), 700);
      }
    });

    codeCard.addEventListener("animationend", (e) => {
      if (e.animationName === "codeShake") codeCard.classList.remove("is-wrong");
    });

    if (flipBackBtn) {
      flipBackBtn.addEventListener("click", () => {
        flip(false);
        digits.forEach((d) => {
          d.value = "";
        });
        window.setTimeout(() => digits[0].focus({ preventScroll: true }), 500);
      });
    }
  }

  // Profile page: to-do items that visitors can tick. The first two are
  // done and locked in the HTML; ticks on the others are kept in this
  // browser only (localStorage), so each visitor sees their own.
  const todoInputs = Array.from(
    document.querySelectorAll(".todo-input[data-todo]")
  );
  if (todoInputs.length) {
    const TODO_KEY = "fayristt-todo";
    let saved = {};
    try {
      saved = JSON.parse(window.localStorage.getItem(TODO_KEY)) || {};
    } catch (err) {
      saved = {};
    }
    todoInputs.forEach((input) => {
      input.checked = Boolean(saved[input.dataset.todo]);
      input.addEventListener("change", () => {
        saved[input.dataset.todo] = input.checked;
        try {
          window.localStorage.setItem(TODO_KEY, JSON.stringify(saved));
        } catch (err) {
          /* private mode: ticks just won't be kept */
        }
        const label = input.closest(".todo-label");
        if (label && input.checked) {
          label.classList.remove("just-ticked");
          void label.offsetWidth; // restart the pop
          label.classList.add("just-ticked");
        }
      });
    });
  }

  // Profile page: tap a work experience card to see what the job was about,
  // tap again to fold it. Only one card is open at a time.
  const expList = document.querySelector(".exp-list");
  if (expList) {
    const expItems = Array.from(expList.querySelectorAll(".exp-item"));
    expList.classList.add("exp-list--js");

    const setOpen = (item, open) => {
      item.classList.toggle("is-open", open);
      const head = item.querySelector(".exp-head");
      if (head) head.setAttribute("aria-expanded", String(open));
    };

    expItems.forEach((item) => {
      const card = item.querySelector(".exp-card");
      if (!card) return;
      card.addEventListener("click", () => {
        const willOpen = !item.classList.contains("is-open");
        expItems.forEach((other) => setOpen(other, false));
        setOpen(item, willOpen);
      });
    });
  }

  // Fade content in as it scrolls into view
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const selector = [
      ".section-label",
      ".project-card",
      ".case-section-heading",
      ".case-lead",
      ".case-meta-box",
      ".case-two-col",
      ".case-sub-title-row",
      ".case-sub-title--center",
      ".persona-card",
      ".journey-scroll",
      ".case-figure",
      ".case-feature-card",
      ".case-interview-question",
      ".case-interview-card",
      ".insight-panel",
      ".interview-stat",
      ".feature-compare",
      ".case-illustration-placeholder",
      ".profile-block",
      ".todo-card",
      ".code-card",
      ".reflect-card",
    ].join(",");

    const candidates = Array.from(document.querySelectorAll(selector));
    const targets = candidates.filter(
      (el) => !candidates.some((other) => other !== el && other.contains(el))
    );

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    targets.forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((child) =>
        targets.includes(child)
      );
      const order = Math.min(siblings.indexOf(el), 4);
      el.style.setProperty("--reveal-delay", `${order * 80}ms`);
      el.classList.add("reveal");
      revealObserver.observe(el);
    });
  }

  // Dock icon swap helper for active state (used when sub-pages are connected)
  // Case study pages: reading progress bar (all screens) and a table of
  // contents on the left (wide screens), both built from the section headings.
  const caseMain = document.querySelector(".case-main");
  const sectionHeadings = Array.from(
    document.querySelectorAll(".case-section-heading[id]")
  );
  if (caseMain && sectionHeadings.length) {
    const progress = document.createElement("div");
    progress.className = "read-progress";
    progress.setAttribute("aria-hidden", "true");
    progress.innerHTML = '<div class="read-progress-bar"></div>';
    document.body.appendChild(progress);
    const progressBar = progress.firstElementChild;

    const toc = document.createElement("nav");
    toc.className = "case-toc";
    toc.setAttribute("aria-label", "On this page");
    const tocTitle = document.createElement("p");
    tocTitle.className = "case-toc-title";
    tocTitle.textContent = "On this page";
    const tocList = document.createElement("ol");
    tocList.className = "case-toc-list";
    const tocLinks = sectionHeadings.map((heading) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = "case-toc-link";
      a.href = `#${heading.id}`;
      a.textContent = heading.textContent.trim();
      li.appendChild(a);
      tocList.appendChild(li);
      return a;
    });
    toc.append(tocTitle, tocList);

    // Wide screens: a fixed panel on the far left holds the "All projects"
    // link and the contents, while the case study stays centred.
    const side = document.createElement("aside");
    side.className = "case-side";
    const pageBack = document.querySelector(".case-back .back-btn");
    if (pageBack) {
      const sideBack = pageBack.cloneNode(true);
      sideBack.classList.add("case-side-back");
      side.appendChild(sideBack);
    }
    side.appendChild(toc);
    caseMain.prepend(side);
    caseMain.classList.add("has-toc");

    const sections = sectionHeadings.map(
      (heading) => heading.closest(".case-section") || heading
    );

    // Hide the contents list once the reader reaches the ending
    // ("Want to see another one?"); the All projects link stays.
    const caseEndLead = document.querySelector(".case-end-lead");

    const updateReading = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;

      let current = 0;
      sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= 140) current = i;
      });
      if (ratio > 0.995) current = sections.length - 1;
      if (caseEndLead) {
        const reachedEnd =
          caseEndLead.getBoundingClientRect().top <= window.innerHeight * 0.75;
        toc.classList.toggle("is-past-end", reachedEnd);
        toc.setAttribute("aria-hidden", reachedEnd ? "true" : "false");
        tocLinks.forEach((link) => {
          if (reachedEnd) link.setAttribute("tabindex", "-1");
          else link.removeAttribute("tabindex");
        });
      }
      tocLinks.forEach((link, i) => {
        const active = i === current;
        link.classList.toggle("is-active", active);
        if (active) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };

    let readingTick = false;
    const onReadingScroll = () => {
      if (readingTick) return;
      readingTick = true;
      window.requestAnimationFrame(() => {
        updateReading();
        readingTick = false;
      });
    };
    window.addEventListener("scroll", onReadingScroll, { passive: true });
    window.addEventListener("resize", onReadingScroll);
    updateReading();
  }

  // "All projects" link on case study pages: hide while scrolling down,
  // bring it back as soon as the reader scrolls up a little.
  const caseBack = document.querySelector(".case-back");
  if (caseBack) {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      if (y < 120) {
        caseBack.classList.remove("is-hidden");
      } else if (y > lastY + 6) {
        caseBack.classList.add("is-hidden");
      } else if (y < lastY - 6) {
        caseBack.classList.remove("is-hidden");
      }
      if (Math.abs(y - lastY) > 6 || y < 120) lastY = y;
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  const dockItems = document.querySelectorAll(".main-nav-item");
  dockItems.forEach((item) => {
    const img = item.querySelector(".main-nav-icon");
    if (!img) return;

    const activeSrc = img.getAttribute("data-active-src");
    const defaultSrc = img.getAttribute("data-default-src");

    if (item.classList.contains("is-active") && activeSrc) {
      img.src = activeSrc;
    } else if (defaultSrc) {
      img.src = defaultSrc;
    }

    // Folder opens while the pointer is on it
    // (checked on each event, because on the one long page the lit item changes as you scroll)
    if (activeSrc && defaultSrc) {
      const open = () => { img.src = activeSrc; };
      const close = () => { if (!item.classList.contains("is-active")) img.src = defaultSrc; };
      item.addEventListener("mouseenter", open);
      item.addEventListener("mouseleave", close);
      item.addEventListener("focus", open);
      item.addEventListener("blur", close);
    }
  });
});

// PeterPlan UI shelves: arrow buttons move one screen at a time
document.querySelectorAll(".pp-shelf-card").forEach((card) => {
  const shelf = card.querySelector(".pp-shelf");
  const buttons = card.querySelectorAll(".pp-shelf-btn");
  if (!shelf || !buttons.length) return;

  const step = () => {
    const item = shelf.querySelector(".pp-shelf-item");
    const gap = parseFloat(getComputedStyle(shelf).columnGap) || 0;
    return item ? item.getBoundingClientRect().width + gap : shelf.clientWidth * 0.8;
  };

  const update = () => {
    const max = shelf.scrollWidth - shelf.clientWidth - 2;
    buttons.forEach((btn) => {
      const dir = Number(btn.dataset.dir);
      btn.disabled = dir < 0 ? shelf.scrollLeft <= 2 : shelf.scrollLeft >= max;
    });
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      shelf.scrollBy({ left: Number(btn.dataset.dir) * step(), behavior: "smooth" });
    });
  });

  shelf.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
});

// Cover clips (All Projects cards, case study heroes and endings) should play
// by themselves on phones too. iPhones only autoplay a clip that is muted and
// inline, so set that in code as well, try again when the clip comes into
// view, and once more on the first tap or scroll (iPhone Low Power Mode
// blocks autoplay until the visitor touches the page; the poster shows until then).
document.addEventListener("DOMContentLoaded", () => {
  const clips = Array.from(document.querySelectorAll("video[autoplay]"));
  if (!clips.length) return;

  const tryPlay = (v) => {
    if (!v.paused || v.dataset.held === "true") return;
    if (v.closest(".project-card.is-showing-note")) return;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  };

  clips.forEach((v) => {
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.addEventListener("loadeddata", () => tryPlay(v), { once: true });
    tryPlay(v);
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) tryPlay(e.target);
      });
    }, { threshold: 0.2 });
    clips.forEach((v) => io.observe(v));
  }

  const kick = () => clips.forEach(tryPlay);
  // iPhones only let a page start a clip inside a real tap (touchend or
  // click), not on touchstart or scroll. Keep listening until every clip
  // has started, then stop.
  const gestures = ["touchend", "click", "keydown"];
  const onGesture = () => {
    kick();
    if (clips.every((v) => !v.paused || v.dataset.held === "true")) {
      gestures.forEach((t) => window.removeEventListener(t, onGesture, true));
    }
  };
  gestures.forEach((t) => window.addEventListener(t, onGesture, true));
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("pageshow", kick);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) kick();
  });
});

// Diagram zoom: anything with data-zoom (PeterPlan diagram pictures) opens
// full size in a viewer. Tap the picture to zoom in and drag to move around;
// tap again to fit it back to the screen.
document.addEventListener("DOMContentLoaded", () => {
  const triggers = document.querySelectorAll("[data-zoom]");
  if (!triggers.length) return;

  const dlg = document.createElement("dialog");
  dlg.className = "zoom-dialog";
  dlg.setAttribute("aria-label", "Diagram, full size");
  dlg.innerHTML =
    '<button type="button" class="zoom-close" aria-label="Close">&#x2715;</button>' +
    '<div class="zoom-scroll"><img alt="" /></div>' +
    '<p class="zoom-tip">Tap the picture to zoom in or out</p>';
  document.body.appendChild(dlg);
  const scroller = dlg.querySelector(".zoom-scroll");
  const img = dlg.querySelector("img");
  let opener = null;

  const open = (src, alt, from) => {
    opener = from;
    dlg.classList.remove("is-zoomed");
    img.src = src;
    img.alt = alt || "";
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    document.body.classList.add("zoom-locked");
    scroller.scrollTo(0, 0);
  };

  triggers.forEach((el) => {
    const src = el.getAttribute("data-zoom");
    const pic = el.tagName === "IMG" ? el : el.querySelector("img");
    el.addEventListener("click", () => open(src, pic ? pic.alt : "", el));
  });

  // Zoom in around the point that was tapped
  img.addEventListener("click", (e) => {
    const r = img.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const fy = (e.clientY - r.top) / r.height;
    const zoomed = dlg.classList.toggle("is-zoomed");
    if (zoomed) {
      requestAnimationFrame(() => {
        const r2 = img.getBoundingClientRect();
        scroller.scrollLeft += r2.left + r2.width * fx - scroller.clientWidth / 2;
        scroller.scrollTop += r2.top + r2.height * fy - scroller.clientHeight / 2;
      });
    }
  });

  const close = () => {
    if (dlg.open && typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  };
  dlg.querySelector(".zoom-close").addEventListener("click", close);
  scroller.addEventListener("click", (e) => {
    if (e.target === scroller) close();
  });
  dlg.addEventListener("close", () => {
    document.body.classList.remove("zoom-locked");
    if (opener) opener.focus();
  });
});
