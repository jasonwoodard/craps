import { CrapsEngine } from '../../src/engine/craps-engine';
import { CATS } from '../../src/dsl/strategies-staged';
import { Ladder, EntrySlug, gateUnits } from '../../experiments/frontier/ladder';

// The Frontier Search experiment compares variants against CATS. That is
// only meaningful if the parametric Ladder, at its defaults, IS CATS:
// every roll, every bet, every stage, for every funded entry.
describe('Ladder parity with CATS', () => {
  const entries: EntrySlug[] = ['accumulator', 'littleMolly', 'threePtMollyTight', 'threePtMollyLoose'];

  function play(strategy: any, seed: number, bankroll: number) {
    const r = new CrapsEngine({ strategy, bankroll, rolls: 300, seed, stopAtRuin: true }).run();
    return JSON.stringify(r);
  }

  for (const tableMin of [10, 15]) {
    for (const entry of entries) {
      it(`plays identically to CATS at $${tableMin}, entry=${entry} (seeds 0-99)`, () => {
        for (let seed = 0; seed < 100; seed++) {
          const cats = play(CATS({ tableMin, entry }), seed, 500);
          const ladder = play(Ladder({ tableMin, entry }), seed, 500);
          if (cats !== ladder) {
            fail(`diverged at seed ${seed}`);
            return;
          }
        }
        expect(true).toBe(true);
      });
    }
  }

  it('keeps gates in whole units and strictly ordered at every scale and shape', () => {
    for (const scale of [0.6, 0.8, 1.0, 1.3]) {
      for (const shape of ['standard', 'early'] as const) {
        const g = gateUnits(scale, shape);
        for (const v of Object.values(g)) expect(Number.isInteger(v)).toBe(true);
        expect(g.little).toBeGreaterThan(0);
        expect(g.molly).toBeGreaterThan(g.little);
        expect(g.loose).toBeGreaterThanOrEqual(g.molly);
        expect(g.expanded).toBeGreaterThanOrEqual(g.loose);
        expect(g.max).toBeGreaterThan(g.expanded);
      }
    }
  });

  it('reproduces the CATS gate ladder at defaults', () => {
    expect(gateUnits(1, 'standard')).toEqual({ little: 7, molly: 15, loose: 20, expanded: 25, max: 40 });
  });
});

describe('Ladder lines (refinement parameterization)', () => {
  const { gatesFromLines, Ladder: L } = require('../../experiments/frontier/ladder');
  const { CrapsEngine: E } = require('../../src/engine/craps-engine');

  function play(strategy: any, seed: number) {
    return JSON.stringify(new E({ strategy, bankroll: 500, rolls: 300, seed, stopAtRuin: true }).run());
  }

  it('reproduces finalist A when given A\'s lines', () => {
    // A: gate scale 1.3 -> gates 9/20/26/33/52u -> fallback 11u below Tight; +6/+13/+32 above.
    const byScale = { entry: 'threePtMollyTight', gateScale: 1.3, odds: 'light', comes: 'twoPoint', accumulator: 'passCome' };
    const byLines = { ...byScale, gateScale: 1, lines: { down: 11, loose: 6, expanded: 13, max: 32 } };
    for (let seed = 0; seed < 50; seed++) {
      expect(play(L(byScale), seed)).toBe(play(L(byLines), seed));
    }
  });

  it('keeps explicit lines strictly ordered', () => {
    const g = gatesFromLines({ down: 8, loose: 3, expanded: 7, max: 18 });
    expect(g.little).toBeLessThan(g.molly);
    expect(g.molly).toBeLessThan(g.loose);
    expect(g.loose).toBeLessThan(g.expanded);
    expect(g.expanded).toBeLessThan(g.max);
  });
});
