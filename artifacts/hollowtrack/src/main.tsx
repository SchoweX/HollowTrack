import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';

import App from './App';

import './index.css';
import './night.css';

createRoot(document.getElementById('root')!).render(<App />);


/* HOLLOWTRACK_SERVICE_WORKER */
if ("serviceWorker" in navigator && import.meta.env.PROD && !Capacitor.isNativePlatform()) {
  window.addEventListener("load", () => {
    const base = import.meta.env.BASE_URL;
    navigator.serviceWorker.register(`${base}service-worker.js`, {
      scope: base,
    });
  });
}
