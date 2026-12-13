import { applyContext } from "./context-count-v2.js";
const isV3 = new URLSearchParams(location.search).get("model") === "v3";
const version = isV3 ? "v3" : "v2";
const modelFile = "May-Mam-Tet-Chat-" + version + "-F16.gguf";
const MODEL = new URL("./models/" + modelFile, import.meta.url);
const WASM = new URL("./vendor/wllama-2.3.7.wasm", import.meta.url);
const SIZE = isV3 ? 3143424 : 3127872;
const SHA256 = isV3
  ? "2204b3711feb9a1ddad2998b22769eeee641286381e4a1729686539aa882ead1"
  : "4498a7ebadabafd0f37e39ee28d442584295ce1c7e50cf441ce753f554927f07";
const contextTokens = 256;
const maxOutput = 78;
const $ = (s) => document.querySelector(s);
const thread = $("#thread");
const composer = $("#composer");
const question = $("#question");
const send = $("#send");
const clear = $("#clear");
const stop = $("#stop");
$("#model-name").textContent = "Mây Mâm Tết Chat " + version;
$("#download-model").href = MODEL.href;
if (isV3) {
  $("#model-v2").removeAttribute("aria-current");
  $("#model-v3").setAttribute("aria-current", "page");
}

const temperature = $("#temperature");
const temperatureValue = $("#temperature-value");
const formatTemperature = value => value.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
function showTemperature() {
  const display = formatTemperature(temperature.valueAsNumber);
  temperatureValue.textContent = display;
  temperature.setAttribute("aria-valuetext", display);
}
temperature.addEventListener("input", showTemperature);
showTemperature();
const pill = $("#pill");
const progress = $("#progress");
const prompts = [...document.querySelectorAll("[data-prompt]")];
let model, busy = false, controller, menuContext = null;
const firstMessage = thread.firstElementChild.cloneNode(true);
const silent = { debug() {}, log() {}, info() {}, warn() {}, error() {} };

function status(text, kind) {
  pill.textContent = text;
  pill.dataset.state = kind;
}

function appendBubble(kind, text) {
  const article = document.createElement("article");
  article.className = "bubble " + kind;
  const title = document.createElement("span");
  title.className = "speaker";
  title.textContent = kind === "user" ? "Bạn" : kind === "error" ? "Trình duyệt" : "Mây · Model " + version;
  const p = document.createElement("p");
  p.textContent = text;
  article.append(title, p);
  thread.append(article);
  thread.scrollTop = thread.scrollHeight;
  return { article, p };
}

function setBusy(phase) {
  busy = Boolean(phase);
  question.readOnly = busy;
  clear.disabled = busy;
  temperature.disabled = busy;
  send.disabled = busy;
  send.hidden = phase === "generating";
  stop.hidden = phase !== "generating";
  for (const button of prompts) button.disabled = busy;
}

async function fetchModel() {
  const response = await fetch(MODEL, { credentials: "omit" });
  if (!response.ok) throw new Error("Không tải được file model (" + response.status + ").");
  let bytes;
  if (!response.body || !window.crypto?.subtle) {
    if (!window.crypto?.subtle) throw new Error("Cần mở trang bằng HTTPS để xác minh model.");
    bytes = new Uint8Array(await response.arrayBuffer());
  } else {
    const reader = response.body.getReader();
    bytes = new Uint8Array(SIZE);
    let offset = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (offset + value.length > SIZE) throw new Error("Kích thước model không khớp.");
        bytes.set(value, offset);
        offset += value.length;
        const percent = Math.round(offset * 100 / SIZE);
        progress.value = percent;
        status("Đang tải trọng số · " + percent + "%", "loading");
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    if (offset !== SIZE) throw new Error("File model chưa tải đủ. Hãy thử lại.");
  }
  const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map(byte => byte.toString(16).padStart(2, "0")).join("");
  if (digest !== SHA256) throw new Error("File model không vượt qua kiểm tra SHA-256.");
  return new File([bytes], modelFile, { type: "application/octet-stream" });
}

