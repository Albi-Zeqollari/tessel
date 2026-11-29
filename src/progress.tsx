import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GAME } from './config';

/*
 * Player progress, kept on the device (localStorage). No account, no server.
 * In the Capacitor app the same storage lives inside the app's own web view.
 */

export interface DailyResult {
  taps: number;
  stars: number;
}

export interface Progress {
  /** Highest level the player may open. */
  unlocked: number;
  stars: Record<number, number>;
  best: Record<number, number>;
  hints: number;
  sound: boolean;
  daily: Record<string, DailyResult>;
  streak: { last: string; count: number };
  /** Levels completed since the last interstitial ad. */
  sinceAd: number;
  seenHowTo: boolean;
}

const KEY = 'tessel:progress:v1';

const initial: Progress = {
  unlocked: 1,
  stars: {},
  best: {},
  hints: GAME.startHints,
  sound: true,
  daily: {},
  streak: { last: '', count: 0 },
  sinceAd: 0,
  seenHowTo: false,
};

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial, ...(JSON.parse(raw) as Partial<Progress>) };
  } catch {
    /* blocked or corrupt storage: start fresh */
  }
  return initial;
}

/** Local calendar date as YYYY-MM-DD (the daily puzzle changes at the player's midnight). */
export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const dayNumber = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);

/** Daily puzzle number: #1 on GAME.dailyEpoch. */
export const dailyIndex = (iso: string) => dayNumber(iso) - dayNumber(GAME.dailyEpoch) + 1;

/** Stars: 3 at the fewest possible taps, 2 within a small margin, else 1. */
export function starsFor(taps: number, par: number): number {
  if (taps <= par) return 3;
  if (taps <= par + Math.max(2, Math.ceil(par / 2))) return 2;
  return 1;
}

interface ProgressContextValue {
  progress: Progress;
  completeLevel: (level: number, taps: number, par: number) => void;
  completeDaily: (date: string, taps: number, par: number) => void;
  /** Current streak, 0 if the chain is broken (yesterday not solved). */
  streak: number;
  addHints: (n: number) => void;
  /** Uses one hint; false when none are left. */
  spendHint: () => boolean;
  setSound: (on: boolean) => void;
  markHowToSeen: () => void;
  /** Counts a completion and says whether an interstitial is due now (and resets the counter). */
  takeInterstitialSlot: (level: number) => boolean;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      /* progress just won't persist */
    }
  }, [progress]);

  const completeLevel = useCallback((level: number, taps: number, par: number) => {
    const stars = starsFor(taps, par);
    setProgress((p) => ({
      ...p,
      unlocked: Math.max(p.unlocked, level + 1),
      stars: { ...p.stars, [level]: Math.max(p.stars[level] ?? 0, stars) },
      best: { ...p.best, [level]: Math.min(p.best[level] ?? Infinity, taps) },
    }));
  }, []);

  const completeDaily = useCallback((date: string, taps: number, par: number) => {
    const stars = starsFor(taps, par);
    setProgress((p) => {
      const prev = p.daily[date];
      const first = !prev;
      const better = !prev || taps < prev.taps;
      let streak = p.streak;
      if (first) {
        const consecutive = p.streak.last && dayNumber(date) - dayNumber(p.streak.last) === 1;
        streak = { last: date, count: consecutive ? p.streak.count + 1 : 1 };
      }
      return {
        ...p,
        daily: better ? { ...p.daily, [date]: { taps, stars } } : p.daily,
        streak,
        hints: first ? p.hints + GAME.dailyHintReward : p.hints,
      };
    });
  }, []);

  const addHints = useCallback((n: number) => setProgress((p) => ({ ...p, hints: p.hints + n })), []);

  const spendHint = useCallback(() => {
    if (progress.hints <= 0) return false;
    setProgress((p) => ({ ...p, hints: Math.max(0, p.hints - 1) }));
    return true;
  }, [progress.hints]);

  const setSound = useCallback((on: boolean) => setProgress((p) => ({ ...p, sound: on })), []);
  const markHowToSeen = useCallback(() => setProgress((p) => ({ ...p, seenHowTo: true })), []);

  const takeInterstitialSlot = useCallback(
    (level: number) => {
      const due = level >= GAME.ads.interstitialFromLevel && progress.sinceAd + 1 >= GAME.ads.interstitialEvery;
      setProgress((p) => ({ ...p, sinceAd: due ? 0 : p.sinceAd + 1 }));
      return due;
    },
    [progress.sinceAd],
  );

  const today = todayIso();
  const streak =
    progress.streak.last && dayNumber(today) - dayNumber(progress.streak.last) <= 1 ? progress.streak.count : 0;

  const value = useMemo(
    () => ({ progress, completeLevel, completeDaily, streak, addHints, spendHint, setSound, markHowToSeen, takeInterstitialSlot }),
    [progress, completeLevel, completeDaily, streak, addHints, spendHint, setSound, markHowToSeen, takeInterstitialSlot],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>');
  return ctx;
}
