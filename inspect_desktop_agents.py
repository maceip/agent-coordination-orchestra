"""Record versions, hashes and marker positions for six desktop agent apps.

Reads installed files only. It does not launch the apps or read user data.
A marker shows that a string ships in a file, not that the feature is enabled.
"""
import hashlib
import json
import mmap
import plistlib
from pathlib import Path

APPS = Path("/Applications")
TARGETS = {
    "Cursor": {
        "Resources/app/extensions/cursor-agent-host/dist/main.js": [
            "useProjectCoordinatorPrompting", "You should NOT wait for subagents to complete",
            "Conversation action mailbox limit exceeded", "stoppedAtForeignLease",
            "subagentsAsSessions", "resumeOnlySubagentConfigs"],
        "Resources/app/extensions/cursor-agent-worker/dist/main.js": [
            "uses_coordinator_membership", "agent.v1.SubagentRunStatus",
            "agent.v1.SubagentBackgroundReason"],
        "Resources/app/out/vs/workbench/workbench.desktop.main.js": ["bestOfNGroupId"],
    },
    "Devin": {
        "Resources/app/extensions/windsurf/dist/extension.js": [
            "cognition.ai/subagent_started", "cognition.ai/subagent_paused",
            "cognition.ai/subagent_completed", "cognition.ai/numLiveSubagents",
            "supportsSubagentControl"],
        "Resources/app/extensions/windsurf/devin/bin/devin": [
            "## Sidekick", "run_subagent", "read_subagent", "Blocking dispatch is the default",
            "subagent resume: stored chain head is not in the store"],
    },
    "MiniMax Code": {
        "Resources/app.asar": [
            "coordinatorHiddenToolRefusal", "BUNNY_TOOL_NOT_AVAILABLE",
            "DEFAULT_CLAIM_LEASE_MS = 30_000", "claimLeaseExpiresAt", "lease_token",
            "BACKGROUND_TASK_FINISH_FAILED"],
    },
    "Claude": {
        "Resources/app.asar": ["setWorktreeLeasedBy", "releaseInterruptedRewrite",
                               "adoptUnknownLease", "keptDirtyWorktree"],
    },
    "ChatGPT": {
        "Resources/app.asar": ["multi_agent_v2", "subAgentThreadSpawn", "handoff_thread"],
        "Resources/codex-cli/codex-package.json": ["0.180.0-alpha.5"],
        "Frameworks/Codex Framework.framework/Versions/Current/Codex Framework": [
            "electron.asar", "ELECTRON_RUN_AS_NODE"],
    },
    "Gemini": {
        "MacOS/Gemini": ["LAMDARemyProcessingState_SubagentUpdate", "_subagentConversationID",
                         "enable_remy_subagent_thoughts"],
    },
}


def describe(path, markers):
    if not path.is_file():
        return {"missing": True}
    with path.open("rb") as handle, mmap.mmap(handle.fileno(), 0, access=mmap.ACCESS_READ) as data:
        found = {marker: data.find(marker.encode()) for marker in markers}
        return {"size": len(data), "sha256": hashlib.sha256(data).hexdigest(),
                "first_byte_offset": {k: v if v >= 0 else None for k, v in found.items()}}


def main():
    report = {}
    for app, files in TARGETS.items():
        contents = APPS / f"{app}.app" / "Contents"
        if not contents.is_dir():
            report[app] = {"missing": True}
            continue
        info = plistlib.loads((contents / "Info.plist").read_bytes())
        report[app] = {"version": info.get("CFBundleShortVersionString"),
                       "bundle_id": info.get("CFBundleIdentifier"),
                       "files": {name: describe(contents / name, marks) for name, marks in files.items()}}
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
