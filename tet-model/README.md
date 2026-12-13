# Mây Mâm Tết · web chat

Open `/tet-model/` from a static HTTPS server. Chromium at 1440px and 390px were tested with the UI and the same GGUF as the CPU evaluation. No inference endpoint: the page verifies the model file with SHA-256 and initializes its single-thread WebAssembly engine after the first question. For simple follow-ups, the browser carries the active menu's item count, Tết day, region and vegetarian preference in memory and displays the expanded question. The unchanged GGUF still receives its normal single-turn `question =>` prompt. Unrecognized turns are not rewritten; general conversation history is not fed to the model. Reloading or clearing the chat resets menu context. Clearing chat does not discard the model weights. No account, prompt upload, or analytics. The Temperature slider (0–1.6, step 0.1) sets the engine sampling temperature for the next turn. It defaults to 0 and is not stored across reloads; each completed reply records the value used.

Model: `May-Mam-Tet-Chat-v2-F16.gguf`, SHA-256 `4498a7ebadabafd0f37e39ee28d442584295ce1c7e50cf441ce753f554927f07`. Experimental narrow Vietnamese model; do not rely on it for dietary restrictions, allergies, practical budgets, or cultural claims. V2 learns greetings and basic dialogue. On held-out prompts: 14/17 basic and mixed-intent cases, 6/6 menu smoke cases, and 12/30 expanded cases. This is not a general benchmark; V2 still has significant limits. V1 remains available at the original GGUF path.

Runtime: `@wllama/wllama@2.3.7` from the npm registry ([project and source](https://github.com/ngxson/wllama)), distributed under the included MIT notice. The bundle and single-thread WASM are served from this site; no CDN is needed to chat.

## Thử số lượng món với v3

Open `?model=v3` (or select v3 on the page) for the count-focused experiment;
v2 remains the default. V3 adds menu-count examples through ten distinct dishes.
It is not guaranteed to honor all quantities, regional preferences or long,
conflicting instructions. The raw model's reply is never padded by JavaScript.
V3 GGUF SHA-256: `2204b3711feb9a1ddad2998b22769eeee641286381e4a1729686539aa882ead1`.

At temperature 0 in llama.cpp b13171 (78 output tokens), v3 passed 24/31
count prompts and 4/8 long prompts, compared with v2's 7/31 and 0/8.
It returned ten distinct vegetarian dishes for the original user prompt and a
longer variant. It still missed the shorter target in a long “8, then change
to 3” request and misread greeting-only and thanks-only long prompts.
Short basic dialogue: 16/17 (v2 14/17); original menu smoke: 5/6 (v2 6/6).
Tests used separate question text, a fixed dish catalog and deterministic
sampling; these figures do not measure general accuracy.
