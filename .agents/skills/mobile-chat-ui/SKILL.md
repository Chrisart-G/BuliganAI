---
name: mobile-chat-ui
description: UI/UX design and implementation patterns for BuliganAI's offline mobile chat interface in React Native / Expo, featuring token streaming, hazard category selectors, model manager, emergency contact speed dials, and a11y compliance.
---

# Mobile Chat UI Skill (`mobile-chat-ui`)

This skill defines the user interface requirements for BuliganAI, ensuring high responsiveness, clear crisis communication, and effortless accessibility for citizens of Hinigaran.

## Core UI Components

1. **Hazard Category Quick-Selector (Header / Top Bar)**
   - Fast toggle chips for: `Typhoon`, `Flood`, `Earthquake`, `Fire`, `Landslide`, `General`.
   - Selecting a hazard filters initial quick prompts and prioritizes relevant localized guidelines.

2. **Streaming Chat Message List**
   - High-performance FlatList / FlashList with inverted rendering or automatic scroll-to-bottom.
   - Distinct visual styles for `user`, `assistant`, and `system/emergency-alert` bubbles.
   - Markdown rendering for bullet points, bold instructions, and emergency contact numbers.
   - Thinking indicator / pulsating typing state while first tokens are being computed.

3. **Performance & Diagnostic Indicators**
   - Live Token/s generation badge (`e.g., 14.2 tok/s`).
   - RAM consumption / context window gauge.
   - Offline status pill: Clear visual confirmation that the app is running 100% on-device without internet.

4. **Emergency Quick-Dial Bar**
   - Persistent or 1-tap expandable drawer with verified Hinigaran emergency phone numbers (MDRRMO, BFP Fire Station, PNP Police, RHU / Ambulance).
   - Allows native `tel:` linking for immediate dialing even when cellular data is disabled.

5. **Model & Knowledge Manager Modal**
   - Manage local `.gguf` model files stored in app document directory.
   - SHA-256 integrity checker with file size validation.
   - Switch active models or adjust generation parameters (temperature, max tokens).

6. **Accessibility (a11y) & Usability Standards**
   - High contrast color palette suitable for low-light power-outage conditions.
   - Scalable fonts and minimum 48x48 dp touch targets.
   - `accessibilityLabel` and `accessibilityRole` on all interactive buttons, chips, and input fields.

## Checklist Before Completing UI Tasks
- [ ] UI stays fluid (60 FPS) during active token generation.
- [ ] Hazard chips correctly update active chat context.
- [ ] Emergency contacts are always 1-tap accessible.
- [ ] Markdown renders properly without layout flickering.
- [ ] Screen reader / TalkBack labels are present on all controls.
