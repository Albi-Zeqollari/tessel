/*
 * Tessel puzzle engine.
 *
 * The board is an n×n grid. Every tile is in one of 3 colour states
 * (0 = gold, 1 = teal, 2 = violet). Tapping a tile moves every tile in its
 * pattern ("shape") one step along the cycle gold → teal → violet → gold.
 * The goal is an all-gold board (every value 0).
 *
 * Because each tap adds 1 (mod 3) to a fixed set of tiles, the order of taps
 * does not matter. Only how many times each tile is tapped (0, 1 or 2) does.
 * Solving is a linear system over GF(3), solved exactly with Gaussian
 * elimination. That gives:
 *   - levels that are always solvable (we generate them backwards from a solution),
 *   - the true fewest-taps number for every level ("par"),
 *   - a hint that is always correct, from any position the player reaches.
 */

import { pick, randInt } from './rng.ts';

export const STATES = 3;
export const SHAPES = ['plus', 'x', 'row', 'col', 'ring'] as const;
export type Shape = (typeof SHAPES)[number];

export interface Puzzle {
  size: number;
  shapes: Shape[];
  start: number[];
  /** Fewest taps that solve the puzzle. */
  par: number;
}

const mod = (v: number) => ((v % STATES) + STATES) % STATES;

/** Tiles changed by tapping tile `i` (including itself, except for `ring`). */
export function affected(size: number, i: number, shape: Shape): number[] {
  const r = Math.floor(i / size);
  const c = i % size;
  const out: number[] = [];
  const add = (rr: number, cc: number) => {
    if (rr >= 0 && rr < size && cc >= 0 && cc < size) out.push(rr * size + cc);
  };
  switch (shape) {
    case 'plus':
      add(r, c);
      add(r - 1, c);
      add(r + 1, c);
      add(r, c - 1);
      add(r, c + 1);
      break;
    case 'x':
      add(r, c);
      add(r - 1, c - 1);
      add(r - 1, c + 1);
      add(r + 1, c - 1);
      add(r + 1, c + 1);
      break;
    case 'row':
      for (let cc = 0; cc < size; cc++) add(r, cc);
      break;
    case 'col':
      for (let rr = 0; rr < size; rr++) add(rr, c);
      break;
    case 'ring':
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) add(r + dr, c + dc);
      break;
  }
  return out;
}

/** Applies `times` taps on tile i and returns the new board. */
export function tap(size: number, shapes: Shape[], board: number[], i: number, times = 1): number[] {
  const next = board.slice();
  for (const j of affected(size, i, shapes[i])) next[j] = mod(next[j] + times);
  return next;
}

export const isSolved = (board: number[]) => board.every((v) => v === 0);

export interface Solution {
  /** Taps per tile (0, 1 or 2) for the fewest-taps solution. */
  taps: number[];
  total: number;
  /** Dimension of the null space: >0 means several different solutions exist. */
  freedom: number;
}

/** Fewest-taps solution from `board`, or null if it cannot be solved. */
export function solve(size: number, shapes: Shape[], board: number[]): Solution | null {
  const n = size * size;
  // Row j: which taps change tile j. Augmented column: what tile j still needs.
  const m: number[][] = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i < n; i++) for (const j of affected(size, i, shapes[i])) m[j][i] = mod(m[j][i] + 1);
  for (let j = 0; j < n; j++) m[j][n] = mod(-board[j]);

  const pivots: number[] = [];
  let row = 0;
  for (let col = 0; col < n && row < n; col++) {
    let p = row;
    while (p < n && m[p][col] === 0) p++;
    if (p === n) continue;
    [m[row], m[p]] = [m[p], m[row]];
    // In GF(3) every non-zero value is its own inverse (1·1 = 1, 2·2 = 4 = 1).
    const inv = m[row][col];
    if (inv !== 1) for (let k = col; k <= n; k++) m[row][k] = mod(m[row][k] * inv);
    for (let r = 0; r < n; r++) {
      const f = m[r][col];
      if (r === row || f === 0) continue;
      for (let k = col; k <= n; k++) m[r][k] = mod(m[r][k] - f * m[row][k]);
    }
    pivots.push(col);
    row++;
  }
  for (let r = row; r < n; r++) if (m[r][n] !== 0) return null;

  const isPivot = new Array<boolean>(n).fill(false);
  pivots.forEach((c) => (isPivot[c] = true));
  const free = [...Array(n).keys()].filter((c) => !isPivot[c]);

  const particular = new Array<number>(n).fill(0);
  pivots.forEach((c, k) => (particular[c] = m[k][n]));
  const basis = free.map((f) => {
    const v = new Array<number>(n).fill(0);
    v[f] = 1;
    pivots.forEach((c, k) => (v[c] = mod(-m[k][f])));
    return v;
  });

  // Search all combinations of the null space for the fewest taps (small in practice).
  let best = particular;
  let bestTotal = particular.reduce((a, b) => a + b, 0);
  if (basis.length > 0 && basis.length <= 9) {
    const combos = STATES ** basis.length;
    for (let code = 1; code < combos; code++) {
      const x = particular.slice();
      let c = code;
      for (const v of basis) {
        const coef = c % STATES;
        c = Math.floor(c / STATES);
        if (coef) for (let i = 0; i < n; i++) if (v[i]) x[i] = mod(x[i] + coef * v[i]);
      }
      const total = x.reduce((a, b) => a + b, 0);
      if (total < bestTotal) {
        best = x;
        bestTotal = total;
      }
    }
  }
  return { taps: best, total: bestTotal, freedom: basis.length };
}

/** Tile to tap next on the fewest-taps route from here (prefers a tile that needs 2 taps). */
export function hint(size: number, shapes: Shape[], board: number[]): number | null {
  const s = solve(size, shapes, board);
  if (!s || s.total === 0) return null;
  let bestI = -1;
  for (let i = 0; i < s.taps.length; i++) if (s.taps[i] > 0 && (bestI < 0 || s.taps[i] > s.taps[bestI])) bestI = i;
  return bestI;
}

export interface GenerateOptions {
  size: number;
  shapes: readonly Shape[];
  /** How many tiles the hidden solution taps. */
  tiles: [number, number];
  minPar: number;
}

/** Builds a puzzle backwards from a random solution, so it is always solvable. */
export function generate(rng: () => number, opts: GenerateOptions): Puzzle {
  const n = opts.size * opts.size;
  let fallback: Puzzle | null = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const shapes = Array.from({ length: n }, () => pick(rng, opts.shapes));
    const zero = solve(opts.size, shapes, new Array<number>(n).fill(0));
    // Many alternative solutions make the puzzle mushy and par less meaningful.
    if (!zero || zero.freedom > 3) continue;

    const count = Math.min(n, randInt(rng, opts.tiles[0], opts.tiles[1]));
    const order = [...Array(n).keys()].sort(() => rng() - 0.5);
    let board = new Array<number>(n).fill(0);
    for (const i of order.slice(0, count)) {
      const times = rng() < 0.7 ? 1 : 2;
      // Undo the solution's taps: starting board = solved board minus the taps.
      board = tap(opts.size, shapes, board, i, STATES - times);
    }
    if (isSolved(board)) continue;
    const s = solve(opts.size, shapes, board)!;
    const puzzle = { size: opts.size, shapes, start: board, par: s.total };
    if (s.total >= opts.minPar) return puzzle;
    if (!fallback || s.total > fallback.par) fallback = puzzle;
  }
  if (fallback) return fallback;
  // Practically unreachable; plain plus tiles always have a unique solution on these sizes.
  return generate(rng, { ...opts, shapes: ['plus'], minPar: 1 });
}
