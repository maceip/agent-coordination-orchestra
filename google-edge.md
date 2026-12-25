# Google AI Edge Gallery and Eloquent · local inference roles

Both apps contain LiteRT-LM, TensorFlow Lite, MediaPipe, XNNPACK, MLDrift and GPU-related markers. Their control flow differs. Neither installation includes Electron.

## Google AI Edge Gallery 0.3.0

**Application layer.** The ARM64 executable `GoogleAIEdgeGallery` links SwiftUI, AppKit, SwiftData, WebKit, Speech, Metal and MetalKit. The installed bundle has no separate Frameworks directory. LiteRT-LM, inference backend and tool-call symbols reside in the executable.

**One agent with callable skills.** The binary contains AgentChatModelController, AgentChatViewModel, AgentChatSkills, LoadSkillTool, load_skill, FunctionCallingCommon, ParseTextAndToolCalls, tool response markers and a diagnostic for AgentLoop inference in DefaultAgentRuntimeExecutor. There are also markers for interrupting a model session. Taken together, these support a local model and tool loop where the chat controller can expose skills, interpret a tool request and return a result to the conversation. Exact ordering, permissions and termination conditions were not traced.

**Installed [skill catalog](file:///Applications/GoogleAIEdgeGallery.app/Contents/Resources/Assets/skills/).** Direct inspection found 11 directories with SKILL.md.

| Packaging | Skills |
|---|---|
| Instructions with HTML or JavaScript resources | calculate-hash, interactive-map, learn-something-new, mood-tracker, qr-code, query-wikipedia, text-spinner |
| Instructions only in the skill directory | create-calendar-event, kitchen-adventure, read-calendar-events, schedule-notification |

A skill directory defines a capability. It does not by itself create a second independently scheduled conversation. Web assets can provide interactive output without an Electron runtime. The catalog also includes actions involving calendar, notifications or external information, so local model execution does not imply that every tool works offline.

**Installed model state.** At inspection, `~/Library/Application Support/com.google.AIEdgeGallery/Documents/Gemma_4_E2B_it/v2/` held `gemma-4-E2B-it.litertlm` with 2.4 GiB of reported disk use, a 743 MiB MLDrift weight cache and a 144 MiB vision encoder weight cache. Files establish availability on disk. They do not prove which model was selected for a specific run.

## Eloquent 1.6.3

**Application layer.** `com.google.AIEdgeEloquent` links FlutterMacOS alongside AppKit and SwiftUI. The package contains Dart assets, a macOS native asset manifest, libLiteRt, Metal and WebGPU accelerators, and TopK samplers for both GPU paths. Flutter and Dart provide the app stack with native platform integration.

**Pipeline evidence.** The executable contains identifiers for dictation_service, dictation_updates_emitter, on_device_speech_transcription_service, speech_pipeline, speech_processor_litertlm, speech_processor_llm_engine, asr_prompt_litertlm, on_device_gemma_text_polisher, text_generator_worker and transcript_manager. The macos_arm64 section of NativeAssetsManifest.json lists in-process speech processing, dictionary extraction, text generation and LiteRT-LM bindings.

**Interpretation.** The components support a dictation path from speech capture to recognition, optional text refinement and transcript management. A text-generation worker can be a processing stage. No evidence established an independently briefed agent with a roster, queue, claim, handoff or separate final answer. The bundled cloud-toggle asset alone cannot identify the active route.

No standalone weights were identified in Eloquent's own inspected support and cache directories. Gallery's downloaded Gemma weights are attributed only to Gallery. There is no verified cross-app model sharing.

## Comparison

Gallery is a useful reference for an on-device tool loop. Eloquent illustrates an inference pipeline with specialized stages. Neither bundle showed the shared worker board of Jet Ski or the parent-run and result-ledger components seen in Perplexity.
