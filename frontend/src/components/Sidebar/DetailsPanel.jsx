/* ──────────────────────────────────────────────────────────
   DetailsPanel
   Right sidebar showing selected node info + tabs.
   ────────────────────────────────────────────────────────── */

import { useState } from 'react';
import DetailsTabs from './DetailsTabs';
import { CloseIcon, FileCodeIcon, FolderIcon } from '../Common/Icons';

export default function DetailsPanel({ node, isOpen, onToggle, workspaceId, onReload, onOpenInLive }) {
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
            <button
                onClick={onToggle}
                className="fixed bottom-9 right-4 z-30 lg:hidden w-11 h-11 rounded-full bg-[var(--primary-strong)] text-white shadow-lg flex items-center justify-center hover:opacity-95 transition-opacity cursor-pointer"
                aria-label="Toggle details panel"
            >
                {isOpen ? <CloseIcon size={18} /> : <FileCodeIcon size={18} />}
            </button>

            <aside
                className={`
                    vibe-surface-elevated border-l border-[var(--border)] flex flex-col overflow-hidden transition-all duration-200
                    lg:w-96 lg:relative lg:translate-x-0
                    fixed inset-y-0 right-0 z-20 w-88 shadow-2xl lg:shadow-none
                    ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
                `}
            >
                {/* ── Header ──────────────────────────────────── */}
                <div className="p-4 border-b border-[var(--border)]">
                    <div className="flex items-center justify-between mb-1">
                        <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">
                            Inspector
                        </h2>
                        <button
                            onClick={onToggle}
                            className="lg:hidden p-1 rounded vibe-btn-ghost cursor-pointer"
                            aria-label="Close inspector"
                        >
                            <CloseIcon size={14} />
                        </button>
                    </div>

                    {node ? (
                        <div>
                            <div className="flex items-center gap-2.5 mt-2">
                                <span className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                                    node.type === 'folder'
                                        ? 'bg-indigo-500/15 text-indigo-400'
                                        : 'bg-emerald-500/15 text-emerald-400'
                                }`}>
                                    {node.type === 'folder' ? <FolderIcon size={15} /> : <FileCodeIcon size={15} />}
                                </span>
                                <span className="font-bold text-sm text-[var(--text)] truncate" style={{ fontFamily: 'var(--font-mono)' }}>
                                    {node.name}
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-2.5">
                                <code
                                    className="flex-1 text-[11px] text-[var(--text-muted)] vibe-surface-soft border px-2 py-1 rounded truncate"
                                    style={{ fontFamily: 'var(--font-mono)' }}
                                >
                                    {node.path || '/'}
                                </code>
                                <button
                                    onClick={handleCopyPath}
                                    className="px-2 py-1 text-[11px] font-semibold vibe-btn-secondary rounded transition-colors cursor-pointer whitespace-nowrap"
                                >
                                    {copied ? '✓ Copied' : 'Copy'}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <p className="text-xs text-[var(--text-muted)] mt-2">Select a file or folder to inspect its logic and diagnostics.</p>
                    )}
                </div>

                {/* ── Tabs ─────────────────────────────────────── */}
                <div className="flex-1 overflow-auto">
                    {node ? (
                        <DetailsTabs key={node.id} node={node} workspaceId={workspaceId} onReload={onReload} onOpenInLive={onOpenInLive} />
                    ) : (
                        <div className="flex items-center justify-center h-full text-xs text-[var(--text-subtle)] px-6 text-center">
                            Choose any node on the Architecture Map or Overview to inspect symbols, flowcharts, debugging, and refactors.
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
}
