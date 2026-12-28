# JARVIS — Personal AI Assistant

JARVIS is a mobile-first personal assistant web app with a server-side Gemini conversation endpoint, Supabase account authentication, cloud chat history, saved personal memories, browser voice input/output, local reminders, and a JN Global Store workspace.

## Current architecture

- **Frontend:** `index.html`, served as an installable Progressive Web App.
- **AI endpoint:** `/api/chat` (Vercel serverless function). The Gemini API key is read only from the server-side `GEMINI_API_KEY` environment variable.
- **Account and cloud data:** Supabase Auth with row-level security on `jarvis_chat_messages` and `jarvis_memories`.
- **Offline shell:** `sw.js` caches the app shell. Chat requests are deliberately network-only.
- **Manifest:** `manifest.webmanifest`.

## Required Vercel environment variables

Set these in the Vercel project for each deployment environment that should work:

- `GEMINI_API_KEY` — secret Gemini API key; server-side only.
- `SUPABASE_URL` — Supabase project URL.
- `SUPABASE_PUBLISHABLE_KEY` — Supabase publishable key (safe for browser use with RLS correctly enabled).

Never put a Gemini key or Supabase service-role key in frontend code.

## Cloud data model

- `public.jarvis_chat_messages`: user-owned chat messages, keyed by `user_id` and client-generated message ID.
- `public.jarvis_memories`: user-owned saved memory records with category, content, and timestamps.

Both tables must retain row-level security and user-scoped policies. Do not disable RLS to work around client errors.

## User-facing data controls

- Chat screen: export the current local conversation as JSON.
- Settings → JARVIS Long-Term Memory: save and delete cloud memories; export the current device's chat, loaded memories, local store workspace and local reminders as JSON.
- Chat history remains local when signed out. Sign in on each device to enable cloud history.

## Deployment and verification checklist

1. Deploy the `app-shell-v1` branch to a Vercel preview first.
2. Open `/api/chat` and confirm it returns a health response with `configured: true`; this confirms configuration only, not a successful model generation.
3. Send a real chat message and confirm a model response.
4. Sign in, save a memory, reload, and confirm it remains in Settings.
5. Sign in on a second device/browser and confirm cloud chat history and memories load.
6. Export the user's data and inspect that the JSON file opens.
7. Test microphone permission and speech output on each target browser.
8. Only promote to production after preview checks pass.

## Known platform limits

- Browser speech recognition support varies by browser and operating system.
- iOS may suspend a web app in the background; local browser timers cannot guarantee scheduled notifications while the app is closed.
- Store records and reminders currently live in that browser's local storage; they are not yet synced through Supabase.
- Cross-device account sync requires a successful sign-in on each device.
- Mission Control reports only connections that the app can actually check; unconnected devices and services are not represented as online.

## Security notes

- The browser uses a Supabase publishable key and user-scoped RLS; it must never receive a service-role key.
- The Gemini credential remains on the Vercel server.
- Keep authentication and data access policies enabled. Review provider quotas and server-side abuse protection before making the endpoint broadly public.


## JARVIS Control Room

The Control Room is a maintenance workspace inside the app. Its first version provides browser-side diagnostics for the app shell, Home orb, navigation surfaces, local storage, browser voice APIs, service-worker registration, network state, and the `/api/chat` health endpoint. The API health check verifies endpoint/configuration status only; it does not prove that a real model response succeeds.

Repair requests and code proposals are saved locally in the current browser as drafts. The editor does not execute code, write to GitHub, or deploy changes. Production publishing remains a separate controlled workflow: inspect the change, test a Vercel preview, obtain explicit approval, then promote; GitHub commits and Vercel deployments remain the authoritative version history and rollback path.