async function load() {
  if (model) return model;
  if (typeof WebAssembly !== "object") throw new Error("Trình duyệt này không hỗ trợ WebAssembly.");
  status("Đang chuẩn bị model…", "loading");
  progress.hidden = false;
  progress.removeAttribute("value");
  let pending;
  try {
    const [{ Wllama }, file] = await Promise.all([import("./vendor/wllama-2.3.7.js"), fetchModel()]);
    status("Đang khởi động WebAssembly…", "loading");
    progress.removeAttribute("value");
    pending = new Wllama({ "single-thread/wllama.wasm": WASM.href }, { logger: silent });
    await pending.loadModel([file], { n_threads: 1, n_ctx: contextTokens, n_batch: 64, seed: 42 });
    model = pending;
    return model;
  } catch (error) {
    try { await pending?.exit(); } catch { /* Preserve the original error. */ }
    throw error;
  } finally {
    progress.hidden = true;
  }
}

async function submit() {
  const text = question.value.trim().normalize("NFC");
  if (!text || busy) return;
  const temp = temperature.valueAsNumber;
  const began = performance.now();
  setBusy("loading");
  let output;
  try {
    const engine = await load();
    const context = applyContext(text, menuContext);
    const prompt = context.text + " =>";
    const tokens = await engine.tokenize(prompt);
    if (tokens.length + maxOutput + 2 > contextTokens) {
      status("Model đã sẵn sàng", "ready");
      appendBubble("error", "Câu hỏi quá dài cho bản " + version + ". Hãy rút gọn rồi gửi lại.");
      question.focus();
      return;
    }
    const sent = appendBubble("user", text);
    if (context.reused) {
      const note = document.createElement("small");
      note.textContent = "Ngữ cảnh dùng: " + context.text;
      sent.article.append(note);
    }
    question.value = "";
    output = appendBubble("model", "Đang viết…");
    controller = new AbortController();
    setBusy("generating");
    status("Đang sinh câu trả lời trên thiết bị…", "loading");
    const answer = await engine.createCompletion(prompt, {
      nPredict: maxOutput,
      useCache: false,
      sampling: { temp },
      abortSignal: controller.signal,
      onNewToken(_token, _piece, current) {
        output.p.textContent = current.trimStart();
        thread.scrollTop = thread.scrollHeight;
      }
    });
    const reply = answer.trim();
    if (reply && !controller.signal.aborted) menuContext = context.next;
    output.p.textContent = reply || (controller.signal.aborted ? "Đã dừng." : "Model không tạo câu trả lời cho câu này.");
    const note = document.createElement("small");
    note.textContent = controller.signal.aborted ? "Đã dừng sinh" : "Temperature " + formatTemperature(temp) + " · Đầu ra nguyên văn, chưa kiểm chứng";
    output.article.append(note);
    const seconds = ((performance.now() - began) / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
    status("Chạy trên thiết bị · " + seconds + " giây", "ready");
  } catch (error) {
    if (controller?.signal.aborted) {
      if (output && (output.p.textContent === "Đang viết…" || !output.p.textContent)) output.p.textContent = "Đã dừng.";
      status("Đã dừng sinh câu trả lời", "ready");
    } else {
      console.error("Mây Mâm Tết:", error);
      if (output?.p.textContent === "Đang viết…") output.article.remove();
      if (!question.value) question.value = text;
      const detail = error?.message || "";
      const helpful = /^Không tải được|^Kích thước|^Cần mở trang|^File model|^Trình duyệt này/.test(detail);
      appendBubble("error", helpful ? detail : "Không thể chạy model trên trình duyệt này. Hãy thử lại hoặc tải GGUF để chạy bằng llama.cpp.");
      status("Chưa chạy được model", "error");
    }
  } finally {
    controller = undefined;
    setBusy("");
  }
}

composer.addEventListener("submit", (event) => { event.preventDefault(); void submit(); });
question.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing && !busy && matchMedia("(pointer:fine)").matches) {
    event.preventDefault();
    if (question.value.trim()) composer.requestSubmit();
  }
});
for (const button of prompts) button.addEventListener("click", () => {
  question.value = button.dataset.prompt;
  question.focus();
});
clear.addEventListener("click", () => {
  if (busy) return;
  thread.replaceChildren(firstMessage.cloneNode(true));
  menuContext = null;
  question.value = "";
  status(model ? "Model đã sẵn sàng" : "Chưa tải model", model ? "ready" : "idle");
});
stop.addEventListener("click", () => { controller?.abort(); });
