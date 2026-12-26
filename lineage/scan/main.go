// lineage follows how agent products change their orchestration between
// releases. It disassembles the arm64 code of each installed build, stores
// names and fingerprints (never code), and compares each new build with the
// last one seen.
//
//	lineage update                      scan every installed target, record new builds
//	lineage add ID VERSION FILE [DATE]  record an older build kept elsewhere
//	lineage overlap FILE FILE           share of functions two builds have in common
//	lineage verify                      re-check the evidence behind every family link
package main

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

type target struct {
	ID      string   `json:"id"`
	Name    string   `json:"name"`
	Path    string   `json:"path"`
	Version string   `json:"version"` // pattern applied to the resolved path
	Plist   string   `json:"plist"`
	Package string   `json:"package"`
	Command string   `json:"command"`
	Strings string   `json:"strings"` // source paths and labels that identify units
	Names   string   `json:"names"`   // function names that identify units
	Script  []string `json:"script"`  // members of an asar archive that ship as JavaScript
	Opaque  bool     `json:"opaque"`  // functions can be compared but not attributed to a feature
}

type config struct {
	Areas   [][2]string `json:"areas"`
	Targets []target    `json:"targets"`
	rx      []*regexp.Regexp
}

type area struct {
	Units        int `json:"units"`
	Functions    int `json:"functions,omitempty"`
	Instructions int `json:"instructions,omitempty"`
}

type snapshot struct {
	Product   string              `json:"product"`
	Version   string              `json:"version"`
	Seen      string              `json:"seen"`
	Released  string              `json:"released,omitempty"`
	Method    string              `json:"method"`
	SHA256    string              `json:"sha256"`
	Functions int                 `json:"functions,omitempty"`
	Areas     map[string]area     `json:"areas,omitempty"`
	Units     map[string][]string `json:"units,omitempty"`
	all       []uint64
}

type change struct {
	Product  string   `json:"product"`
	From     string   `json:"from"`
	To       string   `json:"to"`
	Seen     string   `json:"seen"`
	Released string   `json:"released,omitempty"`
	Same     *float64 `json:"same_functions_percent,omitempty"`
	Before   int      `json:"functions_before,omitempty"`
	After    int      `json:"functions_after,omitempty"`
	Areas    []delta  `json:"areas"`
	Problem  string   `json:"problem,omitempty"`
}

type delta struct {
	Area     string   `json:"area"`
	Added    []string `json:"added"`
	Removed  []string `json:"removed"`
	Changed  int      `json:"changed"`
	Same     int      `json:"same"`
	Resized  int      `json:"instructions_change"`
	Rewrites []string `json:"rewritten,omitempty"`
}

var root string

// expand resolves ~ and, where a path contains a *, picks the newest match, so
// that a Node.js upgrade does not hide a tool installed under its version folder.
func expand(p string) string {
	if strings.HasPrefix(p, "~/") {
		h, _ := os.UserHomeDir()
		p = filepath.Join(h, p[2:])
	}
	if !strings.Contains(p, "*") {
		return p
	}
	var newest time.Time
	found := p
	all, _ := filepath.Glob(p)
	for _, m := range all {
		if i, err := os.Stat(m); err == nil && i.ModTime().After(newest) {
			newest, found = i.ModTime(), m
		}
	}
	return found
}

func readJSON(p string, v any) error {
	b, err := os.ReadFile(p)
	if err != nil {
		return err
	}
	return json.Unmarshal(b, v)
}

// writeJSON replaces the file in one step so an interrupted run cannot leave half a file.
func writeJSON(p string, v any) error {
	if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
		return err
	}
	f, err := os.CreateTemp(filepath.Dir(p), ".tmp")
	if err != nil {
		return err
	}
	e := json.NewEncoder(f)
	e.SetEscapeHTML(false)
	e.SetIndent("", " ")
	if err = e.Encode(v); err == nil {
		err = f.Chmod(0o644)
	}
	if c := f.Close(); err == nil {
		err = c
	}
	if err != nil {
		os.Remove(f.Name())
		return err
	}
	return os.Rename(f.Name(), p)
}

