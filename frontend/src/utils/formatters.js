/* ──────────────────────────────────────────────────────────
   formatters.js  –  Pure utility functions
   Framework-agnostic helpers for formatting dates, numbers,
   strings, and more. All functions are side-effect-free.
   ────────────────────────────────────────────────────────── */

/**
 * Format a Date object (or ISO string) into a locale-friendly string.
 *
 * @param {Date | string} date
 * @param {Intl.DateTimeFormatOptions} [options]
 * @param {string} [locale='en-US']
 * @returns {string}
 *
 * @example formatDate('2026-02-14') // "February 14, 2026"
 */
export function formatDate(date, options = { year: 'numeric', month: 'long', day: 'numeric' }, locale = 'en-US') {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString(locale, options);
}

/**
 * Format a number as currency.
 *
 * @param {number} amount
 * @param {string} [currency='USD']
 * @param {string} [locale='en-US']
 * @returns {string}
 *
 * @example formatCurrency(1234.5) // "$1,234.50"
 */
export function formatCurrency(amount, currency = 'USD', locale = 'en-US') {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}

/**
 * Truncate a string to a maximum length with an ellipsis.
 *
 * @param {string} str
 * @param {number} [maxLength=100]
 * @returns {string}
 *
 * @example truncate('Hello World', 5) // "Hello…"
 */
export function truncate(str, maxLength = 100) {
    if (str.length <= maxLength) return str;
    return str.slice(0, maxLength) + '…';
}

/**
 * Capitalize the first letter of a string.
 *
 * @param {string} str
 * @returns {string}
 *
 * @example capitalize('hello') // "Hello"
 */
export function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Convert a string to kebab-case.
 *
 * @param {string} str
 * @returns {string}
 *
 * @example toKebabCase('Hello World') // "hello-world"
 */
export function toKebabCase(str) {
    return str
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .replace(/[\s_]+/g, '-')
        .toLowerCase();
}

/**
 * Format a number with thousands separators.
 *
 * @param {number} num
 * @param {string} [locale='en-US']
 * @returns {string}
 *
 * @example formatNumber(1000000) // "1,000,000"
 */
export function formatNumber(num, locale = 'en-US') {
    return new Intl.NumberFormat(locale).format(num);
}
