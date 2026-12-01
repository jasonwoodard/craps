#!/usr/bin/env npx ts-node
/**
 * Frontier Search runner. Resumable: writes one JSON per variant and skips
 * variants that already have one, so it can be stopped and restarted.
 *
 *   npx ts-node --transpile-only experiments/frontier/run.ts \
 *     --stage A --sessions 2500 --seed-base 1000000 \
 *     [--worker 0/2] [--budget-sec 540] [--only <file of variant indexes>] \
 *     [--rolls 300] [--bankroll 500] [--table-min 15] [--keep-finals] [--exits] [--bank] [--grid main|refine]
 *
 * Seed blocks (never reuse one across stages): A 1,000,000+, B 2,000,000+,
 * C 3,000,000+.
 */
import * as fs from 'fs';
import * as path from 'path';
import { buildGrid, buildRefineGrid } from './grid';
import { scoreVariant } from './score';

function arg(name: string, dflt?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? dflt : process.argv[i + 1];
}

const stage = arg('stage', 'A')!;
const sessions = Number(arg('sessions', '2500'));
const seedBase = Number(arg('seed-base', '1000000'));
const rolls = Number(arg('rolls', '300'));
const bankroll = Number(arg('bankroll', '500'));
const tableMin = Number(arg('table-min', '15'));
const [workerIdx, workerCount] = (arg('worker', '0/1')!).split('/').map(Number);
const budgetSec = Number(arg('budget-sec', '0'));
const keepFinals = process.argv.includes('--keep-finals');
const scoreExits = process.argv.includes('--exits');
const scoreBank = process.argv.includes('--bank');
const gridName = arg('grid', 'main')!;
const onlyFile = arg('only');
const outDir = arg('out', path.join(__dirname, 'results', stage))!;

fs.mkdirSync(outDir, { recursive: true });
const grid = gridName === 'refine' ? buildRefineGrid(tableMin) : buildGrid(tableMin);
const only = onlyFile
  ? new Set(fs.readFileSync(onlyFile, 'utf8').split(/\s+/).filter(Boolean).map(Number))
  : null;

const started = Date.now();
let done = 0, skipped = 0;
for (let idx = 0; idx < grid.length; idx++) {
  if (only && !only.has(idx)) continue;
  if (idx % workerCount !== workerIdx) continue;
  const file = path.join(outDir, `${String(idx).padStart(4, '0')}.json`);
  if (fs.existsSync(file)) { skipped++; continue; }
  if (budgetSec > 0 && (Date.now() - started) / 1000 > budgetSec) break;
  const card = scoreVariant(grid[idx], { bankroll, rolls, seedBase, sessions }, keepFinals, scoreExits, scoreBank);
  fs.writeFileSync(file + '.tmp', JSON.stringify({ idx, stage, grid: gridName, seedBase, rolls, bankroll, tableMin, ...card }));
  fs.renameSync(file + '.tmp', file);
  done++;
}
const total = fs.readdirSync(outDir).filter(f => f.endsWith('.json')).length;
console.log(`worker ${workerIdx}/${workerCount}: scored ${done}, skipped ${skipped}, ` +
  `${((Date.now() - started) / 1000).toFixed(0)}s; ${total} result files in ${outDir}`);
