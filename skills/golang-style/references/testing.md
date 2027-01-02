# Testing

Stdlib `testing`, table-driven, hermetic. Backed by [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments) and the [Google Go Style Guide](https://google.github.io/styleguide/go/best-practices). The codebase uses **no testify**: stdlib only.

## Hermetic by construction

A test must never touch the real `$HOME`, the wall clock, or the network. Two tools make that automatic:

- **`t.TempDir()`** for any filesystem work; it is created per-test and cleaned up.
- **An injected `now func() time.Time`** on stores and servers, so time is deterministic. Every store/server in the repo has a `now` field set to `time.Now` in production and overridden in tests.

## Helpers with `t.Helper()`

Extract setup into a helper that calls `t.Helper()` so a failure points at the caller, not the helper. From d-man's `internal/config/config_test.go` (in its own repo, mad01/d-man):

```go
func writeConfig(t *testing.T, body string) string {
	t.Helper()
	dir := t.TempDir()
	path := filepath.Join(dir, "routes.toml")
	if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
	return path
}
```

## Table-driven with `t.Run` subtests

Drive cases from a slice or map of structs, one subtest each. Use `t.Fatalf` for setup that must succeed, `t.Errorf` for assertions so one failing row doesn't stop the rest.

```go
func TestParseRepeat(t *testing.T) {
	cases := []struct {
		name string
		in   string
		want time.Duration
	}{
		{"daily", "daily", 24 * time.Hour},
		{"duration", "90m", 90 * time.Minute},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := ParseRepeat(tc.in)
			if err != nil {
				t.Fatalf("ParseRepeat(%q): %v", tc.in, err)
			}
			if got != tc.want {
				t.Errorf("ParseRepeat(%q) = %v, want %v", tc.in, got, tc.want)
			}
		})
	}
}
```

## Failure messages: `got`, then `want`

Format messages as `Func(input) = got, want want`, with the actual value before the expected. Repo style: `t.Errorf("suffix = %q, want %q", c.Suffix, DefaultSuffix)`. Quote strings with `%q` so empties and whitespace are visible.

## HTTP handlers with httptest

Test handlers with `net/http/httptest` (a recorder, or a server for an end-to-end round trip) rather than a live port. `d-man` and `speak` do this. See `http.md` for the handler shape under test.

## What to test

- Derive expected behavior from the task's contract or a reproduced bug, not from the implementation under test. AI-generated tests are not an independent oracle when they merely restate AI-generated code.
- Add a regression test for a bug fix when the failure can be reproduced deterministically.
- Scale coverage to risk. Prioritize public behavior, boundary parsing, error mapping, persistence, and concurrency over trivial accessors.
- Test behavior through the public surface, not private internals, so the tests survive refactors.
- Tests live beside source as `*_test.go`.

## Let the test cache work

`go test` keeps the result of each package that passed. A package whose inputs did not change prints `(cached)` and does not run. So a change in one package pays for that package and the ones that import it, not for the whole repo. `-count=1` turns this off, and a `test` target that carries it runs everything from zero each time.

What the go command counts as an input of a test package:

- the package's own code and the code it imports, down to what the linker keeps;
- a file or folder inside the module that the test opens or stats, by size and modification time;
- an environment variable the test reads with `os.Getenv`;
- the flags: `-race` and the list in `go help test` (`-run`, `-short`, `-v`, `-timeout` and a few more) keep the cache, any other flag turns it off.

What it does not see: a program the test starts, a file that program reads, a file outside the module, the network and the clock.

**Two targets.** The everyday gate uses the cache, and a second target runs from zero:

```make
test:
	go test ./...

test-full:
	go test -count=1 ./...
```

Run `test` while you work, before a commit and in CI, where a saved build cache carries the results over. Run `test-full` before a release and after an update of a tool the tests start (`git`, a compiler, a sandbox). `go clean -testcache` empties the cache by hand.

**A test that runs a built binary has to name its inputs.** A package that builds the tool with `go build` and starts it from the outside imports little of the tool's code. The go command then sees no change when that code changes, and shows a cached pass that never ran. An import of the tool's packages does not fix it: the linker drops what the test does not call, and the test binary stays the same. The fix is a stat of each file the binary is built from, made inside a test:

```go
var moduleFiles sync.Once

// inputs makes each file of the module an input of this test package. The binary
// under test is built from them and not imported, so the go command does not see
// them by itself. A cached result is then reused only while none of them changed.
func inputs(t *testing.T) {
	t.Helper()
	moduleFiles.Do(func() {
		err := filepath.WalkDir("..", func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				return err
			}
			if d.IsDir() && (d.Name() == ".git" || d.Name() == "bin") {
				return filepath.SkipDir
			}
			if !d.IsDir() {
				_, err = os.Stat(path)
			}
			return err
		})
		if err != nil {
			t.Fatalf("read the module's files: %v", err)
		}
	})
}
```

- Call it from the helper every test uses to start the binary, so a run narrowed with `-run` records the inputs too.
- It must run inside a test. The go command records opens and stats only once the tests have started, so a walk in `init` or in `TestMain` before `m.Run()` records nothing.
- The walk covers new files too, since it reads each folder. Skip folders the build writes into, or every build makes the result stale.
- Point the walk at the narrowest folders that hold the binary's inputs when the module is large.

**Check that it holds** before you trust it, once per test package that starts a binary:

1. Run the package twice. The second run prints `(cached)`.
2. Change a string the binary prints, in a package the test does not import, and run again. It must run, not print `(cached)`.
3. Add a new `.go` file to that package and run again. It must run.

A file written less than about two seconds before the run is too new to cache against, so wait a moment between the edit and the run in this check.

## Optional uplifts (not current house default)

No benchmarks, fuzz tests, or `-race` in the test target today. Add them when the code warrants: a benchmark when optimizing, fuzzing for a parser, `-race` once a tool grows real concurrency. These belong to `golang-pro`'s testing reference for depth.
