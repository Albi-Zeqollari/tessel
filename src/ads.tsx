import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { GAME } from './config';
import { useLang } from './lang';
import { admobInterstitial, admobRewarded, initAdMob, isNative } from './native';
import { setAdPlaying } from './sound';

/*
 * One ad interface for the whole game, with swappable providers:
 *   - demo: a labelled placeholder overlay (no network, no tracking)
 *   - h5:   Google AdSense H5 Games Ads (Ad Placement API: adBreak / adConfig) on the web
 *   - none: no ads
 * Inside the Android/iOS app, AdMob is used instead (src/native.ts).
 *
 * rewarded() resolves to:
 *   'rewarded'    the player watched the whole ad: give the reward
 *   'dismissed'   the player closed it early: no reward
 *   'unavailable' no ad could be shown: be generous (the game gives a smaller reward)
 */

export type RewardResult = 'rewarded' | 'dismissed' | 'unavailable';

interface AdsContextValue {
  rewarded: (placement: string) => Promise<RewardResult>;
  interstitial: (placement: string) => Promise<void>;
}

const AdsContext = createContext<AdsContextValue | null>(null);

// ---------- Google H5 Games Ads ----------

interface PlacementInfo {
  breakStatus: string;
}
interface AdBreakOptions {
  type: 'reward' | 'next' | 'start' | 'pause' | 'browse';
  name: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (info: PlacementInfo) => void;
}
declare global {
  interface Window {
    adsbygoogle?: unknown[];
    adBreak?: (o: AdBreakOptions) => void;
    adConfig?: (o: Record<string, unknown>) => void;
  }
}

function loadH5(): boolean {
  if (!GAME.ads.h5Client) {
    console.warn('[ads] provider "h5" needs GAME.ads.h5Client');
    return false;
  }
  if (window.adBreak) return true;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(GAME.ads.h5Client)}`;
  if (GAME.ads.h5TestMode) s.dataset.adbreakTest = 'on';
  s.dataset.adFrequencyHint = '60s';
  document.head.appendChild(s);
  window.adsbygoogle = window.adsbygoogle || [];
  window.adBreak = window.adConfig = (o: object) => {
    window.adsbygoogle!.push(o);
  };
  window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
  return true;
}

function h5Rewarded(name: string): Promise<RewardResult> {
  return new Promise((resolve) => {
    let result: RewardResult = 'unavailable';
    window.adBreak!({
      type: 'reward',
      name,
      beforeAd: () => setAdPlaying(true),
      afterAd: () => setAdPlaying(false),
      // Called only when an ad is ready. The player already asked for it, so show it straight away.
      beforeReward: (showAdFn) => showAdFn(),
      adViewed: () => (result = 'rewarded'),
      adDismissed: () => (result = 'dismissed'),
      adBreakDone: () => {
        setAdPlaying(false);
        resolve(result);
      },
    });
  });
}

function h5Interstitial(name: string): Promise<void> {
  return new Promise((resolve) => {
    window.adBreak!({
      type: 'next',
      name,
      beforeAd: () => setAdPlaying(true),
      afterAd: () => setAdPlaying(false),
      adBreakDone: () => {
        setAdPlaying(false);
        resolve();
      },
    });
  });
}

// ---------- Demo overlay ----------

interface DemoRequest {
  kind: 'reward' | 'interstitial';
  done: (result: RewardResult) => void;
}

const DEMO_SECONDS = { reward: 5, interstitial: 3 };

function DemoAd({ request }: { request: DemoRequest }) {
  const { t } = useLang();
  const [left, setLeft] = useState(DEMO_SECONDS[request.kind]);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    setAdPlaying(true);
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => {
      window.clearInterval(id);
      setAdPlaying(false);
    };
  }, []);

  const finished = left === 0;
  const close = () => request.done(request.kind === 'reward' ? (finished ? 'rewarded' : 'dismissed') : 'rewarded');
  // Interstitials can only be closed after the countdown; rewarded ads any time (without reward).
  const canClose = request.kind === 'reward' || finished;

  return (
    <dialog
      ref={ref}
      className="ad-demo"
      aria-label={t('ad.label')}
      onCancel={(e) => {
        e.preventDefault();
        if (canClose) close();
      }}
    >
      <p className="ad-tag">{t('ad.label')}</p>
      <div className="ad-screen" aria-hidden="true">
        <div className="ad-bars">
          <span />
          <span />
          <span />
        </div>
      </div>
      <h2>{t('ad.demoTitle')}</h2>
      <p className="muted">{t('ad.demoBody')}</p>
      <div className="ad-progress" aria-hidden="true">
        <span style={{ animationDuration: `${DEMO_SECONDS[request.kind]}s` }} />
      </div>
      <button type="button" className="btn btn-primary" disabled={!canClose} onClick={close}>
        {request.kind === 'reward'
          ? finished
            ? t('ad.close')
            : t('ad.closeEarly')
          : finished
            ? t('ad.close')
            : t('ad.skipIn', { s: left })}
      </button>
      {request.kind === 'reward' && !finished && <p className="ad-countdown">{t('ad.rewardIn', { s: left })}</p>}
    </dialog>
  );
}

export function AdsProvider({ children }: { children: ReactNode }) {
  const [demo, setDemo] = useState<DemoRequest | null>(null);
  const h5Ready = useRef(false);

  useEffect(() => {
    if (isNative) void initAdMob();
    else if (GAME.ads.provider === 'h5') h5Ready.current = loadH5();
  }, []);

  const showDemo = useCallback(
    (kind: DemoRequest['kind']) =>
      new Promise<RewardResult>((resolve) =>
        setDemo({
          kind,
          done: (result) => {
            setDemo(null);
            resolve(result);
          },
        }),
      ),
    [],
  );

  const value = useMemo<AdsContextValue>(
    () => ({
      rewarded: async (placement) => {
        if (isNative) return admobRewarded();
        if (GAME.ads.provider === 'demo') return showDemo('reward');
        if (GAME.ads.provider === 'h5' && h5Ready.current) return h5Rewarded(placement);
        return 'unavailable';
      },
      interstitial: async (placement) => {
        if (isNative) return admobInterstitial();
        if (GAME.ads.provider === 'demo') await showDemo('interstitial');
        else if (GAME.ads.provider === 'h5' && h5Ready.current) await h5Interstitial(placement);
      },
    }),
    [showDemo],
  );

  return (
    <AdsContext.Provider value={value}>
      {children}
      {demo && <DemoAd request={demo} />}
    </AdsContext.Provider>
  );
}

export function useAds(): AdsContextValue {
  const ctx = useContext(AdsContext);
  if (!ctx) throw new Error('useAds must be used inside <AdsProvider>');
  return ctx;
}
