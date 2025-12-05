import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Provide API base globally for API layer (configure via VITE_API_BASE; fallback to current origin)
const apiBase =
  (import.meta as any).env?.VITE_API_BASE ||
  (typeof window !== 'undefined' ? window.location.origin : '');
(globalThis as any).__API_BASE__ = apiBase;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
