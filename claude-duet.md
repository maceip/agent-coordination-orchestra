# Claude Duet 1.261217 · native Mac stack and coordinator evidence

**No Electron in this installation.** The app's internal name is Aibo, bundle ID `com.anthropic.aibo.macOS`, build 50213512614. The ARM64 [main executable](file:///Applications/Claude%20Duet.app/Contents/MacOS/Aibo) has NSApplication as the principal class and directly links AppKit, SwiftUI, WebKit and JavaScriptCore. The top-level frameworks are Sparkle 2.10.0 and Sentry 9.35.0. I found no Electron framework, app.asar or bundled Node executable.

## Where the app draws its process boundaries

| Executable | Evidence | Interpretation |
|---|---|---|
| Aibo | AppKit, SwiftUI, WebKit, JavaScriptCore, ScreenCaptureKit, Vision, AppIntents, SQLite and GRDB markers | Native client with embedded web and scripting capabilities, local state and macOS integration. |
| AiboArtifactHost | Separate app under Helpers, directly links WebKit, SwiftUI and AppKit | Distinct executable for artifact presentation. Its presence does not establish a particular sandbox policy. |
| AiboComputerUseHelper | XPC service linking ScreenCaptureKit, AppKit, SwiftUI and JavaScriptCore | Computer interaction has a service boundary. The service contains dispatch and capture components. |
| app-cu-helper | ARM64 executable nested under the XPC service, links AppKit | Additional process boundary for app interaction. Its exact invocation conditions were not observed. |
| AiboAppCommands and AiboDirectWidgetExtension | Helper app and widget extension | Separate OS integration entry points. |

Browser page-reader, point, fill and text JavaScript resources are present. WebKit supplies an embeddable browser view. JavaScriptCore supplies a scripting engine. Neither requires shipping a Chromium desktop shell.

## Coordinator, channels and tools

**Product-level coordinator.** AiboCoordinatorModelSetting, AiboCoordinatorFastModeSetting, AiboCoordinatorSettingsSync, coordinator session fields, model lists and coordinator reply identifiers appear in the binary. The app understands a user-facing coordinator, including model and effort settings. The evidence does not locate the model loop or prove which process chooses a worker.

**Channel state.** The AiboChannelEngine namespace contains ChannelLeadCoordinator and a nested Watch type, ChannelChatEngine, ChannelAgentActivity, ChannelAgentMessages, ChannelEventSink, ChannelCodeRunFrames, ChannelFreshness and ChannelArtifactDrafts. Publication and older-page markers appear near ChannelLeadCoordinator. This is consistent with maintaining the client's channel view. A Swift type named Coordinator can coordinate UI state. Its name alone cannot establish a multi-agent scheduler.

**Sessions and follow-up work.** AiboSessionsData includes cloud environment, computer selection, named session, code run, local terminal socket and routine models. RawSessionEventsApi and AttestingRawSessionEventsApi appear in the executable. AiboTasksData includes live helper feeds and a channel routines model. AiboRoutines contains agent store, routine history and read-mark types. These establish representations of sessions and recurring work. They do not prove local persistence of a remote worker's entire trajectory.

**Tool and approval handling.** CustomToolExecutionRouter, CustomToolExecutor, HostToolCalls, ReminderCreateToolExecutor and several approval views are present. In the computer-use helper, AXDispatch, AppDispatch, ComputerUseAtLock, ComputerUseDeniedApps, ComputerUseGrantee, ComputerUseLookOnly, ComputerUseRemoteInput and ComputerUseSafetyRules indicate distinct action, permission and display concerns. The native app also contains separate local-call and hosted-call types. No permission was granted or exercised during inspection.

**Linked Mac.** AiboDeviceHost contains AiboLinkedMacHosting, AiboLinkedMacToolbox, AiboScanPairing, AiboLiveViewNetworkDialer, AiboScreenAgreement and AiboScreenGate. These are evidence of device pairing and hosted interaction support. They do not establish that a paired device is a Jet Ski-style worker with an independent board identity.

## What this tells us about orchestration

There is evidence for three separate concerns. The client presents a coordinator and helper activity, keeps channel and session state, and exposes Mac capabilities through dedicated services. I found no local equivalent of the Jet Ski board ownership protocol, peer wake cursors or ABB task leases. No bundled general-purpose LLM inference runtime was identified. The location of planning, worker selection and completion arbitration remains unresolved.

This finding is specific to **Claude Duet.app**. A separate Claude.app is installed and was outside this comparison.
