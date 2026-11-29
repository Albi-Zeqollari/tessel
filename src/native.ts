/*
 * Everything that only happens inside the Android/iOS app (Capacitor).
 * On the web these functions do nothing or fall back to browser APIs, and the
 * AdMob plugin is loaded lazily so the web bundle stays small.
 */
import { Capacitor } from '@capacitor/core';
import { GAME } from './config';
import { setAdPlaying } from './sound';
import type { RewardResult } from './ads';

export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform(); // 'android' | 'ios' | 'web'

// ---------- Back button, haptics, share ----------

/** Android back button: back through the game's screens, then leave the app. */
export async function initNativeShell() {
  if (!isNative) return;
  const { App } = await import('@capacitor/app');
  await App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else void App.exitApp();
  });
}

export async function haptic(strong = false) {
  if (isNative) {
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
    await Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
    return;
  }
  try {
    navigator.vibrate?.(strong ? 30 : 8);
  } catch {
    /* not supported (iOS Safari) */
  }
}

/** Opens the share sheet. Returns 'copied' when it fell back to the clipboard. */
export async function shareResult(text: string, url: string): Promise<'shared' | 'copied' | 'cancelled'> {
  try {
    if (isNative) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text, url: url || undefined });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ text, url });
      return 'shared';
    }
    await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
    return 'copied';
  } catch {
    return 'cancelled';
  }
}

// ---------- AdMob ----------

type AdMobModule = typeof import('@capacitor-community/admob');

let admob: AdMobModule | null = null;
let canRequestAds = false;
let privacyOptionsRequired = false;
let rewardReady = false;
let interstitialReady = false;
let initPromise: Promise<void> | null = null;

const units = () => (platform === 'ios' ? GAME.ads.admob.ios : GAME.ads.admob.android);

async function preloadReward() {
  if (!admob || !canRequestAds || rewardReady) return;
  try {
    await admob.AdMob.prepareRewardVideoAd({ adId: units().rewarded, isTesting: GAME.ads.admob.testing });
    rewardReady = true;
  } catch {
    rewardReady = false;
  }
}

async function preloadInterstitial() {
  if (!admob || !canRequestAds || interstitialReady) return;
  try {
    await admob.AdMob.prepareInterstitial({ adId: units().interstitial, isTesting: GAME.ads.admob.testing });
    interstitialReady = true;
  } catch {
    interstitialReady = false;
  }
}

/**
 * Starts the Mobile Ads SDK once:
 *  1. Google's consent form (UMP) where the law requires it (EEA, UK, Switzerland...).
 *  2. On iOS, Apple's App Tracking Transparency prompt.
 *  3. Preloads one rewarded and one interstitial ad so they show instantly.
 */
export function initAdMob(): Promise<void> {
  if (!isNative) return Promise.resolve();
  initPromise ??= (async () => {
    try {
      admob = await import('@capacitor-community/admob');
      const { AdMob } = admob;
      await AdMob.initialize({ initializeForTesting: GAME.ads.admob.testing });

      let info = await AdMob.requestConsentInfo();
      if (!info.canRequestAds && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
      canRequestAds = info.canRequestAds;
      privacyOptionsRequired = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';

      if (platform === 'ios') {
        const { status } = await AdMob.trackingAuthorizationStatus();
        if (status === 'notDetermined') await AdMob.requestTrackingAuthorization();
      }
      void preloadReward();
      void preloadInterstitial();
    } catch (err) {
      console.warn('[ads] AdMob init failed', err);
      canRequestAds = false;
    }
  })();
  return initPromise;
}

/** Whether the "Ad privacy" button must be shown (Google requires it where consent applies). */
export const adPrivacyRequired = () => privacyOptionsRequired;

export async function showAdPrivacyOptions() {
  if (!admob) return;
  await admob.AdMob.showPrivacyOptionsForm().catch(() => {});
  const info = await admob.AdMob.requestConsentInfo().catch(() => null);
  if (info) canRequestAds = info.canRequestAds;
}

export async function admobRewarded(): Promise<RewardResult> {
  await initAdMob();
  if (!admob || !canRequestAds) return 'unavailable';
  const { AdMob, RewardAdPluginEvents } = admob;
  if (!rewardReady) await preloadReward();
  if (!rewardReady) return 'unavailable';

  return new Promise<RewardResult>((resolve) => {
    let earned = false;
    let done = false;
    const handles: { remove: () => Promise<void> }[] = [];
    const finish = (result: RewardResult) => {
      if (done) return;
      done = true;
      handles.forEach((h) => void h.remove());
      setAdPlaying(false);
      rewardReady = false;
      void preloadReward();
      resolve(result);
    };
    void (async () => {
      handles.push(await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (earned = true)));
      handles.push(await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => finish(earned ? 'rewarded' : 'dismissed')));
      handles.push(await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => finish('unavailable')));
      setAdPlaying(true);
      // Resolves when the reward is earned; dismissal is reported by the listener above.
      AdMob.showRewardVideoAd()
        .then(() => (earned = true))
        // If it rejects (closed early), give the Dismissed/FailedToShow events a moment to report first.
        .catch(() => window.setTimeout(() => finish(earned ? 'rewarded' : 'dismissed'), 400));
    })();
  });
}

export async function admobInterstitial(): Promise<void> {
  await initAdMob();
  if (!admob || !canRequestAds || !interstitialReady) {
    void preloadInterstitial();
    return; // never make the player wait for an ad that isn't ready
  }
  const { AdMob, InterstitialAdPluginEvents } = admob;
  await new Promise<void>((resolve) => {
    let done = false;
    const handles: { remove: () => Promise<void> }[] = [];
    const finish = () => {
      if (done) return;
      done = true;
      handles.forEach((h) => void h.remove());
      setAdPlaying(false);
      interstitialReady = false;
      void preloadInterstitial();
      resolve();
    };
    void (async () => {
      handles.push(await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finish));
      handles.push(await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finish));
      setAdPlaying(true);
      AdMob.showInterstitial().catch(finish);
    })();
  });
}
