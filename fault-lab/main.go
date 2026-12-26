// faultlab injects real faults into the GG member runtime and a real ABB
// server. Workers are separate OS processes running member.Run unmodified.
// The unit of work is a deterministic file append, not a model turn: these
// runs measure task ownership and recovery, never answer quality.
//
//	faultlab run -abb <server binary> [-n 3]
//	faultlab worker            (started by run; configured by FL_* variables)
//	faultlab lead              (started by run; posts a task, or returns to it)
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/maceip/gg/orchestrator/cortex/core/native_swarm/board/abbstore"
	"github.com/maceip/gg/orchestrator/cortex/core/native_swarm/member"
)

const leaseS = 3

func main() {
	if len(os.Args) > 1 && os.Args[1] == "worker" {
		worker()
		return
	}
	if len(os.Args) > 1 && os.Args[1] == "lead" {
		leadProcess()
		return
	}
	fs := flag.NewFlagSet("run", flag.ExitOnError)
	abb := fs.String("abb", "", "abb server binary")
	n := fs.Int("n", 3, "repetitions per scenario")
	if len(os.Args) < 2 || os.Args[1] != "run" {
		fmt.Fprintln(os.Stderr, "usage: faultlab run -abb <binary> [-n 3]")
		os.Exit(2)
	}
	_ = fs.Parse(os.Args[2:])
	runAll(*abb, *n)
}

// ---- worker process ---------------------------------------------------------

func worker() {
	name, dir := os.Getenv("FL_NAME"), os.Getenv("FL_DIR")
	hold, _ := time.ParseDuration(os.Getenv("FL_HOLD"))
	m := member.New(member.Config{
		URL: os.Getenv("FL_URL"), Invite: os.Getenv("FL_INVITE"), Name: name,
		StatePath: os.Getenv("FL_STATE"), LeaseTTL: leaseS * time.Second,
		IdleWait: 2 * time.Second, MaxTasks: 1,
		Logf: func(f string, a ...any) { fmt.Fprintf(os.Stderr, f+"\n", a...) },
		Runner: member.FuncRunner(func(ctx context.Context, t member.Task, note func(string) error) (string, error) {
			seen, _ := json.Marshal(t)
			appendLine(filepath.Join(dir, "seen"), name+" "+string(seen))
			if err := note("checkpoint-from-" + name); err != nil {
				return "", err
			}
			// The external effect: something a board cannot roll back.
			appendLine(filepath.Join(dir, "effects"), name)
			select {
			case <-time.After(hold):
				return "result-from-" + name, nil
			case <-ctx.Done():
				appendLine(filepath.Join(dir, "cancelled"), name)
				return "", ctx.Err()
			}
		}),
	})
	if err := m.Run(context.Background()); err != nil {
		fmt.Fprintln(os.Stderr, "EXIT", err)
		os.Exit(1)
	}
}

// ---- lead process -------------------------------------------------------------

type leadState struct{ Key, Task, Invite string }

// leadProcess opens a board, posts one task and watches it until done. Started
// again after a crash, it finds its saved key and only reads the task.
func leadProcess() {
	url, p := os.Getenv("FL_URL"), filepath.Join(os.Getenv("FL_DIR"), "lead.json")
	var st leadState
	if b, err := os.ReadFile(p); err == nil {
		must(json.Unmarshal(b, &st))
	} else {
		rep, err := abbstore.NewClient(url, "").Call("open", map[string]any{"name": "lead"})
		must(err)
		st.Key = rep["key"].(string)
		c := abbstore.NewClient(url, st.Key)
		st.Invite, _, err = c.InviteMember("w1")
		must(err)
		st.Task, err = c.MakeTask("fault drill", "append one line", nil)
		must(err)
		b, _ := json.Marshal(st)
		must(os.WriteFile(p+".tmp", b, 0o600))
		must(os.Rename(p+".tmp", p))
	}
	c := abbstore.NewClient(url, st.Key)
	for {
		s, res, err := c.TaskState(st.Task)
		if err == nil && s == "done" {
			fmt.Println(res)
			return
		}
		time.Sleep(50 * time.Millisecond)
	}
}

func appendLine(p, s string) {
	f, err := os.OpenFile(p, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o600)
	if err != nil {
		panic(err)
	}
	defer f.Close()
	fmt.Fprintln(f, s)
}

func lines(p string) []string {
	b, err := os.ReadFile(p)
	if err != nil {
		return nil
	}
	return strings.Split(strings.TrimSpace(string(b)), "\n")
}

// ---- rig: one board, one proxy, one directory per run ------------------------

