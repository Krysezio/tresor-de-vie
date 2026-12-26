import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App, { loadLocal, type Saved } from './App';
import { autoUnlockFamily } from './ui/family';

autoUnlockFamily();

let started = false;

function start(data?: unknown) {
  if (started) return;
  started = true;
  const saved = data && typeof data === 'object' && 'stage' in data ? (data as Saved) : loadLocal();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App saved={saved} />
    </StrictMode>,
  );
}

// Reprend une partie en cours après une mise à jour de la page si la visionneuse la fournit,
// mais ne dépend jamais d'elle pour démarrer : sans réponse rapide, le jeu démarre tout de suite.
const hot = window.claude?.hot;
try {
  if (hot?.ready) hot.ready((d) => start(d));
} catch {
  /* visionneuse absente ou différente */
}
setTimeout(() => start(hot?.data), 150);

// Appli installable : le service worker garde le jeu sur le téléphone (hors visionneuse Claude)
if ('serviceWorker' in navigator && !('Capacitor' in window) && location.protocol === 'https:' && !/claude\.ai|claudeusercontent/.test(location.hostname)) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
