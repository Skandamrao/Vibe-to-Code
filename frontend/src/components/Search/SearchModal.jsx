import { useState, useEffect, useRef } from 'react';
import { searchCodebase } from '../../services/api';

export default function SearchModal({ isOpen, onClose, workspaceId, onSelectFile }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef(null);

    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current.focus(), 100);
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
            console.error("Search failed:", err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/50 flex items-start justify-center pt-24 z-50 animate-fadeIn" onClick={onClose}>
            <div 
                className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-scaleIn border border-slate-200"
                onClick={e => e.stopPropagation()}
            >
                <form onSubmit={handleSearch} className="flex items-center p-4 border-b border-slate-100">
                    <span className="text-slate-400 text-xl mr-3">🔍</span>
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search functions, classes, imports..."
                        className="flex-1 outline-none text-lg text-slate-700 font-medium placeholder-slate-300"
                    />
                    {loading && <span className="animate-spin mr-2">⏳</span>}
                    <button type="submit" className="hidden">Search</button>
                </form>

                <div className="max-h-96 overflow-y-auto p-2 bg-slate-50">
                    {results.length > 0 ? (
                        <ul className="space-y-1">
                            {results.map((r, i) => (
                                <li 
                                    key={i} 
                                    onClick={() => {
                                        onSelectFile(r.file_path);
                                        onClose();
                                    }}
                                    className="flex flex-col p-3 hover:bg-indigo-50 rounded-lg cursor-pointer transition-colors border border-transparent hover:border-indigo-100"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                                            r.entity_type === 'function' ? 'bg-blue-100 text-blue-700' :
                                            r.entity_type === 'class' ? 'bg-purple-100 text-purple-700' :
                                            'bg-emerald-100 text-emerald-700'
                                        }`}>
                                            {r.entity_type}
                                        </span>
                                        <span className="font-mono font-semibold text-slate-800">{r.entity_name}</span>
                                    </div>
                                    <div className="text-xs text-slate-400 font-mono mt-1 ml-1 truncate">
                                        📄 {r.file_path}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : query && !loading ? (
                        <div className="p-8 text-center text-slate-400">
                            No results found for "<span className="text-slate-600">{query}</span>"
                        </div>
                    ) : !query ? (
                        <div className="p-8 text-center text-slate-400 text-sm">
                            Type to search the AST indexed codebase.
                        </div>
                    ) : null}
                </div>
                
                <div className="bg-slate-100 p-2 text-xs text-slate-400 flex justify-between border-t border-slate-200">
                    <span>Search is powered by AST Indexing</span>
                    <span>Press <kbd className="bg-white px-1 rounded shadow-sm">Esc</kbd> to close</span>
                </div>
            </div>
        </div>
    );
}
