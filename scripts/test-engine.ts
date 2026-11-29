// Engine checks: optimal par (vs brute force), solvable levels, hints that always finish in the fewest taps.
// Run: npm test
import { affected, hint, isSolved, solve, tap, SHAPES, type Shape } from '../src/engine.ts';
import { dailyPuzzle, levelPuzzle, newShapesAt } from '../src/levels.ts';
import { mulberry32, pick } from '../src/rng.ts';

let fail = 0;
const assert = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    if (fail < 10) console.log('FAIL', m);
  }
};

// 1. Brute-force optimality on random 3x3 boards with random shapes
const rng = mulberry32(42);
for (let t = 0; t < 300; t++) {
  const shapes: Shape[] = Array.from({ length: 9 }, () => pick(rng, SHAPES));
  const board = Array.from({ length: 9 }, () => Math.floor(rng() * 3));
  let bruteMin = Infinity;
  for (let code = 0; code < 3 ** 9; code++) {
    let b = board;
    let c = code;
    let total = 0;
    for (let i = 0; i < 9; i++) {
      const k = c % 3;
      c = Math.floor(c / 3);
      if (k) {
        b = tap(3, shapes, b, i, k);
        total += k;
      }
    }
    if (isSolved(b)) bruteMin = Math.min(bruteMin, total);
  }
  const s = solve(3, shapes, board);
  if (bruteMin === Infinity) assert(s === null, 'should be unsolvable');
  else assert(s !== null && s.total === bruteMin, `optimal ${s?.total} vs brute force ${bruteMin}`);
}
console.log('brute-force 3x3: done');

// 2. Levels 1..200: solvable, par correct, hints solve in exactly par taps
const t0 = performance.now();
for (let L = 1; L <= 200; L++) {
  const p = levelPuzzle(L);
  assert(!isSolved(p.start), `L${L} starts solved`);
  let b = p.start;
  let steps = 0;
  while (!isSolved(b) && steps < 200) {
    b = tap(p.size, p.shapes, b, hint(p.size, p.shapes, b)!);
    steps++;
  }
  assert(isSolved(b) && steps === p.par, `L${L} hint path ${steps} vs par ${p.par}`);
}
console.log(`levels 1-200 generated + verified in ${(performance.now() - t0).toFixed(0)} ms`);
console.log('new tiles at', [6, 11, 21].map((l) => `${l}: ${newShapesAt(l).join(', ')}`).join(' · '));
const pars = Array.from({ length: 30 }, (_, i) => dailyPuzzle(`2026-12-${String(i + 1).padStart(2, '0')}`).par);
console.log('daily par, December:', pars.join(' '));

// 3. Hints from messy positions (the player made random wrong taps)
for (let t = 0; t < 300; t++) {
  const p = levelPuzzle(3 + Math.floor(rng() * 150));
  let b = p.start;
  for (let k = 0; k < 10; k++) b = tap(p.size, p.shapes, b, Math.floor(rng() * b.length));
  const need = solve(p.size, p.shapes, b)!.total;
  let steps = 0;
  while (!isSolved(b) && steps < 200) {
    b = tap(p.size, p.shapes, b, hint(p.size, p.shapes, b)!);
    steps++;
  }
  assert(isSolved(b) && steps === need, 'hint from messy position');
}

// 4. Shape sanity
assert(affected(3, 4, 'ring').length === 8 && !affected(3, 4, 'ring').includes(4), 'ring skips itself');
assert(affected(4, 0, 'x').length === 2, 'diagonal in a corner');

console.log(fail ? `${fail} FAILURES` : 'ALL PASS');
process.exit(fail ? 1 : 0);
