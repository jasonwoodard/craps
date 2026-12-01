/**
 * The Frontier Search grid: every combination of the seven Ladder knobs.
 * Order is stable — a variant's index is its identity within a run.
 */
import {
  LadderLines,
  LadderParams, EntrySlug, GateShape, OddsProfile, ComeProfile, StepDownRule, AccumulatorStyle,
} from './ladder';

export const ENTRIES: EntrySlug[] = ['accumulator', 'littleMolly', 'threePtMollyTight', 'threePtMollyLoose'];
export const GATE_SCALES = [0.6, 0.8, 1.0, 1.3];
export const GATE_SHAPES: GateShape[] = ['standard', 'early'];
export const ODDS_PROFILES: OddsProfile[] = ['light', 'standard', 'heavy'];
export const COME_PROFILES: ComeProfile[] = ['standard', 'twoPoint'];
export const STEP_DOWN_RULES: StepDownRule[] = ['current', 'floorOnly', 'sticky'];
export const ACCUMULATORS: AccumulatorStyle[] = ['place68', 'passOdds', 'passCome'];

export function buildGrid(tableMin: number): LadderParams[] {
  const grid: LadderParams[] = [];
  for (const entry of ENTRIES)
    for (const gateScale of GATE_SCALES)
      for (const gateShape of GATE_SHAPES)
        for (const odds of ODDS_PROFILES)
          for (const comes of COME_PROFILES)
            for (const stepDown of STEP_DOWN_RULES)
              for (const accumulator of ACCUMULATORS)
                grid.push({ tableMin, entry, gateScale, gateShape, odds, comes, stepDown, accumulator });
  return grid;
}

/**
 * Refinement grid (docs/reqs/frontier-search.md §15): start in Tight, with
 * the fallback line and the upper lines varied independently.
 *
 * Lines are in units relative to the buy-in. At a $15 table and $500:
 *   down 8 = fallback below $380 (CATS Tight entry) ... down 24 = below $140
 *   upper 'cats' = Loose/Expanded/Max at +$75/+$150/+$375
 */
export const REFINE_DOWN = [8, 11, 14, 17, 20, 24];
export const REFINE_UPPER: Record<string, Pick<LadderLines, 'loose' | 'expanded' | 'max'>> = {
  near: { loose: 3, expanded: 7, max: 18 },
  cats: { loose: 5, expanded: 10, max: 25 },
  a:    { loose: 6, expanded: 13, max: 32 },
  far:  { loose: 8, expanded: 16, max: 40 },
};

export function buildRefineGrid(tableMin: number): LadderParams[] {
  const grid: LadderParams[] = [];
  for (const down of REFINE_DOWN)
    for (const upper of Object.keys(REFINE_UPPER))
      for (const odds of ['light', 'standard'] as OddsProfile[])
        for (const comes of COME_PROFILES)
          for (const stepDown of ['current', 'sticky'] as StepDownRule[])
            for (const accumulator of ['passCome', 'place68'] as AccumulatorStyle[])
              grid.push({
                tableMin, entry: 'threePtMollyTight', gateScale: 1, gateShape: 'standard',
                odds, comes, stepDown, accumulator, lines: { down, ...REFINE_UPPER[upper] },
              });
  return grid;
}

/** True for the four configurations that are current CATS (one per entry stage). */
export function isBaseline(p: LadderParams): boolean {
  return p.gateScale === 1 && p.gateShape === 'standard' && p.odds === 'standard'
    && p.comes === 'standard' && p.stepDown === 'current' && p.accumulator === 'place68';
}
