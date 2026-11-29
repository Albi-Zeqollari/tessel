import { useEffect, useState } from 'react';
import { GAME } from '../config';
import { LANG_NAMES, type Lang } from '../i18n';
import { useLang } from '../lang';
import { adPrivacyRequired, initAdMob, isNative, showAdPrivacyOptions } from '../native';
import { dailyIndex, todayIso, useProgress } from '../progress';
import { HowToDialog } from './HowTo';
import { BulbIcon, CalendarIcon, GridIcon, HelpIcon, PlayIcon, SoundIcon } from './Icons';

interface Props {
  onPlay: (level: number) => void;
  onDaily: (date: string) => void;
  onLevels: () => void;
}

/** Animated logo: a 3×3 board whose tiles keep cycling through the colours. */
function Logo() {
  return (
    <div className="logo" aria-hidden="true">
      {[2, 1, 0, 1, 0, 2, 0, 2, 1].map((s, i) => (
        <span key={i} className={`logo-tile s${s}`} style={{ animationDelay: `${i * -0.45}s` }} />
      ))}
    </div>
  );
}

export function Home({ onPlay, onDaily, onLevels }: Props) {
  const { t, lang, setLang } = useLang();
  const { progress, streak, setSound, markHowToSeen } = useProgress();
  const [howTo, setHowTo] = useState(false);
  // Where ad consent applies (EEA, UK...), Google requires a way to change the choice later.
  const [showAdPrivacy, setShowAdPrivacy] = useState(false);
  useEffect(() => {
    if (isNative) void initAdMob().then(() => setShowAdPrivacy(adPrivacyRequired()));
  }, []);
  const today = todayIso();
  const dailyDone = !!progress.daily[today];
  const current = progress.unlocked;

  return (
    <div className="home">
      <div className="home-hero">
        <Logo />
        <h1 className="brand">{GAME.name}</h1>
        <p className="tagline">{t('home.tagline')}</p>
      </div>

      <div className="home-menu">
        <button
          type="button"
          className="btn btn-primary btn-xl"
          onClick={() => {
            markHowToSeen();
            onPlay(current);
          }}
        >
          <PlayIcon />
          <span>
            {t('home.play')}
            <small>{t('home.level', { n: current })}</small>
          </span>
        </button>

        <button type="button" className={dailyDone ? 'daily-card is-done' : 'daily-card'} onClick={() => onDaily(today)}>
          <span className="daily-icon">
            <CalendarIcon />
          </span>
          <span className="daily-text">
            <strong>
              {t('home.daily')} <span className="muted">#{dailyIndex(today)}</span>
            </strong>
            <span className="muted">{dailyDone ? t('home.dailyDone') : t('home.dailyNew')}</span>
          </span>
          {streak > 0 && (
            <span className="streak" title={t('home.streak', { n: streak })}>
              🔥 {streak}
            </span>
          )}
        </button>

        <div className="home-row">
          <button type="button" className="btn btn-ghost" onClick={onLevels}>
            <GridIcon /> {t('home.levels')}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setHowTo(true)}>
            <HelpIcon /> {t('home.howTo')}
          </button>
        </div>
      </div>

      <footer className="home-footer">
        <span className="hint-count" title={t('home.hints', { n: progress.hints })}>
          <BulbIcon /> {progress.hints}
        </span>
        <button
          type="button"
          className="icon-btn"
          aria-pressed={progress.sound}
          aria-label={t('home.sound')}
          title={t('home.sound')}
          onClick={() => setSound(!progress.sound)}
        >
          <SoundIcon on={progress.sound} />
        </button>
        <label className="lang-select">
          <span className="visually-hidden">{t('home.language')}</span>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            {GAME.languages.map((l) => (
              <option key={l} value={l}>
                {LANG_NAMES[l]}
              </option>
            ))}
          </select>
        </label>
        <a href="privacy.html">{t('home.privacy')}</a>
        {showAdPrivacy && (
          <button type="button" className="link-btn" onClick={() => void showAdPrivacyOptions()}>
            {t('home.adPrivacy')}
          </button>
        )}
      </footer>

      {howTo && (
        <HowToDialog
          onClose={() => {
            setHowTo(false);
            markHowToSeen();
          }}
        />
      )}
    </div>
  );
}
