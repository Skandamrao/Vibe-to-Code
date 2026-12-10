import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { analyzeLiveCode, getDebugExplanation, runSandboxCode } from '../../services/api';

const MermaidDiagram = lazy(() => import('../Map/MermaidDiagram'));

const PRESETS = [
    {
        id: 'voting',
        label: 'Voting Check',
        language: 'python',
        filename: 'eligibility.py',
        testInput: '',
        code: `def check_voting_eligibility(age, has_id):
    if age >= 18:
        if has_id:
            status = "Eligible to vote"
            return status
        else:
            status = "Missing ID"
            return status
    else:
        status = "Too young to vote"
        return status

print(check_voting_eligibility(20, True))`,
    },
    {
        id: 'evenodd',
        label: 'Even / Odd',
        language: 'python',
        filename: 'even_odd.py',
        testInput: '14',
        code: `n = int(input("Enter a number: "))

if n % 2 == 0:
    print("Even number")
else:
    print("Odd number")`,
    },
    {
        id: 'loop',
        label: 'Loop Sum',
        language: 'python',
        filename: 'sum_evens.py',
        testInput: '',
        code: `def sum_even_numbers(n):
    total = 0
    for i in range(n):
        if i % 2 == 0:
            total += i
    return total

print("Sum of evens:", sum_even_numbers(10))`,
    },
    {
        id: 'buggy',
        label: 'Buggy Demo',
        language: 'python',
        filename: 'bug_demo.py',
        testInput: '',
        code: `def find_average(nums):
    total = 0
    for n in nums:
        total += n
    return total / len(nums)

print(find_average([]))`,
    },
];

const DEFAULT_EXT = {
    python: 'main.py',
    cpp: 'main.cpp',
    javascript: 'index.js',
    typescript: 'index.ts',
};

