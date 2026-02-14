/* ──────────────────────────────────────────────────────────
   Header  –  layout component
   Top navigation bar for the application.
   ────────────────────────────────────────────────────────── */

const STYLES = `
  .header {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-6);
    background: var(--color-surface);
    border-bottom: 1px solid var(--color-border);
    backdrop-filter: blur(12px);
  }

  .header__brand {
    font-size: var(--text-lg);
    font-weight: var(--weight-bold);
    color: var(--color-primary);
  }

  .header__nav {
    display: flex;
    gap: var(--space-4);
  }

  .header__link {
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    color: var(--color-text-muted);
    transition: color var(--duration-fast) ease;
  }

  .header__link:hover {
    color: var(--color-primary);
  }
`;

/**
 * Creates the site header element.
 * @returns {HTMLElement}
 */
export function Header() {
    // Inject scoped styles once
    if (!document.getElementById('header-styles')) {
        const style = document.createElement('style');
        style.id = 'header-styles';
        style.textContent = STYLES;
        document.head.appendChild(style);
    }

    const header = document.createElement('header');
    header.classList.add('header');
    header.innerHTML = `
    <span class="header__brand">Vibe</span>
    <nav class="header__nav">
      <a class="header__link" href="#">Home</a>
      <a class="header__link" href="#">About</a>
      <a class="header__link" href="#">Contact</a>
    </nav>
  `;
    return header;
}
