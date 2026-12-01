/**
 * Scorecard for one variant: plays N seeded sessions and reduces them to
 * the Frontier Search metrics (docs/reqs/frontier-search.md §3).
 *
 * All dollar figures are P&L against the buy-in. Equity = rack + felt.
 */
import { CrapsEngine } from '../../src/engine/craps-engine';
import { Ladder, LadderParams, variantId } from './ladder';

export interface SessionConfig {
  bankroll: number;
  rolls: number;
  seedBase: number;
  sessions: number;
}

export interface Scorecard {
  id: string;
  params: LadderParams;
  sessions: number;
  /** Share of sessions still playing at the roll cap. */
  survival: number;
  meanPnl: number;
  /** Standard error of meanPnl. */
  sePnl: number;
  p50: number;
  p90: number;
  p95: number;
  p99: number;
  /** P(final P&L >= +1x buy-in) and >= +2x buy-in (doubled / trebled the money). */
  pDouble: number;
  pTreble: number;
  /** Share of sessions finishing behind. */
  pLoss: number;
  /** 95th percentile of the session's peak P&L. */
  peakP95: number;
  medianRolls: number;
  /** Median rolls played among sessions that bust (null if none). */
  medianRollsAtBust: number | null;
  /** Share of all rolls played in an Accumulator state — the grind. */
  grindShare: number;
  /** Share of sessions containing an unbroken Accumulator run of >= 100 rolls. */
  pStuckHour: number;
  /** Of Accumulator spells, the share that end by climbing out (vs bust / roll cap). */
  accEscapeRate: number | null;
  /** Median length, in rolls, of Accumulator spells that climb out. */
  accMedianEscapeRolls: number | null;
  /** Share of sessions that ever play a Molly stage or higher. */
  pReachMolly: number;
  /** Share of sessions that ever play 3-Point Molly Loose or higher. */
  pReachAlpha: number;
  /** Share of all rolls played at 3-Point Molly Loose or higher. */
  alphaShare: number;
  /** Stage changes per 100 rolls (Accumulator full→regressed not counted). */
  shiftsPer100: number;
  /** Sorted final P&L per session — kept only when requested (bootstrap). */
  finals?: number[];
  /** Exit-rule scores — present only when requested (Stage C). */
  exits?: Record<string, ExitScore>;
  /** Bank-and-reset scores — present only when requested. */
  bank?: BankScore;
  /** Sorted bank-and-reset night results — kept only with finals. */
  bankFinals?: number[];
}

/**
 * Bank-and-reset: the first time the bankroll reaches double the buy-in,
 * pocket the profit and start the ladder again from the original buy-in,
 * for whatever rolls remain. Pocketed money never returns to the table, so
 * a night that has banked once cannot end below break-even. Repeats.
 *
 * Each restart plays fresh dice (seed + cycle * BANK_SEED_STRIDE). Banking
 * mid-hand counts working bets at face value.
 */
export interface BankScore {
  meanPnl: number;
  p50: number;
  p95: number;
  p99: number;
  /** Share of nights that banked at least once. */
  pBanked: number;
  /** Share of nights that banked twice or more (at least trebled, in the pocket). */
  pBankedTwice: number;
  /** Share of nights finishing at least +1x / +2x buy-in. */
  pDouble: number;
  pTreble: number;
  /** Share of nights finishing behind. */
  pLoss: number;
  /** Share of nights where the buy-in on the table was lost (pocket aside). */
  pBust: number;
}

export const BANK_SEED_STRIDE = 50_000_000;

/** How one exit rule would have banked each session, scored after the fact. */
export interface ExitScore {
  /** Share of sessions in which the rule fired. */
  fired: number;
  meanPnl: number;
  p50: number;
  p95: number;
  p99: number;
  /** Median rolls played (to the exit, or to session end if it never fired). */
  medianRolls: number;
  /** Share of sessions finishing behind / at least +1x buy-in under this rule. */
  pLoss: number;
  pDouble: number;
}

/**
 * The fixed exit-rule menu. Rules are scored, never searched: each is a
 * stopping time evaluated on the fully-played-out trajectory. Equity is
 * rack + felt, so an exit mid-hand banks working bets at face value.
 *
 *   double / treble  leave the first time equity reaches 2x / 3x buy-in
 *   trail            leave when equity falls a third of the buy-in below its peak
 *   ratchet          once up a full buy-in, leave on giving back half of peak profit
 */
