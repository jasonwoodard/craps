/**
 * The Frontier Search grid: every combination of the seven Ladder knobs.
 * Order is stable — a variant's index is its identity within a run.
 */
import {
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

/** True for the four configurations that are current CATS (one per entry stage). */
export function isBaseline(p: LadderParams): boolean {
  return p.gateScale === 1 && p.gateShape === 'standard' && p.odds === 'standard'
    && p.comes === 'standard' && p.stepDown === 'current' && p.accumulator === 'place68';
}
