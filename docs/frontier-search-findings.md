# Frontier Search — Findings

*Companion to `docs/reqs/frontier-search.md` (spec, method, Stage A and B tables). Data: `experiments/frontier/results/{A,B,C}.csv`.*

**Setup:** $15 table, 5x odds, $500 buy-in, no rebuy, right side only. A session ends at bust or roll 300 (three hours at 100 rolls an hour). Final pass: 200,000 sessions per configuration on dice no earlier pass saw. P95 is good to about ±$20, survival to ±0.2 points.

---

## 1. Answer

1. **Mid-ladder entry beats lean entry where it matters most.** At the same 93% survival as Accumulator-entry CATS, finalist A has more than twice the P95 (+$1,202 against +$536), nearly twice the chance of trebling the money (6.4% against 3.5%), and half the grind (43% of sessions stuck an hour in the Accumulator against 86%).
2. **The price is the typical night.** A's median result is −$212 against −$87. Average loss is about the same for every configuration tested: $37 to $50.
3. **From Tight entry upward, CATS was already close to the frontier.** The finalists there buy less grind, not more upside.
4. **The whole ladder is a set of bankroll bands.** Written in dollars of bankroll instead of profit-above-origin, each configuration is six numbers (§3).
5. **Most doubled sessions are given back.** About six in ten sessions that touch double the buy-in do not finish there. None of the four standard exit rules fixes that without cutting the session short (§5).

![Finalists against CATS](frontier-search-final.png)

## 2. Finalists against CATS

Rows are ordered from longest-lasting to most aggressive.

| | Survival | P95 | P99 | Median | Doubled | Trebled | Stuck an hour | Time in alpha |
|---|---|---|---|---|---|---|---|---|
| **A** | 93.0% | +$1,202 | +$2,209 | −$212 | 10.8% | 6.4% | 43% | 18% |
| CATS, Accumulator entry | 92.3% | +$536 | +$2,233 | −$87 | 5.2% | 3.5% | 86% | 4% |
| **B** | 90.4% | +$1,400 | +$2,535 | −$238 | 11.7% | 7.7% | 49% | 19% |
| CATS, Little Molly entry | 87.3% | +$1,208 | +$2,959 | −$158 | 8.0% | 5.8% | 75% | 9% |
| **C** | 84.8% | +$1,541 | +$2,530 | −$278 | 14.3% | 9.2% | 49% | 31% |
| CATS, Tight entry | 75.8% | +$1,831 | +$3,462 | −$260 | 11.4% | 8.7% | 60% | 17% |
| **D** | 74.9% | +$1,736 | +$2,831 | −$335 | 15.5% | 10.6% | 36% | 34% |
| **E** | 71.8% | +$1,899 | +$3,488 | −$288 | 12.1% | 9.4% | 48% | 19% |
| **F** | 61.2% | +$2,274 | +$3,856 | −$399 | 14.4% | 11.7% | 47% | 31% |
| CATS, Loose entry | 47.8% | +$2,302 | +$3,866 | −$483 | 15.2% | 12.1% | 21% | 35% |
| **G** | 38.4% | +$2,395 | +$3,914 | −$489 | 16.3% | 13.1% | 7% | 44% |

- *Doubled / Trebled:* finished at least $500 / $1,000 ahead.
- *Stuck an hour:* the session contained an unbroken run of 100 or more rolls in the Accumulator.
- *Time in alpha:* share of rolls played at 3-Point Molly Loose or above.

**Three comparisons worth reading closely**

| Comparison | What changed | Result |
|---|---|---|
| A vs CATS Accumulator entry | Start in Tight; fallback only below $335; light odds; one come | Same survival, 2.2x the P95, half the grind, 2.4x the median loss |
| E vs CATS Tight entry | Only the gates: 1.3x, so the fallback line drops from $380 to $335 | 4 points less survival, $68 more P95, 12 points less grind |
| F vs CATS Loose entry | Only the fallback: pass and come instead of placing 6 and 8 | 13 points more survival for $28 of P95, but 25 points more grind |

## 3. The ladders, in dollars of bankroll

