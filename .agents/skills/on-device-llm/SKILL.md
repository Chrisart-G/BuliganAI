---
name: on-device-llm
description: Guidelines for loading, quantizing, and streaming tokens from local on-device GGUF models via llama.rn / llama.cpp in React Native / Expo. Covers background C++ thread execution, token streaming, context sliding, stop tokens, and low-RAM lifecycle management.
---

# On-Device LLM Skill (`on-device-llm`)

This skill governs the integration, lifecycle, memory safety, and generation pipeline of on-device LLMs (such as Gemma 3n E2B, SmolLM2, Qwen2.5, and Llama 3.2 GGUFs) using `llama.rn` (`llama.cpp` bindings) in React Native / Expo.

## Core Directives

1. **Native Background Thread Execution**
   - Inference MUST execute on native C++ worker threads via `llama.rn`. Never block the JavaScript/Hermes or UI event loops.
   - Target 60 FPS sustained UI responsiveness while tokens stream.

2. **Model Loading & Memory Management**
   - Enforce explicit `initLlama({ model: path, n_ctx: 1024, n_threads: 4, n_gpu_layers: 0 })` configurations tailored to low-to-mid-range Android hardware.
   - Context window (`n_ctx`) default: 1024–2048 tokens. Never allocate excessive context buffers that risk OOM terminations on 3GB–4GB RAM phones.
   - Always retain the model reference cleanly and implement an explicit `release()` teardown function.

3. **Lifecycle & Low-RAM Safety**
   - Listen to React Native `AppState` changes (`active`, `background`, `inactive`).
   - If memory warning events fire or when backgrounded during intense usage, pause generation or release context resources to avoid OS-level kills.
   - Verify SHA-256 integrity of the `.gguf` file before initializing to prevent corrupted model crashes.

4. **Token Streaming & Stop Sequences**
   - Stream tokens incrementally using event callbacks/listeners (`onToken` or stream emitters).
   - Enforce exact stop tokens depending on the active model family:
     - Gemma / Gemma 3n: `<end_of_turn>`, `<start_of_turn>`
     - ChatML (Qwen): `<|im_end|>`, `<|im_start|>`
     - Llama-3: `<|eot_id|>`, `<|start_header_id|>`
   - Trim thinking tokens / special tokens before appending to user-visible chat bubbles.

5. **Prompt Formatter & Context Truncation**
   - Proactively slide or summarize historical messages when prompt token count exceeds 70% of `n_ctx`.
   - Prepend essential system instructions (e.g. Hinigaran emergency protocols) before historical user-assistant turns.

## Checklist Before Completing LLM Tasks
- [ ] Model loads without memory leaks.
- [ ] Tokens stream smoothly without dropping UI frame rate.
- [ ] Stop tokens cleanly terminate generation without hanging.
- [ ] Context sliding preserves recent dialogue and core system instructions.
- [ ] Lifecycle listener handles backgrounding and cleanup gracefully.
