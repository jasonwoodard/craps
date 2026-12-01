# CATS, Before and After

*What the Frontier Search experiment changed about CATS, what it left alone, and how it got there. Method and full tables: `docs/reqs/frontier-search.md` and `docs/frontier-search-findings.md`. Data: `experiments/frontier/results/`.*

**Conditions throughout:** $15 table, 5x odds, $500 buy-in, no rebuy, right side only, a three-hour session (300 rolls). Numbers in this document come from 50,000 sessions per configuration, all on the same dice, which no earlier pass had seen. P95 is good to about ±$35 and survival to ±0.3 points.

---

## 1. The short version

**Before.** CATS started in the Accumulator and climbed. At this table and buy-in that meant needing $605 before leaving the Accumulator, and 86% of sessions spent an unbroken hour there.

**After.** Start in 3-Point Molly Tight. Keep the Accumulator as a fallback you drop into, not a place you start. Three changes do it:

| # | Change | Before | After |
|---|---|---|---|
| 1 | Where you start | Accumulator | 3-Point Molly Tight |
| 2 | Fallback line (drop to the lightest stage below this bankroll) | $605 | $335 or $245, your choice |
| 3 | Fallback bets | Place 6 and 8 | Pass line and one come, no odds |

Everything else is CATS as written: the stage boards, the spacing of the upper lines, the step-down rule, and 5x odds.

**Result at the same survival.** The "Long" preset survives three hours as often as lean CATS (93% against 92%), with 2.3x the P95 (+$1,234 against +$530), about twice the chance of trebling (6.7% against 3.5%), and half the grind (44% against 86%).

**What it costs.** The typical night is worse: a median of −$216 against −$86, and 78% losing nights against 67%. You carry more on the table from the first roll. Average loss moves from $37 to $44.

## 2. The card, before and after

Bankroll means chips in the rack plus bets on the felt. You play the highest stage whose line you are at or above.

| | Before: lean CATS | After: Long | After: Tail |
|---|---|---|---|
| Start in | Accumulator | 3-Point Molly Tight | 3-Point Molly Tight |
| Fallback below | $605 | $335 | $245 |
| Little Molly from | $605 | $335 | $245 |
| Tight from | $725 | $500 | $500 |
| Loose from | $800 | $575 | $575 |
| Expanded Alpha from | $875 | $650 | $650 |
| Max Alpha from | $1,100 | $875 | $875 |
| Fallback bets | Place 6 and 8 at $24, then $18 after a hit | Pass $15, one come $15, no odds | Pass $15, one come $15, no odds |
| Come bets | 1 in Little Molly, 2 above | 1 throughout | 1 in Little Molly, 2 above |
| Little Molly odds | $30 | $15 | $30 |
| Tight odds | $45 / $30 / $15 tiered | $30 / $30 tiered | $45 / $30 / $15 tiered |
| Loose and above | $75 | $45 | $75 |
| Step down when | Below your stage's line, or two seven-outs in a row | Same | Same |

- **Long** is for lasting the night: light odds, one come.
- **Tail** is for the big night: standard CATS odds and two comes, with a deeper cushion.
- Tight odds are tiered by what you cover: full tier with a 6 or 8 and a 5 or 9; one step lighter with a 6 or 8 only; single odds otherwise.
- "Long" and "Tail" are working names. Long is finalist A from the findings with CATS's own upper lines; Tail is new from the refinement pass.

**Other tables.** The lines are in units of the table minimum, measured from the buy-in: Long falls back 11 units down, Tail 17 units down; Loose, Expanded, and Max are 5, 10, and 25 units up.

| Table / buy-in | Long fallback | Tail fallback | Loose / Expanded / Max |
|---|---|---|---|
| $10 / $330 | $220 | $160 | $380 / $430 / $580 |
| $15 / $500 | $335 | $245 | $575 / $650 / $875 |
| $25 / $830 | $555 | $405 | $955 / $1,080 / $1,455 |

## 3. Results

