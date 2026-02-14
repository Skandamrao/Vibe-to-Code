/* ──────────────────────────────────────────────────────────
   app.js  –  Root application component
   Sets up the page shell (header → main → footer) and
   mounts page-level views.
   ────────────────────────────────────────────────────────── */

import { Header } from '@/components/layout/Header.js';
import { Footer } from '@/components/layout/Footer.js';
import { HomePage } from '@/pages/home/HomePage.js';

/**
 * Mount the full application into a given root element.
 * @param {HTMLElement} root - The #app element from index.html.
 */
export function App(root) {
    root.classList.add('page');

    // ── Header ──────────────────────────────────────────
    root.appendChild(Header());

    // ── Main Content ────────────────────────────────────
    const main = document.createElement('main');
    main.classList.add('page__main');
    main.appendChild(HomePage());
    root.appendChild(main);

    // ── Footer ──────────────────────────────────────────
    root.appendChild(Footer());
}
