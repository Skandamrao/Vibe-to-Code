/* ──────────────────────────────────────────────────────────
   ProjectMap
   Renders the folder tree as a flowchart-like map with
   a focused parent at top and children below, connected
   by SVG lines.
   ────────────────────────────────────────────────────────── */

import { useRef, useEffect, useState } from 'react';
import NodeCard from './NodeCard';
import Breadcrumbs from './Breadcrumbs';

export default function ProjectMap({
    currentRoot,
    selectedNode,
    breadcrumbs,
    onSelect,
    onDrillInto,
    onNavigate,
    isLoaded,
}) {
    const containerRef = useRef(null);
    const parentRef = useRef(null);
    const childRefs = useRef({});
    const [lines, setLines] = useState([]);
    const [animKey, setAnimKey] = useState(0);

    // Re-key animations when currentRoot changes
    useEffect(() => {
        setAnimKey((k) => k + 1);
    }, [currentRoot?.id]);

    // Calculate SVG connection lines after render
    useEffect(() => {
        if (!currentRoot?.children?.length || !containerRef.current || !parentRef.current) {
            setLines([]);
            return;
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
    }, [currentRoot, animKey]);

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
            {/* ── Breadcrumbs ──────────────────────────────── */}
            <Breadcrumbs items={breadcrumbs} onNavigate={onNavigate} />

            {/* ── Map Canvas ───────────────────────────────── */}
            <div
                ref={containerRef}
                className="flex-1 overflow-auto p-8 relative"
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
                ) : (
                    <div className="text-center text-slate-400 py-12">
                        <p className="text-lg">Empty folder</p>
                        <p className="text-sm mt-1">No children to display.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
