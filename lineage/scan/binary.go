package main

import (
	"bytes"
	"crypto/sha256"
	"debug/gosym"
	"debug/macho"
	"encoding/binary"
	"encoding/hex"
	"fmt"
	"io"
	"os"
	"regexp"
	"sort"
	"strings"
)

// A section of the arm64 image. Code sections are decoded; all are searched.
type section struct {
	name string
	addr uint64
	data []byte
	code bool
}

type function struct {
	addr, end uint64
	name      string
	sources   []string // source files or marker strings the code refers to
	hash      string
	instrs    int
	calls     []uint64
}

type image struct {
	base  uint64
	secs  []section
	funcs []function
}

const functionStarts = 0x26

func load(path string) (*image, string, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, "", err
	}
	sum := sha256.Sum256(raw)
	digest := hex.EncodeToString(sum[:])
	f, err := macho.NewFile(bytes.NewReader(raw))
	if err != nil {
		fat, ferr := macho.NewFatFile(bytes.NewReader(raw))
		if ferr != nil {
			return nil, digest, fmt.Errorf("not Mach-O: %w", err)
		}
		f = nil
		for _, a := range fat.Arches {
			if a.Cpu == macho.CpuArm64 {
				f = a.File
				raw = raw[a.Offset : a.Offset+a.Size]
			}
		}
	}
	if f == nil || f.Cpu != macho.CpuArm64 {
		return nil, digest, fmt.Errorf("no arm64 code")
	}
	im := &image{}
	for _, l := range f.Loads {
		if s, ok := l.(*macho.Segment); ok && s.Name == "__TEXT" {
			im.base = s.Addr
			break
		}
	}
	for _, s := range f.Sections {
		if s.Flags&0xff == 1 || s.Offset == 0 { // zero fill
			continue
		}
		d, err := s.Data()
		if err != nil && err != io.EOF {
			return nil, digest, err
		}
		im.secs = append(im.secs, section{s.Name, s.Addr, d, s.Flags&0x80000400 != 0 && !strings.Contains(s.Name, "stub") && s.Name != "__jsc_bytecode"})
	}
	starts := map[uint64]string{}
	for _, l := range f.Loads {
		b := l.Raw()
		if binary.LittleEndian.Uint32(b) != functionStarts {
			continue
		}
		off, n := binary.LittleEndian.Uint32(b[8:]), binary.LittleEndian.Uint32(b[12:])
		p := raw[off : off+n]
		for a := im.base; len(p) > 0; {
			v, k := binary.Uvarint(p)
			if k <= 0 || v == 0 {
				break
			}
			a += v
			p = p[k:]
			starts[a] = ""
		}
	}
	if f.Symtab != nil {
		for _, s := range f.Symtab.Syms {
			if s.Type&0xe0 == 0 && s.Type&0xe == 0xe && s.Value != 0 && im.inCode(s.Value) {
				starts[s.Value] = strings.TrimPrefix(s.Name, "_")
			}
		}
	}
	im.goNames(starts)
	im.prologues(starts)
	addrs := make([]uint64, 0, len(starts))
	for a := range starts {
		if im.inCode(a) {
			addrs = append(addrs, a)
		}
	}
	sort.Slice(addrs, func(i, j int) bool { return addrs[i] < addrs[j] })
	for i, a := range addrs {
		s := im.sec(a)
		end := s.addr + uint64(len(s.data))
		if i+1 < len(addrs) && addrs[i+1] < end {
			end = addrs[i+1]
		}
		im.funcs = append(im.funcs, function{addr: a, end: end, name: starts[a]})
	}
	return im, digest, nil
}

// prologues splits code sections that have no function table, such as compiled
// JavaScript, at each instruction that saves the frame and return registers.
func (im *image) prologues(starts map[uint64]string) {
	known := map[string]bool{}
	for a := range starts {
		if s := im.sec(a); s != nil {
			known[s.name+fmt.Sprint(s.addr)] = true
		}
	}
	for _, s := range im.secs {
		if !s.code || known[s.name+fmt.Sprint(s.addr)] {
			continue
		}
		for o := 0; o+4 <= len(s.data); o += 4 {
			if binary.LittleEndian.Uint32(s.data[o:])&0xffc07fff == 0xa9807bfd {
				starts[s.addr+uint64(o)] = ""
			}
		}
	}
}

func (im *image) sec(a uint64) *section {
	for i := range im.secs {
		s := &im.secs[i]
		if a >= s.addr && a < s.addr+uint64(len(s.data)) {
			return s
		}
	}
	return nil
}

func (im *image) inCode(a uint64) bool { s := im.sec(a); return s != nil && s.code }

