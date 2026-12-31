# JARVIS Native App Foundation

This branch prepares the existing JARVIS interface for a Capacitor iOS application. The current web app remains at the repository root and is not moved.

## Current architecture

- The root `index.html` remains the Vercel web app.
- `api/chat.js` remains the server-side Gemini endpoint. The Gemini key must stay in Vercel environment variables and must never be placed in the app bundle.
- `npm run build:native` copies the web interface and its static assets into `www/`.
- The native build receives only the public backend URL through `JARVIS_API_BASE`; this is not a secret.
- Chat history, reminders, and store records currently remain local to each device/browser. Cloud sync is not implemented.

## Build prerequisites

- Node.js 24 or later and npm.
- GitHub Actions macOS runner with Xcode 27 for cloud simulator builds.
- Xcode on a Mac is still needed for interactive local development. A signed device build also needs Apple signing credentials and a valid provisioning profile.
- A publicly reachable HTTPS JARVIS backend that permits the native app origin.

## Commands

```sh
npm install
JARVIS_API_BASE=https://YOUR-JARVIS-BACKEND npm run build:native
npm run cap:add:ios
npm run cap:sync
npm run cap:open:ios
```

Do not put `GEMINI_API_KEY` in `JARVIS_API_BASE`, source code, or the app bundle.

## Cloud iOS build

The `.github/workflows/ios-simulator.yml` workflow runs for pull requests targeting `native-app-foundation`, pushes to that branch, and manual dispatches. It uses the GitHub-hosted `xcode-27` runner, generates the Capacitor iOS project, adds the Siri App Intent source to the generated App target, sets the microphone and speech-recognition usage descriptions, compiles an iOS Simulator build, and uploads the simulator artifact and diagnostic log.

The feature branch currently has no committed `package-lock.json`. Until a reviewed lockfile is committed, CI generates a temporary lockfile from the exact direct dependency versions in `package.json`, installs from that lockfile with `npm ci`, and uploads the generated lockfile for review. CI has read-only repository permissions and never pushes generated files back to the branch.

A successful simulator build verifies compilation, not installation on a physical iPhone. The simulator artifact cannot be installed on a physical iPhone.

## Release status

The native app foundation is not yet signed, installed on a physical iPhone, or submitted to the App Store. Before release, the backend's CORS allowlist and app backend URL must be configured and tested. A physical-device installation requires an appropriate Apple signing and provisioning route. The Windows desktop target will be added as a separate platform using the same backend and shared application architecture.

## Voice activation

The first native Siri entry point is in `native/ios/JarvisVoiceIntents.swift`. The cloud workflow adds it to the generated Xcode App target. The local Xcode setup instructions are in `native/ios/README.md`.

This first step provides a Siri phrase such as **“Siri, talk to JARVIS”** that opens the app. It does not provide an always-listening custom “Hey JARVIS” hotword while the app is backgrounded or the iPhone is locked. Foreground custom wake-word detection remains a separate implementation task and must only run after the user enables it and grants microphone permission.
