/* ──────────────────────────────────────────────────────────
   Breadcrumbs
   Clickable path trail for navigating back up the tree.
   ────────────────────────────────────────────────────────── */

export default function Breadcrumbs({ items, onNavigate }) {
    if (!items || items.length === 0) return null;

    return (
        <nav className="flex items-center gap-1 px-4 py-2 text-xs">
            {items.map((item, i) => {
                const isLast = i === items.length - 1;
                return (
                    <span key={item.id} className="flex items-center gap-1">
                        {i > 0 && <span className="text-[var(--text-subtle)] mx-1">/</span>}
                        {isLast ? (
                            <span
                                className="font-semibold text-[var(--primary)] bg-blue-500/10 border border-blue-500/25 px-2.5 py-0.5 rounded-md"
                                style={{ fontFamily: 'var(--font-mono)' }}
                            >
                                {item.name}
                            </span>
                        ) : (
                            <button
                                onClick={() => onNavigate(item.depth)}
                                className="text-[var(--text-muted)] hover:text-[var(--text)] hover:underline transition-colors cursor-pointer px-1"
                                style={{ fontFamily: 'var(--font-mono)' }}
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
