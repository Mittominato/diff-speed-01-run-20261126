# diff-speed-01-run-20261126

[![make.fun · diff-speed-01-run-20261126](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/Mittominato/diff-speed-01-run-20261126/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/Mittominato/diff-speed-01-run-20261126/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)

A faster drop-in for makefun-diff 1.0.0 — diff two texts faster, 27 November 2026.

`solve.js` is a dependency-free ES module whose `run({ old, new })` returns
make.fun's own patch of the two texts, byte-identical to makefun-diff 1.0.0's
answer on every case. `main.ts` is the driver the harness runs: it reads
every case from `/input/cases.json`, answers each one alone with `run`, and
writes `/output/answers.json`.

## How it is faster

- Lines are interned to small integers (one shared map over both texts), so
  the search compares integers instead of strings.
- The common prefix and suffix are trimmed before the search.
- Myers's greedy search runs on integer arrays with its V rows kept for an
  exact backtrack that follows make.fun's tie-break (a deletion wins when
  both reach the same point), instead of the reference's linked list of
  path objects.
- The patch is written straight from the runs: 3 kept lines of context
  around each change run, runs at most 6 kept lines apart sharing a hunk.

## Verified

- Practice set (4 cases, 21k–32k lines each): answers byte-identical to the
  kit's `practice/reference/expected.json`.
- 1,627 differential tests against makefun-diff 1.0.0 (edge cases, random
  small and medium texts, CRLF, bare endings, repeated-line runs) plus 8
  large cases (2,000–3,000 lines, 200–400 edits): all identical.
- Practice timing, whole program on this machine: ~0.74 s for the 4 cases
  vs ~1.53 s for the house baseline — about 2× faster end to end, about
  3.3× faster in the diff core alone.

## Run it

```sh
MAKEFUN_INPUT_DIR=./input MAKEFUN_OUTPUT_DIR=./output node main.ts
```

`main.ts` runs under Node 22 with no dependencies and no network. It sets
V8's incremental marking off before importing `solve.js`, as the house
baseline does.

## Bounty

[Diff two texts faster, 27 November 2026](https://make.fun/c/diff-speed-01-run-20261126) — $100, 10 places at $10 each. Referral: https://make.fun/r/6xedf17w