// area files a unit under the first matching topic. A source file is judged by
// its own name and then by its folder, because a folder high in the path says
// little about what the file does.
func (c *config) area(unit string) string {
	try := []string{unit}
	if strings.HasSuffix(unit, ".rs") || strings.HasSuffix(unit, ".swift") {
		p := strings.Split(unit, "/")
		n := len(p)
		try = []string{p[n-1], strings.Join(p[max(0, n-3):n-1], "/") + "/"}
	}
	for _, u := range try {
		for i, r := range c.rx {
			if r.MatchString(u) {
				return c.Areas[i][0]
			}
		}
	}
	return ""
}

func (t *target) version(file string) (string, error) {
	switch {
	case t.Plist != "":
		b, err := exec.Command("/usr/libexec/PlistBuddy", "-c", "Print CFBundleShortVersionString", expand(t.Plist)).Output()
		return strings.TrimSpace(string(b)), err
	case t.Package != "":
		var p struct{ Version string }
		err := readJSON(expand(t.Package), &p)
		return p.Version, err
	case t.Command != "":
		b, err := exec.Command(file, t.Command).Output()
		return regexp.MustCompile(`[0-9]+\.[0-9]+[0-9.]*`).FindString(string(b)), err
	}
	m := regexp.MustCompile(t.Version).FindStringSubmatch(file)
	if m == nil {
		return "", fmt.Errorf("no version in %s", filepath.Base(file))
	}
	return m[1], nil
}

func (c *config) scan(t *target, file, version string) (*snapshot, error) {
	s := &snapshot{Product: t.ID, Version: version, Seen: time.Now().Format("2006-01-02"), Areas: map[string]area{}, Units: map[string][]string{}}
	if t.Script != nil {
		s.Method = "script"
		return s, c.scanScript(t, file, s)
	}
	s.Method = "disassembly"
	im, digest, err := load(file)
	if err != nil {
		return nil, err
	}
	s.SHA256, s.Functions = digest, len(im.funcs)
	targets := map[uint64]string{}
	if t.Strings != "" {
		for a, u := range im.strings(regexp.MustCompile(t.Strings)) {
			if c.area(u) != "" {
				targets[a] = u
			}
		}
		im.indirect(targets)
	}
	im.analyse(targets)
	var names *regexp.Regexp
	if t.Names != "" {
		names = regexp.MustCompile(t.Names)
	}
	for i := range im.funcs {
		f := &im.funcs[i]
		h, _ := hex.DecodeString(f.hash)
		s.all = append(s.all, binary.BigEndian.Uint64(h))
		units := f.sources
		if names != nil && names.MatchString(f.name) && c.area(f.name) != "" {
			units = append(units, strings.TrimPrefix(f.name, "google3/third_party/"))
		}
		inArea := map[string]bool{}
		for _, u := range units {
			s.Units[u] = append(s.Units[u], fmt.Sprintf("%s:%d", f.hash[:10], f.instrs))
			inArea[c.area(u)] = true
		}
		for a := range inArea {
			x := s.Areas[a]
			x.Functions++
			x.Instructions += f.instrs
			s.Areas[a] = x
		}
	}
	for u, h := range s.Units {
		sort.Strings(h)
		x := s.Areas[c.area(u)]
		x.Units++
		s.Areas[c.area(u)] = x
	}
	return s, nil
}

