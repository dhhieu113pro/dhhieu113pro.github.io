# Mây Mâm Tết · web chat

Open `/tet-model/` from a static HTTPS server. Chromium at 1440px and 390px were tested with the UI and the same GGUF as the CPU evaluation. No inference endpoint: the page verifies the model file with SHA-256 and initializes its single-thread WebAssembly engine after the first question. Every turn is serialized independently using the model's own `question =>` delimiter; visible chat history is not sent to the engine. Clearing chat does not discard the model weights. No account, prompt upload, or analytics.

Model: `May-Mam-Tet-Chat-v2-F16.gguf`, SHA-256 `4498a7ebadabafd0f37e39ee28d442584295ce1c7e50cf441ce753f554927f07`. Experimental narrow Vietnamese model; do not rely on it for dietary restrictions, allergies, practical budgets, or cultural claims. V2 learns greetings and basic dialogue. On held-out prompts: 14/17 basic and mixed-intent cases, 6/6 menu smoke cases, and 12/30 expanded cases. This is not a general benchmark; V2 still has significant limits. V1 remains available at the original GGUF path.

Runtime: `@wllama/wllama@2.3.7` from the npm registry ([project and source](https://github.com/ngxson/wllama)), distributed under the included MIT notice. The bundle and single-thread WASM are served from this site; no CDN is needed to chat.
