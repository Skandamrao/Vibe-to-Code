/* ──────────────────────────────────────────────────────────
   ProjectMap
   Renders the folder tree as a flowchart-like map with
   a focused parent at top and children below, connected
   by SVG lines, or the cross-file Dependency view.
   ────────────────────────────────────────────────────────── */

import { useRef, useEffect, useState } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import NodeCard from './NodeCard';
import Breadcrumbs from './Breadcrumbs';
import { getDependencies } from '../../services/api';
import { FolderIcon } from '../Common/Icons';

function findNodeByPath(node, path) {
    if (!node || !path) return null;
    if (node.path === path) return node;
    if (node.children) {
        for (const child of node.children) {
            const found = findNodeByPath(child, path);
            if (found) return found;
        }
    }
    return null;
}

export default function ProjectMap({
    currentRoot,
    selectedNode,
    breadcrumbs,
    onSelect,
    onDrillInto,
    onNavigate,
    isLoaded,
    workspaceId,
}) {
    const containerRef = useRef(null);
    const parentRef = useRef(null);
    const childRefs = useRef({});

    const [viewMode, setViewMode] = useState('tree');
    const [dependencyGraph, setDependencyGraph] = useState({ nodes: [], edges: [] });
    const [lines, setLines] = useState([]);

    const animKey = currentRoot?.id || 'empty';

    useEffect(() => {
        if (viewMode !== 'tree' || !currentRoot?.children?.length || !containerRef.current || !parentRef.current) {
            const timer = setTimeout(() => setLines([]), 0);
            return () => clearTimeout(timer);
        }

        const timer = setTimeout(() => {
            if (!containerRef.current || !parentRef.current) return;
            const containerRect = containerRef.current.getBoundingClientRect();
            const parentRect = parentRef.current.getBoundingClientRect();

            const parentX = parentRect.left + parentRect.width / 2 - containerRect.left;
            const parentY = parentRect.bottom - containerRect.top;

            const newLines = [];
            Object.values(childRefs.current).forEach((el) => {
                if (!el) return;
                const childRect = el.getBoundingClientRect();
                const childX = childRect.left + childRect.width / 2 - containerRect.left;
                const childY = childRect.top - containerRect.top;
                newLines.push({ x1: parentX, y1: parentY, x2: childX, y2: childY });
            });
            setLines(newLines);
        }, 100);

        return () => clearTimeout(timer);
    }, [currentRoot, animKey, viewMode]);

    useEffect(() => {
        if (viewMode === 'dependencies' && workspaceId) {
            getDependencies(workspaceId)
                .then((data) => setDependencyGraph(data))
                .catch((err) => console.error('Failed to fetch dependencies', err));
        }
    }, [viewMode, workspaceId]);

    if (!isLoaded) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center text-[var(--text-muted)] gap-3 map-grid-bg">
                <p className="text-base font-semibold text-[var(--text)]">No project loaded</p>
                <p className="text-xs">Import a local folder or load the sample workspace to visualize its structure.</p>
            </div>
        );
    }

    const children = currentRoot?.children || [];
    const folders = children.filter((n) => n.type === 'folder');
    const files = children.filter((n) => n.type === 'file');

    const rootTree = breadcrumbs?.[0] || currentRoot;
    const handleSelectPath = (filePath) => {
        const match = findNodeByPath(rootTree, filePath);
        if (match) onSelect(match);
    };

    return (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden map-grid-bg">
            {/* ── Sub-header Bar ───────────────────────────── */}
            <div className="flex justify-between items-center pr-4 vibe-surface-elevated border-b border-[var(--border)] min-h-[42px]">
                <Breadcrumbs items={breadcrumbs} onNavigate={onNavigate} />

                {workspaceId && (
                    <div className="flex p-0.5 rounded-lg vibe-surface-soft border border-[var(--border)]">
                        <button
                            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                                viewMode === 'tree'
                                    ? 'bg-[var(--primary-strong)] text-white shadow-sm'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                            }`}
                            onClick={() => setViewMode('tree')}
                        >
                            File Tree
                        </button>
                        <button
                            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                                viewMode === 'dependencies'
                                    ? 'bg-[var(--primary-strong)] text-white shadow-sm'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                            }`}
                            onClick={() => setViewMode('dependencies')}
                        >
                            Dependencies ({dependencyGraph.edges.length})
                        </button>
                    </div>
                )}
            </div>

            {/* ── Map Canvas ───────────────────────────────── */}
            <div className="flex-1 overflow-hidden relative cursor-grab active:cursor-grabbing">
                {viewMode === 'tree' ? (
                    <TransformWrapper initialScale={1} minScale={0.2} maxScale={4} limitToBounds={false}>
                        <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full min-w-max min-h-max">
                            <div ref={containerRef} className="w-full h-full p-8 relative">
                                <svg className="absolute inset-0 w-full h-full pointer-events-none z-0 animate-fadeIn" key={`svg-${animKey}`}>
                                    {lines.map((line, i) => {
                                        const midY = (line.y1 + line.y2) / 2;
                                        return (
                                            <path
                                                key={i}
                                                d={`M ${line.x1} ${line.y1} C ${line.x1} ${midY}, ${line.x2} ${midY}, ${line.x2} ${line.y2}`}
                                                stroke="var(--primary)"
                                                strokeWidth="1.6"
                                                fill="none"
                                                strokeDasharray="5 4"
                                                opacity="0.45"
                                            />
                                        );
                                    })}
                                </svg>

                                {/* ── Parent Node ──────────────────────────── */}
                                <div className="flex justify-center mb-8 relative z-10" key={`parent-${animKey}`}>
                                    <div ref={parentRef} className="w-72 animate-fadeInUp" style={{ animationDelay: '0ms' }}>
                                        <div className="relative">
                                            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white bg-[var(--primary-strong)] rounded-full shadow-sm">
                                                Current Folder
                                            </div>
                                            <div className="mt-4 p-4 rounded-xl vibe-surface border-2 border-[var(--primary)] shadow-lg">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-indigo-500/15 text-indigo-400">
                                                        <FolderIcon size={17} />
                                                    </span>
                                                    <span className="font-bold text-[var(--text)] truncate" style={{ fontFamily: 'var(--font-mono)' }}>
                                                        {currentRoot.name}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[var(--text-subtle)] mt-1.5 truncate" style={{ fontFamily: 'var(--font-mono)' }}>
                                                    {currentRoot.path || '/'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* ── Children Grid ────────────────────────── */}
                                {children.length > 0 ? (
                                    <div className="relative z-10 space-y-6">
                                        {folders.length > 0 && (
                                            <div>
                                                <p className="text-[11px] font-bold text-[var(--text-subtle)] uppercase tracking-wider mb-3 px-1">
                                                    Folders ({folders.length})
                                                </p>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                                    {folders.map((node, i) => (
                                                        <div
                                                            key={node.id}
                                                            ref={(el) => (childRefs.current[node.id] = el)}
                                                            className="animate-fadeInUp"
                                                            style={{ animationDelay: `${(i + 1) * 45}ms` }}
                                                        >
                                                            <NodeCard
                                                                node={node}
                                                                isSelected={selectedNode?.id === node.id}
                                                                onSelect={onSelect}
                                                                onDrillInto={onDrillInto}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {files.length > 0 && (
                                            <div>
                                                <p className="text-[11px] font-bold text-[var(--text-subtle)] uppercase tracking-wider mb-3 px-1">
                                                    Files ({files.length})
                                                </p>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                                    {files.map((node, i) => (
                                                        <div
                                                            key={node.id}
                                                            ref={(el) => (childRefs.current[node.id] = el)}
                                                            className="animate-fadeInUp"
                                                            style={{ animationDelay: `${(folders.length + i + 1) * 45}ms` }}
                                                        >
                                                            <NodeCard
                                                                node={node}
                                                                isSelected={selectedNode?.id === node.id}
                                                                onSelect={onSelect}
                                                                onDrillInto={onDrillInto}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center text-[var(--text-subtle)] py-12">
                                        <p className="text-base font-medium">Empty folder</p>
                                        <p className="text-xs mt-1">No children to display.</p>
                                    </div>
                                )}
                            </div>
                        </TransformComponent>
                    </TransformWrapper>
                ) : (
                    <div className="h-full overflow-y-auto p-6 space-y-6 cursor-default">
                        <div>
                            <h3 className="text-base font-bold text-[var(--text)] mb-1">Cross-File Import Dependencies</h3>
                            <p className="text-xs text-[var(--text-muted)]">Click any module below to inspect its logic map and impact.</p>
                        </div>

                        <div className="vibe-surface rounded-xl border p-5">
                            {dependencyGraph.edges.length === 0 ? (
                                <p className="text-sm text-[var(--text-muted)]">No cross-file dependencies detected in the current workspace.</p>
                            ) : (
                                <ul className="space-y-2.5">
                                    {dependencyGraph.edges.map((edge, i) => (
                                        <li key={i} className="flex items-center gap-3 text-xs font-mono vibe-surface-soft p-3 rounded-lg border">
                                            <button
                                                onClick={() => handleSelectPath(edge.source)}
                                                className="text-[var(--primary)] hover:underline font-semibold truncate flex-1 text-right"
                                                title={edge.source}
                                            >
                                                {edge.source}
                                            </button>
                                            <span className="text-[var(--text-subtle)] shrink-0">→ imports →</span>
                                            <button
                                                onClick={() => handleSelectPath(edge.target)}
                                                className="text-[var(--success)] hover:underline font-semibold truncate flex-1 text-left"
                                                title={edge.target}
                                            >
                                                {edge.target}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div className="vibe-surface rounded-xl border p-5">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-subtle)] mb-3">
                                Indexed Modules ({dependencyGraph.nodes.length})
                            </h4>
                            <div className="flex flex-wrap gap-2">
                                {dependencyGraph.nodes.map((filePath) => (
                                    <button
                                        key={filePath}
                                        onClick={() => handleSelectPath(filePath)}
                                        className="px-2.5 py-1 vibe-surface-soft hover:border-[var(--primary)] text-[var(--text-muted)] hover:text-[var(--text)] text-xs rounded-md border font-mono transition-colors"
                                        title={filePath}
                                    >
                                        {filePath}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