type rig struct {
	dir, abbBin, abbAddr, direct, proxied string
	abb                                   *exec.Cmd
	lead                                  *abbstore.Client
	task                                  string
	invite                                string // set when a separate lead process issued it
	mu                                    sync.Mutex
	drop                                  map[string]string // op -> "request" or "reply", consumed once
	dropped                               time.Time
	procs                                 []*exec.Cmd
	srv                                   *http.Server
}

func must(err error) {
	if err != nil {
		panic(err)
	}
}

func freeAddr() string {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	must(err)
	defer l.Close()
	return l.Addr().String()
}

func newRig(bin string) *rig {
	dir, err := os.MkdirTemp("", "faultlab")
	must(err)
	r := &rig{dir: dir, abbBin: bin, abbAddr: freeAddr(), drop: map[string]string{}}
	r.direct = "http://" + r.abbAddr
	r.startABB()
	l, err := net.Listen("tcp", "127.0.0.1:0")
	must(err)
	r.proxied = "http://" + l.Addr().String()
	r.srv = &http.Server{Handler: http.HandlerFunc(r.proxy)}
	go r.srv.Serve(l)
	rep, err := abbstore.NewClient(r.direct, "").Call("open", map[string]any{"name": "lead"})
	must(err)
	r.lead = abbstore.NewClient(r.direct, rep["key"].(string))
	return r
}

func (r *rig) startABB() {
	r.abb = exec.Command(r.abbBin, "-addr", r.abbAddr, "-db", filepath.Join(r.dir, "abb.db"))
	must(r.abb.Start())
	r.waitFor("board health", 10*time.Second, func() bool {
		resp, err := http.Get(r.direct + "/health")
		if err != nil {
			return false
		}
		resp.Body.Close()
		return resp.StatusCode == 200
	})
}

