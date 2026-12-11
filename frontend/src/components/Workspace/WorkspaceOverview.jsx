import { useEffect, useMemo, useState } from 'react';
import { getCircularDependencies, getDependencies, getSnapshots, getWorkspaceHealth } from '../../services/api';

function walkTree(node, visitor) {
    if (!node) return;
    visitor(node);
    node.children?.forEach((child) => walkTree(child, visitor));
}

function getTreeMetrics(root) {
    const metrics = {
        files: 0,
        folders: 0,
        loc: 0,
        functions: 0,
        classes: 0,
        languages: new Map(),
        largeFiles: 0,
        topFiles: [],
    };

    walkTree(root, (node) => {
        if (node.type === 'folder') {
            metrics.folders += 1;
            return;
        }

        metrics.files += 1;
        const language = node.language || 'plaintext';
        metrics.languages.set(language, (metrics.languages.get(language) || 0) + 1);

        const lines = node.code ? node.code.split(/\r?\n/) : [];
        const lineCount = lines.length;
        if (node.code) {
            metrics.loc += lineCount;
            metrics.functions += (node.code.match(/\b(function|def)\s+[A-Za-z0-9_]+|=>/g) || []).length;
            metrics.classes += (node.code.match(/\bclass\s+[A-Za-z0-9_]+/g) || []).length;
            if (lineCount > 400) metrics.largeFiles += 1;
        }
        metrics.topFiles.push({
            name: node.name,
            path: node.path,
            language,
            loc: lineCount,
        });
    });

    metrics.topFiles.sort((a, b) => b.loc - a.loc);

    return {
        ...metrics,
        topFiles: metrics.topFiles.slice(0, 5),
        languageEntries: [...metrics.languages.entries()].sort((a, b) => b[1] - a[1]),
    };
}

function MetricTile({ label, value, detail, tone = 'neutral' }) {
    return (
        <div className={`metric-tile metric-tile--${tone}`}>
            <div className="metric-label">{label}</div>
            <div className="metric-value">{value}</div>
            <div className="metric-detail">{detail}</div>
        </div>
    );
}

const WORKFLOW_STEPS = [
    {
        step: '01',
        title: 'Import or Reopen',
        detail: 'Load a local codebase, reopen a saved SQLite workspace, or explore the built-in fullstack sample.',
    },
    {
        step: '02',
        title: 'Visualize Structure & Logic',
        detail: 'Inspect interactive folder trees, cross-file import dependencies, and Mermaid logic flowcharts per file.',
    },
    {
        step: '03',
        title: 'Intelligent Debugging',
        detail: 'Run Python/C++ code in a safe sandbox and get plain-English root cause explanations and code fixes.',
    },
    {
        step: '04',
        title: 'Audit, Refactor & Rollback',
        detail: 'Review security, package health, and AI patches before applying—with one-click snapshot rollback.',
    },
];

