/* ──────────────────────────────────────────────────────────
   example.test.js  –  Starter test file
   Uses Vitest (configured in vite.config.js).
   Run: npm test        (single run)
        npm run test:watch  (watch mode)
   ────────────────────────────────────────────────────────── */

import { describe, it, expect } from 'vitest';
import {
    formatDate,
    formatCurrency,
    truncate,
    capitalize,
    toKebabCase,
    formatNumber,
} from '../src/utils/formatters.js';

describe('formatters', () => {
    // ── formatDate ────────────────────────────────────
    describe('formatDate', () => {
        it('should format an ISO date string', () => {
            const result = formatDate('2026-02-14');
            expect(result).toBe('February 14, 2026');
        });

        it('should format a Date object', () => {
            const result = formatDate(new Date(2026, 1, 14));
            expect(result).toBe('February 14, 2026');
        });
    });

    // ── formatCurrency ────────────────────────────────
    describe('formatCurrency', () => {
        it('should format a number as USD', () => {
            expect(formatCurrency(1234.5)).toBe('$1,234.50');
        });

        it('should support other currencies', () => {
            const result = formatCurrency(42, 'EUR', 'de-DE');
            expect(result).toContain('42');
        });
    });

    // ── truncate ──────────────────────────────────────
    describe('truncate', () => {
        it('should truncate long strings', () => {
            expect(truncate('Hello World', 5)).toBe('Hello…');
        });

        it('should return original if within limit', () => {
            expect(truncate('Hi', 10)).toBe('Hi');
        });
    });

    // ── capitalize ────────────────────────────────────
    describe('capitalize', () => {
        it('should capitalize the first letter', () => {
            expect(capitalize('hello')).toBe('Hello');
        });

        it('should return empty string for empty input', () => {
            expect(capitalize('')).toBe('');
        });
    });

    // ── toKebabCase ───────────────────────────────────
    describe('toKebabCase', () => {
        it('should convert camelCase to kebab-case', () => {
            expect(toKebabCase('helloWorld')).toBe('hello-world');
        });

        it('should convert spaces to hyphens', () => {
            expect(toKebabCase('Hello World')).toBe('hello-world');
        });
    });

    // ── formatNumber ──────────────────────────────────
    describe('formatNumber', () => {
        it('should add thousands separators', () => {
            expect(formatNumber(1000000)).toBe('1,000,000');
        });
    });
});
