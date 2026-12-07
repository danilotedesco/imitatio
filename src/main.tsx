import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { UpgradeGate } from './ui/screens/UpgradeGate';
import './styles/app.css';
import { registerServiceWorker } from './pwa';
import { olderLibraryVersion } from './storage/legacy';

const root = createRoot(document.getElementById('root')!);
const showApp = () =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

// A library made by an older version is upgraded on first use, which cannot be undone.
// Offer a backup first; the app (which opens and upgrades the library) starts only after "Continue".
olderLibraryVersion().then(
  (v) =>
    v
      ? root.render(
          <StrictMode>
            <UpgradeGate fromVersion={v} onContinue={showApp} />
          </StrictMode>,
        )
      : showApp(),
  showApp,
);

// Offline support: register the service worker generated at build time (prompts before updating).
registerServiceWorker();
