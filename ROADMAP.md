# J.A.R.V.I.S. — Long-Term Development Roadmap

**Project vision:** Build a dependable, voice-first personal AI assistant inspired by the JARVIS experience: conversational, useful, proactive with permission, and able to work across the user's devices and business workflows.

This roadmap records intended capabilities. A feature is **planned** until it has been implemented, tested, and documented. AI-generated descriptions of future abilities do not mean those abilities already exist.

## Product principles

- **User control first:** Ask before consequential actions; provide clear controls to pause integrations and revoke access.
- **Privacy by design:** Collect only data needed for a feature, explain what is collected, and protect credentials and personal information.
- **Secure by default:** Keep API keys server-side. Use authentication, least-privilege permissions, and additional confirmation for sensitive actions.
- **Honest status:** The interface must distinguish working, unavailable, planned, and experimental capabilities.
- **Reliable before impressive:** Prioritise dependable core functions, graceful error handling, and recovery over flashy demonstrations.
- **Build incrementally:** Prefer affordable, maintainable integrations and verify each stage on both mobile and desktop.

## Capability roadmap

### 1. The Brain — conversational intelligence and memory
**Priority: foundational**

- Reliable Gemini-powered conversations, including multiple consecutive turns.
- Conversation context and user-approved persistent memory.
- Clear handling of timeouts, API errors, retries, and service outages.
- Research and summarisation with source awareness.
- Personal preferences and configurable JARVIS behaviour.

### 2. Voice and identity
**Priority: high**

- Speech-to-text input and natural spoken replies.
- Hands-free interaction where the device and browser permit it.
- Optional speaker recognition / voice verification for recognising an authorised speaker.
- Voice recognition must not be the only protection for sensitive actions; use device authentication or explicit confirmation as appropriate.
- Configurable voice, wake behaviour, and accessibility controls.

### 3. The Hands — approved actions and device integrations
**Priority: high, phased**

- User-approved actions such as reminders, notes, calendar workflows, and productivity tasks.
- Integrations with supported phone, computer, and smart-home services.
- Clear permission scopes, audit history, and the ability to disconnect integrations.
- Device control only where an official, secure integration exists; no assumption of access to every nearby device or security feed.

### 4. JN Global Store intelligence
**Priority: high**

- Product catalogue, stock levels, sales, expenses, and profit tracking.
- Low-stock alerts and reorder suggestions based on actual inventory data.
- Supplier lead-time tracking and supply-chain risk forecasts.
- Sales trends, pricing support, and business summaries.
- Owner approval before purchases, supplier messages, payments, or other consequential business actions.

### 5. Personal wellness and biometrics
**Priority: later; opt-in only**

- Optional connection to supported health and wearable platforms.
- User-controlled summaries of activity, sleep, and other available wellness metrics.
- Optional stress or caffeine tracking only where reliable data is available or explicitly entered by the user.
- Not a medical diagnostic or emergency-monitoring system.

### 6. Extended interfaces — smart glasses, AR, and spatial displays
**Priority: long-term research**

- Explore smart-glasses and augmented-reality interfaces when suitable hardware is available.
- Contextual visual assistance and hands-free information display.
- Holographic-style visuals are an interface concept; actual projection requires compatible hardware.

### 7. Robotics and drones
**Priority: long-term research**

- Explore lawful, manufacturer-supported drone integrations for approved warehouse or site inspections.
- Require operator supervision, safety checks, geofencing where available, and compliance with local aviation and privacy rules.
- No autonomous surveillance or unsafe operation.

### 8. Personality
**Priority: ongoing**

- A warm, composed, capable assistant with concise explanations.
- Dry wit and light sarcasm when appropriate, never at the expense of clarity or respect.
- Adaptable formality and a consistent JARVIS identity.

## Suggested implementation order

1. Stabilise the current web app and Gemini chat on mobile and desktop.
2. Add robust conversation handling, error reporting, and memory controls.
3. Add voice input and spoken output.
4. Add authentication and a safe, permissioned action framework.
5. Build JN Global Store tools using real business records.
6. Add optional device and wellness integrations.
7. Research smart glasses, AR, and supervised robotics integrations.

## Release checklist

A capability is not marked complete until it has:
- Working implementation in the deployed app.
- Tests for normal use and failure cases.
- Mobile and desktop verification where applicable.
- Documented permissions, privacy implications, and limitations.
- Accurate status in the JARVIS interface.

**Current note:** This document is the approved long-term direction, not a claim that all listed capabilities are currently implemented.
