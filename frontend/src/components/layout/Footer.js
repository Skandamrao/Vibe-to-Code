/* ──────────────────────────────────────────────────────────
   Footer  –  layout component
   Site-wide footer with copyright and social links.
   ────────────────────────────────────────────────────────── */

const STYLES = `
  .footer {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-6) var(--space-4);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
    border-top: 1px solid var(--color-border);
  }
`;

/**
 * Creates the site footer element.
 * @returns {HTMLElement}
 */
export function Footer() {
    if (!document.getElementById('footer-styles')) {
        const style = document.createElement('style');
        style.id = 'footer-styles';
        style.textContent = STYLES;
        document.head.appendChild(style);
    }

    const footer = document.createElement('footer');
    footer.classList.add('footer');
    footer.innerHTML = `<p>&copy; ${new Date().getFullYear()} Vibe-to-Code. All rights reserved.</p>`;
    return footer;
}
