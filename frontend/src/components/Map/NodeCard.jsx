/* ──────────────────────────────────────────────────────────
   NodeCard
   A single folder / file card displayed on the map.
   ────────────────────────────────────────────────────────── */

const LANG_BADGES = {
    python: { label: 'PY', color: 'bg-yellow-100 text-yellow-700' },
    javascript: { label: 'JS', color: 'bg-amber-100 text-amber-700' },
    cpp: { label: 'C++', color: 'bg-blue-100 text-blue-700' },
    other: { label: '…', color: 'bg-slate-100 text-slate-500' },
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
        group relative flex items-center gap-2.5 px-4 py-3 rounded-xl border-2
        transition-all duration-200 cursor-pointer text-left w-full
        ${isFolder
                    ? 'bg-indigo-50/80 border-indigo-200 hover:border-indigo-400 hover:bg-indigo-100/90'
                    : 'bg-emerald-50/80 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-100/90'
                }
        ${isSelected
                    ? 'ring-2 ring-amber-400 ring-offset-2 border-amber-400 shadow-lg shadow-amber-200/50 scale-[1.02]'
                    : 'shadow-sm hover:shadow-md hover:scale-[1.01]'
                }
      `}
        >
            {/* ── Icon ──────────────────────────────────────── */}
            <span className={`text-lg ${isFolder ? 'text-indigo-500' : 'text-emerald-500'}`}>
                {isFolder ? '📁' : '📄'}
            </span>

            {/* ── Label ─────────────────────────────────────── */}
            <div className="flex-1 min-w-0">
                <span className={`
          block text-sm font-semibold truncate
          ${isFolder ? 'text-indigo-900' : 'text-emerald-900'}
        `}
                    style={{ fontFamily: "var(--font-mono)" }}
                >
                    {node.name}
                </span>
                {isFolder && childCount > 0 && (
                    <span className="text-xs text-slate-400 mt-0.5 block">
                        {childCount} item{childCount > 1 ? 's' : ''} →
                    </span>
                )}
            </div>

            {/* ── Language Badge ─────────────────────────────── */}
            {badge && (
                <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${badge.color}`}>
                    {badge.label}
                </span>
            )}

            {/* ── Hover glow ───────────────────────────────── */}
            <div className={`
        absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none
        ${isFolder ? 'bg-indigo-400/5' : 'bg-emerald-400/5'}
      `} />
        </button>
    );
}
