---
name: mobile-build-verify
description: Comprehensive verification loop for BuliganAI React Native / Expo application: static analysis, TypeScript checking, Jest unit tests, native prebuild validation, and APK build readiness.
---

# Mobile Build & Verify Skill (`mobile-build-verify`)

This skill governs the verification and quality assurance loop for BuliganAI before any code is committed or merged into `main`/`dev`.

## The Verification Loop

Before claiming any task is done or committing code:

1. **TypeScript Type Check**
   ```bash
   npx tsc --noEmit
   ```
   - Must return 0 errors.

2. **Linting & Code Formatting**
   ```bash
   npm run lint # or npx eslint .
   ```
   - Must pass with 0 errors and 0 unaddressed warnings.

3. **Unit & Integration Tests**
   ```bash
   npm test -- --watchAll=false
   ```
   - All Jest unit tests (prompt builders, FTS5 query formatters, context sliding, session reducers) must pass with 100% green status.

4. **Native Prebuild & Dependency Check**
   ```bash
   npx expo prebuild --clean # or dry-run validation
   ```
   - Ensure native config plugins for `llama.rn`, `expo-sqlite`, or native permissions compile cleanly.

## Rules & Disciplines
- **Evidence Before Assertions**: Always execute verification commands and inspect the output. Never assert that code works without running the check.
- **Atomic Commits**: Only commit once all 4 checks pass cleanly.
- **Clean Git Status**: Untracked scratch files must be removed or ignored in `.gitignore`.
