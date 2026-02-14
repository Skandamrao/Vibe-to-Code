/* ──────────────────────────────────────────────────────────
   apiClient.js  –  Centralized HTTP Client
   A lightweight wrapper around the Fetch API with sensible
   defaults, error handling, and helper methods.
   ────────────────────────────────────────────────────────── */

// ─── Configuration ───────────────────────────────────────
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const TIMEOUT_MS = 15_000;

// ─── Custom Error ────────────────────────────────────────
export class ApiError extends Error {
    /**
     * @param {string}   message
     * @param {number}   status   - HTTP status code.
     * @param {*}        data     - Response body (if available).
     */
    constructor(message, status, data) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
    }
}

// ─── Core Request Function ───────────────────────────────
/**
 * Make an HTTP request.
 *
 * @param {string} endpoint  - Path appended to BASE_URL (e.g., '/users').
 * @param {RequestInit & { timeout?: number }} [options]
 * @returns {Promise<*>}     - Parsed JSON response.
 * @throws {ApiError}
 */
async function request(endpoint, options = {}) {
    const { timeout = TIMEOUT_MS, headers: customHeaders, ...fetchOptions } = options;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    const config = {
        ...fetchOptions,
        signal: controller.signal,
        headers: {
            'Content-Type': 'application/json',
            ...customHeaders,
        },
    };

    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, config);

        if (!response.ok) {
            const body = await response.json().catch(() => null);
            throw new ApiError(
                body?.message || `Request failed with status ${response.status}`,
                response.status,
                body,
            );
        }

        // 204 No Content
        if (response.status === 204) return null;

        return await response.json();
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new ApiError('Request timed out', 0, null);
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }
}

// ─── Convenience Methods ─────────────────────────────────
export const api = {
    /**
     * GET request.
     * @param {string} endpoint
     * @param {RequestInit} [options]
     */
    get: (endpoint, options) =>
        request(endpoint, { ...options, method: 'GET' }),

    /**
     * POST request.
     * @param {string} endpoint
     * @param {*}      body
     * @param {RequestInit} [options]
     */
    post: (endpoint, body, options) =>
        request(endpoint, { ...options, method: 'POST', body: JSON.stringify(body) }),

    /**
     * PUT request.
     * @param {string} endpoint
     * @param {*}      body
     * @param {RequestInit} [options]
     */
    put: (endpoint, body, options) =>
        request(endpoint, { ...options, method: 'PUT', body: JSON.stringify(body) }),

    /**
     * PATCH request.
     * @param {string} endpoint
     * @param {*}      body
     * @param {RequestInit} [options]
     */
    patch: (endpoint, body, options) =>
        request(endpoint, { ...options, method: 'PATCH', body: JSON.stringify(body) }),

    /**
     * DELETE request.
     * @param {string} endpoint
     * @param {RequestInit} [options]
     */
    delete: (endpoint, options) =>
        request(endpoint, { ...options, method: 'DELETE' }),
};
