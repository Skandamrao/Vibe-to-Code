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
    };

    walkTree(root, (node) => {
        if (node.type === 'folder') {
            metrics.folders += 1;
            return;
        }

        metrics.files += 1;
        const language = node.language || 'plaintext';
        metrics.languages.set(language, (metrics.languages.get(language) || 0) + 1);

        if (node.code) {
            const lines = node.code.split(/\r?\n/);
            metrics.loc += lines.length;
            metrics.functions += (node.code.match(/\b(function|def)\s+[A-Za-z0-9_]+|=>/g) || []).length;
            metrics.classes += (node.code.match(/\bclass\s+[A-Za-z0-9_]+/g) || []).length;
            if (lines.length > 400) metrics.largeFiles += 1;
        }
    });

    return {
        ...metrics,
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

export default function WorkspaceOverview({
    currentRoot,
    workspaceId,
    isLoaded,
    onImport,
    onOpenArchitecture,
    onOpenSearch,
    onOpenHealth,
    onOpenChat,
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
                    <div className="eyebrow">AI-native code intelligence</div>
                    <h1>Import a project to build an explorable workspace.</h1>
                    <p>
                        The app reads local source files, stores them in a workspace, indexes symbols,
                        and unlocks architecture maps, search, health metrics, chat, debugging, and refactor review.
                    </p>
                    <button className="primary-action" onClick={onImport}>Import Project</button>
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
                    <div className="eyebrow">Project Intelligence</div>
                    <h1>{currentRoot?.name || 'Loaded Workspace'}</h1>
                    <p>{localMetrics.files} files across {Math.max(localMetrics.folders - 1, 0)} folders. Metrics use uploaded workspace content and backend static analysis.</p>
                </div>
                <div className="overview-actions">
                    <button onClick={onOpenArchitecture}>Open Map</button>
                    <button onClick={onOpenSearch}>Search</button>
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
                            <span>Large files</span>
                            <strong>{localMetrics.largeFiles}</strong>
                        </div>
                    </div>
                    <button className="panel-button" onClick={onOpenHealth}>Open Health Center</button>
                </div>

                <div className="workspace-panel">
                    <div className="panel-heading">
                        <h2>Recommended Next Actions</h2>
                        <span>Real workflows</span>
                    </div>
                    <div className="action-list">
                        <button onClick={onOpenSearch}>Find functions, classes, and imports</button>
                        <button onClick={onOpenArchitecture}>Inspect dependency and file maps</button>
                        <button onClick={onOpenHealth}>Run security or architecture analysis</button>
                        <button onClick={onOpenChat}>Ask a contextual codebase question</button>
                    </div>
                </div>
            </section>
        </main>
    );
}