export default function WorkspaceOverview({
    currentRoot,
    workspaceId,
    isLoaded,
    onImport,
    onOpenLiveStudio,
    onOpenArchitecture,
    onOpenSearch,
    onOpenHealth,
    onOpenChat,
    onInspectFile,
}) {
    const localMetrics = useMemo(() => getTreeMetrics(currentRoot), [currentRoot]);
    const [remoteMetrics, setRemoteMetrics] = useState({ health: null, dependencies: null, cycles: null, snapshots: null });
    const [error, setError] = useState('');

    useEffect(() => {
        if (!workspaceId) {
            return;
        }

        let cancelled = false;
        Promise.allSettled([
            getWorkspaceHealth(workspaceId),
            getDependencies(workspaceId),
            getCircularDependencies(workspaceId),
            getSnapshots(workspaceId),
        ]).then((results) => {
            if (cancelled) return;
            const [health, dependencies, cycles, snapshots] = results;
            setRemoteMetrics({
                health: health.status === 'fulfilled' ? health.value : null,
                dependencies: dependencies.status === 'fulfilled' ? dependencies.value : null,
                cycles: cycles.status === 'fulfilled' ? cycles.value : null,
                snapshots: snapshots.status === 'fulfilled' ? snapshots.value : null,
            });
            const failed = results.find((result) => result.status === 'rejected');
            setError(failed ? failed.reason.message : '');
        });

        return () => {
            cancelled = true;
        };
    }, [workspaceId]);

    if (!isLoaded) {
        return (
            <main className="overview-empty">
                <div className="overview-empty-panel">
                    <div className="brand-wordmark-wrap">
                        <img src="/logo-dark.png" alt="Vibe-To-Code Logic Visualizer" className="brand-wordmark brand-wordmark--dark" />
                        <img src="/logo-light.png" alt="Vibe-To-Code Logic Visualizer" className="brand-wordmark brand-wordmark--light" />
                    </div>
                    <div className="eyebrow">Vibe-To-Code Logic Visualizer</div>
                    <h1>AI-Powered Programming Logic Visualisation and Intelligent Debugging Assistant</h1>
                    <p>
                        Import any local project or launch the sample codebase to generate AST symbol indexes,
                        Mermaid logic flowcharts, dependency maps, security & architecture audits, and safe snapshot-backed refactors.
                    </p>
                    <div className="overview-actions" style={{ justifyContent: 'flex-start', marginTop: 18 }}>
                        <button className="primary-action" onClick={onImport}>Import or Open Project</button>
                        <button onClick={onOpenLiveStudio}>Open Live Code Studio</button>
                    </div>

                    <div className="workflow-grid">
                        {WORKFLOW_STEPS.map((item) => (
                            <div className="workflow-card" key={item.step}>
                                <div className="workflow-step">{item.step}</div>
                                <div className="workflow-title">{item.title}</div>
                                <div className="workflow-detail">{item.detail}</div>
                            </div>
                        ))}
                    </div>

                    <div className="shortcut-strip">
                        <span><kbd>Ctrl K</kbd> Command Palette</span>
                        <span><kbd>Ctrl P</kbd> Symbol &amp; File Search</span>
                        <span><kbd>Ctrl J</kbd> RAG AI Chat</span>
                        <span><kbd>Ctrl B</kbd> Toggle Sidebar</span>
                    </div>
                </div>
            </main>
        );
    }

    const dependencyEdges = workspaceId ? remoteMetrics.dependencies?.edges?.length || 0 : 0;
    const cycles = workspaceId ? remoteMetrics.cycles?.cycles?.length || 0 : 0;
    const snapshots = workspaceId ? remoteMetrics.snapshots?.length || 0 : 0;
    const health = workspaceId ? remoteMetrics.health : null;

    return (
        <main className="workspace-overview">
            <section className="overview-header">
                <div>
                    <div className="eyebrow">Vibe-To-Code Logic Visualizer · Project Intelligence</div>
                    <h1>{currentRoot?.name || 'Loaded Workspace'}</h1>
                    <p>
                        {localMetrics.files} files across {Math.max(localMetrics.folders - 1, 0)} folders ·{' '}
                        {localMetrics.languageEntries.length} language(s) ·{' '}
                        AI-Powered Programming Logic Visualisation and Intelligent Debugging Assistant.
                    </p>
                </div>
                <div className="overview-actions">
                    <button onClick={onOpenLiveStudio}>Live Studio</button>
                    <button onClick={onOpenArchitecture}>Open Map</button>
                    <button onClick={onOpenSearch}>Search</button>
                    <button onClick={onOpenHealth}>Health Center</button>
                    <button className="primary-action" onClick={onOpenChat}>Ask AI</button>
                </div>
            </section>

            {error && <div className="inline-error">Some backend metrics could not be loaded: {error}</div>}

            <section className="metrics-grid">
                <MetricTile label="Files" value={health?.file_count ?? localMetrics.files} detail="Analyzed source files" />
                <MetricTile label="Lines" value={(health?.total_loc ?? localMetrics.loc).toLocaleString()} detail="Actual uploaded content" />
                <MetricTile label="Languages" value={localMetrics.languageEntries.length} detail={localMetrics.languageEntries.slice(0, 3).map(([lang]) => lang).join(', ') || 'None'} />
                <MetricTile label="Dependencies" value={dependencyEdges} detail="Resolved cross-file edges" />
                <MetricTile label="Functions" value={localMetrics.functions} detail="Static source estimate" />
                <MetricTile label="Classes" value={localMetrics.classes} detail="Static source estimate" />
                <MetricTile label="Circular Imports" value={cycles} detail="Detected from import graph" tone={cycles ? 'warning' : 'success'} />
                <MetricTile label="Snapshots" value={snapshots} detail="Reviewable rollback points" />
            </section>

            <section className="overview-panels">
                <div className="workspace-panel">
                    <div className="panel-heading">
                        <h2>Language Mix</h2>
                        <span>{localMetrics.files} files</span>
                    </div>
                    <div className="language-list">
                        {localMetrics.languageEntries.length ? localMetrics.languageEntries.map(([language, count]) => (
                            <div className="language-row" key={language}>
                                <span>{language}</span>
                                <div className="language-bar"><span style={{ width: `${Math.max(8, (count / localMetrics.files) * 100)}%` }} /></div>
                                <strong>{count}</strong>
                            </div>
                        )) : <div className="empty-note">No language metadata is available.</div>}
                    </div>
                </div>

                <div className="workspace-panel">
                    <div className="panel-heading">
                        <h2>Architecture Health</h2>
                        <span>{health ? 'Static analyzer' : 'Loading'}</span>
                    </div>
                    <div className="health-summary">
                        <div>
                            <span>Technical debt score</span>
                            <strong>{health?.tech_debt_score ?? '...'}</strong>
                        </div>
                        <div>
                            <span>Average complexity</span>
                            <strong>{health?.avg_complexity ?? '...'}</strong>
                        </div>
                        <div>
                            <span>Large files (&gt;400 LOC)</span>
                            <strong>{localMetrics.largeFiles}</strong>
                        </div>
                    </div>
                    <button className="panel-button" onClick={onOpenHealth}>Open Health Center</button>
                </div>

                <div className="workspace-panel">
                    <div className="panel-heading">
                        <h2>Largest Modules</h2>
                        <span>Click to inspect</span>
                    </div>
                    <div className="module-list">
                        {localMetrics.topFiles.length ? localMetrics.topFiles.map((file) => (
                            <button
                                key={file.path}
                                className="module-row"
                                onClick={() => onInspectFile?.(file.path)}
                                title={file.path}
                            >
                                <span className="module-name">{file.name}</span>
                                <span className="module-meta">{file.language} · {file.loc} LOC</span>
                            </button>
                        )) : <div className="empty-note">No source files loaded.</div>}
                    </div>
                </div>
            </section>
        </main>
    );
}