| | Survival | P95 | P99 | Median | Average | Trebled | Stuck an hour | Time in alpha |
|---|---|---|---|---|---|---|---|---|
| **Before:** lean CATS (Accumulator entry) | 92% | +$530 | +$2,236 | −$86 | −$37 | 3.5% | 86% | 4% |
| **After: Long** | 93% | +$1,234 | +$2,222 | −$216 | −$44 | 6.7% | 44% | 18% |
| CATS, Tight entry (for reference) | 76% | +$1,807 | +$3,435 | −$258 | −$47 | 8.6% | 60% | 17% |
| **After: Tail** | 73% | +$2,026 | +$3,549 | −$345 | −$48 | 10.2% | 43% | 20% |

- **Long against lean CATS:** same survival, the differences are in §1.
- **Tail against Tight-entry CATS:** 3 points less survival, $219 more P95, $114 more P99, and 17 points less grind. Tight-entry CATS was already a strong strategy; Tail is the same ladder with a lower fallback line and a different fallback.
- **If you want Tight-entry CATS improved on every measure,** set the fallback line at $290 instead: 80% survival, +$1,967 P95, 56% stuck an hour. It misses the 50% grind cap.

## 4. The fallback line is a dial

The refinement pass separated the fallback line from the rest of the ladder and moved it alone. It does one thing: trades survival for grind. It barely moves the upside.

**Long settings (light odds, one come)**

| Fallback line | Survival | P95 | Stuck an hour | Median |
|---|---|---|---|---|
| $380 (8 units down) | 95% | +$1,197 | 54% | −$192 |
| $335 (11 units down) | 93% | +$1,234 | 44% | −$216 |
| $290 (14 units down) | 91% | +$1,255 | 33% | −$235 |
| $245 (17 units down) | 88% | +$1,266 | 23% | −$242 |
| $200 (20 units down) | 85% | +$1,271 | 13% | −$210 |

**Tail settings (standard odds, two comes)**

| Fallback line | Survival | P95 | Stuck an hour | Median |
|---|---|---|---|---|
| $380 (8 units down) | 90% | +$1,731 | 74% | −$243 |
| $335 (11 units down) | 86% | +$1,884 | 66% | −$276 |
| $290 (14 units down) | 80% | +$1,967 | 56% | −$312 |
| $245 (17 units down) | 73% | +$2,026 | 43% | −$345 |
| $200 (20 units down) | 65% | +$2,070 | 26% | −$386 |

- Each step down costs 2 to 8 points of survival and removes about 10 points of grind.
- Long is set at $335 because that matches lean CATS on survival. If grind bothers you more than busting, $245 keeps 88% survival with 23% stuck an hour.
- This answers the open question from the first round. Finalist A sat at the edge of the grid, and a deeper cushion does not find more upside. It finds less grind.

## 5. What to do at double

Three ways to handle the first time the bankroll reaches $1,000.

**Long**

| At double, you... | Losing nights | Finish +$500 or better | Finish +$1,000 or better | P95 | P99 | Average |
|---|---|---|---|---|---|---|
| Play on with everything | 78% | 11.1% | 6.7% | +$1,234 | +$2,222 | −$44 |
| Pocket the profit, play on with the buy-in | 67% | 10.5% | 2.9% | +$841 | +$1,340 | −$34 |
| Leave | 67% | 28.3% | 0% | +$554 | +$580 | −$27 |

**Tail**

| At double, you... | Losing nights | Finish +$500 or better | Finish +$1,000 or better | P95 | P99 | Average |
|---|---|---|---|---|---|---|
| Play on with everything | 82% | 13.1% | 10.2% | +$2,026 | +$3,549 | −$48 |
| Pocket the profit, play on with the buy-in | 60% | 15.9% | 6.3% | +$1,141 | +$1,915 | −$28 |
| Leave | 60% | 38.7% | 0% | +$600 | +$642 | −$21 |

- **Pocketing and playing on does not make you more likely to finish doubled.** It turns about 11 to 22 points of losing nights into small winning ones, because a night that has banked once cannot finish behind. It pays for that with the top of the range.
- **Leaving keeps the double every time it happens** and gives up everything above it.
- **Doubling twice with profit taken along the way,** the profit-taking route to a trebled night, happens on 6.2% of Long nights and 13.8% of Tail nights, against 1.4% for lean CATS.

