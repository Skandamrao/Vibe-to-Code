/* ──────────────────────────────────────────────────────────
   ProjectMap
   Renders the folder tree as a flowchart-like map with
   a focused parent at top and children below, connected
   by SVG lines.
   ────────────────────────────────────────────────────────── */

import { useRef, useEffect, useState } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import NodeCard from './NodeCard';
import Breadcrumbs from './Breadcrumbs';
import { getDependencies } from '../../services/api';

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
    
    const [viewMode, setViewMode] = useState('tree'); // 'tree' or 'dependencies'
    const [dependencyGraph, setDependencyGraph] = useState({ nodes: [], edges: [] });
    const [lines, setLines] = useState([]);

    const animKey = currentRoot?.id || 'empty';

    // Calculate SVG connection lines after render
    useEffect(() => {
        if (!currentRoot?.children?.length || !containerRef.current || !parentRef.current) {
            const timer = setTimeout(() => setLines([]), 0);
            return () => clearTimeout(timer);
        }

        const timer = setTimeout(() => {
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
        }, 100); // wait for animations to settle

        return () => clearTimeout(timer);
    }, [currentRoot, animKey, viewMode]);

    // Fetch dependencies when mode switches to dependencies
    useEffect(() => {
        if (viewMode === 'dependencies' && workspaceId) {
            getDependencies(workspaceId)
                .then(data => setDependencyGraph(data))
                .catch(err => console.error("Failed to fetch dependencies", err));
        }
    }, [viewMode, workspaceId]);

    // ── Empty state ────────────────────────────────────────
    if (!isLoaded) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-4">
                <div className="w-24 h-24 rounded-2xl bg-slate-100 flex items-center justify-center text-4xl">
                    🗺️
                </div>
                <p className="text-lg font-medium">No project loaded</p>
                <p className="text-sm">Click <strong>"Load Project"</strong> above to visualize a folder structure.</p>
            </div>
        );
    }

    const children = currentRoot?.children || [];
    const folders = children.filter((n) => n.type === 'folder');
    const files = children.filter((n) => n.type === 'file');

    return (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* ── Header Area ──────────────────────────────── */}
            <div className="flex justify-between items-center pr-4">
                <Breadcrumbs items={breadcrumbs} onNavigate={onNavigate} />
                
                {workspaceId && (
                    <div className="flex bg-slate-200 p-1 rounded-lg">
                        <button 
                            className={`px-3 py-1 text-xs font-semibold rounded-md ${viewMode === 'tree' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
                            onClick={() => setViewMode('tree')}
                        >
                            File Tree
                        </button>
                        <button 
                            className={`px-3 py-1 text-xs font-semibold rounded-md ${viewMode === 'dependencies' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
                            onClick={() => setViewMode('dependencies')}
                        >
                            Dependencies
                        </button>
                    </div>
                )}
            </div>

            {/* ── Map Canvas ───────────────────────────────── */}
            <div className="flex-1 overflow-hidden relative cursor-grab active:cursor-grabbing">
                <TransformWrapper initialScale={1} minScale={0.2} maxScale={4} limitToBounds={false}>
                    <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full min-w-max min-h-max">
                        <div
                            ref={containerRef}
                            className="w-full h-full p-8 relative"
                        >
                {/* SVG connection lines */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none z-0 animate-fadeIn" key={`svg-${animKey}`}>
                    {lines.map((line, i) => {
                        const midY = (line.y1 + line.y2) / 2;
                        return (
                            <path
                                key={i}
                                d={`M ${line.x1} ${line.y1} C ${line.x1} ${midY}, ${line.x2} ${midY}, ${line.x2} ${line.y2}`}
                                stroke="#c7d2fe"
                                strokeWidth="2"
                                fill="none"
                                strokeDasharray="6 4"
                                opacity="0.7"
                            />
                        );
                    })}
                </svg>

                {/* ── Parent Node (top center) ─────────────── */}
                <div className="flex justify-center mb-8 relative z-10" key={`parent-${animKey}`}>
                    <div ref={parentRef} className="w-64 animate-fadeInUp" style={{ animationDelay: '0ms' }}>
                        <div className="relative">
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-500 bg-indigo-100 rounded-full">
                                Current Folder
                            </div>
                            <div className="mt-4 p-4 rounded-xl bg-white border-2 border-indigo-300 shadow-lg">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">📁</span>
                                    <span className="font-bold text-indigo-900" style={{ fontFamily: 'var(--font-mono)' }}>
                                        {currentRoot.name}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-400 mt-1 truncate" style={{ fontFamily: 'var(--font-mono)' }}>
                                    {currentRoot.path}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Children Grid ────────────────────────── */}
                {children.length > 0 ? (
                    <div className="relative z-10">
                        {/* Folders first */}
                        {folders.length > 0 && (
                            <div className="mb-6">
                                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-1">
                                    📂 Folders ({folders.length})
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                    {folders.map((node, i) => (
                                        <div
                                            key={node.id}
                                            ref={(el) => (childRefs.current[node.id] = el)}
                                            className="animate-fadeInUp"
                                            style={{ animationDelay: `${(i + 1) * 60}ms` }}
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

                        {/* Files */}
                        {files.length > 0 && (
                            <div>
                                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-1">
                                    📄 Files ({files.length})
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                    {files.map((node, i) => (
                                        <div
                                            key={node.id}
                                            ref={(el) => (childRefs.current[node.id] = el)}
                                            className="animate-fadeInUp"
                                            style={{ animationDelay: `${(folders.length + i + 1) * 60}ms` }}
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
                ) : viewMode === 'tree' ? (
                    <div className="text-center text-slate-400 py-12">
                        <p className="text-lg">Empty folder</p>
                        <p className="text-sm mt-1">No children to display.</p>
                    </div>
                ) : null}

                {/* ── Dependency Mode View ──────────────────── */}
                {viewMode === 'dependencies' && (
                    <div className="relative z-10 p-8">
                        <h3 className="text-lg font-bold text-slate-700 mb-6">Workspace Dependencies</h3>
                        
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                            {dependencyGraph.edges.length === 0 ? (
                                <p className="text-slate-500">No cross-file dependencies detected in the current workspace.</p>
                            ) : (
                                <ul className="space-y-4">
                                    {dependencyGraph.edges.map((edge, i) => (
                                        <li key={i} className="flex items-center gap-4 text-sm font-mono bg-slate-50 p-3 rounded-lg border border-slate-100">
                                            <span className="text-indigo-600 font-semibold truncate w-1/3 text-right" title={edge.source}>{edge.source.split('/').pop()}</span>
                                            <span className="text-slate-400">→ depends on →</span>
                                            <span className="text-teal-600 font-semibold truncate w-1/3" title={edge.target}>{edge.target.split('/').pop()}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        
                        <div className="mt-8 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                             <h4 className="font-semibold text-slate-600 mb-4">Files in Workspace ({dependencyGraph.nodes.length})</h4>
                             <div className="flex flex-wrap gap-2">
                                 {dependencyGraph.nodes.map((node, i) => (
                                     <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded border border-slate-200 font-mono">
                                         {node.split('/').pop()}
                                     </span>
                                 ))}
                             </div>
                        </div>
                    </div>
                )}
            </div>
            </TransformComponent>
            </TransformWrapper>
        </div>
        </div>
    );
}
