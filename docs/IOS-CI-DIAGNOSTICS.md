# JARVIS iOS CI diagnostics and recovery

Status: operational runbook for the feature branch. This document does not change production or authorize a merge.

## 1. Failure classification

Classify a failed run from GitHub Actions run metadata, job metadata, steps, and logs before changing application code.

| Evidence | Classification | Meaning | Recovery |
|---|---|---|---|
| Job has runner ID 0, empty runner name, no steps, and is cancelled before any step starts | Runner provisioning / job cancellation (high confidence) | No evidence the workflow commands or app code ran | Preserve run/job IDs; check GitHub Actions service status and repository runner availability/policy; retry only after the provisioning issue is understood |
| Job has a non-zero runner ID, but no step starts and runner setup logs are absent | Runner initialization / infrastructure | A runner was assigned but did not reach workflow execution | Inspect runner diagnostics and GitHub support/service events; do not change Swift code |
| Checkout or setup-node step fails | CI bootstrap/configuration | Repository access, action, Node, or runner setup issue | Fix only the failing setup stage |
| Temporary lockfile generation or npm ci fails | Dependency resolution / registry | npm registry, package metadata, lockfile, or engine mismatch | Capture npm error and versions; commit a reviewed lockfile for reproducibility; don't fabricate lock data |
| build:native or Capacitor command fails | Web/native packaging | JARVIS asset build or Capacitor configuration issue | Reproduce the exact command and fix the relevant project configuration |
| Ruby/Xcode project integration fails | Native project generation | App target, source membership, gem, or generated project issue | Inspect generated .xcodeproj and pinned xcodeproj gem output |
| xcodebuild starts and returns non-zero | Swift/Xcode compilation or linking | A real native build failure is now evidenced | Use the first compiler/linker error and source location; don't classify as runner provisioning |
| Build succeeds but Info.plist/source verification fails | Packaging / privacy configuration | App artifact lacks expected source compilation or privacy descriptions | Fix target membership/build settings and rerun verification |
| Simulator artifact exists and tests pass | Simulator build success | Compilation and configured checks passed only | Still requires physical-device signing, install, and device tests |

## 2. Current evidence (2027-01-02 review)

- PR #6 remains open and unmerged; its head is `feature/ios-hands-free-activation`.
- Run #21 (run ID `52936255402`) and Run #22 (run ID `53058410402`) both requested runner label `xcode-27`.
- Both jobs report runner ID `0`, an empty runner name, zero steps, and conclusion `cancelled`.
- Run #22 job logs return `BlobNotFound`; no runner-side diagnostic text is available through the job-log endpoint.
- Therefore, the strongest supported classification is **runner provisioning / cancellation before workflow execution**. The exact upstream cause (capacity, service issue, policy, or cancellation) is not proven by the available metadata.
- No evidence from either run indicates a Swift compile error, an npm failure, or a workflow step failure.

## 3. Static workflow and dependency review

Confirmed:
- Workflow is active and has both pull-request and branch-push triggers plus manual dispatch.
- Job uses `xcode-27`, checks the selected Xcode version, and sets read-only `contents: read` permissions.
- `package.json` pins Capacitor core, iOS and CLI to `9.2.0`, and TypeScript to `5.9.3`; Node engine is `>=24`.
- The feature branch does not contain `package-lock.json`. CI currently attempts to generate a temporary lockfile and then uses `npm ci`. This is not yet a committed, reproducible dependency graph and requires registry access during the run.
- `xcodeproj` is pinned to `1.27.0` in the workflow.
- Workflow adds `JarvisVoiceIntents.swift` to the generated App target's Sources phase and verifies the built app's microphone and speech-recognition usage descriptions.
- The Siri App Intent opens JARVIS. It is not an implementation of a continuously listening custom “Hey JARVIS” wake phrase.

Not yet verified:
- A successful run on the current workflow, actual selected Xcode output, Swift compilation, built Info.plist, or simulator artifact.
- A permanent lockfile generated from the project's exact dependency graph.
- Physical iPhone signing, installation, or on-device voice behavior.

## 4. Repeatable test procedure

For each candidate commit:

1. Record the commit SHA, PR number, workflow run ID, event, conclusion, job ID, requested labels, runner ID/name, timestamps, steps, and log availability.
2. Apply the classification table above before touching application code.
3. If no runner was assigned and no step ran, do not edit Swift, Capacitor, or npm files based on that run. Check GitHub Actions service status and runner eligibility/availability first.
4. Once a runner is assigned, require the workflow to record Xcode, macOS, Node, and npm versions before dependency installation.
5. Require the following gates, in order: lockfile present/resolved; `npm ci`; `npm run build:native`; `npx cap add ios`; `npx cap sync ios`; Siri source membership; simulator `xcodebuild`; built Info.plist checks; artifact upload.
6. Preserve the first failing command, exit code, and complete relevant log. Do not treat a later summary as the root cause when an earlier gate failed.
7. A simulator success is not a physical-device release. Keep signing, installation, locked-screen behavior, and foreground wake-word tests separate.

## 5. Recovery policy

