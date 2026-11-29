import type { CapacitorConfig } from '@capacitor/cli';

/*
 * Native app wrapper (Android + iOS) around the same web build in dist/.
 * appId is the store identity: choose it before the first upload, it can never change afterwards.
 */
const config: CapacitorConfig = {
  appId: 'com.albizeqollari.tessel',
  appName: 'Tessel',
  webDir: 'dist',
  backgroundColor: '#0d1024',
  android: {
    backgroundColor: '#0d1024',
  },
  ios: {
    backgroundColor: '#0d1024',
    contentInset: 'never',
  },
  plugins: {
    SystemBars: {
      // Light icons on the dark game background; insets reach CSS as --safe-area-inset-*.
      style: 'DARK',
      insetsHandling: 'css',
    },
  },
};

export default config;