// scanScript handles products whose coordinator ships as JavaScript inside an
// asar archive. There is no machine code to decode, so named identifiers and
// the minifier-independent text around them stand in for functions.
func (c *config) scanScript(t *target, file string, s *snapshot) error {
	raw, err := os.ReadFile(file)
	if err != nil {
		return err
	}
	sum := sha256.Sum256(raw)
	s.SHA256 = hex.EncodeToString(sum[:])
	type node struct {
		Files  map[string]*node
		Offset string
		Size   int
	}
	var top node
	if len(raw) < 16 {
		return fmt.Errorf("archive too short")
	}
	n := binary.LittleEndian.Uint32(raw[12:])
	if err := json.Unmarshal(raw[16:16+n], &top); err != nil {
		return err
	}
	start := 8 + int(binary.LittleEndian.Uint32(raw[4:]))
	word := regexp.MustCompile(`[A-Za-z_][A-Za-z0-9_]{6,50}`)
	short := regexp.MustCompile(`\b[A-Za-z_$][\w$]{0,2}\b`)
	for _, name := range t.Script {
		at := &top
		for _, p := range strings.Split(name, "/") {
			if at = at.Files[p]; at == nil {
				return fmt.Errorf("%s is no longer in the archive", name)
			}
		}
		var off int
		fmt.Sscan(at.Offset, &off)
		body := raw[start+off : start+off+at.Size]
		around := map[string][]string{}
		for _, m := range word.FindAllIndex(body, -1) {
			w := string(body[m[0]:m[1]])
			if c.area(w) == "" {
				continue
			}
			ctx := short.ReplaceAll(body[max(0, m[0]-120):min(len(body), m[1]+200)], []byte("_"))
			h := sha256.Sum256(ctx)
			around[w] = append(around[w], hex.EncodeToString(h[:5]))
		}
		for w, h := range around {
			sort.Strings(h)
			j := sha256.Sum256([]byte(strings.Join(h, "")))
			u := strings.Split(name, "/")[1] + "/" + w
			s.Units[u] = []string{hex.EncodeToString(j[:5])}
			x := s.Areas[c.area(w)]
			x.Units++
			s.Areas[c.area(w)] = x
		}
	}
	return nil
}

func size(h []string) (n int) {
	for _, x := range h {
		if _, k, ok := strings.Cut(x, ":"); ok {
			var v int
			fmt.Sscan(k, &v)
			n += v
		}
	}
	return
}

func (c *config) compare(a, b *snapshot, opaque bool) change {
	ch := change{Product: b.Product, From: a.Version, To: b.Version, Seen: b.Seen, Released: b.Released, Before: a.Functions, After: b.Functions, Areas: []delta{}}
	if len(a.all) > 0 && len(b.all) > 0 {
		p := overlap(a.all, b.all)
		ch.Same = &p
	}
	if opaque {
		return ch
	}
	// An area that vanishes completely is far more likely to mean that the
	// build is laid out differently than that the feature was removed.
	if len(a.Units) > 0 && len(b.Units)*5 < len(a.Units) {
		ch.Problem = fmt.Sprintf("Only %d of the previous %d named parts could be found. The build is probably laid out differently, so no removals are reported.", len(b.Units), len(a.Units))
		return ch
	}
	for _, ar := range c.Areas {
		d := delta{Area: ar[0], Added: []string{}, Removed: []string{}}
		type sized struct {
			u string
			n int
		}
		var re []sized
		for u, h := range b.Units {
			if c.area(u) != ar[0] {
				continue
			}
			o, ok := a.Units[u]
			switch {
			case !ok:
				d.Added = append(d.Added, u)
			case strings.Join(o, " ") == strings.Join(h, " "):
				d.Same++
			default:
				d.Changed++
				re = append(re, sized{u, size(h) - size(o)})
			}
			d.Resized += size(h) - size(o)
		}
		for u, h := range a.Units {
			if _, ok := b.Units[u]; !ok && c.area(u) == ar[0] {
				d.Removed = append(d.Removed, u)
				d.Resized -= size(h)
			}
		}
		sort.Slice(re, func(i, j int) bool {
			x, y := max(re[i].n, -re[i].n), max(re[j].n, -re[j].n)
			return x > y || x == y && re[i].u < re[j].u
		})
		for i := 0; i < len(re) && i < 5; i++ {
			d.Rewrites = append(d.Rewrites, re[i].u)
		}
		sort.Strings(d.Added)
		sort.Strings(d.Removed)
		if len(d.Added)+len(d.Removed)+d.Changed > 0 {
			ch.Areas = append(ch.Areas, d)
		}
	}
	return ch
}