| | Banks at least once | Banks twice | Losing nights, playing on | Losing nights, banking |
|---|---|---|---|---|
| Lean CATS | 16% | 1.4% | 67% | 63% |
| Long | 28% | 6.2% | 78% | 67% |
| CATS, Tight entry | 34% | 10.6% | 84% | 64% |
| Tail | 39% | 13.8% | 82% | 60% |

Banking is modeled as: pocket everything above the buy-in, restart the ladder in Tight with the original $500, and keep playing whatever is left of the 300 rolls. Pocketed money never returns to the table.

## 6. Other tables

The same configurations at a $10 table with $330 and a $25 table with $830, which holds the buy-in at 33 units. Each cell is survival / P95 in units / stuck an hour.

| | $10 / $330 | $15 / $500 | $25 / $830 |
|---|---|---|---|
| Lean CATS | 90% / 38u / 86% | 92% / 35u / 86% | 92% / 38u / 86% |
| Long | 93% / 83u / 43% | 93% / 82u / 44% | 92% / 82u / 43% |
| CATS, Tight entry | 77% / 121u / 59% | 76% / 120u / 60% | 77% / 122u / 60% |
| Tail | 76% / 135u / 41% | 73% / 135u / 43% | 74% / 134u / 42% |

**The pattern is the same at all three tables.** In units, nothing moves by more than a few points. There was no branch to peel back to: the ladder scales with the table minimum as long as the buy-in scales with it. What this does not test is a different buy-in depth, such as $300 at a $15 table.

## 7. How we got here

| Step | What happened | What it taught |
|---|---|---|
| 1. Payout fix | Odd-dollar odds on 5 and 9 were paying short ($15 paid $21, not $22) | Small effect, but it biased against odds at exactly the table under test |
| 2. Parametric ladder | One ladder with seven knobs that plays identically to CATS at its defaults | Every later comparison is against real CATS, roll for roll |
| 3. Screen | 1,728 variants, 2,500 sessions each | Entry stage dominates. Three knobs do nothing: gate shape, the two-seven-outs rule, pass-with-odds fallback |
| 4. The grind problem | On survival and upside alone, the grindiest fallback won 69 of 73 frontier spots | Two axes rewarded what the experiment was meant to avoid. Added a 50% cap on sessions stuck an hour |
| 5. Confirm | 52 candidates, 50,000 sessions, new dice | The screening result held; selection luck was $66 of P95 |
| 6. Final | Seven finalists, 200,000 sessions, new dice, plus two- and four-hour sessions | The ranking is the same at every session length. Most doubled sessions are given back |
| 7. Refine | 384 variants with the fallback line separated from the upper lines, then 28 confirmed on new dice | The fallback line is a grind dial. The upper lines barely matter, so CATS's own spacing stays |
| 8. Banking | Pocket-and-continue scored alongside play-on and leave | Banking protects the night; it does not protect the double |
| 9. Other tables | $10 and $25 at the same buy-in in units | Same pattern |

## 8. What did not change, and what is still open

**Left alone because the data said to**
- Stage boards from Little Molly through Max Alpha.
- Upper line spacing. Moving the Loose, Expanded, and Max lines closer or farther changed P95 by $25 to $80 and survival by one or two points.
- The step-down rule. The two-seven-outs clause almost never decides anything, but it costs nothing to keep.

**Open**
1. **An exit worth using.** Play-on, pocket-and-continue, and leave are three points on one trade. Nothing tested so far keeps the double without giving up the tail.
2. **The Loose-start family.** Starting on the Expanded line (finalists C, D, F, G in the findings) was not refined. D had the least grind of any 75%-survival option.
3. **Buy-in depth.** Everything here is 33 units. A shallower or deeper buy-in at the same table is untested.
4. **Making it official.** Long and Tail are not yet registered strategies, so they do not appear on the analytics site or the reference card.
5. **Don't side.** Out of scope by choice.
