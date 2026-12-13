# Mây Mâm Tết · web chat

Open `/tet-model/` from a static HTTPS server. Chromium at 1440px and 390px were tested with the UI and the same GGUF as the CPU evaluation. No inference endpoint: the page verifies the model file with SHA-256 and initializes its single-thread WebAssembly engine after the first question. Every turn is serialized independently using the model's own `question =>` delimiter; visible chat history is not sent to the engine. Clearing chat does not discard the model weights. No account, prompt upload, or analytics.

Model: `May-Mam-Tet-Chat-v1-F16.gguf`, SHA-256 `0d35b34e5738a0d50764c47ed378a0e29a754a7a5c325fcdbab06757a6b0be44`. Experimental narrow Vietnamese model; do not rely on it for dietary restrictions, allergies, practical budgets, or cultural claims. The 11/30 evaluation is the previously run expanded synthetic test, not a general benchmark.

Runtime: `@wllama/wllama@2.3.7` from the npm registry ([project and source](https://github.com/ngxson/wllama)), distributed under the included MIT notice. The bundle and single-thread WASM are served from this site; no CDN is needed to chat.