// overlap is the share of b's functions whose fingerprint also occurs in a.
func overlap(a, b []uint64) float64 {
	n, left := 0, map[uint64]int{}
	for _, x := range a {
		left[x]++
	}
	for _, x := range b {
		if left[x] > 0 {
			left[x]--
			n++
		}
	}
	return float64(int(float64(n)/float64(len(b))*1000+.5)) / 10
}

func (c *config) snapshots(id string) (all []*snapshot) {
	var order []string
	_ = readJSON(filepath.Join(root, "snapshots", id, "order.json"), &order)
	for _, v := range order {
		s := &snapshot{}
		if readJSON(filepath.Join(root, "snapshots", id, v+".json"), s) != nil {
			fmt.Fprintf(os.Stderr, "%s %s is listed but unreadable\n", id, v)
			os.Exit(1)
		}
		if b, err := os.ReadFile(cache(s)); err == nil {
			s.all = make([]uint64, len(b)/8)
			for i := range s.all {
				s.all[i] = binary.LittleEndian.Uint64(b[i*8:])
			}
		}
		all = append(all, s)
	}
	return
}

func cache(s *snapshot) string { return filepath.Join(root, "cache", s.SHA256[:16]+".fingerprints") }

var recording sync.Mutex

func (c *config) record(t *target, s *snapshot) error {
	recording.Lock()
	defer recording.Unlock()
	prev := c.snapshots(t.ID)
	if len(s.all) > 0 {
		b := make([]byte, 0, len(s.all)*8)
		for _, x := range s.all {
			b = binary.LittleEndian.AppendUint64(b, x)
		}
		if err := os.MkdirAll(filepath.Join(root, "cache"), 0o755); err != nil {
			return err
		}
		if err := os.WriteFile(cache(s), b, 0o644); err != nil {
			return err
		}
	}
	order := []string{}
	for _, p := range prev {
		order = append(order, p.Version)
		if p.Version == s.Version { // rebuilt without a new version number
			s.Version += "+" + s.SHA256[:8]
		}
	}
	var changes []change
	p := filepath.Join(root, "changes.json")
	if err := readJSON(p, &changes); err != nil && !os.IsNotExist(err) {
		return err
	}
	if len(prev) > 0 {
		changes = append(changes, c.compare(prev[len(prev)-1], s, t.Opaque))
		if err := writeJSON(p, changes); err != nil {
			return err
		}
	}
	dir := filepath.Join(root, "snapshots", t.ID)
	if err := writeJSON(filepath.Join(dir, s.Version+".json"), s); err != nil {
		return err
	}
	return writeJSON(filepath.Join(dir, "order.json"), append(order, s.Version))
}

func (c *config) update() (failed bool) {
	status := map[string]string{}
	var mu sync.Mutex
	var wg sync.WaitGroup
	slots := make(chan struct{}, 3)
	for i := range c.Targets {
		t := &c.Targets[i]
		wg.Add(1)
		go func() {
			defer wg.Done()
			slots <- struct{}{}
			defer func() { <-slots }()
			msg, err := c.check(t)
			mu.Lock()
			defer mu.Unlock()
			if err != nil {
				failed = true
				msg = "could not be read: " + err.Error()
			}
			status[t.ID] = msg
			fmt.Printf("%s: %s\n", t.Name, msg)
		}()
	}
	wg.Wait()
	_ = writeJSON(filepath.Join(root, "last-check.json"), map[string]any{"checked": time.Now().Format(time.RFC3339), "targets": status})
	return
}