export const EXIT_RULES = ['double', 'treble', 'trail', 'ratchet'] as const;
type ExitRule = typeof EXIT_RULES[number];

function exitFires(rule: ExitRule, equity: number, peak: number, B: number): boolean {
  switch (rule) {
    case 'double': return equity >= 2 * B;
    case 'treble': return equity >= 3 * B;
    case 'trail': return equity <= peak - Math.round(B / 3);
    case 'ratchet': return peak >= 2 * B && equity - B <= (peak - B) / 2;
  }
}

const ACC = new Set(['accumulatorFull', 'accumulatorRegressed']);
const ALPHA = new Set(['threePtMollyLoose', 'expandedAlpha', 'maxAlpha']);

function q(sorted: number[], p: number): number {
  if (sorted.length === 0) return NaN;
  const idx = p * (sorted.length - 1);
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function scoreVariant(params: LadderParams, cfg: SessionConfig, keepFinals = false, scoreExits = false, scoreBank = false): Scorecard {
  const n = cfg.sessions;
  const finals: number[] = [];
  const peaks: number[] = [];
  const rollsPlayed: number[] = [];
  const bustRolls: number[] = [];
  const escapeLens: number[] = [];
  let survived = 0, totalRolls = 0, accRolls = 0, alphaRolls = 0, shifts = 0;
  let stuck = 0, reachMolly = 0, reachAlpha = 0, accSpells = 0, accEscapes = 0;
  let sum = 0, sumSq = 0;
  const bankNights: number[] = [];
  let banked1 = 0, banked2 = 0, bankBust = 0;
  const exitPnl: Record<string, number[]> = {}, exitRolls: Record<string, number[]> = {}, exitFired: Record<string, number> = {};
  if (scoreExits) for (const rule of EXIT_RULES) { exitPnl[rule] = []; exitRolls[rule] = []; exitFired[rule] = 0; }

  for (let i = 0; i < n; i++) {
    const r = new CrapsEngine({
      strategy: Ladder(params), bankroll: cfg.bankroll, rolls: cfg.rolls,
      seed: cfg.seedBase + i, stopAtRuin: true,
    }).run();

    let peak = 0, prev = '', run = 0, longestAcc = 0, sawMolly = false, sawAlpha = false, equity = cfg.bankroll;
    const exitAt: Record<string, { pnl: number; roll: number } | undefined> = {};
    for (const roll of r.rolls) {
      equity = roll.bankrollAfter + roll.tableLoadAfter;
      const pnl = equity - cfg.bankroll;
      if (pnl > peak) peak = pnl;
      if (scoreExits) {
        for (const rule of EXIT_RULES) {
          if (!exitAt[rule] && exitFires(rule, equity, peak + cfg.bankroll, cfg.bankroll)) exitAt[rule] = { pnl, roll: roll.rollNumber };
        }
      }
      const stage = roll.stagePlayed ?? roll.stageName ?? '';
      const inAcc = ACC.has(stage);
      if (inAcc) {
        accRolls++;
        run++;
        if (run > longestAcc) longestAcc = run;
      } else {
        sawMolly = true;
        if (run > 0) { accSpells++; accEscapes++; escapeLens.push(run); run = 0; }
        if (ALPHA.has(stage)) { alphaRolls++; sawAlpha = true; }
      }
      if (prev && stage !== prev && !(ACC.has(prev) && inAcc)) shifts++;
      prev = stage;
    }
    if (run > 0) accSpells++; // spell ended by bust or the roll cap, not by climbing out

    const ruined = r.endedAtRuin === true;
    const pnl = equity - cfg.bankroll;
    if (scoreBank) {
      // Cycle 0 is the session just played; later cycles need fresh engines.
      let pocket = 0, cycles = 0, rollsLeft = cfg.rolls, cur = r, night = 0, bust = false;
      for (;;) {
        let hit = -1, eqAtHit = 0, last = cfg.bankroll;
        for (const roll of cur.rolls) {
          last = roll.bankrollAfter + roll.tableLoadAfter;
          if (last >= 2 * cfg.bankroll) { hit = roll.rollNumber; eqAtHit = last; break; }
        }
        if (hit === -1) { night = pocket + (last - cfg.bankroll); bust = cur.endedAtRuin === true; break; }
        pocket += eqAtHit - cfg.bankroll;
        cycles++;
        rollsLeft -= hit;
        if (rollsLeft <= 0) { night = pocket; break; }
        cur = new CrapsEngine({
          strategy: Ladder(params), bankroll: cfg.bankroll, rolls: rollsLeft,
          seed: cfg.seedBase + i + cycles * BANK_SEED_STRIDE, stopAtRuin: true,
        }).run();
      }
      bankNights.push(night);
      if (cycles >= 1) banked1++;
      if (cycles >= 2) banked2++;
      if (bust) bankBust++;
    }
    if (scoreExits) {
      for (const rule of EXIT_RULES) {
        const hit = exitAt[rule];
        if (hit) exitFired[rule]++;
        exitPnl[rule].push(hit ? hit.pnl : pnl);
        exitRolls[rule].push(hit ? hit.roll : r.rollsPlayed);
      }
    }
    finals.push(pnl);
    peaks.push(peak);
    rollsPlayed.push(r.rollsPlayed);
    if (ruined) bustRolls.push(r.rollsPlayed); else survived++;
    totalRolls += r.rollsPlayed;
    if (longestAcc >= 100) stuck++;
    if (sawMolly) reachMolly++;
    if (sawAlpha) reachAlpha++;
    sum += pnl; sumSq += pnl * pnl;
  }

  const num = (a: number, b: number) => a - b;
  finals.sort(num); peaks.sort(num); rollsPlayed.sort(num); bustRolls.sort(num); escapeLens.sort(num);
  const mean = sum / n;
  const variance = Math.max(0, sumSq / n - mean * mean);
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const r4 = (x: number) => Math.round(x * 10000) / 10000;

  let exits: Record<string, ExitScore> | undefined;
  if (scoreExits) {
    exits = {};
    for (const rule of EXIT_RULES) {
      const v = exitPnl[rule].sort(num), rl = exitRolls[rule].sort(num);
      exits[rule] = {
        fired: r4(exitFired[rule] / n),
        meanPnl: r1(v.reduce((a, b) => a + b, 0) / n),
        p50: Math.round(q(v, 0.5)), p95: Math.round(q(v, 0.95)), p99: Math.round(q(v, 0.99)),
        medianRolls: Math.round(q(rl, 0.5)),
        pLoss: r4(v.filter(x => x < 0).length / n),
        pDouble: r4(v.filter(x => x >= cfg.bankroll).length / n),
      };
    }
  }

  return {
    id: variantId(params),
    params,
    sessions: n,
    survival: r4(survived / n),
    meanPnl: r1(mean),
    sePnl: r1(Math.sqrt(variance / n)),
    p50: Math.round(q(finals, 0.5)),
    p90: Math.round(q(finals, 0.9)),
    p95: Math.round(q(finals, 0.95)),
    p99: Math.round(q(finals, 0.99)),
    pDouble: r4(finals.filter(x => x >= cfg.bankroll).length / n),
    pTreble: r4(finals.filter(x => x >= 2 * cfg.bankroll).length / n),
    pLoss: r4(finals.filter(x => x < 0).length / n),
    peakP95: Math.round(q(peaks, 0.95)),
    medianRolls: Math.round(q(rollsPlayed, 0.5)),
    medianRollsAtBust: bustRolls.length ? Math.round(q(bustRolls, 0.5)) : null,
    grindShare: r4(accRolls / totalRolls),
    pStuckHour: r4(stuck / n),
    accEscapeRate: accSpells ? r4(accEscapes / accSpells) : null,
    accMedianEscapeRolls: escapeLens.length ? Math.round(q(escapeLens, 0.5)) : null,
    pReachMolly: r4(reachMolly / n),
    pReachAlpha: r4(reachAlpha / n),
    alphaShare: r4(alphaRolls / totalRolls),
    shiftsPer100: r1(100 * shifts / totalRolls),
    ...(keepFinals ? { finals } : {}),
    ...(exits ? { exits } : {}),
    ...(scoreBank ? (() => {
      const b = bankNights.sort(num);
      const bank: BankScore = {
        meanPnl: r1(b.reduce((x, y) => x + y, 0) / n),
        p50: Math.round(q(b, 0.5)), p95: Math.round(q(b, 0.95)), p99: Math.round(q(b, 0.99)),
        pBanked: r4(banked1 / n), pBankedTwice: r4(banked2 / n),
        pDouble: r4(b.filter(x => x >= cfg.bankroll).length / n),
        pTreble: r4(b.filter(x => x >= 2 * cfg.bankroll).length / n),
        pLoss: r4(b.filter(x => x < 0).length / n),
        pBust: r4(bankBust / n),
      };
      return keepFinals ? { bank, bankFinals: b } : { bank };
    })() : {}),
  };
}
