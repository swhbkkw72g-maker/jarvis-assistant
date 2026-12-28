import AppIntents

/// Siri entry point for launching JARVIS.
/// This intentionally opens the app rather than performing sensitive actions
/// while the device may be locked.
@available(iOS 16.0, *)
struct TalkToJarvisIntent: AppIntent {
    static var title: LocalizedStringResource = "Talk to JARVIS"
    static var description = IntentDescription("Open JARVIS for a voice conversation.")
    static var openAppWhenRun: Bool = true

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: "Opening JARVIS. You can continue your conversation in the app.")
    }
}

@available(iOS 16.0, *)
struct JarvisAppShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: TalkToJarvisIntent(),
            phrases: [
                "Talk to JARVIS with \\.$(applicationName)",
                "Open JARVIS with \\.$(applicationName)"
            ],
            shortTitle: "Talk to JARVIS",
            systemImageName: "waveform"
        )
    }
}
