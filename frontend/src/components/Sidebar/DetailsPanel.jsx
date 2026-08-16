/* ──────────────────────────────────────────────────────────
   DetailsPanel
   Right sidebar showing selected node info + tabs.
   ────────────────────────────────────────────────────────── */

import { useState } from 'react';
import DetailsTabs from './DetailsTabs';

export default function DetailsPanel({ node, isOpen, onToggle, workspaceId, onReload }) {
    const [copied, setCopied] = useState(false);

    const handleCopyPath = () => {
        if (!node?.path) return;
        navigator.clipboard.writeText(node.path).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });
    };

    return (
        <>
            {/* Toggle button (visible on mobile or when panel is collapsed) */}
            <button
                onClick={onToggle}
                className="fixed bottom-4 right-4 z-30 lg:hidden w-12 h-12 rounded-full bg-indigo-600 text-white shadow-lg flex items-center justify-center text-lg hover:bg-indigo-700 transition-colors cursor-pointer"
                aria-label="Toggle details panel"
            >
                {isOpen ? '✕' : 'ℹ'}
            </button>

            {/* Panel */}
            <aside
                className={`
          bg-white border-l border-slate-200 flex flex-col overflow-hidden transition-all duration-300
          lg:w-80 lg:relative lg:translate-x-0
          fixed inset-y-0 right-0 z-20 w-80 shadow-2xl lg:shadow-none
          ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        `}
            >
                {/* ── Header ──────────────────────────────────── */}
                <div className="p-4 border-b border-slate-200">
                    <div className="flex items-center justify-between mb-1">
                        <h2 className="text-sm font-bold text-slate-800">
                            {node ? '📋 Details' : '📋 Details'}
                        </h2>
                        <button
                            onClick={onToggle}
                            className="lg:hidden text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    {node ? (
                        <div>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-lg">{node.type === 'folder' ? '📁' : '📄'}</span>
                                <span className="font-bold text-slate-900" style={{ fontFamily: 'var(--font-mono)' }}>
                                    {node.name}
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-2">
                                <code className="flex-1 text-xs text-slate-400 bg-slate-50 px-2 py-1 rounded truncate" style={{ fontFamily: 'var(--font-mono)' }}>
                                    {node.path}
                                </code>
                                <button
                                    onClick={handleCopyPath}
                                    className="px-2 py-1 text-xs font-medium text-indigo-600 bg-indigo-50 rounded hover:bg-indigo-100 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                    {copied ? '✓ Copied' : '📋 Copy'}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <p className="text-xs text-slate-400 mt-2">Select a node on the map to view details.</p>
                    )}
                </div>

                {/* ── Tabs ─────────────────────────────────────── */}
                <div className="flex-1 overflow-auto">
                    {node ? (
                        <DetailsTabs node={node} workspaceId={workspaceId} onReload={onReload} />
                    ) : (
                        <div className="flex items-center justify-center h-full text-slate-300 text-4xl">
                            🔍
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
}
