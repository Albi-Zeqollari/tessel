import { useState } from 'react';
import { GAME } from '../config';
import { useLang } from '../lang';
import { starsFor } from '../progress';
import { Dialog } from './Dialog';
import type { GameMode } from './Game';
import { ShareIcon, Stars } from './Icons';

interface Props {
  mode: GameMode;
  label: string;
  taps: number;
  par: number;
  best: number | undefined;
  onNext: () => void;
  onReplay: () => void;
  onMenu: () => void;
}

export function WinDialog({ mode, label, taps, par, best, onNext, onReplay, onMenu }: Props) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const stars = starsFor(taps, par);

  async function share() {
    const url = `${window.location.origin}${window.location.pathname}`;
    const text = t('share.text', { label, stars: '★'.repeat(stars) + '☆'.repeat(3 - stars), taps, par });
    try {
      if (navigator.share) {
        await navigator.share({ text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
    } catch {
      /* the player cancelled the share sheet */
    }
  }

  return (
    <Dialog label={t('win.title')} onClose={onMenu} className="win">
      <Stars n={stars} size={44} label={t('levels.stars', { n: stars })} />
      <h2>{t('win.title')}</h2>
      <p className="win-result">{taps <= par ? t('win.perfect') : t('win.result', { taps, par })}</p>
      {best !== undefined && best < taps && <p className="muted">{t('win.best', { n: best })}</p>}
      {mode.kind === 'daily' && <p className="muted">{t('win.daily', { n: GAME.dailyHintReward })}</p>}

      <div className="sheet-actions">
        {mode.kind === 'level' ? (
          <button type="button" className="btn btn-primary btn-lg" onClick={onNext} autoFocus>
            {t('win.next')}
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-lg" onClick={share} autoFocus>
            <ShareIcon /> {copied ? t('win.copied') : t('win.share')}
          </button>
        )}
        <div className="sheet-row">
          <button type="button" className="btn btn-ghost" onClick={onReplay}>
            {t('win.replay')}
          </button>
          {mode.kind === 'level' ? (
            <button type="button" className="btn btn-ghost" onClick={share}>
              <ShareIcon /> {copied ? t('win.copied') : t('win.share')}
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={onMenu}>
              {t('win.menu')}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
