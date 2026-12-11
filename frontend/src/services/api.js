/* ──────────────────────────────────────────────────────────
   api.js  –  Frontend ↔ Backend API Helpers
   All fetch calls to the FastAPI backend live here.
   ────────────────────────────────────────────────────────── */

const API_BASE = '';

export async function getFlowchart(code, language) {
    const res = await fetch(`${API_BASE}/api/flowchart/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }),
    });
    if (!res.ok) throw new Error(`Flowchart API error: ${res.status}`);
    return res.json();
}

export async function getDebugExplanation(code, language, selectedLine, errorMessage, testInput, stackTrace, environment, expectedBehavior, actualBehavior) {
    const res = await fetch(`${API_BASE}/api/debug/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            code,
            language,
            selectedLine: selectedLine || null,
            errorMessage: errorMessage || null,
            testInput: testInput || null,
            stack_trace: stackTrace || null,
            environment: environment || null,
            expected_behavior: expectedBehavior || null,
            actual_behavior: actualBehavior || null,
        }),
    });
    if (!res.ok) throw new Error(`Debug API error: ${res.status}`);
    return res.json();
}

export async function analyzeProject(projectTree) {
    const res = await fetch(`${API_BASE}/api/project/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectTree }),
    });
    if (!res.ok) throw new Error(`Project analyze API error: ${res.status}`);
    return res.json();
}

export async function getProjects() {
    const res = await fetch(`${API_BASE}/api/history/projects`);
    if (!res.ok) throw new Error(`Failed to fetch projects: ${res.status}`);
    return res.json();
}

export async function saveProject(name, description) {
    const res = await fetch(`${API_BASE}/api/history/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description: description || null }),
    });
    if (!res.ok) throw new Error(`Failed to save project: ${res.status}`);
    return res.json();
}

export async function getDebugSessions() {
    const res = await fetch(`${API_BASE}/api/history/debugs`);
    if (!res.ok) throw new Error(`Failed to fetch debugs: ${res.status}`);
    return res.json();
}

export async function saveDebugSession(code_snippet, language, explanation) {
    const res = await fetch(`${API_BASE}/api/history/debugs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code_snippet, language, explanation }),
    });
    if (!res.ok) throw new Error(`Failed to save debug: ${res.status}`);
    return res.json();
}

export async function refactorCode(code, language, prompt) {
    const res = await fetch(`${API_BASE}/api/chat/refactor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, prompt }),
    });
    if (!res.ok) throw new Error(`Refactor API error: ${res.status}`);
    return res.json();
}

export async function createWorkspace(name) {
    const res = await fetch(`${API_BASE}/api/workspace/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) throw new Error(`Failed to create workspace: ${res.status}`);
    return res.json();
}

export async function listWorkspaces() {
    const res = await fetch(`${API_BASE}/api/workspace/`);
    if (!res.ok) throw new Error(`Failed to list workspaces: ${res.status}`);
    return res.json();
}

export async function deleteWorkspace(workspaceId) {
    const res = await fetch(`${API_BASE}/api/workspace/${workspaceId}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error(`Failed to delete workspace: ${res.status}`);
    return res.json();
}

export async function uploadFiles(workspaceId, files) {
    const res = await fetch(`${API_BASE}/api/workspace/${workspaceId}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files }),
    });
    if (!res.ok) throw new Error(`Failed to upload files: ${res.status}`);
    return res.json();
}

export async function getWorkspaceTree(workspaceId) {
    const res = await fetch(`${API_BASE}/api/workspace/${workspaceId}/tree`);
    if (!res.ok) throw new Error(`Failed to get workspace tree: ${res.status}`);
    return res.json();
}

export async function indexWorkspace(workspaceId) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/index`, {
        method: 'POST'
    });
    if (!res.ok) throw new Error(`Failed to index workspace: ${res.status}`);
    return res.json();
}

export async function searchCodebase(workspaceId, query) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
    });
    if (!res.ok) throw new Error(`Failed to search codebase: ${res.status}`);
    return res.json();
}

export async function getDependencies(workspaceId) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/dependencies`);
    if (!res.ok) throw new Error(`Failed to get dependencies: ${res.status}`);
    return res.json();
}

export async function globalChat(workspaceId, prompt, activeFile, activeCode) {
    const res = await fetch(`${API_BASE}/api/chat/global`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            workspace_id: workspaceId, 
            prompt,
            active_file: activeFile || null,
            active_code: activeCode || null
        }),
    });
    if (!res.ok) throw new Error(`Failed to chat: ${res.status}`);
    return res.json();
}

export async function suggestRefactor(workspaceId, prompt, activeFile) {
    const res = await fetch(`${API_BASE}/api/refactor/suggest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace_id: workspaceId, prompt, active_file: activeFile }),
    });
    if (!res.ok) throw new Error(`Refactor suggestion failed: ${res.status}`);
    return res.json();
}

