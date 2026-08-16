import { useCallback, useEffect, useState } from 'react';
import { getSnapshots, rollbackSnapshot } from '../../services/api';

export default function HistoryPanel({ isOpen, onClose, workspaceId, onReload }) {
    const [snapshots, setSnapshots] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [rollbackLoading, setRollbackLoading] = useState(false);

    const loadSnapshots = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = await getSnapshots(workspaceId);
            setSnapshots(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [workspaceId]);

    useEffect(() => {
        if (isOpen && workspaceId) {
            loadSnapshots();
        }
    }, [isOpen, loadSnapshots, workspaceId]);

    const handleRollback = async (id) => {
        if (!confirm('Are you sure you want to rollback? This will overwrite the current files.')) return;
        setRollbackLoading(true);
        setError('');
        try {
            await rollbackSnapshot(id);
            await loadSnapshots();
            if (onReload) onReload();
        } catch (err) {
            setError(err.message);
        } finally {
            setRollbackLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="w-80 bg-white border-r border-slate-200 flex flex-col h-full shadow-lg z-30 absolute left-0 top-0 animate-slideRight">
            <div className="h-14 min-h-[56px] border-b border-slate-200 flex items-center justify-between px-4">
                <h2 className="font-bold text-slate-700">Snapshot History</h2>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold p-1">
                    ✕
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                {!workspaceId ? (
                    <div className="text-center mt-12 text-slate-400">
                        <p>No workspace loaded.</p>
                    </div>
                ) : loading ? (
                    <div className="text-center mt-12 text-slate-400">Loading snapshots...</div>
                ) : error ? (
                    <div className="text-red-500 bg-red-50 p-3 rounded text-sm">{error}</div>
                ) : snapshots.length === 0 ? (
                    <div className="text-center mt-12 text-slate-400">
                        <div className="text-4xl mb-4">📭</div>
                        <p className="font-semibold text-slate-600">No refactoring history</p>
                        <p className="text-sm mt-1">Apply AI refactor patches to create snapshots.</p>
                    </div>
                ) : (
                    snapshots.map((s) => (
                        <div key={s.id} className="bg-white border border-slate-200 rounded-lg p-3 relative hover:shadow-sm transition-shadow group">
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-slate-700 text-sm truncate pr-2" title={s.description}>{s.description}</h3>
                                <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap">
                                    {new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                            
                            <div className="flex items-center gap-2 mb-3">
                                <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded font-bold uppercase">
                                    AI Refactor
                                </span>
                                <span className="text-xs text-slate-500 font-medium">
                                    {s.num_files} files modified
                                </span>
                            </div>

                            <button 
                                onClick={() => handleRollback(s.id)}
                                disabled={rollbackLoading}
                                className="w-full py-1.5 bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold rounded shadow-sm hover:bg-slate-100 disabled:opacity-50 transition-colors flex items-center justify-center gap-1"
                            >
                                <span>↩️</span> Rollback to this state
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
