/* ──────────────────────────────────────────────────────────
   Breadcrumbs
   Clickable path trail for navigating back up the tree.
   ────────────────────────────────────────────────────────── */

export default function Breadcrumbs({ items, onNavigate }) {
    if (!items || items.length === 0) return null;

    return (
        <nav className="flex items-center gap-1 px-4 py-2 text-sm bg-white/70 backdrop-blur border-b border-slate-100">
            {items.map((item, i) => {
                const isLast = i === items.length - 1;
                return (
                    <span key={item.id} className="flex items-center gap-1">
                        {i > 0 && <span className="text-slate-300 mx-1">/</span>}
                        {isLast ? (
                            <span className="font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                                {item.name}
                            </span>
                        ) : (
                            <button
                                onClick={() => onNavigate(item.depth)}
                                className="text-slate-500 hover:text-indigo-600 hover:underline transition-colors cursor-pointer"
                            >
                                {item.name}
                            </button>
                        )}
                    </span>
                );
            })}
        </nav>
    );
}
