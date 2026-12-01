(() => {
  "use strict";
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const canAnimate = () => motion.matches && !navigator.connection?.saveData;
  let gsap, wave;
  if (canAnimate()) {
    const loadMotion = () => {
      if (!canAnimate()) return;
      const script = document.createElement("script");
      script.src = "/vie/gsap.min.js";
      script.async = true;
      script.onload = () => {
        gsap = window.gsap;
        if (!gsap || !canAnimate()) return;
        gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", (context) => {
          if (!("IntersectionObserver" in window) || !canAnimate()) return;
          const observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              observer.unobserve(entry.target);
              if (!canAnimate()) continue;
              context.add(() => gsap.fromTo(entry.target,
                { opacity: 0.55, y: 18 },
                { opacity: 1, y: 0, duration: 0.6, ease: "power2.out", clearProps: "opacity,transform" }
              ));
            }
          }, { threshold: 0.20 });
          // Don't hide or move content a visitor has already scrolled to.
          for (const section of document.querySelectorAll("[data-motion-reveal]")) {
            if (section.getBoundingClientRect().top > innerHeight) observer.observe(section);
          }
          return () => observer.disconnect();
        });
      };
      document.head.append(script);
    };
    if ("requestIdleCallback" in window) requestIdleCallback(loadMotion, { timeout: 1100 });
    else addEventListener("load", loadMotion, { once: true });
  }

  const track = document.querySelector("#gallery-track");
  const shots = [...track.querySelectorAll("[data-shot]")];
  const previous = document.querySelector("#gallery-prev");
  const next = document.querySelector("#gallery-next");
  const modal = document.querySelector("#shot-modal");
  const full = document.querySelector("#modal-image");
  const title = document.querySelector("#shot-title");
  const count = document.querySelector("#shot-count");
  const modalPrev = document.querySelector("#shot-prev");
  const modalNext = document.querySelector("#shot-next");
  let origin, index = 0;

  const syncTrack = () => {
    previous.disabled = track.scrollLeft <= 5;
    next.disabled = track.scrollWidth - track.clientWidth - track.scrollLeft <= 5;
  };
  const offsetTo = (shot) => shot.getBoundingClientRect().left - track.getBoundingClientRect().left - 4;
  const moveTrack = (dir) => {
    const positions = shots.map(offsetTo);
    const candidate = dir > 0 ? positions.find(p => p > 5) : positions.slice().reverse().find(p => p < -5);
    track.scrollBy({ left: candidate ?? dir * track.clientWidth, behavior: motion.matches ? "smooth" : "auto" });
  };
  previous.addEventListener("click", () => moveTrack(-1));
  next.addEventListener("click", () => moveTrack(1));
  track.addEventListener("scroll", syncTrack, { passive: true });
  window.addEventListener("resize", syncTrack, { passive: true });
  track.addEventListener("keydown", event => {
    if (event.target !== track || !["ArrowRight", "ArrowLeft"].includes(event.key)) return;
    event.preventDefault();
    moveTrack(event.key === "ArrowRight" ? 1 : -1);
  });
  document.querySelector("#gallery-controls").hidden = false;
  syncTrack();

  const viewShot = (n) => {
    if (n < 0 || n >= shots.length) return;
    index = n;
    const shot = shots[index];
    title.textContent = shot.dataset.name;
    full.alt = shot.querySelector("img").alt;
    full.src = shot.href;
    count.textContent = `${index + 1} / ${shots.length}`;
    if (index === 0 && document.activeElement === modalPrev) document.querySelector("#close-shot").focus();
    if (index === shots.length - 1 && document.activeElement === modalNext) document.querySelector("#close-shot").focus();
    modalPrev.disabled = index === 0;
    modalNext.disabled = index === shots.length - 1;
  };
  if (typeof modal.showModal === "function") {
    track.addEventListener("click", (event) => {
      const shot = event.target.closest("[data-shot]");
      if (!shot || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      origin = shot;
      viewShot(shots.indexOf(shot));
      modal.showModal();
      document.querySelector("#close-shot").focus();
    });
    document.querySelector("#close-shot").addEventListener("click", () => modal.close());
    modalPrev.addEventListener("click", () => viewShot(index - 1));
    modalNext.addEventListener("click", () => viewShot(index + 1));
    modal.addEventListener("keydown", event => {
      if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
      event.preventDefault();
      viewShot(index + (event.key === "ArrowRight" ? 1 : -1));
    });
    let swipe;
    full.addEventListener("pointerdown", event => {
      if ((event.pointerType === "touch" || event.pointerType === "pen") && event.isPrimary) {
        swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
        full.setPointerCapture?.(event.pointerId);
      } else swipe = null;
    });
    full.addEventListener("pointerup", event => {
      if (swipe?.id !== event.pointerId) return;
      const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.4) viewShot(index + (dx < 0 ? 1 : -1));
    });
    full.addEventListener("pointercancel", () => { swipe = null; });
    modal.addEventListener("close", () => origin?.focus({ preventScroll: true }));
    modal.addEventListener("click", (event) => {
      if (event.target !== modal) return;
      const b = modal.getBoundingClientRect();
      if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) modal.close();
    });
  }

  const info = document.querySelector("#footer-modal");
  if (typeof info.showModal === "function") {
    let footerOrigin;
    document.querySelectorAll(".footer-entry summary").forEach(summary => {
      summary.setAttribute("aria-haspopup", "dialog");
      summary.setAttribute("role", "button");
      summary.tabIndex = 0;
      summary.addEventListener("click", event => {
        event.preventDefault();
        footerOrigin = summary;
        document.querySelector("#footer-modal-title").textContent = summary.textContent;
        document.querySelector("#footer-modal-body").replaceChildren(...[...summary.nextElementSibling.childNodes].map(n => n.cloneNode(true)));
        info.showModal();
        document.querySelector("#close-footer").focus();
      });
    });
    document.querySelector("#close-footer").addEventListener("click", () => info.close());
    info.addEventListener("close", () => footerOrigin?.focus({ preventScroll: true }));
  }

  const button = document.querySelector("#speak");
  const status = document.querySelector("#voice-status");
  const synth = window.speechSynthesis;
  let utterance;
  const t = (key) => window.vieTranslate?.(key) ?? key;
  const idleNote = "No autoplay. The sample starts only when you press play.";
  let currentNote = idleNote;
  const showNote = (note) => { currentNote = note; status.textContent = t(note); };
  const finish = (note) => {
    utterance = null;
    wave?.kill();
    gsap?.set(".wave i", { clearProps: "transform" });
    button.textContent = t("Play sample");
    showNote(note);
  };
  motion.addEventListener?.("change", () => {
    if (!canAnimate()) {
      wave?.kill();
      gsap?.set(".wave i", { clearProps: "transform" });
    }
  });
  if (!synth || !window.SpeechSynthesisUtterance) {
    showNote("Local speech is not supported by this browser.");
    document.addEventListener("vie-language-change", () => showNote(currentNote));
    return;
  }
  button.hidden = false;
  button.textContent = t("Play sample");
  showNote(idleNote);
  document.addEventListener("vie-language-change", () => {
    if (utterance) {
      utterance.onend = utterance.onerror = null;
      synth.cancel();
      finish(idleNote);
    } else {
      button.textContent = t("Play sample");
      showNote(currentNote);
    }
  });
  button.addEventListener("click", () => {
    if (utterance) {
      const current = utterance;
      current.onend = current.onerror = null;
      synth.cancel();
      finish("Sample stopped.");
      return;
    }
    const lang = window.vieLanguage?.() ?? "en";
    const voice = synth.getVoices().find(v => v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === lang);
    if (!voice) {
      showNote("No matching local voice is available. You can still browse the screenshots.");
      return;
    }
    const sample = new SpeechSynthesisUtterance(document.querySelector(".sample").textContent.trim().replace(/^“|”$/g, ""));
    sample.voice = voice;
    sample.lang = voice.lang;
    sample.onstart = () => {
      button.textContent = t("Stop sample");
      showNote("Playing a local browser voice.");
      if (gsap && canAnimate()) wave = gsap.to(".wave i", { scaleY: .42, duration: .38, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: .025, from: "center" } });
    };
    sample.onend = () => finish("Sample finished.");
    sample.onerror = () => finish("The local voice could not play this sample.");
    utterance = sample;
    button.textContent = t("Stop sample");
    showNote("Starting local voice…");
    synth.speak(sample);
  });
  addEventListener("pagehide", () => { if (utterance) synth.cancel(); });
})();
