"""Inventory installed application code without loading it or reading user data."""
import hashlib
import json
import mmap
import plistlib
import struct
import subprocess
from pathlib import Path

APPS = Path("/Applications")
TARGETS = {
    "Claude Duet": {
        "MacOS/Aibo": ["ChannelLeadCoordinator", "AiboCoordinatorSettingsSync",
                       "AiboLinkedMacHosting", "RawSessionEventsApi", "CustomToolExecutionRouter"],
        "XPCServices/AiboComputerUseHelper.xpc/Contents/MacOS/AiboComputerUseHelper":
            ["AXDispatch", "ComputerUseGrantee", "ComputerUseLookOnly"],
        "Helpers/AiboArtifactHost.app/Contents/MacOS/AiboArtifactHost": ["WebKit"],
    },
    "Eloquent": {
        "MacOS/Eloquent": ["speech_processor_litertlm", "text_generator_worker",
                           "on_device_gemma_text_polisher", "dictation_service"],
        "Resources/eloquent_prod.assets/NativeAssetsManifest.json":
            ["macos_arm64", "speech_pipeline_asset", "litert_lm_api_asset"],
    },
    "GoogleAIEdgeGallery": {
        "MacOS/GoogleAIEdgeGallery": ["AgentLoop", "DefaultAgentRuntimeExecutor",
                                       "LoadSkillTool", "AgentChatModelController", "litert_lm"],
    },
    "Grok Bot": {"Resources/app.asar": []},
    "Perplexity": {
        "Frameworks/ComputerRuntimeKitFFI.framework/ComputerRuntimeKitFFI":
            ["execution/local_subagent/session.rs", "remote_resume.rs", "snapshot-flush",
             "engine-llama-cpp", "engine-vllm-uv", "onnxruntime/core"],
        "Frameworks/LocalSubagentCore.framework/LocalSubagentCore":
            ["LocalSubagentManager", "LocalAgentContextCompactor", "LocalAgentModelTurnExecutor",
             "LocalAgentToolCallRunner", "Local subagent privacy refused"],
        "Frameworks/DaemonConnectionsCore.framework/DaemonConnectionsCore":
            ["SubagentRunLedger", "SubagentAppDeliveredStore", "LOCAL_SUBAGENT_COMPLETION_CONFLICT"],
        "Frameworks/LocalInferenceCore.framework/LocalInferenceCore":
            ["PythonMLXRuntimeManager", "LlamaCppInferenceServer"],
    },
    "Antigravity": {
        "Resources/bin/language_server": [
            "SpannerBackend", "spanner boards are not supported in this build",
            "backend must be auto, spanner or local", "join` makes this conversation",
            "native_swarm/board/filestore", "wake.(*Engine).Park", "AgentManager).CreateAgent",
            "cloud.google.com/go/spanner", "google.spanner.v1", "spanner.googleapis.com",
        ],
    },
}
ASAR = {
    "electron-main/main-app.cjs": ["sand-node-agent-coordinator", "utilityProcess.fork"],
    "node-agent-coordinator/main.cjs": [
        "async createAgentWithRetry", "async sendPrompt(", "async streamEvents(",
        "uses the cursor: wire directly", "supervisorHeartbeatPath", "getSubagents",
        "onRendererPortAttached", "complete-roster", "sendDedupeProvenBaseUrls",
    ],
    "local-exec-daemon/main.cjs": ["local-exec-machine-runtime.cjs", "messages-worker.cjs"],
    "local-exec-daemon/messages-worker.cjs": ["iMessage", "chat.db"],
}


def describe(data, markers):
    positions = {}
    for marker in markers:
        index = data.find(marker.encode())
        positions[marker] = index if index >= 0 else None
    return {"size": len(data), "sha256": hashlib.sha256(data).hexdigest(),
            "first_byte_offset": positions}


def grok_members(data):
    _, header_size, _, size = struct.unpack_from("<4I", data)
    dist = json.loads(data[16:16 + size])["files"]["dist"]["files"]

    def read(entry):
        start = 8 + header_size + int(entry["offset"])
        end = start + entry["size"]
        if entry.get("unpacked") or end > len(data):
            raise ValueError("ASAR member unavailable")
        return data[start:end]

    result = {}
    for name, markers in ASAR.items():
        folder, file = name.split("/")
        entry = dist.get(folder, {}).get("files", {}).get(file)
        result[name] = describe(read(entry), markers) if entry else {"missing": True}
    assets = dist["renderer"]["files"]["assets"]["files"]
    result["renderer_route_members"] = {}
    for name, entry in assets.items():
        if not name.endswith(".js") or "offset" not in entry:
            continue
        chunk = read(entry)
        if b"SendGrokBotUserMessage" in chunk and b"box:sendPrompt" in chunk:
            result["renderer_route_members"][name] = describe(chunk, [
                "SendGrokBotUserMessage", "box:sendPrompt", "GetGrokBotSendStatus",
                "box:promptAcceptanceStatus"])
    return result


def inspect(name, files):
    root = APPS / (name + ".app") / "Contents"
    if not root.is_dir():
        return {"missing": True}
    info = plistlib.loads((root / "Info.plist").read_bytes())
    main = "MacOS/" + info["CFBundleExecutable"]
    linked = subprocess.check_output(["otool", "-arch", "arm64", "-L", str(root / main)],
                                     text=True).splitlines()[1:]
    result = {
        "id": info["CFBundleIdentifier"], "version": info["CFBundleShortVersionString"],
        "build": info["CFBundleVersion"], "main": main,
        "main_frameworks": sorted({x.strip().split(".framework/")[0].split("/")[-1]
                                   for x in linked if ".framework/" in x}),
        "electron_framework": (root / "Frameworks/Electron Framework.framework").exists(),
        "asar": (root / "Resources/app.asar").exists(), "files": {},
    }
    for path, markers in {main: [], **files}.items():
        target = root / path
        if not target.is_file():
            result["files"][path] = {"missing": True}
            continue
        with target.open("rb") as file, mmap.mmap(file.fileno(), 0, access=mmap.ACCESS_READ) as data:
            result["files"][path] = describe(data, markers)
            if path == "Resources/app.asar":
                result["dist"] = grok_members(data)
    if name == "GoogleAIEdgeGallery":
        result["skills"] = sorted(p.parent.name for p in (root / "Resources/Assets/skills").glob("*/SKILL.md"))
    return result


if __name__ == "__main__":
    print(json.dumps({name: inspect(name, paths) for name, paths in TARGETS.items()},
                     sort_keys=True, indent=2))
