# Experiment Spec — Frontier Search (v1.1)

*Status: **Stage A (screening) complete; awaiting review before Stage B.** Proposed home: `docs/reqs/frontier-search.md`; code in `experiments/frontier/`.*

*v1.1 changes: Upside axis confirmed as P95; Accumulator style added as a knob; "shift budget" replaced by grind measures (§3.3), because the thing that makes a session not fun is being stuck in the Accumulator, not changing stages.*

**Depends on:** PR #106 (odds payout rounding). All results assume it is merged.

---

## 1. Question

Within the family of CATS-shaped right-side ladders, which configurations give the best trade between **lasting a three-hour session** and **being positioned for a top-5% outcome**, at a $15 table on a $500 buy-in?

The output is a frontier, not a winner: the handful of configurations that no other configuration beats on both axes. Choosing among them is a preference, not a calculation.

This replaces deriving the answer from statistics with measuring it. Statistics stays in the loop as a check (§7) and as the explanation of why the winners win.

## 2. Fixed session

| Parameter | Value | Note |
|---|---|---|
| Table minimum (1u) | $15 | |
| Odds cap | 5x | No variant exceeds it |
| Buy-in | $500 (33.3u) | No rebuy |
| Session end | Bust, or roll 300 | 300 rolls = 3 hours at 100 rolls/hour |
| Bust | Engine `stopAtRuin`: a roll begins with nothing on the felt | Can leave a few dollars unbettable |
| Bets | Pass, come, odds, place, buy | Right side only |
| Exit rules | None during play | Scored after the fact (§3.3) |

## 3. Score

Every variant gets the same scorecard. Dollar figures are P&L against the $500 buy-in.

### 3.1 Frontier axes

| Axis | Definition |
|---|---|
| **Survival** | Share of sessions still playing at roll 300 |
| **Upside** | 95th percentile of P&L at session end |

### 3.2 Reported alongside

| Metric | Why |
|---|---|
| Mean P&L | The price tag. Must be negative (§7) |
| Median P&L | The typical night |
| P99 P&L | The monster roll |
| P(final ≥ +$500) | Chance of doubling the buy-in; a plainer reading of "high alpha event" |
| Median rolls played, and at bust | Expected playtime |
| P(final ≥ +$1,000) | Chance of trebling the money |
| Time in alpha | Share of rolls spent at 3-Point Molly Loose or above |
| P(reach alpha) | Share of sessions that ever get there |
| Shifts per hour | Stage changes per 100 rolls |
| Peak P&L P95 | How much upside was touched, whether or not it was kept |

### 3.3 Grind

The Accumulator is a fallback position, not a place to spend the night. These measure how much of the session it takes and how quickly you get out.

| Metric | Definition |
|---|---|
| **Stuck an hour** | Share of sessions with an unbroken run of 100+ rolls in the Accumulator. The headline grind number, and the color axis on the frontier chart |
| Grind share | Share of all rolls played in the Accumulator |
| Escape rate | Of Accumulator spells, the share that end by climbing out rather than by bust or the roll cap |
| Escape time | Median length, in rolls, of spells that do climb out |

### 3.4 Exit rules

Finalists only (§5, Stage C) are re-scored under the existing stopping-rule menu: target 2x and 3x buy-in, trailing floor, fall-below-stage. Exit rules are deliberately **not** part of the search. Picking the best exit rule per variant multiplies the ways to get lucky.

## 4. Search space — the parametric ladder

One new strategy factory, `Ladder(params)`, built on the existing Stage Machine API. With default parameters it must reproduce `CATS({ tableMin: 15 })` exactly (§7). No change to `src/`.

| Knob | Values | Count |
|---|---|---|
| **Entry stage** | Accumulator, Little Molly, 3-Pt Molly Tight, 3-Pt Molly Loose | 4 |
| **Gate scale** | 0.6x, 0.8x, 1.0x, 1.3x of the 7u / 15u / 25u / 40u ladder | 4 |
| **Gate shape** | Standard; Early (first two gates 25% lower, top two unchanged) | 2 |
| **Odds profile** (Little Molly / Tight / Loose and above) | Light (1x / 2-2-1 tier / 3x), Standard (2x / 3-2-1 tier / 5x), Heavy (3x / 4x flat / 5x) | 3 |
| **Come bets** | Standard (1 in Little Molly, 2 above); Two-point (1 come throughout) | 2 |
| **Step-down rule** | Floor + two seven-outs (current); Floor only; Sticky floor (retreat only after falling 3u below the gate, no seven-out rule) | 3 |
| **Accumulator** | Place 6/8 with one regression (current); Pass line + single odds; Pass + one come, no odds | 3 |

**Grid: 4 × 4 × 2 × 3 × 2 × 3 × 3 = 1,728 variants.** Current CATS at each of the four entry stages is in the grid as the baseline.

Fixed across all variants: the buy bets and Swap Rule in the two top stages, flat bets of 1u.

### 4.1 Human-shaped rules

Enforced by construction, so every variant can be played from a card:

- All gates round to whole units ($15 steps).
- Odds are whole multiples of the flat bet.
- At most one move-up rule and one move-down rule per stage.
- No more than three line/come bets working, plus buys in the top two stages.

Gates are profit above the session's origin. With a funded entry the origin is buy-in minus the entry gate, so **gate scale also sets how far the bankroll can fall before you drop to the Accumulator**: bigger gates with a mid-ladder entry mean a deeper cushion in the Molly stages.

## 5. Sample sizes and seeds

