/**
 * Ladder — a parametric CATS-shaped right-side ladder for the Frontier
 * Search experiment (docs/reqs/frontier-search.md).
 *
 * With default parameters, Ladder() plays every roll identically to
 * CATS({ tableMin }) — proven by spec/experiments/ladder-parity-spec.ts.
 * Each knob then varies one aspect of the ladder while keeping it playable
 * from a card: whole-unit gates, whole-multiple odds, one move-up rule and
 * one move-down rule per stage.
 *
 * This file imports the engine's public Stage Machine API and changes
 * nothing under src/.
 */

import { stageMachine } from '../../src/dsl/stage-machine';
import { StageContext, TableReadView, SessionState } from '../../src/dsl/stage-machine-types';
import { StrategyDefinition } from '../../src/dsl/strategy';
import { catsUnits } from '../../src/dsl/units';

export type EntrySlug = 'accumulator' | 'littleMolly' | 'threePtMollyTight' | 'threePtMollyLoose';
export type GateShape = 'standard' | 'early';
export type OddsProfile = 'light' | 'standard' | 'heavy';
export type ComeProfile = 'standard' | 'twoPoint';
export type StepDownRule = 'current' | 'floorOnly' | 'sticky';
export type AccumulatorStyle = 'place68' | 'passOdds' | 'passCome';

export interface LadderParams {
  tableMin: number;
  entry: EntrySlug;
  /** Multiplier on the 7u/15u/20u/25u/40u ladder; results round to whole units. */
  gateScale: number;
  /** 'early' lowers the first two gates by 25% before scaling. */
  gateShape: GateShape;
  odds: OddsProfile;
  comes: ComeProfile;
  stepDown: StepDownRule;
  accumulator: AccumulatorStyle;
  /**
   * Refinement: set the ladder directly as bankroll lines, in units relative
   * to the Tight line, instead of through gateScale/gateShape. With
   * entry = threePtMollyTight the Tight line is the buy-in itself, so these
   * read as "units below / above where you start".
   */
  lines?: LadderLines;
}

export interface LadderLines {
  /** Fallback line: units BELOW the Tight line at which you drop to the Accumulator. */
  down: number;
  /** Loose, Expanded, and Max lines: units ABOVE the Tight line. */
  loose: number;
  expanded: number;
  max: number;
}

/** Little Molly gate used when lines are explicit; only differences between gates matter. */
const LINES_BASE_UNITS = 5;

/** Gates (profit above origin, in units) equivalent to a set of lines. */
export function gatesFromLines(l: LadderLines): LadderGates {
  const molly = LINES_BASE_UNITS + l.down;
  return { little: LINES_BASE_UNITS, molly, loose: molly + l.loose, expanded: molly + l.expanded, max: molly + l.max };
}

export const DEFAULT_PARAMS: LadderParams = {
  tableMin: 15,
  entry: 'accumulator',
  gateScale: 1,
  gateShape: 'standard',
  odds: 'standard',
  comes: 'standard',
  stepDown: 'current',
  accumulator: 'place68',
};

/** Sticky floor margin, in units: retreat only after falling this far below the gate. */
export const STICKY_MARGIN_UNITS = 3;

export interface LadderGates {
  /** Accumulator → Little Molly. */
  little: number;
  /** Little Molly → 3-Point Molly (Tight). */
  molly: number;
  /** Tight ⇄ Loose mode-shift cushion. */
  loose: number;
  /** 3-Point Molly → Expanded Alpha (also the Loose funded-entry gate). */
  expanded: number;
  /** Expanded Alpha → Max Alpha. */
  max: number;
}

/** Gates in whole units for a scale/shape; strictly ordered. */
export function gateUnits(scale: number, shape: GateShape): LadderGates {
  const early = shape === 'early' ? 0.75 : 1;
  const r = (u: number) => Math.max(1, Math.round(u * scale));
  const little = r(7 * early);
  const molly = Math.max(little + 1, r(15 * early));
  const loose = Math.max(molly, r(20));
  const expanded = Math.max(loose, r(25));
  const max = Math.max(expanded + 1, r(40));
  return { little, molly, loose, expanded, max };
}

interface OddsTable {
  /** Little Molly odds multiple. */
  little: number;
  /** Tight Molly odds multiples [pass, come1, come2] by coverage state. */
  tight: { sweet: number[]; middle: number[]; rough: number[] };
  /** Loose Molly and above. */
  loose: number;
}

