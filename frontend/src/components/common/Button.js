/* ──────────────────────────────────────────────────────────
   Button  –  common component
   A reusable button building block with variant support.
   
   Usage:
     import { Button } from '@/components/common/Button.js';
     parent.appendChild(Button({ label: 'Click Me', variant: 'primary', onClick: () => {} }));
   ────────────────────────────────────────────────────────── */

const STYLES = `
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-5);
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
    line-height: var(--leading-tight);
    border: none;
    border-radius: var(--radius-md);
    cursor: pointer;
    transition:
      background var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease,
      transform var(--duration-fast) ease;
  }

  .btn:active {
    transform: scale(0.97);
  }

  /* ── Variants ────────────────────────────────────────── */
  .btn--primary {
    color: #fff;
    background: var(--color-primary);
    box-shadow: var(--shadow-sm);
  }

  .btn--primary:hover {
    background: var(--color-primary-dark);
    box-shadow: var(--shadow-md);
  }

  .btn--secondary {
    color: var(--color-primary);
    background: transparent;
    border: 1px solid var(--color-primary);
  }

  .btn--secondary:hover {
    background: var(--color-primary);
    color: #fff;
  }

  .btn--ghost {
    color: var(--color-text-muted);
    background: transparent;
  }

  .btn--ghost:hover {
    color: var(--color-text);
    background: hsl(220 20% 14% / 0.05);
  }
`;

/**
 * Creates a button element.
 * @param {Object}   options
 * @param {string}   options.label    - Button text.
 * @param {'primary'|'secondary'|'ghost'} [options.variant='primary'] - Visual style.
 * @param {Function} [options.onClick] - Click handler.
 * @returns {HTMLButtonElement}
 */
export function Button({ label, variant = 'primary', onClick } = {}) {
    // Inject scoped styles once
    if (!document.getElementById('btn-styles')) {
        const style = document.createElement('style');
        style.id = 'btn-styles';
        style.textContent = STYLES;
        document.head.appendChild(style);
    }

    const btn = document.createElement('button');
    btn.className = `btn btn--${variant}`;
    btn.textContent = label;

    if (onClick) {
        btn.addEventListener('click', onClick);
    }

    return btn;
}
