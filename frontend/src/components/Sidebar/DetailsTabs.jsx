/* ──────────────────────────────────────────────────────────
   DetailsTabs
   Tabbed content inside the detail panel:
   Overview | Logic Map | Human-Speak Debugger
   ────────────────────────────────────────────────────────── */

import { lazy, Suspense, useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { getFlowchart, getDebugExplanation, suggestRefactor, applyPatches, getImpactAnalysis, generateTests, generateDocs, generateCleanup } from '../../services/api';

const TABS = ['Overview', 'Logic Map', 'Debugger', 'AI Copilot', 'Impact'];
const MermaidDiagram = lazy(() => import('../Map/MermaidDiagram'));

export default function DetailsTabs({ node, workspaceId, onReload }) {
    const [activeTab, setActiveTab] = useState(0);

    // Logic Map state
    const [mermaidCode, setMermaidCode] = useState(null);
    const [flowSummary, setFlowSummary] = useState('');
    const [flowLoading, setFlowLoading] = useState(false);
    const [flowError, setFlowError] = useState('');

    // Debugger state
    const [debugCode, setDebugCode] = useState('');
    const [debugLine, setDebugLine] = useState('');
    const [debugError, setDebugError] = useState('');
    const [debugStackTrace, setDebugStackTrace] = useState('');
    const [debugEnvironment, setDebugEnvironment] = useState('');
    const [debugExpected, setDebugExpected] = useState('');
    const [debugActual, setDebugActual] = useState('');
    const [debugResult, setDebugResult] = useState(null);
    const [debugLoading, setDebugLoading] = useState(false);

    // Refactor state
    const [refactorPrompt, setRefactorPrompt] = useState('');
    const [refactorLoading, setRefactorLoading] = useState(false);
    const [refactorError, setRefactorError] = useState('');
    const [refactorResult, setRefactorResult] = useState(null); 
    const [applyLoading, setApplyLoading] = useState(false);
    const [applySuccess, setApplySuccess] = useState('');

    // Impact state
    const [impactResult, setImpactResult] = useState(null);
    const [impactLoading, setImpactLoading] = useState(false);
    const [impactError, setImpactError] = useState('');

    const isFolder = node?.type === 'folder';
    // Use actual node code if available
    const nodeCode = node?.code || '';
    const nodeLanguage = node?.language || 'python';

    // ── Folder Diagram Generator ───────────────────────────
    const getFolderGraph = useCallback((folderNode) => {
        if (!folderNode.children || folderNode.children.length === 0) {
            return 'graph TD\n  Empty[Empty Folder]';
        }

        let graph = 'graph TD\n';
        const rootId = `Root[/${folderNode.name}/]`;
        graph += `  ${rootId}\n`;

        folderNode.children.forEach((child, i) => {
            const childId = `C${i}`;

            // Using standard mermaid shapes
            if (child.type === 'folder') {
                graph += `  ${childId}["📁 ${child.name}"]\n`;
            } else {
                graph += `  ${childId}("📄 ${child.name}")\n`;
            }

            graph += `  ${rootId} --> ${childId}\n`;
        });

        graph += '  classDef folder fill:#eef2ff,stroke:#6366f1,stroke-width:2px;\n';
        graph += '  classDef file fill:#ecfdf5,stroke:#10b981,stroke-width:1px;\n';

        return graph;
    }, []);

    // ── Generate Flowchart ─────────────────────────────────
    const handleGenerateFlowchart = useCallback(async () => {
        setFlowLoading(true);
        setFlowError('');
        setMermaidCode(null);
        setFlowSummary('');

        try {
            if (isFolder) {
                // Generate structural diagram for folder
                const graph = getFolderGraph(node);
                setMermaidCode(graph);
                setFlowSummary(`Folder structure for '${node.name}' with ${node.children?.length || 0} items.`);
            } else if (nodeCode) {
                // Generate logic map for file via Backend API
                const result = await getFlowchart(nodeCode, nodeLanguage);
                setMermaidCode(result.mermaidCode);
                setFlowSummary(result.summary);
            } else {
                setFlowError("No source code available for this file.");
            }
        } catch (err) {
            setFlowError(err.message);
        } finally {
            setFlowLoading(false);
        }
    }, [node, nodeCode, nodeLanguage, isFolder, getFolderGraph]);

    // ── Debug Explain ──────────────────────────────────────
    const handleDebugExplain = useCallback(async () => {
        const code = debugCode || nodeCode || `x = [1, 2, 3]\nprint(x[99])`;
        setDebugLoading(true);
        try {
            const result = await getDebugExplanation(
                code,
                nodeLanguage,
                debugLine ? parseInt(debugLine) : null,
                debugError || null,
                null,
                debugStackTrace || null,
                debugEnvironment || null,
                debugExpected || null,
                debugActual || null
            );
            setDebugResult(result);
        } catch (err) {
            setDebugResult({ explanation: `API error: ${err.message}`, fixSuggestion: '', root_cause: '', affected_code: '', confidence: '', related_files: '', test_recommendation: '' });
        } finally {
            setDebugLoading(false);
        }
    }, [
        debugActual,
        debugCode,
        debugEnvironment,
        debugError,
        debugExpected,
        debugLine,
        debugStackTrace,
        nodeCode,
        nodeLanguage,
    ]);

    // ── Refactor Code ──────────────────────────────────────
    const handleRefactor = async (e) => {
        e.preventDefault();
        if (!refactorPrompt.trim() || !workspaceId) return;

        setRefactorLoading(true);
        setRefactorError('');
        setRefactorResult(null);
        setApplySuccess('');

        try {
            const data = await suggestRefactor(workspaceId, refactorPrompt, node.path);
            setRefactorResult(data);
        } catch (err) {
            setRefactorError(err.message);
        } finally {
            setRefactorLoading(false);
        }
    };

    const handleAITool = async (toolType) => {
        if (!workspaceId || !node || isFolder) return;
        setRefactorLoading(true);
        setRefactorError('');
        setRefactorResult(null);
        setApplySuccess('');

        try {
            let data;
            if (toolType === 'tests') data = await generateTests(workspaceId, nodeCode, nodeLanguage, node.path);
            if (toolType === 'docs') data = await generateDocs(workspaceId, nodeCode, nodeLanguage, node.path);
            if (toolType === 'cleanup') data = await generateCleanup(workspaceId, nodeCode, nodeLanguage, node.path);
            
            // Reusing the refactorResult state for the Diff UI
            setRefactorResult({
                explanation: `Generated via AI ${toolType.toUpperCase()} tool.`,
                patches: data.patches || []
            });
            setRefactorPrompt(`AI Tool: ${toolType}`);
        } catch (err) {
            setRefactorError(err.message);
        } finally {
            setRefactorLoading(false);
        }
    };

    const handleApplyPatches = async () => {
        if (!refactorResult?.patches || !workspaceId) return;
        
        setApplyLoading(true);
        setRefactorError('');
        try {
            await applyPatches(workspaceId, refactorResult.patches, refactorPrompt);
            setApplySuccess('Patches applied and snapshot created successfully.');
            if (onReload) onReload();
        } catch (err) {
            setRefactorError(err.message);
        } finally {
            setApplyLoading(false);
        }
    };

    // ── Impact Analysis ─────────────────────────────────────
    const handleImpactAnalysis = async () => {
        if (!node || !workspaceId) return;
        setImpactLoading(true);
        setImpactError('');
        setImpactResult(null);
        try {
            const data = await getImpactAnalysis(workspaceId, node.path || node.id);
            setImpactResult(data);
        } catch (err) {
            setImpactError(err.message);
        } finally {
            setImpactLoading(false);
        }
    };

    if (!node) return null;

    return (
        <div>
            {/* ── Tab Strip ──────────────────────────────────── */}
            <div className="flex border-b border-slate-200">
                {TABS.map((tab, i) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(i)}
                        className={`
              flex-1 py-2.5 text-xs font-semibold transition-colors cursor-pointer
              ${activeTab === i
                                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50'
                                : 'text-slate-400 hover:text-slate-600'
                            }
            `}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* ── Tab Content ────────────────────────────────── */}
            <div className="p-4 text-sm animate-fadeIn" key={`${activeTab}-${node.id}`}>

                {/* ═══ TAB 0: Overview ═══════════════════════════ */}
                {activeTab === 0 && (
                    <div className="space-y-4">
                        <p className="text-slate-600 leading-relaxed">
                            {node.description || 'No description available.'}
                        </p>
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-400 uppercase w-14">Type</span>
                                <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${isFolder ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                    {isFolder ? '📁 Folder' : '📄 File'}
                                </span>
                            </div>
                            {node.language && (
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-slate-400 uppercase w-14">Lang</span>
                                    <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-amber-100 text-amber-700">{node.language}</span>
                                </div>
                            )}
                            {isFolder && node.children && (
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-slate-400 uppercase w-14">Items</span>
                                    <span className="text-slate-600">{node.children.length} children</span>
                                </div>
                            )}
                        </div>
                        {nodeCode && (
                            <div>
                                <p className="text-xs font-semibold text-slate-400 uppercase mb-2">Source Preview</p>
                                <pre className="text-xs bg-slate-900 text-green-400 p-3 rounded-lg overflow-auto max-h-40 leading-relaxed" style={{ fontFamily: 'var(--font-mono)' }}>
                                    {nodeCode}
                                </pre>
                            </div>
                        )}
                        {!nodeCode && !isFolder && (
                            <div className="text-xs text-slate-400 italic">No source code preview available.</div>
                        )}
                    </div>
                )}

                {/* ═══ TAB 1: Logic Map ══════════════════════════ */}
                {activeTab === 1 && (
                    <div className="space-y-3">
                        <p className="text-xs text-slate-500">
                            {isFolder
                                ? "Visualize the folder structure and its contents."
                                : "Generate a flowchart of the code logic using AST analysis."}
                        </p>

                        <button
                            onClick={handleGenerateFlowchart}
                            disabled={flowLoading}
                            className="w-full px-3 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg hover:shadow-md disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {flowLoading ? '⏳ Analysing…' : (isFolder ? '🗂️ View Structure' : '🧠 Generate Logic Map')}
                        </button>

                        {flowError && (
                            <div className="p-2 text-xs text-red-600 bg-red-50 rounded-lg border border-red-200">
                                ⚠️ {flowError}
                            </div>
                        )}

                        {flowSummary && (
                            <div className="p-2 text-xs text-indigo-700 bg-indigo-50 rounded-lg border border-indigo-200">
                                <strong>Summary:</strong> {flowSummary}
                            </div>
                        )}

                        {mermaidCode && (
                            <Suspense fallback={<div className="text-xs text-slate-400">Loading diagram renderer...</div>}>
                                <MermaidDiagram code={mermaidCode} />
                            </Suspense>
                        )}
                    </div>
                )}

                {/* ═══ TAB 2: Human-Speak Debugger ═══════════════ */}
                {activeTab === 2 && (
                    <div className="space-y-3">
                        <p className="text-xs text-slate-500">
                            Paste code with a bug. The AI will explain the error in plain English.
                        </p>

                        <textarea
                            value={debugCode || (isFolder ? '' : nodeCode)}
                            onChange={(e) => setDebugCode(e.target.value)}
                            placeholder={`x = [1, 2, 3]\nprint(x[99])`}
                            rows={8}
                            className="w-full text-xs p-2 border border-slate-200 rounded-lg bg-slate-50 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300"
                            style={{ fontFamily: 'var(--font-mono)' }}
                        />

                        <div className="flex gap-2">
                            <input
                                value={debugLine}
                                onChange={(e) => setDebugLine(e.target.value)}
                                placeholder="Line #"
                                className="w-16 text-xs p-2 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                            />
                            <input
                                value={debugError}
                                onChange={(e) => setDebugError(e.target.value)}
                                placeholder="Error message"
                                className="flex-1 text-xs p-2 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                            />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                value={debugEnvironment}
                                onChange={(e) => setDebugEnvironment(e.target.value)}
                                placeholder="Environment (e.g. Node 18, Windows)"
                                className="text-xs p-2 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                            />
                            <input
                                value={debugStackTrace}
                                onChange={(e) => setDebugStackTrace(e.target.value)}
                                placeholder="Stack trace snippet"
                                className="text-xs p-2 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                            />
                            <input
                                value={debugExpected}
                                onChange={(e) => setDebugExpected(e.target.value)}
                                placeholder="Expected Behavior"
                                className="text-xs p-2 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                            />
                            <input
                                value={debugActual}
                                onChange={(e) => setDebugActual(e.target.value)}
                                placeholder="Actual Behavior"
                                className="text-xs p-2 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                            />
                        </div>

                        <button
                            onClick={handleDebugExplain}
                            disabled={debugLoading}
                            className="w-full px-3 py-2 text-xs font-semibold text-white bg-gradient-to-r from-rose-500 to-orange-500 rounded-lg hover:shadow-md disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {debugLoading ? '⏳ Analysing…' : '🐛 Explain This Bug'}
                        </button>

                        {debugResult && (
                            <div className="space-y-2 animate-fadeIn">
                                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
                                    <p className="text-xs font-semibold text-rose-600 mb-1">🔥 Root Cause</p>
                                    <p className="text-xs text-rose-800">{debugResult.root_cause}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                    <p className="text-xs font-semibold text-slate-600 mb-1">💬 Explanation</p>
                                    <p className="text-xs text-slate-800">{debugResult.explanation}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                                    <p className="text-xs font-semibold text-amber-600 mb-1">⚠️ Affected Code & Files</p>
                                    <p className="text-xs text-amber-800">Code: {debugResult.affected_code}</p>
                                    <p className="text-xs text-amber-800 mt-1">Files: {debugResult.related_files}</p>
                                </div>

                                {debugResult.fixSuggestion && (
                                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                                        <p className="text-xs font-semibold text-emerald-600 mb-1">✅ Suggested Fix</p>
                                        <pre className="text-xs text-emerald-800 whitespace-pre-wrap" style={{ fontFamily: 'var(--font-mono)' }}>
                                            {debugResult.fixSuggestion}
                                        </pre>
                                    </div>
                                )}

                                {debugResult.test_recommendation && (
                                    <div className="p-3 rounded-lg bg-sky-50 border border-sky-200">
                                        <p className="text-xs font-semibold text-sky-600 mb-1">🧪 Test Recommendation</p>
                                        <p className="text-xs text-sky-800">{debugResult.test_recommendation}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* ═══ TAB 3: AI Copilot (Refactor/Tests/Docs) ════════ */}
                {activeTab === 3 && (
                    <div className="space-y-3">
                        {!isFolder && (
                            <div className="grid grid-cols-3 gap-2 mb-4">
                                <button onClick={() => handleAITool('tests')} disabled={refactorLoading} className="py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded border border-indigo-200 transition-colors disabled:opacity-50">🧪 Add Tests</button>
                                <button onClick={() => handleAITool('docs')} disabled={refactorLoading} className="py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded border border-emerald-200 transition-colors disabled:opacity-50">📖 Add Docs</button>
                                <button onClick={() => handleAITool('cleanup')} disabled={refactorLoading} className="py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold rounded border border-sky-200 transition-colors disabled:opacity-50">🧹 Cleanup</button>
                            </div>
                        )}

                        <form onSubmit={handleRefactor} className="mb-4 space-y-2">
                            <label className="block text-sm font-semibold text-slate-700">Custom Prompt</label>
                            <textarea
                                value={refactorPrompt}
                                onChange={(e) => setRefactorPrompt(e.target.value)}
                                placeholder="e.g. 'Extract this logic into a separate file', or 'Add robust error handling...'"
                                className="w-full h-20 p-2 text-sm bg-slate-50 border border-slate-300 rounded-lg outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 resize-none"
                            />
                            <button
                                type="submit"
                                disabled={refactorLoading || !refactorPrompt.trim() || !workspaceId}
                                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg disabled:opacity-50 transition-colors"
                            >
                                {refactorLoading ? 'Analyzing Workspace...' : 'Generate Plan'}
                            </button>
                        </form>

                        {refactorError && (
                            <div className="p-3 mb-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                                {refactorError}
                            </div>
                        )}
                        
                        {applySuccess && (
                            <div className="p-3 mb-4 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
                                ✓ {applySuccess}
                            </div>
                        )}

                        {refactorResult && !applySuccess && (
                            <div className="animate-fadeIn">
                                <h3 className="text-sm font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">AI Explanation</h3>
                                <div className="text-sm text-slate-600 mb-4 prose prose-sm prose-slate">
                                    <ReactMarkdown>{refactorResult.explanation}</ReactMarkdown>
                                </div>
                                
                                <h3 className="text-sm font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">Proposed File Changes ({refactorResult.patches?.length || 0})</h3>
                                {refactorResult.patches?.map((patch, idx) => (
                                    <div key={idx} className="mb-4 border border-slate-200 rounded-lg overflow-hidden">
                                        <div className="bg-slate-100 px-3 py-1 text-xs font-mono font-semibold border-b border-slate-200">
                                            {patch.file_path}
                                        </div>
                                        <div className="max-h-64 overflow-y-auto bg-slate-900 p-3">
                                            <pre className="text-xs font-mono text-emerald-400 m-0">
                                                {patch.new_content}
                                            </pre>
                                        </div>
                                    </div>
                                ))}
                                
                                <div className="mt-4 flex gap-2">
                                    <button
                                        onClick={handleApplyPatches}
                                        disabled={applyLoading}
                                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg disabled:opacity-50 transition-colors"
                                    >
                                        {applyLoading ? 'Applying...' : 'Apply Patches & Snapshot'}
                                    </button>
                                    <button
                                        onClick={() => setRefactorResult(null)}
                                        disabled={applyLoading}
                                        className="py-2 px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-semibold rounded-lg disabled:opacity-50 transition-colors"
                                    >
                                        Discard
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ═══ TAB 4: Impact Analysis ══════════════════════════ */}
                {activeTab === 4 && (
                    <div className="space-y-3">
                        <p className="text-xs text-slate-500">
                            See which files in the workspace depend on this file. Useful before refactoring.
                        </p>

                        <button
                            onClick={handleImpactAnalysis}
                            disabled={impactLoading}
                            className="w-full px-3 py-2 text-xs font-semibold text-white bg-gradient-to-r from-sky-500 to-indigo-500 rounded-lg hover:shadow-md disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {impactLoading ? '⏳ Analysing…' : '🔍 Analyze Impact'}
                        </button>

                        {impactError && (
                            <div className="p-2 text-xs text-red-600 bg-red-50 rounded-lg border border-red-200">
                                ⚠️ {impactError}
                            </div>
                        )}

                        {impactResult && (
                            <div className="animate-fadeIn mt-4 space-y-2">
                                <h3 className="text-sm font-bold text-slate-700">Files impacted by changes to this file:</h3>
                                {impactResult.impacted_files?.length === 0 ? (
                                    <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-200">
                                        ✅ No other files depend on this file.
                                    </div>
                                ) : (
                                    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
                                        {impactResult.impacted_files?.map((file, idx) => (
                                            <div key={idx} className="p-2 border-b border-slate-100 last:border-b-0 text-xs font-mono text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                                <span className="text-sky-500">📄</span>
                                                {file}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