- Do not change runner labels repeatedly without evidence that the selected label is unavailable or incompatible.
- Do not use paid runners or change repository settings as a first response.
- Do not automatically rerun a provisioning failure in a loop. One controlled retry is appropriate only after checking for a transient GitHub service/availability issue or confirming the job is eligible to run.
- When registry access is available, generate a real `package-lock.json` using npm with the pinned package.json, review it, and commit it to the feature branch. Never invent integrity hashes or dependency versions.
- Keep CI read-only with respect to repository contents. Do not let the workflow push generated files back to the branch.
- Keep production and `main` untouched until the feature branch is verified and the user explicitly approves a merge.

## 6. Application diagnostics boundary

GitHub Actions metadata can separate infrastructure failures from workflow-step and compile failures. It cannot diagnose runtime crashes in the installed JARVIS app.

Runtime diagnosis requires explicit app telemetry and reproducible test cases. PostHog is connected as a ChatGPT integration, but that alone does not prove the JARVIS app sends events to a PostHog project. Do not claim runtime fault detection is active until the app SDK, project configuration, privacy controls, and test events are verified.


## 7 Follow-up evidence (2027-01-02, latest run #23)

- Latest run #23 (run ID `53289580316`, commit `fa32043f1705f87eaaf8f7a8c68d6498df3c622e`) again requested `xcode-27`.
- Its job (ID `165030736709`) completed as `cancelled`; the Jobs API reports runner ID `0`, empty runner name, and an empty steps array. The job-log endpoint returns no runner log (BlobNotFound).
- This is a third consecutive observed attempt on the same runner label with no workflow step execution. The runbook's infrastructure classification is therefore strengthened; it is not evidence of an app compilation failure.
- The `xcode-27` label is a valid GitHub-hosted Xcode 27 image label, generally available since 2026-10-15, and the image is arm64-only. Do not rename it merely because jobs fail to acquire a runner.
- Public reports from other repositories describe the same acquisition signature for `xcode-27` (runner ID 0, blank runner name, zero steps), including a case where an unchanged workflow later acquired a runner and succeeded. This supports transient hosted-runner capacity/acquisition as a plausible upstream explanation, but does not prove the cause for this repository.
- Keep the workflow and source unchanged for now. A controlled retry is reasonable after checking GitHub Actions service health; if it repeats, retain the run/job IDs and escalate to GitHub Actions support with the no-runner metadata. Do not switch to a paid larger runner as a speculative fix.

## 8 Updated dependency/build assessment

- `package-lock.json` is absent from the feature branch. The workflow's temporary lockfile generation is a bootstrap workaround, not a reproducible committed dependency lock. A reviewed lockfile remains a required follow-up once npm registry resolution can be run and verified.
- The pinned dependency versions and Node engine in `package.json` are internally aligned with the workflow's Node 24 setup. Static inspection does not prove install/build success; no npm or Capacitor step has run in the affected CI attempts.
- The next successful runner acquisition must be used to validate the real dependency install and the build gates in order. Do not infer a dependency defect from the current pre-step cancellation.


## 9 JARVIS end-to-end static audit (2027-01-02)

### Confirmed native-runtime defect found and corrected

- The chat submit path already posts to the configured `JARVIS_API_BASE`, but Mission Control's AI health check used a relative `fetch('/api/chat')` URL. In a Capacitor iOS WebView this resolves against the local app origin (`capacitor://localhost`), not the hosted Vercel backend, so Mission Control could falsely report the AI server as offline even while chat itself can reach the backend.
- Corrected on `feature/ios-hands-free-activation` in commit `bf41400dec8516bdcabbed561239c3d43a732d0b`: the health check now uses the same configured HTTPS backend base as chat and explicitly reports a missing base URL.
- Also clarified the status wording: a successful GET verifies endpoint reachability and presence of a configured key; it does not prove a live Gemini generation request succeeds.

### Other findings / limits

- Static HTML/JS reference check: 49 element IDs, no duplicate IDs, and no missing IDs among the audited `getElementById` / helper references.
- The native asset builder copies `index.html`, `manifest.webmanifest`, and `icon.svg`; it does not copy `sw.js`. The web app's service-worker registration will therefore fail harmlessly in the native bundle (the rejection is caught), but native offline caching is not implemented.
- Browser Web Speech recognition is feature-detected. The current Swift App Intent only opens the app; it does not implement native speech capture or a custom always-on wake word. Treat voice input on WKWebView as unverified until tested on a physical iPhone and implemented with a supported native path if unavailable.
- Chat history, reminders, and workspace records are stored in browser localStorage per device; there is no cloud sync or cross-device memory yet. This is a product limitation, not an Xcode build blocker.
- API CORS handling explicitly recognizes `capacitor://localhost` and `https://localhost`. This is consistent with the expected Capacitor iOS origins, but the real-device request/preflight still needs an integration test.
- The missing committed `package-lock.json` remains a reproducibility risk. The temporary lockfile workaround lets CI proceed but can resolve newer transitive dependencies on later runs.

### Build-cause conclusion

- No confirmed source-level cause for the current iOS workflow cancellation has been found. The observed failed attempts stop before runner assignment and before the first step, so application code, npm, Capacitor, Ruby, and Xcode have not yet been exercised.
- The Mission Control URL defect was a real iOS runtime issue, but it does not explain the runner-provisioning cancellation or prevent Xcode compilation.
- Run #25 was created by the correction commit and is still queued at the time of this audit. The next decisive evidence is runner assignment followed by the first failing workflow step, if any.
