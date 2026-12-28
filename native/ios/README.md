# Native iOS voice integration

This folder contains source and setup notes for the first native voice milestone. These files are integration inputs, not proof that a signed iOS app has been built or installed.

## Siri entry point

1. Open the generated `ios/App/App.xcodeproj` on a Mac with Xcode.
2. Add `JarvisVoiceIntents.swift` to the **App** target (Target Membership must be checked).
3. Ensure the deployment target is iOS 16 or later.
4. Add the two usage-description keys from `InfoPlist-voice-keys.md` to the App target's Info.plist.
5. Build and run on a real iPhone, install the app, and test the shortcut phrase **“Siri, talk to JARVIS”**.
6. Verify behaviour while unlocked and locked. If iOS requires unlock, document that result; never bypass device security.

The App Intent opens JARVIS and provides a short spoken/dialog response. It deliberately does not fetch private data, send a message, or run arbitrary commands while the phone is locked.

## Important platform boundary

This does **not** implement a custom “Hey JARVIS” hotword while the app is suspended or the iPhone is locked. Third-party iOS apps cannot assume continuous background microphone access for custom wake-word detection. The supported path here is Siri invocation. Foreground wake-word detection is a separate feature requiring explicit microphone/speech permissions, a visible listening state, and battery/interrupt handling.

## Verification checklist

- [ ] App builds with the App Intent source included.
- [ ] Shortcut appears in Shortcuts / Siri suggestions.
- [ ] “Siri, talk to JARVIS” opens the app.
- [ ] Locked-screen behaviour tested on a physical device.
- [ ] Permission denial and Siri unavailable states tested.
- [ ] No microphone capture occurs before the user enables voice mode.
- [ ] No secrets or private user data are embedded in the intent.
