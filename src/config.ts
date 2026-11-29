/*
 * Game settings: everything you would tune without touching the game logic.
 */

export type AdProviderName = 'demo' | 'h5' | 'none';

export const GAME = {
  name: 'Tessel',
  languages: ['en', 'es', 'pt', 'fr', 'de', 'it', 'sq'] as const,
  defaultLang: 'en' as const,

  /** Hints a new player starts with. */
  startHints: 3,
  /** Hints for solving the daily puzzle. */
  dailyHintReward: 1,
  /** Daily puzzle #1 is on this date. */
  dailyEpoch: '2026-11-29',
  /** Link added to shared results. Empty: the web page's own address (in the app: no link). Set it to the store page later. */
  shareUrl: 'https://albi-zeqollari.github.io/tessel/',

  ads: {
    /**
     * 'demo': a labelled placeholder (no network, no tracking). Use it for the demo and for development.
     * 'h5':   Google AdSense "H5 Games Ads" (Ad Placement API) on the web. Needs an approved AdSense
     *         account and a Google-certified consent banner (CMP) for EEA/UK/Swiss visitors.
     * 'none': no ads at all (for example a paid "no ads" build).
     * In the Android/iOS app, ads come from AdMob instead (see README → "Publish as an app").
     */
    provider: 'demo' as AdProviderName,
    /**
     * Inside the Android/iOS app, AdMob is always used. The ids below are Google's public
     * TEST ids: they show "Test ad" banners and pay nothing. Replace them with your own
     * AdMob app and ad unit ids (README → "Go live with real ads") and set testing: false.
     * The AdMob APP id must also be set in android/app/src/main/res/values/strings.xml
     * and ios/App/App/Info.plist.
     */
    admob: {
      testing: true,
      android: {
        rewarded: 'ca-app-pub-3940256099942544/5224354917',
        interstitial: 'ca-app-pub-3940256099942544/1033173712',
      },
      ios: {
        rewarded: 'ca-app-pub-3940256099942544/1712485313',
        interstitial: 'ca-app-pub-3940256099942544/4411468910',
      },
    },
    /** AdSense publisher id for 'h5', e.g. 'ca-pub-1234567890123456'. */
    h5Client: '',
    /** Google's test mode for 'h5': shows test ads. Set false only after approval. */
    h5TestMode: true,
    /** Hints granted for watching a rewarded ad. */
    rewardHints: 2,
    /** Show an interstitial every N completed levels... */
    interstitialEvery: 4,
    /** ...but never before this level (let new players get hooked first). */
    interstitialFromLevel: 8,
  },
};

export type GameConfig = typeof GAME;