Bankroll means chips in the rack plus bets on the felt. You are in the highest stage whose line you are at or above. Everyone starts at $500.

| | Fallback below | Little Molly from | Tight from | Loose from | Expanded from | Max from |
|---|---|---|---|---|---|---|
| **A, B, E** | $335 | $335 | $500 | $590 | $695 | $980 |
| **C** | $290 | $290 | $380 | $440 | $500 | $680 |
| **D, F** | $230 | $230 | $350 | $425 | $500 | $725 |
| **G** | $140 | $140 | $305 | $395 | $500 | $785 |
| CATS, Accumulator entry | $605 | $605 | $725 | $800 | $875 | $1,100 |
| CATS, Little Molly entry | $500 | $500 | $620 | $695 | $770 | $995 |
| CATS, Tight entry | $380 | $380 | $500 | $575 | $650 | $875 |
| CATS, Loose entry | $230 | $230 | $350 | $425 | $500 | $725 |

- **Moving up:** when the bankroll reaches the next line. Tight to Loose also needs a 6 or 8 covered.
- **Moving down:** when the bankroll falls below your stage's line, or on two seven-outs in a row with no win between. **B** is the exception: it steps down only when $45 below the line, and ignores seven-outs.
- **C, D, F, G start exactly on the Expanded line.** The first roll plays the Loose board; the buy bets go up after it if the bankroll is still at $500 or more.
- Lean CATS needs $605 before it leaves the Accumulator. That is the grind.

### Bets at each stage ($15 table)

| Stage | Board |
|---|---|
| Fallback, pass-and-come (A, B, C, D, F, G) | Pass $15 and one come $15. No odds |
| Fallback, place (E, CATS) | Place 6 and 8 at $24 each; after the first hit, $18 each |
| Little Molly | Pass and one come, each with odds |
| 3-Point Molly Tight | Pass and comes, odds tiered by what you cover |
| 3-Point Molly Loose | Pass and comes, full odds |
| Expanded Alpha | Loose board, plus buy 4 and 10 at $30 each where not already covered |
| Max Alpha | Expanded board, plus buy 5 and 9 at $30 each where not already covered |

| | Come bets | Little Molly odds | Tight odds (pass / come / come) | Loose and above |
|---|---|---|---|---|
| **A** | 1 | $15 | $30/$30 with a 6 or 8 and a 5 or 9; $30/$15 with a 6 or 8 only; $15/$15 otherwise | $45 |
| **B** | 1 in Little Molly, 2 above | $15 | $30/$30/$15; $30/$15/$15; $15/$15/$15 | $45 |
| **C** | 1 | $15 | as A | $45 |
| **D** | 1 in Little Molly, 2 above | $15 | as B | $45 |
| **E, F, G, CATS** | 1 in Little Molly, 2 above | $30 | $45/$30/$15; $30/$15/$15; $15/$15/$15 | $75 |

## 4. Longer and shorter sessions

Each configuration re-run at 210 rolls (a slow table, or two hours) and 390 rolls (a fast table, or four hours), 50,000 sessions each.

| | Survival 210 / 300 / 390 | P95 210 / 300 / 390 | Stuck an hour 210 / 300 / 390 |
|---|---|---|---|
| **A** | 98% / 93% / 87% | +$1,000 / +$1,202 / +$1,345 | 25% / 43% / 55% |
| **B** | 96% / 90% / 83% | +$1,198 / +$1,400 / +$1,540 | 30% / 49% / 61% |
| **C** | 93% / 85% / 76% | +$1,328 / +$1,541 / +$1,646 | 31% / 49% / 60% |
| **D** | 87% / 75% / 64% | +$1,487 / +$1,736 / +$1,888 | 22% / 36% / 46% |
| **E** | 85% / 72% / 61% | +$1,636 / +$1,899 / +$2,096 | 32% / 48% / 57% |
| **F** | 75% / 61% / 50% | +$1,987 / +$2,274 / +$2,469 | 33% / 47% / 53% |
| **G** | 52% / 38% / 31% | +$2,082 / +$2,395 / +$2,617 | 5% / 7% / 9% |
| CATS, Accumulator entry | 97% / 92% / 87% | +$374 / +$536 / +$625 | 76% / 86% / 91% |
| CATS, Tight entry | 87% / 76% / 66% | +$1,587 / +$1,831 / +$2,020 | 43% / 60% / 69% |