export default function LiveStudio({ initialFile }) {
    const [language, setLanguage] = useState(initialFile?.language || 'python');
    const [filename, setFilename] = useState(initialFile?.name || 'eligibility.py');
    const [code, setCode] = useState(initialFile?.code || PRESETS[0].code);
    const [testInput, setTestInput] = useState('');
    const [activeRightTab, setActiveRightTab] = useState('flowchart'); // flowchart | explanation | debugger | console

    const [analysis, setAnalysis] = useState(null);
    const [analysisLoading, setAnalysisLoading] = useState(false);
    const [analysisError, setAnalysisError] = useState('');
    const [debounceState, setDebounceState] = useState('idle'); // idle | waiting | synced

    const [execResult, setExecResult] = useState(null);
    const [execLoading, setExecLoading] = useState(false);

    const [debugResult, setDebugResult] = useState(null);
    const [debugLoading, setDebugLoading] = useState(false);

    const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
    const [copiedMermaid, setCopiedMermaid] = useState(false);

    const textareaRef = useRef(null);
    const gutterRef = useRef(null);

    // Sync when user sends a file from Project Map / DetailsPanel
    useEffect(() => {
        if (initialFile?.code !== undefined) {
            setCode(initialFile.code);
            setLanguage(initialFile.language || 'python');
            setFilename(initialFile.name || DEFAULT_EXT[initialFile.language] || 'main.py');
            setExecResult(null);
            setDebugResult(null);
        }
    }, [initialFile]);

    // 400ms Debounced Live Analysis (Slides 7, 8, 10)
    useEffect(() => {
        if (!code.trim()) {
            setAnalysis(null);
            setDebounceState('idle');
            return;
        }

        setDebounceState('waiting');
        let cancelled = false;
        const timer = setTimeout(async () => {
            setAnalysisLoading(true);
            setAnalysisError('');
            try {
                const res = await analyzeLiveCode(code, language, { includeAi: true });
                if (!cancelled) {
                    setAnalysis(res);
                    setDebounceState('synced');
                }
            } catch (err) {
                if (!cancelled) {
                    setAnalysisError(err.message);
                    setDebounceState('idle');
                }
            } finally {
                if (!cancelled) setAnalysisLoading(false);
            }
        }, 400);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [code, language]);

    const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code]);

    const updateCursor = () => {
        const el = textareaRef.current;
        if (!el) return;
        const before = code.slice(0, el.selectionStart);
        const lines = before.split('\n');
        setCursorPos({ line: lines.length, col: lines[lines.length - 1].length + 1 });
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const el = e.currentTarget;
            const start = el.selectionStart;
            const end = el.selectionEnd;
            const updated = code.slice(0, start) + '    ' + code.slice(end);
            setCode(updated);
            requestAnimationFrame(() => {
                el.selectionStart = el.selectionEnd = start + 4;
                updateCursor();
            });
        }
    };

    const handleScroll = () => {
        if (gutterRef.current && textareaRef.current) {
            gutterRef.current.scrollTop = textareaRef.current.scrollTop;
        }
    };

    const handleRunCode = useCallback(async () => {
        setExecLoading(true);
        setActiveRightTab('console');
        try {
            const res = await runSandboxCode(code, language, testInput);
            setExecResult(res);
        } catch (err) {
            setExecResult({
                stdout: '',
                stderr: err.message,
                returncode: -1,
                timed_out: false,
                duration_ms: 0,
            });
        } finally {
            setExecLoading(false);
        }
    }, [code, language, testInput]);

    const handleDiagnoseBug = useCallback(async () => {
        setDebugLoading(true);
        setActiveRightTab('debugger');
        try {
            const errMsg = execResult?.stderr || (analysis?.syntaxError ? `SyntaxError on line ${analysis.syntaxError.line}: ${analysis.syntaxError.message}` : null);
            const res = await getDebugExplanation(
                code,
                language,
                analysis?.syntaxError?.line || null,
                errMsg,
                testInput || null,
                execResult?.stderr || null,
                language === 'python' ? 'Python 3 Sandbox' : `${language} runtime`,
                null,
                null
            );
            setDebugResult(res);
        } catch (err) {
            setDebugResult({
                explanation: `Debugger API error: ${err.message}`,
                root_cause: '',
                fixSuggestion: '',
                concept: '',
                confidence: '',
                stdout: '',
                affected_code: '',
                related_files: '',
                test_recommendation: '',
            });
        } finally {
            setDebugLoading(false);
        }
    }, [analysis, code, execResult, language, testInput]);

    const applyPreset = (preset) => {
        setCode(preset.code);
        setLanguage(preset.language);
        setFilename(preset.filename);
        setTestInput(preset.testInput || '');
        setExecResult(null);
        setDebugResult(null);
    };

    return (
        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-[var(--bg)]">
            {/* ── Studio Toolbar ───────────────────────────────── */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 vibe-surface-elevated border-b border-[var(--border)]">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md vibe-surface-soft border text-xs font-mono font-semibold text-[var(--text)]">
                        {filename}
                    </span>

                    <select
                        value={language}
                        onChange={(e) => {
                            const nextLang = e.target.value;
                            setLanguage(nextLang);
                            setFilename(DEFAULT_EXT[nextLang] || 'main.txt');
                        }}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md vibe-input cursor-pointer"
                        aria-label="Programming language"
                    >
                        <option value="python">Python (AST)</option>
                        <option value="cpp">C++ (g++)</option>
                        <option value="javascript">JavaScript</option>
                        <option value="typescript">TypeScript</option>
                    </select>

                    <div className="hidden md:flex items-center gap-1.5 ml-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-subtle)] mr-1">Examples:</span>
                        {PRESETS.map((preset) => (
                            <button
                                key={preset.id}
                                onClick={() => applyPreset(preset)}
                                className="px-2 py-1 text-[11px] font-medium rounded-md vibe-btn-secondary transition-colors"
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                        analysisLoading
                            ? 'bg-blue-500/15 text-[var(--primary)] border-blue-500/30'
                            : analysis?.cached
                                ? 'bg-emerald-500/15 text-[var(--success)] border-emerald-500/30'
                                : debounceState === 'waiting'
                                    ? 'bg-amber-500/15 text-[var(--warning)] border-amber-500/30'
                                    : 'vibe-surface-soft text-[var(--text-muted)]'
                    }`}>
                        {analysisLoading
                            ? 'Analyzing…'
                            : debounceState === 'waiting'
                                ? '400ms Debounce…'
                                : analysis
                                    ? `${analysis.cached ? 'TTL Cache Hit' : 'AST + AI Synced'} · ${analysis.duration_ms}ms`
                                    : 'Ready'}
                    </span>

                    <button
                        onClick={handleDiagnoseBug}
                        disabled={debugLoading || !code.trim()}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-45 transition-colors"
                    >
                        {debugLoading ? 'Diagnosing…' : 'Debug'}
                    </button>

                    <button
                        onClick={handleRunCode}
                        disabled={execLoading || !code.trim()}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-45 transition-colors"
                    >
                        {execLoading ? 'Running…' : '▶ Run Code'}
                    </button>
                </div>
            </div>

            {/* ── Split-Screen Workspace ───────────────────────── */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0 overflow-hidden">
                {/* ── Left Pane: Live Code Editor ─────────────── */}
                <section className="flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[#0b1019]">
                    <div className="flex-1 flex min-h-0 relative overflow-hidden">
                        {/* Line Number Gutter */}
                        <div
                            ref={gutterRef}
                            className="w-12 py-3 px-2 text-right select-none overflow-hidden text-xs leading-6 text-slate-500 bg-[#080c14] border-r border-slate-800/80"
                            style={{ fontFamily: 'var(--font-mono)' }}
                            aria-hidden="true"
                        >
                            {Array.from({ length: lineCount }, (_, idx) => {
                                const ln = idx + 1;
                                const isErrLine = analysis?.syntaxError?.line === ln;
                                return (
                                    <div
                                        key={ln}
                                        className={isErrLine ? 'text-rose-400 font-bold' : ln === cursorPos.line ? 'text-sky-400' : ''}
                                    >
                                        {ln}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Code Textarea */}
                        <textarea
                            ref={textareaRef}
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            onKeyDown={handleKeyDown}
                            onScroll={handleScroll}
                            onClick={updateCursor}
                            onKeyUp={updateCursor}
                            spellCheck={false}
                            placeholder="Write or paste Python / C++ / JS / TS code here..."
                            className="flex-1 w-full h-full p-3 bg-transparent text-slate-100 text-xs leading-6 resize-none outline-none overflow-auto"
                            style={{ fontFamily: 'var(--font-mono)', tabSize: 4 }}
                        />
                    </div>

                    {/* Stdin Input + Editor Footer */}
                    <div className="px-3 py-2 bg-[#080c14] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">stdin:</span>
                            <input
                                value={testInput}
                                onChange={(e) => setTestInput(e.target.value)}
                                placeholder="Optional program input (for input() / cin)…"
                                className="flex-1 bg-slate-900/90 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 placeholder-slate-600 outline-none focus:border-blue-500"
                                style={{ fontFamily: 'var(--font-mono)' }}
                            />
                        </div>
                        <span className="font-mono text-slate-500">
                            Ln {cursorPos.line}, Col {cursorPos.col} · {code.length} chars
                        </span>
                    </div>
                </section>

                {/* ── Right Pane: Tabbed Live Visualization ───── */}
                <section className="flex flex-col min-h-0 overflow-hidden vibe-surface">
                    {/* Right Pane Tabs */}
                    <div className="flex items-center justify-between px-3 border-b border-[var(--border)] vibe-surface-elevated">
                        <div className="flex">
                            {[
                                { id: 'flowchart', label: 'Live Flowchart' },
                                { id: 'explanation', label: 'Code Tutor' },
                                { id: 'debugger', label: 'Debugger' },
                                { id: 'console', label: 'Sandbox Output' },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveRightTab(tab.id)}
                                    className={`px-3 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                                        activeRightTab === tab.id
                                            ? 'text-[var(--primary)] border-[var(--primary)]'
                                            : 'text-[var(--text-subtle)] border-transparent hover:text-[var(--text)]'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {activeRightTab === 'flowchart' && analysis?.mermaidCode && (
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(analysis.mermaidCode).then(() => {
                                        setCopiedMermaid(true);
                                        setTimeout(() => setCopiedMermaid(false), 1500);
                                    });
                                }}
                                className="text-[11px] font-semibold text-[var(--primary)] hover:underline whitespace-nowrap"
                            >
                                {copiedMermaid ? '✓ Copied Mermaid' : 'Copy Mermaid'}
                            </button>
                        )}
                    </div>

                    {/* Right Pane Body */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 vibe-surface-soft">
                        {analysisError && (
                            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs">
                                {analysisError}
                            </div>
                        )}

                        {analysis?.syntaxError && (
                            <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-xs text-[var(--text)] flex items-center justify-between gap-2">
                                <span>
                                    <strong className="text-amber-400">SyntaxError (line {analysis.syntaxError.line}):</strong>{' '}
                                    {analysis.syntaxError.message}
                                </span>
                                <button
                                    onClick={handleDiagnoseBug}
                                    className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold shrink-0"
                                >
                                    Explain Error
                                </button>
                            </div>
                        )}

                        {activeRightTab === 'flowchart' && (
                            <div className="space-y-4">
                                {analysis?.astStats && (
                                    <div className="grid grid-cols-4 gap-2 text-center">
                                        {[
                                            { label: 'Functions', val: analysis.astStats.functions ?? 0 },
                                            { label: 'Branches', val: analysis.astStats.branches ?? 0 },
                                            { label: 'Loops', val: analysis.astStats.loops ?? 0 },
                                            { label: 'Lines', val: analysis.astStats.loc ?? 0 },
                                        ].map((m) => (
                                            <div key={m.label} className="vibe-surface border rounded-lg p-2">
                                                <div className="text-[10px] font-bold uppercase text-[var(--text-subtle)]">{m.label}</div>
                                                <div className="text-base font-extrabold text-[var(--text)] mt-0.5">{m.val}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {analysis?.summary && (
                                    <div className="p-3 rounded-lg vibe-surface border text-xs text-[var(--text-muted)]">
                                        <strong className="text-[var(--text)]">AST Summary:</strong> {analysis.summary}
                                    </div>
                                )}

                                {analysis?.mermaidCode ? (
                                    <Suspense fallback={<div className="text-xs text-[var(--text-subtle)]">Loading Mermaid diagram…</div>}>
                                        <MermaidDiagram code={analysis.mermaidCode} />
                                    </Suspense>
                                ) : (
                                    <div className="text-center py-14 text-xs text-[var(--text-subtle)]">
                                        Start typing code on the left to generate a live control-flow diagram.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeRightTab === 'explanation' && (
                            <div className="vibe-surface border rounded-xl p-5">
                                {analysis?.explanation ? (
                                    <div className="prose prose-sm max-w-none text-xs text-[var(--text)] leading-relaxed">
                                        <ReactMarkdown>{analysis.explanation}</ReactMarkdown>
                                    </div>
                                ) : (
                                    <div className="text-xs text-[var(--text-subtle)] text-center py-10">
                                        Type or select an example snippet to see a plain-English Code Tutor explanation.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeRightTab === 'debugger' && (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between vibe-surface border rounded-lg p-3">
                                    <span className="text-xs text-[var(--text-muted)]">
                                        Runs sandbox execution + AI/static diagnosis for the current editor code.
                                    </span>
                                    <button
                                        onClick={handleDiagnoseBug}
                                        disabled={debugLoading}
                                        className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shrink-0"
                                    >
                                        {debugLoading ? 'Analysing…' : 'Run Diagnosis'}
                                    </button>
                                </div>

                                {debugResult ? (
                                    <div className="space-y-2.5 animate-fadeIn">
                                        {(debugResult.confidence || debugResult.concept) && (
                                            <div className="flex flex-wrap gap-2">
                                                {debugResult.confidence && (
                                                    <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-blue-500/15 text-[var(--primary)] border border-blue-500/25">
                                                        Confidence: {debugResult.confidence}
                                                    </span>
                                                )}
                                                {debugResult.concept && (
                                                    <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-violet-500/15 text-violet-400 border border-violet-500/25">
                                                        Concept: {debugResult.concept}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                        {debugResult.root_cause && (
                                            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30">
                                                <div className="text-[11px] font-bold text-rose-400 mb-1">Root Cause</div>
                                                <div className="text-xs text-[var(--text)]">{debugResult.root_cause}</div>
                                            </div>
                                        )}
                                        <div className="p-3 rounded-lg vibe-surface border">
                                            <div className="text-[11px] font-bold text-[var(--text-subtle)] mb-1">Explanation</div>
                                            <div className="text-xs text-[var(--text)] whitespace-pre-wrap leading-relaxed">{debugResult.explanation}</div>
                                        </div>
                                        {debugResult.stdout && (
                                            <div className="p-3 rounded-lg bg-[#0b1019] border border-[var(--border)]">
                                                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Sandbox stdout</div>
                                                <pre className="text-xs text-emerald-400 whitespace-pre-wrap" style={{ fontFamily: 'var(--font-mono)' }}>
                                                    {debugResult.stdout}
                                                </pre>
                                            </div>
                                        )}
                                        {debugResult.fixSuggestion && (
                                            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                                                <div className="text-[11px] font-bold text-emerald-400 mb-1">Suggested Fix</div>
                                                <pre className="text-xs text-[var(--text)] whitespace-pre-wrap" style={{ fontFamily: 'var(--font-mono)' }}>
                                                    {debugResult.fixSuggestion}
                                                </pre>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-10 text-xs text-[var(--text-subtle)]">
                                        Click “Debug” or “Run Diagnosis” to inspect errors and get fix recommendations.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeRightTab === 'console' && (
                            <div className="space-y-3">
                                {execResult ? (
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between vibe-surface border rounded-lg px-3.5 py-2.5 text-xs">
                                            <span className={`font-bold ${execResult.returncode === 0 ? 'text-[var(--success)]' : 'text-[var(--error)]'}`}>
                                                {execResult.timed_out
                                                    ? 'Timed Out (5s limit)'
                                                    : execResult.returncode === 0
                                                        ? 'Exited cleanly (code 0)'
                                                        : `Exited with code ${execResult.returncode}`}
                                            </span>
                                            <span className="font-mono text-[var(--text-subtle)]">{execResult.duration_ms} ms</span>
                                        </div>

                                        {execResult.stdout && (
                                            <div className="p-3.5 rounded-xl bg-[#0b1019] border border-[var(--border)]">
                                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">stdout</div>
                                                <pre className="text-xs text-emerald-400 whitespace-pre-wrap" style={{ fontFamily: 'var(--font-mono)' }}>
                                                    {execResult.stdout}
                                                </pre>
                                            </div>
                                        )}

                                        {execResult.stderr && (
                                            <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/30">
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">stderr</span>
                                                    <button
                                                        onClick={handleDiagnoseBug}
                                                        className="px-2.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold"
                                                    >
                                                        Explain Error
                                                    </button>
                                                </div>
                                                <pre className="text-xs text-rose-200 whitespace-pre-wrap" style={{ fontFamily: 'var(--font-mono)' }}>
                                                    {execResult.stderr}
                                                </pre>
                                            </div>
                                        )}

                                        {!execResult.stdout && !execResult.stderr && (
                                            <div className="vibe-surface border rounded-lg p-4 text-xs text-[var(--text-muted)]">
                                                Program completed with no output.
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-xs text-[var(--text-subtle)]">
                                        Click “▶ Run Code” to execute Python or C++ safely in the 5-second sandbox.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </main>
    );
}