export async function applyPatches(workspaceId, patches, description) {
    const res = await fetch(`${API_BASE}/api/refactor/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace_id: workspaceId, patches, description }),
    });
    if (!res.ok) throw new Error(`Failed to apply patches: ${res.status}`);
    return res.json();
}

export async function rollbackSnapshot(snapshotId) {
    const res = await fetch(`${API_BASE}/api/refactor/rollback/${snapshotId}`, {
        method: 'POST'
    });
    if (!res.ok) throw new Error(`Failed to rollback: ${res.status}`);
    return res.json();
}

export async function getSnapshots(workspaceId) {
    const res = await fetch(`${API_BASE}/api/refactor/snapshots/${workspaceId}`);
    if (!res.ok) throw new Error(`Failed to get snapshots: ${res.status}`);
    return res.json();
}

export async function getWorkspaceHealth(workspaceId) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/health`);
    if (!res.ok) throw new Error(`Failed to get health metrics: ${res.status}`);
    return res.json();
}

export async function getCircularDependencies(workspaceId) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/cycles`);
    if (!res.ok) throw new Error(`Failed to get circular dependencies: ${res.status}`);
    return res.json();
}

export async function getImpactAnalysis(workspaceId, filePath) {
    const url = new URL(`${API_BASE}/api/analysis/${workspaceId}/impact`, window.location.origin);
    url.searchParams.append("file_path", filePath);
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`Failed to get impact analysis: ${res.status}`);
    return res.json();
}

export async function runSecurityScan(workspaceId, filePaths = null) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/security`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(filePaths ? { file_paths: filePaths } : {}),
    });
    if (!res.ok) throw new Error(`Failed to run security scan: ${res.status}`);
    return res.json();
}

export async function getPackageIntelligence(workspaceId) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/package-intel`);
    if (!res.ok) throw new Error(`Failed to get package intelligence: ${res.status}`);
    return res.json();
}

export async function getArchitectureReview(workspaceId) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/architecture`);
    if (!res.ok) throw new Error(`Failed to get architecture review: ${res.status}`);
    return res.json();
}

export async function getApiExplorer(workspaceId) {
    const res = await fetch(`${API_BASE}/api/analysis/${workspaceId}/api-explorer`);
    if (!res.ok) throw new Error(`Failed to get API explorer data: ${res.status}`);
    return res.json();
}

export async function generateTests(workspaceId, code, language, filePath) {
    const res = await fetch(`${API_BASE}/api/chat/tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace_id: workspaceId, code, language, file_path: filePath }),
    });
    if (!res.ok) throw new Error(`Failed to generate tests: ${res.status}`);
    return res.json();
}

export async function generateDocs(workspaceId, code, language, filePath) {
    const res = await fetch(`${API_BASE}/api/chat/docs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace_id: workspaceId, code, language, file_path: filePath }),
    });
    if (!res.ok) throw new Error(`Failed to generate docs: ${res.status}`);
    return res.json();
}

export async function generateCleanup(workspaceId, code, language, filePath) {
    const res = await fetch(`${API_BASE}/api/chat/cleanup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace_id: workspaceId, code, language, file_path: filePath }),
    });
    if (!res.ok) throw new Error(`Failed to generate cleanup plan: ${res.status}`);
    return res.json();
}

export async function analyzeLiveCode(code, language, { includeAi = true, runSandbox = false, testInput = '' } = {}) {
    const res = await fetch(`${API_BASE}/api/live/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            code,
            language,
            include_ai: includeAi,
            run_sandbox: runSandbox,
            test_input: testInput,
        }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Live analysis error: ${res.status}`);
    }
    return res.json();
}

export async function runSandboxCode(code, language, testInput = '') {
    const res = await fetch(`${API_BASE}/api/live/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, test_input: testInput }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Sandbox execution error: ${res.status}`);
    }
    return res.json();
}

export async function getAiStatus() {
    const res = await fetch(`${API_BASE}/api/system/ai-status`);
    if (!res.ok) throw new Error(`AI status error: ${res.status}`);
    return res.json();
}

export async function updateGeminiApiKey(apiKey, { persist = true, verify = true } = {}) {
    const res = await fetch(`${API_BASE}/api/system/ai-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: apiKey, persist, verify }),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `API key update error: ${res.status}`);
    }
    return res.json();
}

export async function submitContact(payload) {
    const res = await fetch(`${API_BASE}/api/system/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Unable to submit contact inquiry (${res.status})`);
    }
    return res.json();
}

export async function submitFeedback(payload) {
    const res = await fetch(`${API_BASE}/api/system/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Unable to submit feedback (${res.status})`);
    }
    return res.json();
}

export async function getRecentFeedback() {
    const res = await fetch(`${API_BASE}/api/system/feedback`);
    if (!res.ok) throw new Error(`Failed to fetch feedback summary (${res.status})`);
    return res.json();
}
