# iOS voice permission keys

Add these keys to the generated iOS app target's `Info.plist` before enabling native speech recognition:

- `NSMicrophoneUsageDescription`: `JARVIS uses the microphone when you choose to start voice interaction.`
- `NSSpeechRecognitionUsageDescription`: `JARVIS uses speech recognition to understand your voice commands.`

Do not request these permissions on first launch without explaining the feature. Request them when the user explicitly enables voice interaction. The app must visibly indicate when the microphone is active and provide a clear stop control.

The Siri App Intent in `JarvisVoiceIntents.swift` does not itself grant microphone access or run an always-on wake-word listener.
