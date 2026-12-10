/* ──────────────────────────────────────────────────────────
   NodeCard
   A single folder / file card displayed on the map.
   ────────────────────────────────────────────────────────── */

import { FileCodeIcon, FolderIcon } from '../Common/Icons';

const LANG_BADGES = {
    python: { label: 'PY', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
    javascript: { label: 'JS', cls: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
    jsx: { label: 'JSX', cls: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
    typescript: { label: 'TS', cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
    tsx: { label: 'TSX', cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
    cpp: { label: 'C++', cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
    html: { label: 'HTML', cls: 'bg-orange-500/15 text-orange-400 border-orange-500/30' },
    css: { label: 'CSS', cls: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' },
    json: { label: 'JSON', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    markdown: { label: 'MD', cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
    sql: { label: 'SQL', cls: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
    other: { label: 'FILE', cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
};

export default function NodeCard({ node, isSelected, onSelect, onDrillInto }) {
    const isFolder = node.type === 'folder';
    const childCount = node.children?.length || 0;
    const badge = !isFolder && node.language ? LANG_BADGES[node.language] || LANG_BADGES.other : null;

    const handleClick = () => {
        onSelect(node);
        if (isFolder && childCount > 0) {
            onDrillInto(node);
        }
    };

    return (
        <button
            onClick={handleClick}
            className={`
                group relative flex items-center gap-3 px-4 py-3 rounded-xl border
                transition-all duration-150 cursor-pointer text-left w-full vibe-surface
                ${isSelected
                    ? '!border-blue-500 ring-2 ring-blue-500/30 shadow-lg scale-[1.01]'
                    : 'hover:border-[var(--border-strong)] hover:-translate-y-0.5 hover:shadow-md'
                }
            `}
        >
            <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                isFolder
                    ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25'
                    : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
            }`}>
                {isFolder ? <FolderIcon size={16} /> : <FileCodeIcon size={16} />}
            </span>

            <div className="flex-1 min-w-0">
                <span
                    className="block text-sm font-semibold truncate text-[var(--text)]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                >
                    {node.name}
                </span>
                {isFolder && childCount > 0 && (
                    <span className="text-[11px] text-[var(--text-subtle)] mt-0.5 block">
                        {childCount} item{childCount > 1 ? 's' : ''} →
                    </span>
                )}
            </div>

            {badge && (
                <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded border ${badge.cls}`}>
                    {badge.label}
                </span>
            )}
        </button>
    );
}