- **The order never changes.** The ranking by survival and by P95 is identical at all three lengths, so the choice of ladder does not depend on the pace assumption.
- **A fourth hour raises the ceiling and the casualty count together.** P95 goes up $100 to $250; survival falls 6 to 12 points; average loss grows from about $44 to about $59.
- **The 50% grind cap is a three-hour number.** At four hours, five of the seven finalists exceed it. A is at 55%.

## 5. Exit rules

Four fixed rules, scored after the fact on the same sessions. None was searched or tuned.

| Rule | What it does to A | Reading |
|---|---|---|
| None (play to roll 300) | P95 +$1,202, P99 +$2,209, median −$212 | The baseline |
| Leave at double | Fires in 28% of sessions; P95 capped near +$554 | Trades the whole tail for a shorter night |
| Leave at treble | Fires in 13%; P95 capped near +$1,036 | Same trade, higher up |
| Ratchet (once doubled, leave after giving back half the peak profit) | Fires in 24%; P95 +$664, P99 +$1,893 | Keeps some tail, costs most of the P95 |
| Trailing stop a third of the buy-in below the peak | Fires in essentially every session; median session 39 rolls | A stop-loss, not an exit rule for a three-hour session |

**Touching double against finishing doubled**

| | Touched double | Finished doubled | Given back |
|---|---|---|---|
| A | 28% | 10.8% | about 6 in 10 |
| CATS, Accumulator entry | 16% | 5.2% | about 2 in 3 |
| F | 42% | 14.4% | about 2 in 3 |
| G | 45% | 16.3% | about 2 in 3 |

Every exit rule "improves" the average only by playing fewer rolls. The table above is the real finding: the ladder gets a session to double far more often than it keeps it there. A better exit is an open design question, not something this experiment settled.

## 6. What each knob did

From the 1,728-variant screening pass, every other knob held equal.

| Knob | Effect |
|---|---|
| Entry stage | Dominant. Sets where on the survival/upside curve you sit |
| Gate scale | With a mid-ladder entry, bigger gates lower the fallback line: less grind, a little less survival |
| Odds | Light buys about 5 points of survival for about $340 of P95, and caps P99 near +$2,500 |
| Come bets | One come instead of two: 2 points more survival, about $120 less P95 |
| Sticky floor | A quarter fewer stage changes, 2 points more time in alpha, 2 points less survival |
| Fallback: pass and come | 10 points more survival, $180 less P95, 11 points more grind |
| Fallback: pass with single odds | Indistinguishable from placing 6 and 8 |
| Two-seven-outs rule | Almost inert. Removing it changed nothing in 495 of 576 matched pairs |
| Gate shape (lower early gates) | No measurable effect |

## 7. Limits

- **One table, one buy-in.** Nothing here has been tested at $10 or $25, or at $300 or $1,000.
- **A sits at the edge of the grid.** Its 1.3x gate scale was the largest tested. Deeper cushions may be better still, or may not; the experiment cannot say.
- **The fallback line and the gates moved together.** Gate scale changed both at once. They should be separate knobs.
- **Three fallback styles, three odds profiles.** The best fallback may be none of the three.
- **Come odds are a fixed amount per bet**, set before the come bet travels. Odds that vary by number were out of scope.
- **Bankroll counts bets on the felt at face value**, so a session ending at roll 300 mid-hand is slightly flattered.
- **The grind cap was a choice.** Without it, the pass-and-come fallback dominates survival-versus-upside and produces the grindiest sessions.

## 8. Suggested next steps

1. **Refine around A and E.** Separate the fallback line from the gates, and sweep gate scale from 1.3x to 2x.
2. **Design an exit.** Target the gap in §5: sessions that reach double and give it back.
3. **Portability check.** Re-run the finalists at a $10 table with $300, and a $25 table with $800.
4. **Promote a finalist.** Register the chosen ladder as a named strategy so it appears in the analytics site and on the at-table reference card.
