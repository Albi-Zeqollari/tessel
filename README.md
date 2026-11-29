# Tessel: colour puzzle game (web, Android, iOS)

Tap a tile and it and its pattern of neighbours shift colour (gold → teal →
violet → gold). The goal is to turn the whole board gold. The symbol on each
tile shows which tiles it changes.

**Features**

- Endless levels, generated the same on every device.
- A daily puzzle with a streak and a share button.
- In 7 languages (en, es, pt, fr, de, it, sq).
- Ads: rewarded videos for hints, plus an occasional interstitial.

**How it's built**

- React, Vite and TypeScript.
- The same code runs as a website (installable as a PWA) and, through
  Capacitor, as a native Android and iOS app.

## The puzzle engine

Each tap adds 1 (mod 3) to a fixed set of tiles, so the order of taps doesn't
matter. Solving is a linear system over GF(3) (`src/engine.ts`). That gives
three things:

- **Always solvable:** every level is built backwards from a hidden solution.
- **True par:** the fewest-taps number is exact (the solver searches the null
  space).
- **Correct hints:** the hint is the next tile on an optimal route from
  wherever the player is.

`npm test` checks this against brute force and verifies levels 1–200.

Difficulty is set in `src/levels.ts`. New tile types appear at levels 6
(diagonal), 11 (row and column) and 21 (ring), each with a short intro.

## Run it

Requires Node 22.12+.

```bash
npm install
npm run dev     # http://localhost:5173 (web, demo ads)
npm test        # engine checks
npm run build   # type-check + production web build into dist/
```

## Settings

`src/config.ts` holds:

- languages
- starting hints and the daily reward
- the date of daily puzzle #1
- the ad provider for the web (`demo`, `h5` or `none`)
- the AdMob ad unit ids
- reward size and interstitial frequency

Inside the app, AdMob is used automatically (`src/native.ts`).

## Native app (Capacitor)

The native projects are in `android/` and `ios/`. They load the web build from
`dist/`.

| Command | What it does |
| --- | --- |
| `npm run app:sync` | Build the web app and copy it into both native projects |
| `npm run android` | Sync, then open Android Studio (press ▶ to run on a phone or emulator) |
| `npm run android:apk` | Sync and build a debug APK: `android/app/build/outputs/apk/debug/app-debug.apk` |
| `npm run android:bundle` | Sync and build the signed release bundle (.aab) for Google Play |
| `npm run ios` | Sync, then open Xcode (choose a simulator or your iPhone, press ▶) |
| `npm run icons` | Regenerate every icon and splash size from `assets/` |

After changing any web code, run `npm run app:sync` (or one of the commands
above) before building the app again.

**Already set up**

- **Ads:** AdMob rewarded and interstitial ads, with Google's consent form
  (UMP) for EEA, UK and Swiss users. On iOS, Apple's tracking prompt follows
  it.
- **Ad privacy:** a button on the home screen to change the ad choice, shown
  where Google requires one.
- **Native behaviour:**
  - the Android back button
  - haptics
  - the native share sheet
  - portrait only on phones
  - layout clear of the notch and system bars
- **Look:** a dark splash screen and the app icon.
- **Android signing:** release signing reads a local
  `android/keystore.properties`, which is git-ignored.

**Toolchain notes**

- Gradle runs on Android Studio's bundled JDK (set in
  `android/gradle.properties`), because Capacitor 8 needs Java 21+.
- iOS uses Swift Package Manager, so no CocoaPods are needed.

## Go live with real ads

The project ships with **Google's public test ids**. They show "Test ad" and
pay nothing. Never click your own real ads, because Google bans accounts for
it.

1. Create an AdMob account at https://admob.google.com and add two apps
   (Android and iOS). Use "not yet published" until the store pages exist.
2. In each app, create two ad units: **Rewarded** and **Interstitial**.
3. Replace the test ids in **four places**:
   - `src/config.ts` → `ads.admob.android` and `ads.admob.ios` (ad unit ids,
     the ones with `/`), and set `testing: false`.
   - `android/app/src/main/res/values/strings.xml` → `admob_app_id` (the
     Android **app** id, the one with `~`).
   - `ios/App/App/Info.plist` → `GADApplicationIdentifier` (the iOS **app**
     id).
   - In `Info.plist`, also add the full `SKAdNetworkItems` list from Google's
     iOS quick-start guide.
4. In AdMob, open **Privacy & messaging** and publish:
   - a **GDPR** message (required for EEA/UK users)
   - an **IDFA explainer** for iOS
5. After the store listing exists, link it in AdMob and add `app-ads.txt` to
   your website.

## Publish on Google Play

1. Pick the final **app id** before the first upload. It's
   `com.albizeqollari.tessel` in `capacitor.config.ts`,
   `android/app/build.gradle` and the iOS project, and it can never change
   afterwards.
2. Create the upload key once, and **back it up**. Losing it means you can't
   update the app:
   ```bash
   cd android
   keytool -genkey -v -keystore tessel-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
   Then create `android/keystore.properties`. It's git-ignored; never commit
   it.
   ```properties
   storeFile=tessel-upload.jks
   storePassword=…
   keyAlias=upload
   keyPassword=…
   ```
3. For every release, raise `versionCode` (+1) and `versionName` in
   `android/app/build.gradle`. Then run `npm run android:bundle`. The output
   is `android/app/build/outputs/bundle/release/app-release.aab`.
4. Set up the Play Console (https://play.google.com/console, $25 once):
   - Create the app and turn on **Play App Signing**.
   - Fill in:
     - store listing
     - screenshots (phone, at least 2)
     - feature graphic (1024×500)
     - privacy policy URL (the hosted `privacy.html`)
     - content rating
     - target audience (13+ keeps ad rules simpler)
     - "Contains ads: yes"
   - Fill in the **data safety** form. The AdMob SDK collects the device ad
     id, approximate location and app interactions for advertising.
5. New personal developer accounts must run a **closed test with at least 12
   testers for 14 days** before production access.

## Publish on the App Store

1. Join the Apple Developer Program ($99 per year). In Xcode, go to Signing &
   Capabilities and choose your team.
2. Set the version and build number. Then choose Product → Archive →
   Distribute → App Store Connect.
3. In App Store Connect, add:
   - screenshots (6.9" iPhone)
   - description and keywords in each language
   - privacy policy URL
   - **App Privacy** answers: identifiers, usage data and advertising data,
     used for third-party advertising
   - the age rating
4. Submit for review. TestFlight lets you install it on your own iPhone
   first.

## Privacy

- **Progress:** saved only on the device (localStorage). There's no account
  and no server.
- **Ads:** the ad SDK processes device identifiers. Consent is collected
  first where the law requires it (GDPR, Albanian Law 124/2024).
- **Policy:** `privacy.html` is a template. Fill in the `[ ]` fields and have
  it reviewed before publishing.

## Known limitations

- **Progress is per device:** no cloud save between phones. Google Play Games
  or iCloud sync would be the next step.
- **No "Remove ads" purchase yet.** RevenueCat or the Capacitor in-app
  purchase plugins are the simplest way to add one.
- **Ad dependency:** the AdMob plugin also pulls in its own `engine` package
  (github.com/webview-native-ui) for native ads. It's declared in the plugin
  itself; check it when you update the plugin.
