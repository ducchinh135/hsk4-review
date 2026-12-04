import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/index.css';
import { initStore } from './store.js';

// Signed-in learners keep nothing in the browser: find out who is signed in and load their saved
// preferences before the first render, because pages read them when they mount.
initStore().then(() =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
  )
);

// The service worker only handles study-reminder pushes (no caching).
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
