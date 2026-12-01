# Frontier Search

An experiment harness, separate from the engine. It imports `src/` and changes nothing in it.

**Question:** among CATS-shaped right-side ladders, which configurations best trade lasting a three-hour session against being positioned for a top-5% result, without spending the night stuck in the Accumulator? Spec and method: `docs/reqs/frontier-search.md`. Findings: `docs/frontier-search-findings.md`. Summary of what changed in CATS: `docs/cats-before-after.md`.

## Files

| File | Purpose |
|---|---|
| `ladder.ts` | `Ladder(params)` — parametric ladder. At defaults it is CATS, roll for roll |
| `grid.ts` | The 1,728-variant grid and the four CATS baselines |
| `score.ts` | Plays N seeded sessions for one variant and reduces them to the scorecard |
| `run.ts` | Resumable runner: one JSON per variant, skips finished ones |
| `results/` | Output (git-ignored except the combined CSV) |

Parity test: `spec/experiments/ladder-parity-spec.ts` (runs with `npm test`).

## Run

```bash
# Stage A, two workers
npx ts-node --transpile-only experiments/frontier/run.ts --stage A --sessions 2500 --seed-base 1000000 --worker 0/2 &
npx ts-node --transpile-only experiments/frontier/run.ts --stage A --sessions 2500 --seed-base 1000000 --worker 1/2 &
wait
```

Flags: `--rolls 300`, `--bankroll 500`, `--table-min 15`, `--budget-sec N` (stop cleanly after N seconds), `--only <file>` (variant indexes to run), `--keep-finals` (store per-session results for bootstrap intervals), `--exits` (score the fixed exit-rule menu), `--bank` (score bank-and-reset at double), `--grid refine` (the 384-variant refinement grid), `--out <dir>`.

## Seed blocks

Each stage gets its own dice so a variant that got lucky once has to earn its place again. Never reuse a block across stages.

| Stage | Seed base |
|---|---|
| A. Screen | 1,000,000 |
| B. Confirm | 2,000,000 |
| C. Final | 3,000,000 |
| Refine: screen / confirm | 4,000,000 / 5,000,000 |
| Portability: $10 / $25 | 6,000,000 / 7,000,000 |

Within a stage every variant plays the same dice: seed N gives the same rolls regardless of strategy.

## Variant ids

`entry | gate scale | gate shape | odds | comes | step-down | accumulator`, e.g. `tight|1.3|std|light|1come|cur|passCome`.
