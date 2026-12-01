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
  const finish = (note) => {
    utterance = null;
    wave?.kill();
    gsap?.set(".wave i", { clearProps: "transform" });
    button.textContent = "Play sample";
    status.textContent = note;
  };
  motion.addEventListener?.("change", () => {
    if (!canAnimate()) {
      wave?.kill();
      gsap?.set(".wave i", { clearProps: "transform" });
    }
  });
  if (!synth || !window.SpeechSynthesisUtterance) {
    status.textContent = "Local speech is not supported by this browser.";
    return;
  }
  button.hidden = false;
  status.textContent = "No autoplay. The sample starts only when you press play.";
  button.addEventListener("click", () => {
    if (utterance) {
      const current = utterance;
      current.onend = current.onerror = null;
      synth.cancel();
      finish("Sample stopped.");
      return;
    }
    const voice = synth.getVoices().find((v) => v.localService && /^en(?:[-_]|$)/i.test(v.lang));
    if (!voice) {
      status.textContent = "No local English voice is available. You can still browse the screenshots.";
      return;
    }
    const sample = new SpeechSynthesisUtterance("The river was quiet, and the first light of morning reached the bridge.");
    sample.voice = voice;
    sample.lang = voice.lang;
    sample.onstart = () => {
      button.textContent = "Stop sample";
      status.textContent = "Playing a local browser voice.";
      if (gsap && canAnimate()) wave = gsap.to(".wave i", { scaleY: .42, duration: .38, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: .025, from: "center" } });
    };
    sample.onend = () => finish("Sample finished.");
    sample.onerror = () => finish("The local voice could not play this sample.");
    utterance = sample;
    button.textContent = "Stop sample";
    status.textContent = "Starting local voice…";
    synth.speak(sample);
  });
  addEventListener("pagehide", () => { if (utterance) synth.cancel(); });
})();
