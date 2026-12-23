//go:build windows

package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestLocaleFlagScope(t *testing.T) {
	const prefix = `"appearance-language";x.getExperimentEnabledProvider("enable-i18n");`
	const other = `x.getExperimentEnabled("another-feature")`
	const sample = prefix + `const x1=$f.getExperimentEnabled("enable-i18n"),x2=a17.getExperimentEnabled("enable-i18n");` + other
	got, err := languageUI([]byte(sample))
	if err != nil || string(got) != prefix+"const x1=true,x2=true;"+other {
		t.Fatalf("unexpected rewrite %q: %v", got, err)
	}
	for _, bad := range []string{prefix, strings.TrimPrefix(sample, prefix), sample + `;foo.bar.getExperimentEnabled("enable-i18n")`} {
		if _, err := languageUI([]byte(bad)); err == nil {
			t.Fatal("unsupported layout accepted")
		}
	}
}

func TestUnknownFolderPreserved(t *testing.T) {
	base := t.TempDir()
	inst := install{src: base, base: base, link: filepath.Join(base, "test.lnk")}
	if err := os.Mkdir(inst.app(), 0755); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(inst.app(), "keep.txt")
	if err := os.WriteFile(path, []byte("keep"), 0644); err != nil {
		t.Fatal(err)
	}
	if err := inst.apply("remove"); err == nil {
		t.Fatal("accepted unmanaged directory")
	}
	if b, err := os.ReadFile(path); err != nil || string(b) != "keep" {
		t.Fatal("unexpected changes")
	}
}