Every variant plays the **same dice** within a stage (seed N gives the same rolls regardless of strategy). Each stage uses a fresh seed block, so a variant that got lucky in screening has to earn its place again.

| Stage | Variants | Sessions each | Seed block | Purpose |
|---|---|---|---|---|
| **A. Screen** | 1,728 | 2,500 | 1,000,000+ | Find the frontier and everything near it |
| **B. Confirm** | ~60 (chosen at the Stage A review) | 50,000 | 2,000,000+ | Re-score on new dice |
| **C. Final** | ≤ 8 | 200,000 | 3,000,000+ | Tight numbers, exit rules, pace sensitivity |

Reported uncertainty: bootstrap 90% interval on Upside and on Survival, for Stages B and C.

**Runtime:** about 1 ms per session per core. Stage A ≈ 4.3M sessions, B ≈ 3M, C ≈ 1.6M: roughly 2.5 core-hours in total. The runner writes one result file per variant and skips completed ones, so it can be stopped and resumed.

## 6. Pace sensitivity

Stage C finalists are re-run at 210 and 390 rolls (70 and 130 rolls/hour). A finalist whose frontier position depends on the pace assumption is reported as such.

## 7. Checks that must pass

| Check | Fails if |
|---|---|
| **Parity** | `Ladder()` with defaults differs from `CATS({tableMin: 15})` on any roll, seeds 0–99, all four entries |
| **Negative mean** | Any variant's mean P&L is above zero by more than 3 standard errors. That is a bug, not a discovery |
| **Edge reconciliation** | For the baseline, mean loss ÷ total flat-and-place action is outside the plausible house-edge range for its bet mix |
| **Seed isolation** | Any seed appears in two stages |
| **Reproducibility** | Re-running a variant with the same seeds gives a different result |

## 8. Deliverables

1. `experiments/frontier/` — `ladder.ts`, `grid.ts`, `run.ts`, `score.ts`, `report.ts`, `README.md`, and a parity spec under `spec/experiments/`.
2. `results/` — one JSON per variant per stage, plus a combined CSV.
3. Frontier chart — Survival vs Upside, every variant a dot, frontier and CATS baselines marked.
4. Findings write-up — the frontier variants as stage tables in dollars at $15, what each knob did, and where CATS sits.

## 9. Work items

| Item | Scope | Review checkpoint |
|---|---|---|
| X1.1 | `Ladder` factory + parity spec | Parity passes |
| X1.2 | Grid, runner (resumable, 2 workers), scorer | Baseline row matches the earlier probe |
| X1.3 | Stage A run + first frontier chart | **Jason reviews before B** |
| X1.4 | Stages B and C, pace sensitivity, exit rules | |
| X1.5 | Findings write-up | **Jason reviews** |

## 10. Out of scope for v1

- Don't-side play and BATS.
- Come odds that differ by number (needs an engine change).
- Other bet structures: field, hardways, Iron Cross, press-and-pull.
- Buy-ins other than $500; tables other than $15.
- Searching over exit rules.

## 11. Decisions

| Question | Decision |
|---|---|
| Upside axis | P95 of final P&L. A doubling threshold would hide the size of the big nights |
| Accumulator | A knob (three styles) |
| Shift budget | Dropped. Grind (§3.3) is the fun measure |

## 12. Stage A results (screening, 2,500 sessions per variant)

Screening precision: the same CATS baseline scored about $150 apart in P95 on two different sets of dice, so P95 differences under roughly $150 and survival differences under 2 points are not yet meaningful.

**Checks:** parity passes (800 sessions, two table minimums, four entries). No variant has a positive mean; means range from −$62 to −$10, average −$44.

**Current CATS at $15 / $500 / 300 rolls**

| Entry | Survival | P95 | P99 | Median | Stuck an hour | Grind share | Time in alpha |
|---|---|---|---|---|---|---|---|
| Accumulator | 93% | +$681 | +$2,302 | −$98 | 87% | 87% | 4% |
| Little Molly | 87% | +$1,326 | +$2,867 | −$162 | 75% | 75% | 9% |
| 3-Pt Molly Tight | 76% | +$1,915 | +$3,414 | −$267 | 60% | 62% | 17% |
| 3-Pt Molly Loose | 47% | +$2,354 | +$3,633 | −$483 | 21% | 43% | 36% |

**What each knob did** (average change with every other knob held equal)

| Knob | Effect |
|---|---|
| Entry stage | Dominant. Sets where on the survival/upside curve you sit |
| Gate scale | With a mid-ladder entry, larger gates mean less grind (deeper cushion) at some cost in survival |
| Gate shape | No measurable effect |
| Odds profile | Light: +5 points survival, about −$340 P95 vs Standard. Heavy: −3 points, about +$160 |
| Come bets | One come: +2 points survival, about −$120 P95 |
| Two-seven-outs rule | Almost inert: removing it left survival and P95 unchanged in 495 of 576 matched pairs. The profit floor does the work |
| Sticky floor | About a quarter fewer stage changes, +2 points time in alpha, −2 points survival |
| Accumulator: pass + single odds | Indistinguishable from place 6/8 |
| Accumulator: pass + come, no odds | +10 points survival, −$180 P95, but **+11 points stuck-an-hour** and slower escapes |

**Reading.** On the two chart axes alone, the pass-and-come Accumulator wins nearly everywhere (69 of 73 frontier points), because it bleeds slowly. It is also the grindiest fallback. Survival-versus-upside by itself rewards exactly the thing the experiment is trying to avoid, so Stage B candidates should be chosen on three measures: survival, P95, and stuck-an-hour.
