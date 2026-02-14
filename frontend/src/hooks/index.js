/* ──────────────────────────────────────────────────────────
   hooks/  –  Custom reusable hooks
   
   Place custom logic hooks here (e.g., useWindowSize,
   useDebounce, useLocalStorage).
   
   Example (vanilla JS observer pattern):
   
     export function onResize(callback) {
       window.addEventListener('resize', callback);
       return () => window.removeEventListener('resize', callback);
     }
   ────────────────────────────────────────────────────────── */

/**
 * Registers a callback that fires when the window is resized.
 * Returns an unsubscribe function to clean up the listener.
 *
 * @param {(event: UIEvent) => void} callback
 * @returns {() => void} unsubscribe
 */
export function onResize(callback) {
    window.addEventListener('resize', callback);
    return () => window.removeEventListener('resize', callback);
}

/**
 * Creates a debounced version of a function.
 *
 * @param {Function} fn - Function to debounce.
 * @param {number}   delay - Milliseconds to wait.
 * @returns {Function}
 */
export function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}
