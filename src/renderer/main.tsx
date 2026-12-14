import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';
import { setupWebApiPolyfill } from './utils/webApiPolyfill';

// Ensure window.api is available in both Electron and Web browser modes
setupWebApiPolyfill();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

