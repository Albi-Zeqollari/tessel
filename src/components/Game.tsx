import { useEffect, useMemo, useRef, useState } from 'react';
import { useAds } from '../ads';
import { GAME } from '../config';
import { hint, isSolved, tap, type Shape } from '../engine';
import { useLang } from '../lang';
import { dailyPuzzle, levelPuzzle, newShapesAt } from '../levels';
import { dailyIndex, starsFor, useProgress } from '../progress';
import { haptic, playHint, playTap, playUndo, playWin } from '../sound';
import { Board } from './Board';
import { Dialog, Toast } from './Dialog';
import { HowToDialog } from './HowTo';
import { BackIcon, BulbIcon, HelpIcon, RestartIcon, ShapeGlyph, Stars, UndoIcon } from './Icons';
import { WinDialog } from './WinDialog';

export type GameMode = { kind: 'level'; level: number } | { kind: 'daily'; date: string };

interface Props {
  mode: GameMode;
  onExit: () => void;
  onNextLevel: (level: number) => void;
}

type Modal = 'none' | 'noHints' | 'newTile' | 'howTo' | 'win';

export function Game({ mode, onExit, onNextLevel }: Props) {
  const { t } = useLang();
  const ads = useAds();
  const { progress, completeLevel, completeDaily, spendHint, addHints, takeInterstitialSlot } = useProgress();

  const puzzle = useMemo(() => (mode.kind === 'daily' ? dailyPuzzle(mode.date) : levelPuzzle(mode.level)), [mode]);
  const level = mode.kind === 'level' ? mode.level : 0;
  const newShapes: Shape[] = useMemo(() => (level ? newShapesAt(level) : []), [level]);

  const [history, setHistory] = useState<number[][]>([puzzle.start]);
  // Level 1 shows a free hint so the very first tap is obvious.
  const [hintIndex, setHintIndex] = useState<number | null>(level === 1 ? hint(puzzle.size, puzzle.shapes, puzzle.start) : null);
  const [lastTap, setLastTap] = useState<{ i: number; id: number } | null>(null);
  const [won, setWon] = useState(false);
  const [modal, setModal] = useState<Modal>(newShapes.length > 0 && !progress.stars[level] ? 'newTile' : 'none');
  const [toast, setToast] = useState<string | null>(null);
  const tapId = useRef(0);
  const winTimer = useRef<number | undefined>(undefined);

  const board = history[history.length - 1];
  const taps = history.length - 1;
  const liveStars = starsFor(taps, puzzle.par);
  const label = mode.kind === 'daily' ? t('game.daily', { n: dailyIndex(mode.date) }) : t('game.level', { n: level });

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);
  useEffect(() => () => window.clearTimeout(winTimer.current), []);

  function onTap(i: number) {
    if (won) return;
    const next = tap(puzzle.size, puzzle.shapes, board, i);
    setHistory((h) => [...h, next]);
    setLastTap({ i, id: ++tapId.current });
    setHintIndex(null);
    void haptic();
    if (isSolved(next)) {
      setWon(true);
      playWin();
      void haptic(true);
      if (mode.kind === 'daily') completeDaily(mode.date, taps + 1, puzzle.par);
      else completeLevel(level, taps + 1, puzzle.par);
      winTimer.current = window.setTimeout(() => setModal('win'), 1100);
    } else {
      playTap(next.filter((v) => v === 0).length / next.length);
    }
  }

  function undo() {
    if (taps === 0 || won) return;
    setHistory((h) => h.slice(0, -1));
    setHintIndex(null);
    setLastTap(null);
    playUndo();
  }

  function restart() {
    window.clearTimeout(winTimer.current);
    setHistory([puzzle.start]);
    setHintIndex(null);
    setLastTap(null);
    setWon(false);
    setModal('none');
  }

  function showHint() {
    if (won || hintIndex !== null) return;
    if (!spendHint()) {
      setModal('noHints');
      return;
    }
    setHintIndex(hint(puzzle.size, puzzle.shapes, board));
    playHint();
  }

  async function watchAdForHints() {
    setModal('none');
    const result = await ads.rewarded('hint');
    if (result === 'rewarded') {
      addHints(GAME.ads.rewardHints);
      setToast(t('game.gotHints', { n: GAME.ads.rewardHints }));
    } else if (result === 'unavailable') {
      addHints(1);
      setToast(t('noHints.unavailable'));
    }
  }

  async function next() {
    setModal('none');
    if (takeInterstitialSlot(level)) await ads.interstitial('next-level');
    onNextLevel(level + 1);
  }

  const tutorial =
    level === 1 ? t('game.tutorial1') : level === 2 ? t('game.tutorial2') : level >= 3 && level <= 5 ? t('game.previewTip') : null;

  return (
    <div className="game">
      <header className="game-top">
        <button type="button" className="icon-btn" onClick={onExit} aria-label={t('game.menu')} title={t('game.menu')}>
          <BackIcon />
        </button>
        <h1 className="game-title">{label}</h1>
        <button type="button" className="icon-btn" onClick={() => setModal('howTo')} aria-label={t('home.howTo')} title={t('home.howTo')}>
          <HelpIcon />
        </button>
      </header>

      <div className="scoreline">
        <div className="score">
          <span className="score-num">{taps}</span>
          <span className="score-label">{t('game.taps')}</span>
        </div>
        <Stars n={liveStars} size={22} label={t('levels.stars', { n: liveStars })} />
        <div className="score">
          <span className="score-num">{puzzle.par}</span>
          <span className="score-label">{t('game.fewest')}</span>
        </div>
      </div>

      <p className="goal">
        <span className="goal-swatch" aria-hidden="true" /> {tutorial ?? t('game.goal')}
      </p>

      <Board
        size={puzzle.size}
        shapes={puzzle.shapes}
        board={board}
        onTap={onTap}
        hintIndex={hintIndex}
        lastTap={lastTap}
        won={won}
      />

      <nav className="game-actions" aria-label={label}>
        <button type="button" className="action" onClick={undo} disabled={taps === 0 || won}>
          <UndoIcon />
          <span>{t('game.undo')}</span>
        </button>
        <button type="button" className="action" onClick={restart} disabled={taps === 0 && !won}>
          <RestartIcon />
          <span>{t('game.restart')}</span>
        </button>
        <button
          type="button"
          className="action action-hint"
          onClick={showHint}
          disabled={won}
          aria-label={`${t('game.hint')} · ${t('game.hintsLeft', { n: progress.hints })}`}
        >
          <BulbIcon />
          <span>{t('game.hint')}</span>
          <b className="badge" aria-hidden="true">
            {progress.hints > 0 ? progress.hints : '+'}
          </b>
        </button>
      </nav>

      <Toast message={toast} />

      {modal === 'noHints' && (
        <Dialog label={t('noHints.title')} onClose={() => setModal('none')}>
          <div className="sheet-icon">
            <BulbIcon />
          </div>
          <h2>{t('noHints.title')}</h2>
          <p className="muted">{t('noHints.body', { n: GAME.ads.rewardHints })}</p>
          <div className="sheet-actions">
            <button type="button" className="btn btn-primary" onClick={watchAdForHints}>
              {t('noHints.watch')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setModal('none')}>
              {t('noHints.cancel')}
            </button>
          </div>
        </Dialog>
      )}

      {modal === 'newTile' && (
        <Dialog label={t('game.newTile')} onClose={() => setModal('none')}>
          <h2>{t('game.newTile')}</h2>
          <ul className="shape-list">
            {newShapes.map((s) => (
              <li key={s}>
                <span className="tile s1 tile-demo" aria-hidden="true">
                  <span className="tile-glyph">
                    <ShapeGlyph shape={s} />
                  </span>
                </span>
                <span>{t(`shape.${s}`)}</span>
              </li>
            ))}
          </ul>
          <div className="sheet-actions">
            <button type="button" className="btn btn-primary" onClick={() => setModal('none')}>
              {t('how.ok')}
            </button>
          </div>
        </Dialog>
      )}

      {modal === 'howTo' && <HowToDialog onClose={() => setModal('none')} />}

      {modal === 'win' && (
        <WinDialog
          mode={mode}
          label={label}
          taps={taps}
          par={puzzle.par}
          best={mode.kind === 'level' ? progress.best[level] : progress.daily[mode.date]?.taps}
          onNext={next}
          onReplay={restart}
          onMenu={onExit}
        />
      )}
    </div>
  );
}
