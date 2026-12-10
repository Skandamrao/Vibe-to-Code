/* ──────────────────────────────────────────────────────────
   DetailsTabs
   Tabbed content inside the detail panel:
   Overview | Logic Map | Debugger | AI Copilot | Impact
   ────────────────────────────────────────────────────────── */

import { lazy, Suspense, useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import {
    getFlowchart,
    getDebugExplanation,
    suggestRefactor,
    applyPatches,
    getImpactAnalysis,
    generateTests,
    generateDocs,
    generateCleanup,
} from '../../services/api';

const TABS = ['Overview', 'Logic Map', 'Debugger', 'AI Copilot', 'Impact'];
const MermaidDiagram = lazy(() => import('../Map/MermaidDiagram'));

export default function DetailsTabs({ node, workspaceId, onReload, onOpenInLive }) {
    const [activeTab, setActiveTab] = useState(0);

    const isFolder = node?.type === 'folder';
    const nodeCode = node?.code || '';
    const nodeLanguage = node?.language || 'python';

    // Logic Map state
    const [mermaidCode, setMermaidCode] = useState(null);
    const [flowSummary, setFlowSummary] = useState('');
    const [flowLoading, setFlowLoading] = useState(false);
    const [flowError, setFlowError] = useState('');

    // Debugger state (reset per node via key={node.id} in DetailsPanel)
    const [debugCode, setDebugCode] = useState(isFolder ? '' : nodeCode);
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
    const [copiedCode, setCopiedCode] = useState(false);
    const [copiedMermaid, setCopiedMermaid] = useState(false);

    const getFolderGraph = useCallback((folderNode) => {
        if (!folderNode.children || folderNode.children.length === 0) {
            return 'graph TD\n  Empty[Empty Folder]';
        }

        let graph = 'graph TD\n';
        const rootId = `Root[/${folderNode.name}/]`;
        graph += `  ${rootId}\n`;

        folderNode.children.forEach((child, i) => {
            const childId = `C${i}`;
            if (child.type === 'folder') {
                graph += `  ${childId}["Folder: ${child.name}"]\n`;
            } else {
                graph += `  ${childId}("${child.name}")\n`;
            }
            graph += `  ${rootId} --> ${childId}\n`;
        });

        return graph;
    }, []);

    const handleGenerateFlowchart = useCallback(async () => {
        setFlowLoading(true);
        setFlowError('');
        setMermaidCode(null);
        setFlowSummary('');

        try {
            if (isFolder) {
                const graph = getFolderGraph(node);
                setMermaidCode(graph);
                setFlowSummary(`Folder structure for '${node.name}' with ${node.children?.length || 0} items.`);
            } else if (nodeCode) {
                const result = await getFlowchart(nodeCode, nodeLanguage);
                setMermaidCode(result.mermaidCode);
                setFlowSummary(result.summary);
            } else {
                setFlowError('No source code available for this file.');
            }
        } catch (err) {
            setFlowError(err.message);
        } finally {
            setFlowLoading(false);
        }
    }, [node, nodeCode, nodeLanguage, isFolder, getFolderGraph]);

    const handleDebugExplain = useCallback(async () => {
        const code = debugCode.trim() ? debugCode : `x = [1, 2, 3]\nprint(x[99])`;
        setDebugLoading(true);
        try {
            const result = await getDebugExplanation(
                code,
                nodeLanguage,
                debugLine ? parseInt(debugLine, 10) : null,
                debugError || null,
                null,
                debugStackTrace || null,
                debugEnvironment || null,
                debugExpected || null,
                debugActual || null
            );
            setDebugResult(result);
        } catch (err) {
            setDebugResult({
                explanation: `API error: ${err.message}`,
                fixSuggestion: '',
                root_cause: '',
                affected_code: '',
                confidence: '',
                related_files: '',
                test_recommendation: '',
                concept: '',
                stdout: '',
            });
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
        nodeLanguage,
    ]);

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

            setRefactorResult({
                explanation: data?.explanation || `Generated via AI ${toolType.toUpperCase()} tool.`,
                patches: data?.patches || [],
            });
            setRefactorPrompt(`AI Tool: ${toolType}`);
        } catch (err) {
            setRefactorError(err.message);
        } finally {
            setRefactorLoading(false);
        }
    };

    const handleApplyPatches = async () => {
        if (!refactorResult?.patches?.length || !workspaceId) return;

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

    const lineCount = nodeCode ? nodeCode.split(/\r?\n/).length : 0;
    const fnCount = nodeCode ? (nodeCode.match(/\b(function|def)\s+[A-Za-z0-9_]+|=>/g) || []).length : 0;
    const clsCount = nodeCode ? (nodeCode.match(/\bclass\s+[A-Za-z0-9_]+/g) || []).length : 0;
    const impCount = nodeCode ? (nodeCode.match(/^\s*(import|from)\s+/gm) || []).length : 0;

    return (
        <div>
            {/* ── Tab Strip ──────────────────────────────────── */}
            <div className="flex items-center justify-between border-b border-[var(--border)] px-1.5">
                {TABS.map((tab, i) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(i)}
                        className={`
                            px-1 py-2.5 text-[10px] font-semibold tracking-tight whitespace-nowrap transition-colors cursor-pointer border-b-2
                            ${activeTab === i
                                ? 'text-[var(--primary)] border-[var(--primary)]'
                                : 'text-[var(--text-subtle)] border-transparent hover:text-[var(--text)]'
                            }
                        `}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* ── Tab Content ────────────────────────────────── */}
            <div className="p-4 text-xs animate-fadeIn" key={`${activeTab}-${node.id}`}>

                {/* ═══ TAB 0: Overview ═══════════════════════════ */}
                {activeTab === 0 && (
                    <div className="space-y-4">
                        <p className="text-[var(--text-muted)] leading-relaxed">
                            {node.description || (isFolder ? `Directory containing ${node.children?.length || 0} item(s).` : `${nodeLanguage.toUpperCase()} source module.`)}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="p-2.5 rounded-lg vibe-surface-soft border">
                                <span className="text-[var(--text-subtle)] uppercase block text-[10px] font-bold">Type</span>
                                <span className="font-semibold text-[var(--text)] mt-1 block">
                                    {isFolder ? 'Folder' : 'Source File'}
                                </span>
                            </div>
                            {node.language && (
                                <div className="p-2.5 rounded-lg vibe-surface-soft border">
                                    <span className="text-[var(--text-subtle)] uppercase block text-[10px] font-bold">Language</span>
                                    <span className="font-semibold text-[var(--primary)] mt-1 block">{node.language}</span>
                                </div>
                            )}
                            {!isFolder && nodeCode && (
                                <>
                                    <div className="p-2.5 rounded-lg vibe-surface-soft border">
                                        <span className="text-[var(--text-subtle)] uppercase block text-[10px] font-bold">Size</span>
                                        <span className="font-semibold text-[var(--text)] mt-1 block">{lineCount} lines · {nodeCode.length} chars</span>
                                    </div>
                                    <div className="p-2.5 rounded-lg vibe-surface-soft border">
                                        <span className="text-[var(--text-subtle)] uppercase block text-[10px] font-bold">Symbols</span>
                                        <span className="font-semibold text-[var(--text)] mt-1 block">{fnCount} fn · {clsCount} cls · {impCount} imp</span>
                                    </div>
                                </>
                            )}
                            {isFolder && node.children && (
                                <div className="p-2.5 rounded-lg vibe-surface-soft border">
                                    <span className="text-[var(--text-subtle)] uppercase block text-[10px] font-bold">Contents</span>
                                    <span className="font-semibold text-[var(--text)] mt-1 block">{node.children.length} direct items</span>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                onClick={() => setActiveTab(1)}
                                className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-[var(--primary-strong)] hover:opacity-90 rounded-lg transition-opacity"
                            >
                                Logic Map
                            </button>
                            {!isFolder && (
                                <button
                                    onClick={() => setActiveTab(2)}
                                    className="flex-1 px-3 py-2 text-xs font-semibold vibe-btn-secondary rounded-lg transition-colors"
                                >
                                    Debug Code
                                </button>
                            )}
                            {!isFolder && onOpenInLive && (
                                <button
                                    onClick={() => onOpenInLive(node)}
                                    className="w-full px-3 py-2 text-xs font-semibold text-[var(--primary)] bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 rounded-lg transition-colors"
                                >
                                    Open in Live Code Studio
                                </button>
                            )}
                        </div>

                        {nodeCode && (
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-[10px] font-bold text-[var(--text-subtle)] uppercase tracking-wider">Source Preview</p>
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(nodeCode).then(() => {
                                                setCopiedCode(true);
                                                setTimeout(() => setCopiedCode(false), 1500);
                                            });
                                        }}
                                        className="text-[11px] font-semibold text-[var(--primary)] hover:underline"
                                    >
                                        {copiedCode ? '✓ Copied' : 'Copy Source'}
                                    </button>
                                </div>
                                <pre className="text-[11px] bg-[#0b1019] text-emerald-300 border border-[var(--border)] p-3 rounded-lg overflow-auto max-h-52 leading-relaxed" style={{ fontFamily: 'var(--font-mono)' }}>
                                    {nodeCode}
                                </pre>
                            </div>
                        )}
                        {!nodeCode && !isFolder && (
                            <div className="text-xs text-[var(--text-subtle)] italic">No source code preview available.</div>
                        )}
                    </div>
                )}

                {/* ═══ TAB 1: Logic Map ══════════════════════════ */}
                {activeTab === 1 && (
                    <div className="space-y-3">
                        <p className="text-xs text-[var(--text-muted)]">
                            {isFolder
                                ? 'Visualize the folder hierarchy and nested modules.'
                                : 'Generate an interactive Mermaid flowchart of the code logic using AI or AST fallback.'}
                        </p>

                        <button
                            onClick={handleGenerateFlowchart}
                            disabled={flowLoading}
                            className="w-full px-3 py-2 text-xs font-semibold text-white bg-[var(--primary-strong)] rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                        >
                            {flowLoading ? 'Analysing…' : (isFolder ? 'View Folder Structure' : 'Generate Logic Map')}
                        </button>

                        {flowError && (
                            <div className="p-2.5 text-xs text-rose-300 bg-rose-500/15 rounded-lg border border-rose-500/30">
                                {flowError}
                            </div>
                        )}

                        {flowSummary && (
                            <div className="p-3 text-xs text-[var(--text-muted)] vibe-surface-soft rounded-lg border">
                                <strong className="text-[var(--text)]">Summary:</strong> {flowSummary}
                            </div>
                        )}

                        {mermaidCode && (
                            <div className="space-y-2">
                                <div className="flex justify-end">
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(mermaidCode).then(() => {
                                                setCopiedMermaid(true);
                                                setTimeout(() => setCopiedMermaid(false), 1500);
                                            });
                                        }}
                                        className="text-[11px] font-semibold text-[var(--primary)] hover:underline"
                                    >
                                        {copiedMermaid ? '✓ Copied Mermaid' : 'Copy Mermaid Source'}
                                    </button>
                                </div>
                                <Suspense fallback={<div className="text-xs text-[var(--text-subtle)]">Loading diagram renderer…</div>}>
                                    <MermaidDiagram code={mermaidCode} />
                                </Suspense>
                            </div>
                        )}
                    </div>
                )}

                {/* ═══ TAB 2: Intelligent Debugger ═══════════════ */}
                {activeTab === 2 && (
                    <div className="space-y-3">
                        <p className="text-xs text-[var(--text-muted)]">
                            Execute Python/C++ in a sandbox or paste an error &amp; stack trace for plain-English diagnosis.
                        </p>

                        <textarea
                            value={debugCode}
                            onChange={(e) => setDebugCode(e.target.value)}
                            placeholder={`x = [1, 2, 3]\nprint(x[99])`}
                            rows={8}
                            className="w-full text-xs p-2.5 vibe-input rounded-lg resize-none"
                            style={{ fontFamily: 'var(--font-mono)' }}
                        />

                        <div className="flex gap-2">
                            <input
                                value={debugLine}
                                onChange={(e) => setDebugLine(e.target.value)}
                                placeholder="Line #"
                                className="w-16 text-xs p-2 vibe-input rounded-lg"
                            />
                            <input
                                value={debugError}
                                onChange={(e) => setDebugError(e.target.value)}
                                placeholder="Error message (optional)"
                                className="flex-1 text-xs p-2 vibe-input rounded-lg"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <input
                                value={debugEnvironment}
                                onChange={(e) => setDebugEnvironment(e.target.value)}
                                placeholder="Environment"
                                className="text-xs p-2 vibe-input rounded-lg"
                            />
                            <input
                                value={debugStackTrace}
                                onChange={(e) => setDebugStackTrace(e.target.value)}
                                placeholder="Stack trace"
                                className="text-xs p-2 vibe-input rounded-lg"
                            />
                            <input
                                value={debugExpected}
                                onChange={(e) => setDebugExpected(e.target.value)}
                                placeholder="Expected behavior"
                                className="text-xs p-2 vibe-input rounded-lg"
                            />
                            <input
                                value={debugActual}
                                onChange={(e) => setDebugActual(e.target.value)}
                                placeholder="Actual behavior"
                                className="text-xs p-2 vibe-input rounded-lg"
                            />
                        </div>

                        <button
                            onClick={handleDebugExplain}
                            disabled={debugLoading}
                            className="w-full px-3 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
                        >
                            {debugLoading ? 'Analysing…' : 'Diagnose & Explain'}
                        </button>

                        {debugResult && (
                            <div className="space-y-2.5 animate-fadeIn pt-1">
                                {(debugResult.confidence || debugResult.concept) && (
                                    <div className="flex flex-wrap items-center gap-2">
                                        {debugResult.confidence && (
                                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-blue-500/15 text-[var(--primary)] border border-blue-500/25">
                                                Confidence: {debugResult.confidence}
                                            </span>
                                        )}
                                        {debugResult.concept && (
                                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-violet-500/15 text-violet-400 border border-violet-500/25">
                                                {debugResult.concept}
                                            </span>
                                        )}
                                    </div>
                                )}

                                {debugResult.root_cause && (
                                    <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30">
                                        <p className="text-[11px] font-bold text-rose-400 mb-1">Root Cause</p>
                                        <p className="text-xs text-[var(--text)]">{debugResult.root_cause}</p>
                                    </div>
                                )}

                                <div className="p-3 rounded-lg vibe-surface-soft border">
                                    <p className="text-[11px] font-bold text-[var(--text-subtle)] mb-1">Explanation</p>
                                    <p className="text-xs text-[var(--text)] whitespace-pre-wrap leading-relaxed">{debugResult.explanation}</p>
                                </div>

                                {debugResult.stdout && (
                                    <div className="p-3 rounded-lg bg-[#0b1019] border border-[var(--border)]">
                                        <p className="text-[10px] font-bold uppercase text-[var(--text-subtle)] mb-1">Sandbox stdout</p>
                                        <pre className="text-xs text-emerald-400 whitespace-pre-wrap" style={{ fontFamily: 'var(--font-mono)' }}>
                                            {debugResult.stdout}
                                        </pre>
                                    </div>
                                )}

                                {(debugResult.affected_code || debugResult.related_files) && (
                                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                                        <p className="text-[11px] font-bold text-amber-400 mb-1">Affected Code &amp; Files</p>
                                        {debugResult.affected_code && <p className="text-xs text-[var(--text-muted)]">Code: {debugResult.affected_code}</p>}
                                        {debugResult.related_files && <p className="text-xs text-[var(--text-muted)] mt-1">Files: {debugResult.related_files}</p>}
                                    </div>
                                )}

                                {debugResult.fixSuggestion && (
                                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                                        <p className="text-[11px] font-bold text-emerald-400 mb-1">Suggested Fix</p>
                                        <pre className="text-xs text-[var(--text)] whitespace-pre-wrap" style={{ fontFamily: 'var(--font-mono)' }}>
                                            {debugResult.fixSuggestion}
                                        </pre>
                                    </div>
                                )}

                                {debugResult.test_recommendation && (
                                    <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/30">
                                        <p className="text-[11px] font-bold text-sky-400 mb-1">Test Recommendation</p>
                                        <p className="text-xs text-[var(--text-muted)]">{debugResult.test_recommendation}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* ═══ TAB 3: AI Copilot ═════════════════════════ */}
                {activeTab === 3 && (
                    <div className="space-y-3">
                        {!isFolder && (
                            <div className="grid grid-cols-3 gap-2">
                                <button onClick={() => handleAITool('tests')} disabled={refactorLoading} className="py-2 vibe-btn-secondary text-xs font-semibold rounded-lg disabled:opacity-50">Add Tests</button>
                                <button onClick={() => handleAITool('docs')} disabled={refactorLoading} className="py-2 vibe-btn-secondary text-xs font-semibold rounded-lg disabled:opacity-50">Add Docs</button>
                                <button onClick={() => handleAITool('cleanup')} disabled={refactorLoading} className="py-2 vibe-btn-secondary text-xs font-semibold rounded-lg disabled:opacity-50">Cleanup</button>
                            </div>
                        )}

                        <form onSubmit={handleRefactor} className="space-y-2">
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">Refactor Prompt</label>
                            <textarea
                                value={refactorPrompt}
                                onChange={(e) => setRefactorPrompt(e.target.value)}
                                placeholder="e.g. Extract validation logic into a helper function…"
                                className="w-full h-20 p-2.5 text-xs vibe-input rounded-lg resize-none"
                            />
                            <button
                                type="submit"
                                disabled={refactorLoading || !refactorPrompt.trim() || !workspaceId || isFolder}
                                className="w-full py-2 bg-[var(--primary-strong)] hover:opacity-90 text-white text-xs font-semibold rounded-lg disabled:opacity-50 transition-opacity"
                            >
                                {refactorLoading ? 'Analyzing Workspace…' : 'Generate Refactor Plan'}
                            </button>
                        </form>

                        {refactorError && (
                            <div className="p-3 text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg">
                                {refactorError}
                            </div>
                        )}

                        {applySuccess && (
                            <div className="p-3 text-xs text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg">
                                ✓ {applySuccess}
                            </div>
                        )}

                        {refactorResult && !applySuccess && (
                            <div className="animate-fadeIn space-y-3 pt-1">
                                <div className="vibe-surface-soft border rounded-lg p-3">
                                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)] mb-1.5">Plan Explanation</h3>
                                    <div className="text-xs text-[var(--text)] prose prose-sm max-w-none">
                                        <ReactMarkdown>{refactorResult.explanation}</ReactMarkdown>
                                    </div>
                                </div>

                                {refactorResult.patches?.length > 0 && (
                                    <>
                                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">
                                            Proposed Changes ({refactorResult.patches.length})
                                        </h3>
                                        {refactorResult.patches.map((patch, idx) => (
                                            <div key={idx} className="border border-[var(--border)] rounded-lg overflow-hidden">
                                                <div className="vibe-surface-soft px-3 py-1.5 text-[11px] font-mono font-semibold border-b border-[var(--border)] text-[var(--text)]">
                                                    {patch.file_path}
                                                </div>
                                                <div className="max-h-60 overflow-y-auto bg-[#0b1019] p-3">
                                                    <pre className="text-[11px] font-mono text-emerald-300 m-0">
                                                        {patch.new_content}
                                                    </pre>
                                                </div>
                                            </div>
                                        ))}

                                        <div className="flex gap-2">
                                            <button
                                                onClick={handleApplyPatches}
                                                disabled={applyLoading}
                                                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                                            >
                                                {applyLoading ? 'Applying…' : 'Apply & Create Snapshot'}
                                            </button>
                                            <button
                                                onClick={() => setRefactorResult(null)}
                                                disabled={applyLoading}
                                                className="py-2 px-3 vibe-btn-secondary text-xs font-semibold rounded-lg disabled:opacity-50"
                                            >
                                                Discard
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* ═══ TAB 4: Impact Analysis ══════════════════════════ */}
                {activeTab === 4 && (
                    <div className="space-y-3">
                        <p className="text-xs text-[var(--text-muted)]">
                            Identify every module that transitively imports this file before modifying it.
                        </p>

                        <button
                            onClick={handleImpactAnalysis}
                            disabled={impactLoading || isFolder}
                            className="w-full px-3 py-2 text-xs font-semibold text-white bg-[var(--primary-strong)] rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                        >
                            {impactLoading ? 'Analysing…' : 'Analyze Blast Radius'}
                        </button>

                        {impactError && (
                            <div className="p-2.5 text-xs text-rose-300 bg-rose-500/15 rounded-lg border border-rose-500/30">
                                {impactError}
                            </div>
                        )}

                        {impactResult && (
                            <div className="animate-fadeIn mt-2 space-y-2">
                                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">Impacted Files</h3>
                                {impactResult.impacted_files?.length === 0 ? (
                                    <div className="p-3 bg-emerald-500/10 text-emerald-400 text-xs font-semibold rounded-lg border border-emerald-500/25">
                                        No other files depend on this module.
                                    </div>
                                ) : (
                                    <div className="vibe-surface border rounded-lg divide-y divide-[var(--border)] overflow-hidden">
                                        {impactResult.impacted_files?.map((file, idx) => (
                                            <div key={idx} className="p-2.5 text-xs font-mono text-[var(--text)]">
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