func (c *config) check(t *target) (string, error) {
	file, err := filepath.EvalSymlinks(expand(t.Path))
	if err != nil {
		return "", err
	}
	raw, err := os.ReadFile(file)
	if err != nil {
		return "", err
	}
	sum := sha256.Sum256(raw)
	digest := hex.EncodeToString(sum[:])
	raw = nil
	have := c.snapshots(t.ID)
	for _, s := range have {
		if s.SHA256 == digest {
			return "no change from " + s.Version, nil
		}
	}
	v, err := t.version(file)
	if err != nil || v == "" {
		return "", fmt.Errorf("version unknown: %v", err)
	}
	s, err := c.scan(t, file, v)
	if err != nil {
		return "", err
	}
	if !t.Opaque && len(s.Units) == 0 {
		return "", fmt.Errorf("version %s has none of the expected names, so it was not recorded", v)
	}
	if err := c.record(t, s); err != nil {
		return "", err
	}
	if len(have) == 0 {
		return "first reading, " + s.Version, nil
	}
	return "updated from " + have[len(have)-1].Version + " to " + s.Version, nil
}

type proof struct {
	File string `json:"file"`
	Find string `json:"find"`
}

// verify confirms that each piece of file evidence is still where the tree says.
func verify() (failed bool) {
	var tree struct {
		Links []struct {
			From, To string
			Proof    []proof
		}
	}
	if err := readJSON(filepath.Join(root, "tree.json"), &tree); err != nil {
		fmt.Println(err)
		return true
	}
	files, n := map[string][]byte{}, 0
	for _, l := range tree.Links {
		for _, p := range l.Proof {
			f := expand(p.File)
			n++
			if _, ok := files[f]; !ok {
				files[f], _ = os.ReadFile(f)
			}
			if !strings.Contains(string(files[f]), p.Find) {
				failed = true
				fmt.Printf("missing: %s to %s, %q in %s\n", l.From, l.To, p.Find, p.File)
			}
		}
	}
	if !failed {
		fmt.Printf("all %d pieces of evidence in installed files confirmed\n", n)
	}
	return
}

func main() {
	exe, err := os.Executable()
	if err == nil {
		root = filepath.Dir(exe)
	}
	if r := os.Getenv("LINEAGE_ROOT"); r != "" {
		root = r
	}
	c := &config{}
	if err := readJSON(filepath.Join(root, "targets.json"), c); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	for _, a := range c.Areas {
		c.rx = append(c.rx, regexp.MustCompile(a[1]))
	}
	die := func(err error) {
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
	}
	args := append(os.Args[1:], "")
	switch {
	case args[0] == "update":
		if c.update() {
			os.Exit(2)
		}
	case args[0] == "verify":
		if verify() {
			os.Exit(2)
		}
	case args[0] == "add" && len(args) >= 5:
		for i := range c.Targets {
			if t := &c.Targets[i]; t.ID == args[1] {
				s, err := c.scan(t, args[3], args[2])
				die(err)
				if s.Released = args[4]; len(s.Units) == 0 && !t.Opaque {
					die(fmt.Errorf("none of the expected names were found, so nothing was recorded"))
				}
				die(c.record(t, s))
				fmt.Println(t.Name, s.Version, "functions", s.Functions, "named parts", len(s.Units))
				return
			}
		}
		die(fmt.Errorf("unknown product %s", args[1]))
	case args[0] == "overlap" && len(args) >= 4:
		var h [2][]uint64
		for i := range h {
			s, err := c.scan(&target{Opaque: true}, args[i+1], "")
			die(err)
			h[i] = s.all
		}
		fmt.Printf("%.1f%% of the second build's %d functions are in the first\n", overlap(h[0], h[1]), len(h[1]))
	default:
		fmt.Fprintln(os.Stderr, "usage: lineage update | verify | add ID VERSION FILE [DATE] | overlap FILE FILE")
		os.Exit(1)
	}
}
