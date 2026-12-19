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
- Xcode on a Mac for compiling, signing, and installing the iOS app. An iPhone or Safari alone cannot compile an iOS binary.
- A publicly reachable HTTPS JARVIS backend that permits the native app origin.

## Commands

```sh
npm install
JARVIS_API_BASE=https://YOUR-JARVIS-BACKEND npm run build
npm run cap:add:ios
npm run cap:sync
npm run cap:open:ios
```

Do not put `GEMINI_API_KEY` in `JARVIS_API_BASE`, source code, or the app bundle.

## Release status

This is the foundation only. A native build is not yet compiled, signed, installed, or submitted to the App Store. Before the first iOS build, the backend's CORS allowlist and the app's backend URL must be configured and tested. The Windows desktop target will be added as a separate platform using the same backend and shared application architecture.
