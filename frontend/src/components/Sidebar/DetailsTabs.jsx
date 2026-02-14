/* ──────────────────────────────────────────────────────────
   DetailsTabs
   Tabbed content inside the detail panel:
   Overview | Logic Map | Human-Speak Debugger
   ────────────────────────────────────────────────────────── */

import { useState, useCallback, useMemo } from 'react';
import MermaidDiagram from '../Map/MermaidDiagram';
import { getFlowchart, getDebugExplanation } from '../../services/api';

const TABS = ['Overview', 'Logic Map', 'Debugger'];

export default function DetailsTabs({ node }) {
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
    const [debugResult, setDebugResult] = useState(null);
    const [debugLoading, setDebugLoading] = useState(false);

    if (!node) return null;

    const isFolder = node.type === 'folder';
    // Use actual node code if available
    const nodeCode = node.code || '';
    const nodeLanguage = node.language || 'python';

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
            const label = child.type === 'folder' ? `/${child.name}/` : child.name;
            const shape = child.type === 'folder' ? '[]' : '()';
            // e.g. folder in box, file in round bracket? 
            // Better: folder rect, file rounded rect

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

        // Apply classes (simple logic for now)
        // In a real app we'd map IDs to classes properly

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
            );
            setDebugResult(result);
        } catch (err) {
            setDebugResult({ explanation: `API error: ${err.message}`, fixSuggestion: '', concept: '' });
        } finally {
            setDebugLoading(false);
        }
    }, [debugCode, debugLine, debugError, nodeCode, nodeLanguage]);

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

                        {mermaidCode && <MermaidDiagram code={mermaidCode} />}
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
                                placeholder="Error message (optional)"
                                className="flex-1 text-xs p-2 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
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
                                    <p className="text-xs font-semibold text-rose-600 mb-1">💬 What went wrong</p>
                                    <p className="text-xs text-rose-800">{debugResult.explanation}</p>
                                </div>

                                {debugResult.fixSuggestion && (
                                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                                        <p className="text-xs font-semibold text-emerald-600 mb-1">✅ Suggested Fix</p>
                                        <pre className="text-xs text-emerald-800 whitespace-pre-wrap" style={{ fontFamily: 'var(--font-mono)' }}>
                                            {debugResult.fixSuggestion}
                                        </pre>
                                    </div>
                                )}

                                {debugResult.concept && (
                                    <div className="p-3 rounded-lg bg-sky-50 border border-sky-200">
                                        <p className="text-xs font-semibold text-sky-600 mb-1">📚 Concept to Learn</p>
                                        <p className="text-xs text-sky-800">{debugResult.concept}</p>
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
