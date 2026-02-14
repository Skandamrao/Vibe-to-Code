/* ──────────────────────────────────────────────────────────
   HomePage  –  page component
   The default landing page shown at the root route.
   ────────────────────────────────────────────────────────── */

import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';

const STYLES = `
  .home-hero {
    text-align: center;
    padding: var(--space-20) var(--space-4);
  }

  .home-hero__title {
    font-size: var(--text-4xl);
    font-weight: var(--weight-bold);
    margin-bottom: var(--space-4);
    background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .home-hero__subtitle {
    font-size: var(--text-lg);
    color: var(--color-text-muted);
    max-width: 600px;
    margin: 0 auto var(--space-8);
    line-height: var(--leading-loose);
  }

  .home-hero__actions {
    display: flex;
    gap: var(--space-3);
    justify-content: center;
    flex-wrap: wrap;
  }

  .home-features {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: var(--space-6);
    padding: 0 var(--space-4) var(--space-16);
    max-width: 1200px;
    margin: 0 auto;
  }

  .home-features .card__body {
    color: var(--color-text-muted);
    font-size: var(--text-sm);
    line-height: var(--leading-normal);
  }
`;

/**
 * Builds the Home page view.
 * @returns {HTMLElement}
 */
export function HomePage() {
    if (!document.getElementById('home-styles')) {
        const style = document.createElement('style');
        style.id = 'home-styles';
        style.textContent = STYLES;
        document.head.appendChild(style);
    }

    const page = document.createElement('div');

    // ── Hero Section ──────────────────────────────────
    const hero = document.createElement('section');
    hero.classList.add('home-hero');
    hero.innerHTML = `
    <h1 class="home-hero__title">Build Something Amazing</h1>
    <p class="home-hero__subtitle">
      A clean, scalable starter structure for your next web project.
      Powered by Vite, organized for growth.
    </p>
  `;

    const actions = document.createElement('div');
    actions.classList.add('home-hero__actions');
    actions.appendChild(Button({ label: 'Get Started', variant: 'primary' }));
    actions.appendChild(Button({ label: 'Learn More', variant: 'secondary' }));
    hero.appendChild(actions);
    page.appendChild(hero);

    // ── Features Section ──────────────────────────────
    const features = document.createElement('section');
    features.classList.add('home-features');

    const featureData = [
        { title: '⚡ Lightning Fast', body: 'Vite's blazing- fast HMR and optimized builds keep your development loop tight.' },
    { title: '📐 Scalable Structure', body: 'Organized folders for components, pages, hooks, and services — ready to grow.' },
        { title: '🎨 Design Tokens', body: 'Centralized CSS variables for colors, spacing, and typography. Retheme in one file.' },
    ];

    for (const feat of featureData) {
        const card = Card({ title: feat.title });
        const body = document.createElement('p');
        body.classList.add('card__body');
        body.textContent = feat.body;
        card.appendChild(body);
        features.appendChild(card);
    }

    page.appendChild(features);
    return page;
}
