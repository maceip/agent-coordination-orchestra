package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

func compile(t *testing.T, out, src string) {
	t.Helper()
	c := filepath.Join(t.TempDir(), "a.c")
	if err := os.WriteFile(c, []byte(src), 0o644); err != nil {
		t.Fatal(err)
	}
	if b, err := exec.Command("clang", "-arch", "arm64", "-O1", "-o", out, c).CombinedOutput(); err != nil {
		t.Fatalf("%v %s", err, b)
	}
}

const lease = `__attribute__((noinline)) int hold(int n) { puts("core/src/agent/lease.rs"); return n * %s; }`
const mail = `__attribute__((noinline)) int post(int n) { puts("core/src/agent/mailbox.rs"); return n - 7; }`

func program(factor, extra, body string) string {
	return "#include <stdio.h>\n" + extra + "\n" + fmt.Sprintf(lease, factor) + "\n" + mail + "\n" +
		"int main(int c, char **v) { " + body + " return hold(c) + post(c); }"
}

func setup(t *testing.T) (*config, *target, string) {
	root = t.TempDir()
	bin := filepath.Join(root, "app-1.0.0")
	c := &config{Areas: [][2]string{{"Ownership", "lease"}, {"Messages", "mailbox"}}}
	for _, a := range c.Areas {
		c.rx = append(c.rx, regexp.MustCompile(a[1]))
	}
	c.Targets = []target{{ID: "app", Name: "App", Path: filepath.Join(root, "app"), Version: `app-([0-9.]+)`, Strings: `core/src/[a-z/]+\.rs`}}
	return c, &c.Targets[0], bin
}

func install(t *testing.T, bin string) {
	t.Helper()
	link := filepath.Join(root, "app")
	os.Remove(link)
	if err := os.Symlink(bin, link); err != nil {
		t.Fatal(err)
	}
}

func changes(t *testing.T) (all []change) {
	t.Helper()
	if err := readJSON(filepath.Join(root, "changes.json"), &all); err != nil && !os.IsNotExist(err) {
		t.Fatal(err)
	}
	return
}

// A new build that moves code but changes only one function must report that
// function alone, and a repeated check must record nothing.
func TestUpdateFindsTheChangedFunction(t *testing.T) {
	c, tg, bin := setup(t)
	compile(t, bin, program("3", "", ""))
	install(t, bin)
	if m, err := c.check(tg); err != nil || m != "first reading, 1.0.0" {
		t.Fatal(m, err)
	}
	if m, err := c.check(tg); err != nil || m != "no change from 1.0.0" || len(changes(t)) != 0 {
		t.Fatal(m, err)
	}
	next := filepath.Join(root, "app-1.1.0")
	compile(t, next, program("11", `__attribute__((noinline)) int shift(int n) { puts("padding that moves everything after it"); return n ^ 99; }`, "c = shift(c);"))
	install(t, next)
	if m, err := c.check(tg); err != nil || m != "updated from 1.0.0 to 1.1.0" {
		t.Fatal(m, err)
	}
	ch := changes(t)
	if len(ch) != 1 || len(ch[0].Areas) != 1 || ch[0].Areas[0].Area != "Ownership" || ch[0].Areas[0].Changed != 1 {
		t.Fatalf("%+v", ch)
	}
}

// If the names disappear, the build must not be recorded as having lost features.
func TestUnreadableBuildIsNotRecorded(t *testing.T) {
	c, tg, bin := setup(t)
	compile(t, bin, program("3", "", ""))
	install(t, bin)
	if _, err := c.check(tg); err != nil {
		t.Fatal(err)
	}
	next := filepath.Join(root, "app-2.0.0")
	compile(t, next, "int main(void) { return 0; }")
	install(t, next)
	if _, err := c.check(tg); err == nil || !strings.Contains(err.Error(), "none of the expected names") {
		t.Fatal(err)
	}
	if len(changes(t)) != 0 || len(c.snapshots("app")) != 1 {
		t.Fatal("an unreadable build was recorded")
	}
	os.Remove(filepath.Join(root, "app"))
	if _, err := c.check(tg); err == nil {
		t.Fatal("a missing application was not reported")
	}
}

func TestLargeLossIsReportedAsALayoutChange(t *testing.T) {
	c, _, _ := setup(t)
	a, b := &snapshot{Units: map[string][]string{}}, &snapshot{Units: map[string][]string{"core/src/lease.rs": {"x:1"}}}
	for i := range 20 {
		a.Units[fmt.Sprintf("core/src/lease%d.rs", i)] = []string{"x:1"}
	}
	if ch := c.compare(a, b, false); ch.Problem == "" || len(ch.Areas) != 0 {
		t.Fatalf("%+v", ch)
	}
}

func TestReleaseIsNotALease(t *testing.T) {
	c := &config{}
	if err := readJSON("../targets.json", c); err != nil {
		t.Fatal(err)
	}
	for _, a := range c.Areas {
		c.rx = append(c.rx, regexp.MustCompile(a[1]))
	}
	for unit, want := range map[string]string{
		"tui/src/release.rs": "", "tui/src/streaming/code_fence.rs": "", "core/src/agent/lease.rs": "Ownership",
		"message-board/src/local.rs": "Messages and boards", "jetski/cortex/native_swarm.(*Registry).Join": "Messages and boards",
	} {
		if got := c.area(unit); got != want {
			t.Errorf("%s: %q, want %q", unit, got, want)
		}
	}
}
