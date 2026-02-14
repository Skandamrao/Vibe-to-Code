/* ──────────────────────────────────────────────────────────
   api.js  –  Frontend ↔ Backend API Helpers
   All fetch calls to the FastAPI backend live here.
   ────────────────────────────────────────────────────────── */

const API_BASE = '';

/**
 * POST /api/flowchart/generate
 * Generate a Mermaid.js diagram from source code.
 */
export async function getFlowchart(code, language) {
    const res = await fetch(`${API_BASE}/api/flowchart/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }),
    });
    if (!res.ok) throw new Error(`Flowchart API error: ${res.status}`);
    return res.json(); // { mermaidCode, summary }
}

/**
 * POST /api/debug/explain
 * Get a plain-English explanation of a code error.
 */
export async function getDebugExplanation(code, language, selectedLine, errorMessage, testInput) {
    const res = await fetch(`${API_BASE}/api/debug/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            code,
            language,
            selectedLine: selectedLine || null,
            errorMessage: errorMessage || null,
            testInput: testInput || null,
        }),
    });
    if (!res.ok) throw new Error(`Debug API error: ${res.status}`);
    return res.json(); // { explanation, fixSuggestion, concept, stdout }
}

/**
 * POST /api/project/analyze
 * Enhance a project tree with flowcharts for each file.
 */
export async function analyzeProject(projectTree) {
    const res = await fetch(`${API_BASE}/api/project/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectTree }),
    });
    if (!res.ok) throw new Error(`Project analyze API error: ${res.status}`);
    return res.json(); // { tree }
}