const ODDS: Record<OddsProfile, OddsTable> = {
  light:    { little: 1, tight: { sweet: [2, 2, 1], middle: [2, 1, 1], rough: [1, 1, 1] }, loose: 3 },
  standard: { little: 2, tight: { sweet: [3, 2, 1], middle: [2, 1, 1], rough: [1, 1, 1] }, loose: 5 },
  heavy:    { little: 3, tight: { sweet: [4, 4, 4], middle: [4, 4, 4], rough: [4, 4, 4] }, loose: 5 },
};

function tightTier(table: TableReadView, t: OddsTable['tight']): number[] {
  const has59 = table.coverage.has(5) || table.coverage.has(9);
  if (table.hasSixOrEight && has59) return t.sweet;
  if (table.hasSixOrEight) return t.middle;
  return t.rough;
}

/** Short stable id for a parameter set, e.g. "acc|1.0|std|std|std|cur|p68". */
export function variantId(p: LadderParams): string {
  const e = { accumulator: 'acc', littleMolly: 'lm', threePtMollyTight: 'tight', threePtMollyLoose: 'loose' }[p.entry];
  const sh = { standard: 'std', early: 'early' }[p.gateShape];
  const c = { standard: '2come', twoPoint: '1come' }[p.comes];
  const sd = { current: 'cur', floorOnly: 'floor', sticky: 'sticky' }[p.stepDown];
  const a = { place68: 'p68', passOdds: 'passOdds', passCome: 'passCome' }[p.accumulator];
  if (p.lines) {
    const l = p.lines;
    return [e, `-${l.down}/+${l.loose}/+${l.expanded}/+${l.max}`, p.odds, c, sd, a].join('|');
  }
  return [e, p.gateScale.toFixed(1), sh, p.odds, c, sd, a].join('|');
}

