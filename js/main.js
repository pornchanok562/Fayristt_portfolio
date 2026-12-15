document.addEventListener("DOMContentLoaded", () => {
  // Subtle 3D tilt interaction on the ID card
  const cardWrapper = document.querySelector(".id-card-wrapper");
  const scratchCanvas = document.querySelector(".scratch-canvas");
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

  // Scratch-off coating over the ID card code box
  if (scratchCanvas) {
    const ctx = scratchCanvas.getContext("2d", { willReadFrequently: true });
    const scratchPrompt = document.querySelector(".scratch-prompt");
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
      ctx.fillStyle = "#6B6B6B";
      ctx.fillRect(0, 0, scratchCanvas.width, scratchCanvas.height);
    };

    initScratchLayer();
    window.addEventListener("resize", initScratchLayer);
    const cardImg = document.querySelector(".id-card-img");
    if (cardImg && !cardImg.complete) {
      cardImg.addEventListener("load", initScratchLayer, { once: true });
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

  const dockItems = document.querySelectorAll(".dock-item");
  dockItems.forEach((item) => {
    const img = item.querySelector(".dock-icon");
    if (!img) return;

    const activeSrc = img.getAttribute("data-active-src");
    const defaultSrc = img.getAttribute("data-default-src");

    if (item.classList.contains("is-active") && activeSrc) {
      img.src = activeSrc;
    } else if (defaultSrc) {
      img.src = defaultSrc;
    }
  });
});
