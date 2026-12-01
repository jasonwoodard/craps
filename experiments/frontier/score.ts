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
}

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

export function scoreVariant(params: LadderParams, cfg: SessionConfig, keepFinals = false, scoreExits = false): Scorecard {
  const n = cfg.sessions;
  const finals: number[] = [];
  const peaks: number[] = [];
  const rollsPlayed: number[] = [];
  const bustRolls: number[] = [];
  const escapeLens: number[] = [];
  let survived = 0, totalRolls = 0, accRolls = 0, alphaRolls = 0, shifts = 0;
  let stuck = 0, reachMolly = 0, reachAlpha = 0, accSpells = 0, accEscapes = 0;
  let sum = 0, sumSq = 0;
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
  };
}