func (r *rig) proxy(w http.ResponseWriter, req *http.Request) {
	op := strings.Trim(req.URL.Path, "/")
	body, _ := io.ReadAll(req.Body)
	r.mu.Lock()
	mode := r.drop[op]
	delete(r.drop, op)
	if mode != "" {
		r.dropped = time.Now()
	}
	r.mu.Unlock()
	hang := func() {
		c, _, err := w.(http.Hijacker).Hijack()
		if err == nil {
			c.Close()
		}
	}
	if mode == "request" {
		hang()
		return
	}
	out, _ := http.NewRequest(req.Method, r.direct+req.URL.RequestURI(), bytes.NewReader(body))
	out.Header = req.Header.Clone()
	resp, err := http.DefaultClient.Do(out)
	if err != nil {
		hang()
		return
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(resp.Body)
	if mode == "reply" { // the board committed; the worker never hears
		hang()
		return
	}
	for k, v := range resp.Header {
		w.Header()[k] = v
	}
	w.WriteHeader(resp.StatusCode)
	w.Write(b)
}

func (r *rig) arm(op, mode string) { r.mu.Lock(); r.drop[op] = mode; r.mu.Unlock() }
func (r *rig) droppedAt() time.Time {
	r.mu.Lock()
	defer r.mu.Unlock()
	return r.dropped
}

func (r *rig) post() {
	id, err := r.lead.MakeTask("fault drill", "append one line", nil)
	must(err)
	r.task = id
}

func (r *rig) spawn(name, state string, hold time.Duration) *exec.Cmd {
	env := append(os.Environ(), "FL_NAME="+name, "FL_DIR="+r.dir, "FL_URL="+r.proxied,
		"FL_HOLD="+hold.String(), "FL_STATE="+filepath.Join(r.dir, state))
	if r.invite != "" {
		env = append(env, "FL_INVITE="+r.invite)
	} else if _, err := os.Stat(filepath.Join(r.dir, state)); err != nil {
		code, _, err := r.lead.InviteMember(name)
		must(err)
		env = append(env, "FL_INVITE="+code)
	}
	c := exec.Command(os.Args[0], "worker")
	c.Env = env
	f, err := os.Create(filepath.Join(r.dir, name+".log"))
	must(err)
	c.Stderr = f
	must(c.Start())
	f.Close()
	r.procs = append(r.procs, c)
	return c
}

func (r *rig) waitFor(what string, d time.Duration, f func() bool) time.Time {
	end := time.Now().Add(d)
	for time.Now().Before(end) {
		if f() {
			return time.Now()
		}
		time.Sleep(20 * time.Millisecond)
	}
	panic("timed out waiting for " + what + " in " + r.dir)
}

func has(ls []string, s string) bool {
	for _, l := range ls {
		if strings.HasPrefix(l, s) {
			return true
		}
	}
	return false
}
func (r *rig) effects() []string { return lines(filepath.Join(r.dir, "effects")) }
func (r *rig) started(n string) time.Time {
	return r.waitFor(n+" to act", 15*time.Second, func() bool { return has(r.effects(), n) })
}
func (r *rig) done() (string, time.Time) {
	var res string
	t := r.waitFor("done", 20*time.Second, func() bool {
		s, x, err := r.lead.TaskState(r.task)
		res = x
		return err == nil && s == "done"
	})
	return res, t
}
func (r *rig) log(n string) string {
	b, _ := os.ReadFile(filepath.Join(r.dir, n+".log"))
	return string(b)
}
func (r *rig) events() (out []string) {
	rep, err := r.lead.Call("events", map[string]any{"after": 0, "n": 200})
	must(err)
	for _, e := range rep["events"].([]any) {
		if t, _ := e.(map[string]any)["type"].(string); strings.HasPrefix(t, "task.") {
			out = append(out, t)
		}
	}
	return
}
func (r *rig) close() {
	for _, p := range r.procs {
		_ = p.Process.Signal(syscall.SIGCONT)
		_ = p.Process.Kill()
		_ = p.Wait()
	}
	_ = r.abb.Process.Kill()
	_ = r.abb.Wait()
	_ = r.srv.Close()
	_ = os.RemoveAll(r.dir)
}

// ---- scenarios ----------------------------------------------------------------

type out map[string]any

func secs(d time.Duration) float64 { return float64(d.Milliseconds()) / 1000 }

var scenarios = []struct {
	name string
	run  func(*rig) out
}{
	{"baseline", func(r *rig) out {
		r.post()
		r.spawn("w1", "s1", 500*time.Millisecond)
		res, _ := r.done()
		return out{"result": res, "effects": len(r.effects())}
	}},
	{"kill_worker", func(r *rig) out { // SIGKILL mid-task, successor already idle
		r.post()
		w1 := r.spawn("w1", "s1", time.Minute)
		r.started("w1")
		r.spawn("w2", "s2", 500*time.Millisecond)
		time.Sleep(300 * time.Millisecond)
		must(w1.Process.Kill())
		t0 := time.Now()
		t1 := r.started("w2")
		res, _ := r.done()
		var seen string
		for _, l := range lines(filepath.Join(r.dir, "seen")) {
			if strings.HasPrefix(l, "w2") {
				seen = l
			}
		}
		rep, err := r.lead.Call("show", map[string]any{"id": r.task})
		must(err)
		raw, _ := json.Marshal(rep)
		return out{"result": res, "effects": len(r.effects()), "takeover_s": secs(t1.Sub(t0)),
			"checkpoint_on_board":          strings.Contains(string(raw), "checkpoint-from-w1"),
			"checkpoint_reached_successor": strings.Contains(seen, "checkpoint-from-w1")}
	}},
	{"expired_lease_zombie", func(r *rig) out { // SIGSTOP past the lease, then resume
		r.post()
		w1 := r.spawn("w1", "s1", 700*time.Millisecond)
		r.started("w1")
		must(w1.Process.Signal(syscall.SIGSTOP))
		r.spawn("w2", "s2", 300*time.Millisecond)
		first, _ := r.done()
		must(w1.Process.Signal(syscall.SIGCONT))
		_ = w1.Wait()
		_, final, err := r.lead.TaskState(r.task)
		must(err)
		return out{"result": final, "result_unchanged": first == final, "effects": len(r.effects()),
			"zombie_log": lastLine(r.log("w1"))}
	}},
	{"done_reply_lost", func(r *rig) out {
		r.post()
		r.arm("done", "reply")
		w1 := r.spawn("w1", "s1", 300*time.Millisecond)
		_ = w1.Wait()
		s, res, err := r.lead.TaskState(r.task)
		must(err)
		return out{"board_state": s, "result": res, "effects": len(r.effects()), "worker_log": lastLine(r.log("w1"))}
	}},
	{"one_renewal_lost", func(r *rig) out { // a single dropped request, lease still valid
		r.post()
		w1 := r.spawn("w1", "s1", 5*time.Second)
		r.started("w1")
		r.arm("renew", "request")
		r.waitFor("the drop", 10*time.Second, func() bool { return !r.droppedAt().IsZero() })
		_ = w1.Wait()
		cancelled := has(lines(filepath.Join(r.dir, "cancelled")), "w1")
		s, _, err := r.lead.TaskState(r.task)
		must(err)
		t0 := r.droppedAt()
		r.spawn("w2", "s2", 300*time.Millisecond)
		t1 := r.started("w2")
		res, _ := r.done()
		return out{"healthy_run_cancelled": cancelled, "board_state_after_exit": s, "result": res,
			"effects": len(r.effects()), "idle_until_reclaim_s": secs(t1.Sub(t0)), "worker_log": lastLine(r.log("w1"))}
	}},
	{"claim_reply_lost", func(r *rig) out { // the board grants a lease nobody knows they hold
		r.post()
		r.arm("claim", "reply")
		r.spawn("w1", "s1", 300*time.Millisecond)
		r.waitFor("the drop", 10*time.Second, func() bool { return !r.droppedAt().IsZero() })
		t1 := r.started("w1")
		res, _ := r.done()
		return out{"result": res, "effects": len(r.effects()), "delay_s": secs(t1.Sub(r.droppedAt())), "events": strings.Join(r.events(), " ")}
	}},
	{"board_killed", func(r *rig) out { // SIGKILL the board mid-task, restart on the same file
		r.post()
		r.spawn("w1", "s1", 4*time.Second)
		r.started("w1")
		must(r.abb.Process.Kill())
		_ = r.abb.Wait()
		time.Sleep(1500 * time.Millisecond)
		r.startABB()
		s, _, err := r.lead.TaskState(r.task)
		must(err)
		r.spawn("w2", "s2", 300*time.Millisecond)
		res, _ := r.done()
		return out{"task_survived": s != "", "result": res, "effects": len(r.effects()),
			"w1_cancelled": has(lines(filepath.Join(r.dir, "cancelled")), "w1")}
	}},
	{"parent_killed", func(r *rig) out { // SIGKILL the lead process while work runs, then start it again
		lead := func() (*exec.Cmd, *bytes.Buffer) {
			c, o := exec.Command(os.Args[0], "lead"), &bytes.Buffer{}
			c.Env = append(os.Environ(), "FL_URL="+r.direct, "FL_DIR="+r.dir)
			c.Stdout = o
			must(c.Start())
			r.procs = append(r.procs, c)
			return c, o
		}
		first, saw := lead()
		var st leadState
		r.waitFor("the lead to post", 10*time.Second, func() bool {
			b, err := os.ReadFile(filepath.Join(r.dir, "lead.json"))
			return err == nil && json.Unmarshal(b, &st) == nil
		})
		r.invite = st.Invite
		w1 := r.spawn("w1", "s1", time.Second)
		r.started("w1")
		must(first.Process.Kill())
		_ = first.Wait()
		must(w1.Wait())
		second, got := lead()
		must(second.Wait())
		return out{"first_lead_saw": strings.TrimSpace(saw.String()), "restarted_lead_read": strings.TrimSpace(got.String()),
			"effects": len(r.effects())}
	}},
	{"same_identity_twice", func(r *rig) out { // two processes sharing one saved key
		r.post()
		w1 := r.spawn("w1", "shared", 700*time.Millisecond)
		r.started("w1")
		must(w1.Process.Signal(syscall.SIGSTOP))
		w2 := r.spawn("w2", "shared", 6*time.Second)
		r.started("w2")
		must(w1.Process.Signal(syscall.SIGCONT))
		_ = w1.Wait()
		_ = w2.Wait()
		_, res, err := r.lead.TaskState(r.task)
		must(err)
		return out{"result": res, "effects": len(r.effects()), "stale_log": lastLine(r.log("w1"))}
	}},
}

func lastLine(s string) string {
	ls := strings.Split(strings.TrimSpace(s), "\n")
	return ls[len(ls)-1]
}

func runAll(bin string, n int) {
	type rec struct {
		Scenario string  `json:"scenario"`
		Run      int     `json:"run"`
		Seconds  float64 `json:"seconds"`
		Error    string  `json:"error,omitempty"`
		Observed out     `json:"observed,omitempty"`
	}
	var mu sync.Mutex
	var recs []rec
	var wg sync.WaitGroup
	slots := make(chan struct{}, 6)
	for _, sc := range scenarios {
		for i := 1; i <= n; i++ {
			wg.Add(1)
			go func() {
				defer wg.Done()
				slots <- struct{}{}
				defer func() { <-slots }()
				t0, rc := time.Now(), rec{Scenario: sc.name, Run: i}
				func() {
					defer func() {
						if p := recover(); p != nil {
							rc.Error = fmt.Sprint(p)
						}
					}()
					r := newRig(bin)
					defer r.close()
					rc.Observed = sc.run(r)
				}()
				rc.Seconds = secs(time.Since(t0))
				mu.Lock()
				recs = append(recs, rc)
				mu.Unlock()
			}()
		}
	}
	wg.Wait()
	order := map[string]int{}
	for i, s := range scenarios {
		order[s.name] = i
	}
	sort.Slice(recs, func(a, b int) bool {
		if recs[a].Scenario != recs[b].Scenario {
			return order[recs[a].Scenario] < order[recs[b].Scenario]
		}
		return recs[a].Run < recs[b].Run
	})
	e := json.NewEncoder(os.Stdout)
	e.SetIndent("", "  ")
	e.SetEscapeHTML(false)
	must(e.Encode(map[string]any{"lease_s": leaseS, "runs_per_scenario": n, "runs": recs}))
}
