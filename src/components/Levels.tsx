import { useEffect, useRef } from 'react';
import { useLang } from '../lang';
import { useProgress } from '../progress';
import { BackIcon, LockIcon, Stars } from './Icons';

const COLS = 5;

export function Levels({ onPlay, onBack }: { onPlay: (level: number) => void; onBack: () => void }) {
  const { t } = useLang();
  const { progress } = useProgress();
  const current = progress.unlocked;
  // Levels are endless: show everything unlocked plus a few locked rows ahead.
  const total = Math.max(30, Math.ceil((current + 10) / COLS) * COLS);
  const currentRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' });
  }, []);

  return (
    <div className="levels">
      <header className="game-top">
        <button type="button" className="icon-btn" onClick={onBack} aria-label={t('levels.back')} title={t('levels.back')}>
          <BackIcon />
        </button>
        <h1 className="game-title">{t('levels.title')}</h1>
        <span className="icon-btn-spacer" />
      </header>
      <ol className="level-grid">
        {Array.from({ length: total }, (_, k) => {
          const n = k + 1;
          const locked = n > current;
          const stars = progress.stars[n] ?? 0;
          return (
            <li key={n}>
              <button
                ref={n === current ? currentRef : undefined}
                type="button"
                className={'level-btn' + (locked ? ' is-locked' : '') + (n === current ? ' is-current' : '')}
                disabled={locked}
                onClick={() => onPlay(n)}
                aria-label={
                  locked
                    ? `${t('game.level', { n })}, ${t('levels.locked')}`
                    : `${t('game.level', { n })}, ${t('levels.stars', { n: stars })}`
                }
              >
                {locked ? <LockIcon /> : <span className="level-num">{n}</span>}
                {!locked && <Stars n={stars} size={12} />}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
