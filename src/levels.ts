import { generate, tap, type Puzzle, type Shape } from './engine.ts';
import { hashString, mulberry32 } from './rng.ts';

/*
 * Endless levels. Each level number always produces the same puzzle on every
 * device (seeded), so players can compare and share. Change SALT only if you
 * deliberately want to reshuffle every level.
 */
const SALT = 'tessel-v1';

export interface Stage {
  from: number;
  size: number;
  shapes: Shape[];
  tiles: [number, number];
  minPar: number;
}

/** Difficulty curve. Each new tile type gets a short "New tile" intro. */
export const STAGES: Stage[] = [
  { from: 3, size: 3, shapes: ['plus'], tiles: [2, 3], minPar: 2 },
  { from: 6, size: 4, shapes: ['plus', 'x'], tiles: [3, 4], minPar: 3 },
  { from: 11, size: 4, shapes: ['plus', 'x', 'row', 'col'], tiles: [4, 6], minPar: 4 },
  { from: 21, size: 5, shapes: ['plus', 'x', 'row', 'col', 'ring'], tiles: [5, 7], minPar: 5 },
  { from: 41, size: 5, shapes: ['plus', 'x', 'row', 'col', 'ring'], tiles: [7, 9], minPar: 7 },
  { from: 61, size: 6, shapes: ['plus', 'x', 'row', 'col', 'ring'], tiles: [8, 11], minPar: 8 },
  { from: 101, size: 6, shapes: ['plus', 'x', 'row', 'col', 'ring'], tiles: [10, 14], minPar: 10 },
];

/** Hand-made opening: one tap, then two taps. */
function tutorial(level: 1 | 2): Puzzle {
  const shapes: Shape[] = new Array(9).fill('plus');
  const taps = level === 1 ? [4] : [0, 8];
  let start = new Array(9).fill(0);
  for (const i of taps) start = tap(3, shapes, start, i, 2);
  return { size: 3, shapes, start, par: taps.length };
}

export function stageFor(level: number): Stage {
  let stage = STAGES[0];
  for (const s of STAGES) if (level >= s.from) stage = s;
  return stage;
}

const cache = new Map<string, Puzzle>();

export function levelPuzzle(level: number): Puzzle {
  if (level === 1 || level === 2) return tutorial(level);
  const key = `level-${level}`;
  let p = cache.get(key);
  if (!p) {
    p = generate(mulberry32(hashString(`${SALT}:${key}`)), stageFor(level));
    cache.set(key, p);
  }
  return p;
}

/** Shapes that appear for the first time at this level (for the "New tile" intro). */
export function newShapesAt(level: number): Shape[] {
  const stage = STAGES.find((s) => s.from === level);
  if (!stage) return [];
  const before = new Set(stageFor(level - 1).shapes);
  return stage.shapes.filter((s) => !before.has(s));
}

/** The daily puzzle: same for everyone on the same calendar date. */
export function dailyPuzzle(date: string): Puzzle {
  const key = `daily-${date}`;
  let p = cache.get(key);
  if (!p) {
    p = generate(mulberry32(hashString(`${SALT}:${key}`)), {
      size: 5,
      shapes: ['plus', 'x', 'row', 'col', 'ring'],
      tiles: [6, 8],
      minPar: 6,
    });
    cache.set(key, p);
  }
  return p;
}
