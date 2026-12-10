import { useState, useEffect, useRef } from 'react';
import { searchCodebase } from '../../services/api';
import { SearchIcon } from '../Common/Icons';

export default function SearchModal({ isOpen, onClose, workspaceId, onSelectFile }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef(null);

    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 60);
        }
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!query.trim() || !workspaceId) return;

        setLoading(true);
        try {
            const data = await searchCodebase(workspaceId, query);
            setResults(data);
        } catch (err) {
            console.error('Search failed:', err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 vibe-modal-backdrop flex items-start justify-center pt-20 z-50 animate-fadeIn p-4" onClick={onClose}>
            <div
                className="vibe-modal-card rounded-xl w-full max-w-2xl overflow-hidden animate-scaleIn"
                onClick={(e) => e.stopPropagation()}
            >
                <form onSubmit={handleSearch} className="flex items-center p-4 border-b border-[var(--border)] gap-3">
                    <SearchIcon size={18} className="text-[var(--primary)] shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search functions, classes, imports, or filenames… (Enter)"
                        className="flex-1 outline-none bg-transparent text-base text-[var(--text)] placeholder-[var(--text-subtle)]"
                    />
                    {loading && <span className="w-4 h-4 border-2 border-[var(--border-strong)] border-t-[var(--primary)] rounded-full animate-spin" />}
                    <button type="submit" className="px-3 py-1 text-xs font-semibold bg-[var(--primary-strong)] text-white rounded-md">
                        Search
                    </button>
                </form>

                <div className="max-h-96 overflow-y-auto p-2 vibe-surface-soft">
                    {results.length > 0 ? (
                        <ul className="space-y-1">
                            {results.map((r, i) => (
                                <li
                                    key={i}
                                    onClick={() => {
                                        onSelectFile(r.file_path);
                                        onClose();
                                    }}
                                    className="flex flex-col p-3 hover:bg-[var(--panel)] rounded-lg cursor-pointer transition-colors border border-transparent hover:border-[var(--border)]"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                                            r.entity_type === 'function' ? 'bg-blue-500/15 text-blue-400 border-blue-500/25' :
                                            r.entity_type === 'class' ? 'bg-purple-500/15 text-purple-400 border-purple-500/25' :
                                            r.entity_type === 'file' ? 'bg-amber-500/15 text-amber-400 border-amber-500/25' :
                                            'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
                                        }`}>
                                            {r.entity_type}
                                        </span>
                                        <span className="font-mono text-sm font-semibold text-[var(--text)]">{r.entity_name}</span>
                                    </div>
                                    <div className="text-xs text-[var(--text-subtle)] font-mono mt-1 truncate">
                                        {r.file_path}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : query && !loading ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            No results found for “<span className="text-[var(--text)] font-semibold">{query}</span>”
                        </div>
                    ) : !query ? (
                        <div className="p-8 text-center text-[var(--text-subtle)] text-xs">
                            Type a symbol or filename and press <kbd>Enter</kbd> to search the indexed codebase.
                        </div>
                    ) : null}
                </div>

                <div className="vibe-modal-footer px-4 py-2 text-[11px] text-[var(--text-subtle)] flex justify-between">
                    <span>Powered by Tree-sitter AST Indexing</span>
                    <span><kbd>Esc</kbd> to close</span>
                </div>
            </div>
        </div>
    );
}
