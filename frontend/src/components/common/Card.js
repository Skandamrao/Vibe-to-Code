/* ──────────────────────────────────────────────────────────
   Card  –  common component
   A generic surface container with optional title.
   
   Usage:
     import { Card } from '@/components/common/Card.js';
     const card = Card({ title: 'Hello' });
     card.appendChild(someContent);
   ────────────────────────────────────────────────────────── */

const STYLES = `
  .card {
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    padding: var(--space-6);
    box-shadow: var(--shadow-sm);
    transition: box-shadow var(--duration-normal) var(--ease-out);
  }

  .card:hover {
    box-shadow: var(--shadow-md);
  }

  .card__title {
    font-size: var(--text-lg);
    font-weight: var(--weight-semibold);
    margin-bottom: var(--space-3);
  }
`;

/**
 * Creates a card container element.
 * @param {Object} [options]
 * @param {string} [options.title] - Optional heading text.
 * @returns {HTMLElement}
 */
export function Card({ title } = {}) {
    if (!document.getElementById('card-styles')) {
        const style = document.createElement('style');
        style.id = 'card-styles';
        style.textContent = STYLES;
        document.head.appendChild(style);
    }

    const card = document.createElement('div');
    card.classList.add('card');

    if (title) {
        const heading = document.createElement('h3');
        heading.classList.add('card__title');
        heading.textContent = title;
        card.appendChild(heading);
    }

    return card;
}