/** Creates a fresh Ladder strategy. Each call produces an independent runtime. */
export function Ladder(params: Partial<LadderParams> = {}): StrategyDefinition {
  const p: LadderParams = { ...DEFAULT_PARAMS, ...params };
  const U = catsUnits(p.tableMin);
  const u = U.unit;
  const g = p.lines ? gatesFromLines(p.lines) : gateUnits(p.gateScale, p.gateShape);
  const G_LITTLE = g.little * u;
  const G_MOLLY = g.molly * u;
  const G_LOOSE = g.loose * u;
  const G_EXPANDED = g.expanded * u;
  const G_MAX = g.max * u;

  const odds = ODDS[p.odds];
  const twoComes = p.comes === 'standard';

  // Step-down rule: how far below a gate profit must fall, and whether two
  // consecutive seven-outs also force a step down.
  const margin = p.stepDown === 'sticky' ? STICKY_MARGIN_UNITS * u : 0;
  const sevenOutRule = p.stepDown === 'current';
  const below = (s: SessionState, gate: number) => s.profit < gate - margin;
  const sevenOut = (s: SessionState) => sevenOutRule && s.sevenOutStepDownTriggered;

  // Where Little Molly retreats to. The classic Accumulator has a second
  // (regressed) state; the pass-line styles are a single state.
  const accHome = p.accumulator === 'place68' ? 'accumulatorRegressed' : 'accumulatorFull';

  const m = stageMachine('Ladder', { entryStage: p.entry }).startingAt('accumulatorFull');

  if (p.accumulator === 'place68') {
    m.stage('accumulatorFull', {
      entry: { slug: 'accumulator', displayName: 'Accumulator', gate: 0 },
      board: ({ bets }: StageContext) => {
        bets.place(6, U.accumulatorStart);
        bets.place(8, U.accumulatorStart);
      },
      canAdvanceTo: () => true,
      on: {
        numberHit: ({ number }, { advanceTo }) => {
          if (number === 6 || number === 8) advanceTo('accumulatorRegressed');
        },
      },
    });
    m.stage('accumulatorRegressed', {
      board: ({ bets, session, advanceTo }: StageContext) => {
        bets.place(6, U.accumulatorRegressed);
        bets.place(8, U.accumulatorRegressed);
        if (session.profit >= G_LITTLE) advanceTo('littleMolly');
      },
      canAdvanceTo: (_t, s) => s.profit >= G_LITTLE,
    });
  } else {
    m.stage('accumulatorFull', {
      entry: { slug: 'accumulator', displayName: 'Accumulator', gate: 0 },
      board: ({ bets, session, advanceTo }: StageContext) => {
        if (p.accumulator === 'passOdds') {
          bets.passLine(U.flat).withOdds(1 * u);
        } else {
          bets.passLine(U.flat);
          bets.come(U.flat);
        }
        if (session.profit >= G_LITTLE) advanceTo('littleMolly');
      },
      canAdvanceTo: (_t, s) => s.profit >= G_LITTLE,
    });
  }

  m.stage('littleMolly', {
    entry: { displayName: 'Little Molly', gate: G_LITTLE },
    board: ({ bets, session, advanceTo }: StageContext) => {
      bets.passLine(U.flat).withOdds(odds.little * u);
      bets.come(U.flat).withOdds(odds.little * u);
      if (session.profit >= G_MOLLY) advanceTo('threePtMollyTight');
    },
    canAdvanceTo: (_t, s) => s.profit >= G_MOLLY,
    mustRetreatTo: (s) => (below(s, G_LITTLE) || sevenOut(s) ? accHome : undefined),
  });

  m.stage('threePtMollyTight', {
    entry: { displayName: '3-Point Molly — Tight', gate: G_MOLLY },
    board: ({ bets, table, session, advanceTo }: StageContext) => {
      const t = tightTier(table, odds.tight);
      bets.passLine(U.flat).withOdds(t[0] * u);
      bets.come(U.flat).withOdds(t[1] * u);
      if (twoComes) bets.come(U.flat).withOdds(t[2] * u);
      if (session.profit >= G_LOOSE && table.hasSixOrEight) advanceTo('threePtMollyLoose');
    },
    canAdvanceTo: (_t, s) => s.profit >= G_LOOSE,
    mustRetreatTo: (s) => (below(s, G_MOLLY) || sevenOut(s) ? 'littleMolly' : undefined),
  });

  m.stage('threePtMollyLoose', {
    entry: { displayName: '3-Point Molly — Loose', gate: G_EXPANDED },
    board: ({ bets, session, advanceTo }: StageContext) => {
      bets.passLine(U.flat).withOdds(odds.loose * u);
      bets.come(U.flat).withOdds(odds.loose * u);
      if (twoComes) bets.come(U.flat).withOdds(odds.loose * u);
      if (session.profit >= G_EXPANDED) advanceTo('expandedAlpha');
    },
    canAdvanceTo: (_t, s) => s.profit >= G_EXPANDED,
    mustRetreatTo: (s) => {
      if (below(s, G_MOLLY) || sevenOut(s)) return 'littleMolly';
      if (below(s, G_LOOSE)) return 'threePtMollyTight';
      return undefined;
    },
  });

  m.stage('expandedAlpha', {
    entry: { displayName: 'Expanded Alpha', gate: G_EXPANDED },
    board: ({ bets, table, session, advanceTo }: StageContext) => {
      bets.passLine(U.flat).withOdds(odds.loose * u);
      bets.come(U.flat).withOdds(odds.loose * u);
      if (twoComes) bets.come(U.flat).withOdds(odds.loose * u);
      if (!table.coverage.has(4)) bets.buy(4, U.buyAmount);
      if (!table.coverage.has(10)) bets.buy(10, U.buyAmount);
      if (session.profit >= G_MAX) advanceTo('maxAlpha');
    },
    canAdvanceTo: (_t, s) => s.profit >= G_MAX,
    mustRetreatTo: (s) => (below(s, G_EXPANDED) || sevenOut(s) ? 'threePtMollyLoose' : undefined),
  });

  m.stage('maxAlpha', {
    entry: { displayName: 'Max Alpha', gate: G_MAX },
    board: ({ bets, table }: StageContext) => {
      bets.passLine(U.flat).withOdds(odds.loose * u);
      bets.come(U.flat).withOdds(odds.loose * u);
      if (twoComes) bets.come(U.flat).withOdds(odds.loose * u);
      if (!table.coverage.has(4)) bets.buy(4, U.buyAmount);
      if (!table.coverage.has(10)) bets.buy(10, U.buyAmount);
      if (!table.coverage.has(5)) bets.buy(5, U.buyAmount);
      if (!table.coverage.has(9)) bets.buy(9, U.buyAmount);
    },
    mustRetreatTo: (s) => (below(s, G_MAX) || sevenOut(s) ? 'expandedAlpha' : undefined),
  });

  return m.build();
}