// goNames recovers function names from a Go program's line table, which
// survives stripping. The table stores offsets from the start of Go code, so
// that start is found by matching the offsets to the known function starts.
func (im *image) goNames(starts map[uint64]string) {
	for _, s := range im.secs {
		if s.name != "__gopclntab" && s.name != "__lrodata_gopcln" {
			continue
		}
		probe, err := gosym.NewTable(nil, gosym.NewLineTable(s.data, 0))
		if err != nil || len(probe.Funcs) < 100 {
			continue
		}
		known := make([]uint64, 0, len(starts))
		for a := range starts {
			known = append(known, a)
		}
		var best uint64
		score := 0
		for _, a := range known {
			start, hit := a-probe.Funcs[0].Entry, 0
			for i := 0; i < 40; i++ {
				if _, ok := starts[start+probe.Funcs[i*(len(probe.Funcs)/40)].Entry]; ok {
					hit++
				} else if i == 3 && hit < 2 {
					break
				}
			}
			if hit > score {
				best, score = start, hit
			}
		}
		if score < 30 {
			fmt.Fprintf(os.Stderr, "Go names not aligned: best match %d of 40\n", score)
			continue
		}
		for _, f := range probe.Funcs {
			starts[best+f.Entry] = f.Name
		}
	}
}

// strings returns the address of every match of the pattern outside code.
func (im *image) strings(rx *regexp.Regexp) map[uint64]string {
	found := map[uint64]string{}
	for _, s := range im.secs {
		if s.code || strings.Contains(s.name, "gopcln") {
			continue
		}
		for _, m := range rx.FindAllIndex(s.data, -1) {
			found[s.addr+uint64(m[0])] = string(s.data[m[0]:m[1]])
		}
	}
	return found
}

// indirect adds the addresses of 8-byte slots that point at a known string.
// Rust panic locations and compiled JavaScript strings are reached this way.
// Pointers may be stored as an address or as an offset from the image base.
func (im *image) indirect(targets map[uint64]string) {
	const low36 = 1<<36 - 1
	add := map[uint64]string{}
	for _, s := range im.secs {
		if s.code || s.addr%8 != 0 {
			continue
		}
		for i := 0; i+8 <= len(s.data); i += 8 {
			v := binary.LittleEndian.Uint64(s.data[i:])
			if v == 0 {
				continue
			}
			v &= low36
			t, ok := targets[v]
			if !ok {
				t, ok = targets[im.base+v]
			}
			if ok {
				add[s.addr+uint64(i)] = t
				if strings.HasPrefix(s.name, "__bun") { // the string header precedes its character pointer
					add[s.addr+uint64(i)-8] = t
				}
			}
		}
	}
	for a, t := range add {
		if _, ok := targets[a]; !ok {
			targets[a] = t
		}
	}
}

// analyse decodes every function once. It resolves address-forming pairs
// (ADRP then ADD or LDR) and ADR, records direct calls, and fingerprints the
// instructions with relocatable immediates removed, so that a function which
// only moved keeps its fingerprint.
func (im *image) analyse(targets map[uint64]string) {
	for i := range im.funcs {
		f := &im.funcs[i]
		s := im.sec(f.addr)
		code := s.data[f.addr-s.addr : f.end-s.addr]
		h := sha256.New()
		var page [32]uint64
		var buf [4]byte
		seen := map[string]bool{}
		note := func(a uint64) {
			if t, ok := targets[a]; ok && !seen[t] {
				seen[t] = true
				f.sources = append(f.sources, t)
			}
		}
		for o := 0; o+4 <= len(code); o += 4 {
			w := binary.LittleEndian.Uint32(code[o:])
			pc := f.addr + uint64(o)
			m := w
			rd, rn := w&31, w>>5&31
			switch {
			case w>>26 == 0x25 || w>>26 == 0x05: // BL, B
				t := pc + uint64(int64(int32(w<<6))>>4)
				if t < f.addr || t >= f.end {
					m = w & 0xfc000000
					if w>>26 == 0x25 {
						f.calls = append(f.calls, t)
						for r := 0; r < 19; r++ {
							page[r] = 0
						}
					}
				}
			case w&0x9f000000 == 0x90000000: // ADRP
				imm := int64(int32(w<<8)>>13)<<2 | int64(w>>29&3)
				page[rd] = pc&^0xfff + uint64(imm<<12)
				m = w & 0x9f00001f
			case s.name == "__bun_code" && w&0x5f800000 == 0x52800000: // MOVZ, MOVK holding a data offset
				m = w &^ (0xffff << 5)
			case w&0x9f000000 == 0x10000000: // ADR
				imm := int64(int32(w<<8)>>13)<<2 | int64(w>>29&3)
				note(pc + uint64(imm))
				m = w & 0x9f00001f
			case w&0xffc00000 == 0x91000000 && page[rn] != 0: // ADD Xd, Xn, #imm
				note(page[rn] + uint64(w>>10&0xfff))
				m = w &^ (0xfff << 10)
				if rd != rn {
					page[rd] = 0
				}
			case w&0x3b000000 == 0x39000000 && page[rn] != 0: // load or store, unsigned offset
				note(page[rn] + uint64(w>>10&0xfff)<<(w>>30))
				m = w &^ (0xfff << 10)
			}
			binary.LittleEndian.PutUint32(buf[:], m)
			h.Write(buf[:])
			f.instrs++
		}
		f.hash = hex.EncodeToString(h.Sum(nil)[:8])
	}
}
