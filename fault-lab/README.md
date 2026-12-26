# Fault harness

`main.go` starts a real ABB server, runs GG's unmodified `member.Run` in separate worker processes, and breaks one thing per run. A small proxy between the worker and the server drops one chosen request or reply. Results are described in [fault-tests.md](../fault-tests.md).

The harness imports GG packages, so it has to be built inside a copy of the GG tree. These commands use exported copies and leave both checkouts alone.

```sh
W=$(mktemp -d)
mkdir "$W/gg" "$W/abb"
git -C ~/Downloads/gg archive b500d504 | tar -x -C "$W/gg"
git -C ~/Downloads/gg-research/ABB archive fc312b2 | tar -x -C "$W/abb"
mkdir -p "$W/gg/orchestrator/cmd/faultlab"
cp ~/agent-orchestration/fault-lab/main.go "$W/gg/orchestrator/cmd/faultlab/"
(cd "$W/abb" && go build -o "$W/abb-server" .)
(cd "$W/gg/orchestrator" && go build -o "$W/faultlab" ./cmd/faultlab)
"$W/faultlab" run -abb "$W/abb-server" -n 3
```

A run takes about 15 seconds and prints JSON. Boards are temporary, listen only on this computer and are deleted afterwards. In the output, `effects` counts how many times the work ran.
