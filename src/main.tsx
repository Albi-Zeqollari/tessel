import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AdsProvider } from './ads';
import { App } from './App';
import { LangProvider } from './lang';
import { initNativeShell, isNative } from './native';
import { ProgressProvider } from './progress';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider>
      <ProgressProvider>
        <AdsProvider>
          <App />
        </AdsProvider>
      </ProgressProvider>
    </LangProvider>
  </StrictMode>,
);

void initNativeShell();

// Offline play and "Add to Home screen" (PWA). Production only, so dev reloads stay fresh.
// Skipped inside the Capacitor app, which already ships every file.
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:' && !isNative) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline support is a bonus */
    });
  });
}
