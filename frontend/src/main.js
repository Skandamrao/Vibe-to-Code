/* ──────────────────────────────────────────────────────────
   main.js  –  Application entry point
   Imports global styles and bootstraps the app.
   ────────────────────────────────────────────────────────── */

// ─── Global Styles (order matters) ───────────────────────
import '@/styles/variables.css';
import '@/assets/styles/globals.css';
import '@/styles/layout.css';

// ─── Boot App ────────────────────────────────────────────
import { App } from '@/app.js';

const root = document.getElementById('app');

if (!root) {
    throw new Error(
        'Root element #app not found. Make sure public/index.html contains <div id="app"></div>.'
    );
}

App(root);
