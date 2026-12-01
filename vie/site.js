(() => {
  "use strict";
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const canAnimate = () => motion.matches && !navigator.connection?.saveData;
  let gsap, wave;
  if (canAnimate()) {
    const loadMotion = () => {
      if (!canAnimate()) return;
      const script = document.createElement("script");
      script.src = "./gsap.min.js";
      script.async = true;
      script.onload = () => {
        gsap = window.gsap;
        if (!gsap || !canAnimate()) return;
        gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
          // Content is never hidden by CSS and starts readable before this optional script arrives.
          gsap.fromTo(".hero-art .phone", { y: 9 }, { y: 0, duration: 0.55, ease: "power2.out", clearProps: "transform" });
          gsap.fromTo(".hero-art .orbit", { opacity: .56 }, { opacity: 1, duration: .75, stagger: .08, ease: "power2.out", clearProps: "opacity" });
        });
      };
      document.head.append(script);
    };
    if ("requestIdleCallback" in window) requestIdleCallback(loadMotion, { timeout: 1100 });
    else addEventListener("load", loadMotion, { once: true });
  }

  const modal = document.querySelector("#shot-modal");
  const full = document.querySelector("#modal-image");
  const title = document.querySelector("#shot-title");
  let origin;
  if (typeof modal.showModal === "function") {
    document.querySelector("#screens").addEventListener("click", (event) => {
      const shot = event.target.closest("[data-shot]");
      if (!shot || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      origin = shot;
      title.textContent = shot.dataset.name;
      full.alt = shot.querySelector("img").alt;
      full.src = shot.href;
      modal.showModal();
      document.querySelector("#close-shot").focus();
    });
    document.querySelector("#close-shot").addEventListener("click", () => modal.close());
    modal.addEventListener("close", () => origin?.focus({ preventScroll: true }));
    modal.addEventListener("click", (event) => {
      if (event.target !== modal) return;
      const b = modal.getBoundingClientRect();
      if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) modal.close();
    });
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
