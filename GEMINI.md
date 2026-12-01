# BuliganAI - Agent Development Environment & Project Guidelines

## 1. Project Context & Mission
- **Application**: **BuliganAI**
- **Domain**: Offline-Resilient Mobile AI Assistant & Disaster Information System for the **Municipality of Hinigaran, Negros Occidental** (Academic Year 2026–2027).
- **Core Purpose**: Provide local citizens and emergency responders with instant, 100% on-device access to:
  - Localized disaster protocols & preparedness guides
  - Hazard-specific emergency guidance (Typhoon, Flood, Earthquake, Fire, Landslide)
  - Emergency contacts (PNP, BFP, MDRRMO, local rescue units) and evacuation center details
  - Locally cached disaster advisories & safety procedures
  - All functional without electricity/grid power or cellular/internet connectivity.

---

## 2. Git & Feature Development Workflow
- **Always create a new branch**: Whenever creating a new feature, fixing a bug, or starting a new implementation, ALWAYS create and switch to a dedicated Git branch first (`feat/...` or `fix/...`) before making changes. Never commit directly to `main` or `dev`.
- **Merge discipline**: Once verified with clean tests and linting, merge (`--no-ff`) into `dev` / `main`.
- **No Co-Author attribution**: Never add yourself (`Co-authored-by: ...`) as a co-author in Git commit messages. Keep commit messages clear, atomic, and conventional (`feat: ...`, `fix: ...`, `chore: ...`).

---

## 3. Superpowers & Verification Workflow
- **Superpowers First**: Always follow structured problem-solving workflows:
  - `brainstorming`: Clarify requirements and explore architectural decisions before starting new components.
  - `writing-plans`: Document multi-step plans before modifying or creating code.
  - `test-driven-development`: Write tests prior to implementing business logic.
  - `systematic-debugging`: Investigate root causes rigorously before proposing fixes.
  - `verification-before-completion`: Always verify test outputs and build status before declaring tasks done.
- **Verify, never guess**: After every code change, execute static analysis/linting and run tests until 0 errors and 0 warnings are present before committing.

---

## 4. Offline Mobile Chatbot Architecture Standards
- **100% Offline-First**: Zero mandatory cloud dependencies at runtime. All LLM inference, tokenization, chat history persistence, and RAG/knowledge retrieval must operate completely offline on-device.
- **Memory & Thermal Safety**:
  - Target quantized small language models (GGUF Q4_K_M / INT4 formats, specifically small edge models like Gemma 3n E2B / SmolLM2 / Qwen2.5 / Llama-3.2).
  - Offload model inference strictly to native background threads / native bridge threads (e.g., `llama.rn` native C++ threads) so the React Native / Expo UI thread stays at a consistent 60 FPS.
  - Enforce proactive context window sliding and truncation to avoid out-of-memory (OOM) crashes on low-to-mid-range mobile devices common in rural municipalities.
  - Handle low-RAM lifecycle events and properly release model context when the application enters the background if memory thresholds are exceeded.

---

## 5. Technology Stack & Target Formats
- **Framework**: React Native / Expo (Config plugins / Prebuild for native bindings).
- **On-Device Inference**: `llama.rn` (llama.cpp bindings for React Native).
- **Primary Model Format**: GGUF (`.gguf`, Q4_K_M quantized edge models like Gemma 3n E2B / Qwen2.5 / SmolLM2).
- **Local Storage & Memory**: SQLite (via `expo-sqlite` or `op-sqlite`) with FTS5 virtual tables for full-text search + BM25 keyword matching for offline disaster FAQ, contacts, and evacuation center retrieval.
