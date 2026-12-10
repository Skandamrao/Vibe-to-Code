import { useCallback, useEffect, useState } from 'react';
import { getSnapshots, rollbackSnapshot } from '../../services/api';
import { CloseIcon, HistoryIcon } from '../Common/Icons';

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
        if (!confirm('Roll back to this snapshot? Current modified file contents will be restored.')) return;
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
        <div className="w-80 vibe-surface-elevated border-r border-[var(--border)] flex flex-col h-full shadow-2xl z-30 absolute left-0 top-0 animate-fadeIn">
            <div className="h-13 min-h-[52px] vibe-modal-header flex items-center justify-between px-4">
                <div className="flex items-center gap-2">
                    <HistoryIcon size={16} className="text-[var(--primary)]" />
                    <h2 className="font-bold text-sm text-[var(--text)]">Snapshot History</h2>
                </div>
                <button onClick={onClose} className="p-1 rounded vibe-btn-ghost" aria-label="Close snapshot history">
                    <CloseIcon size={15} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 vibe-surface-soft">
                {!workspaceId ? (
                    <div className="text-center mt-12 text-xs text-[var(--text-muted)]">No workspace loaded.</div>
                ) : loading ? (
                    <div className="text-center mt-12 text-xs text-[var(--text-muted)]">Loading snapshots…</div>
                ) : error ? (
                    <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{error}</div>
                ) : snapshots.length === 0 ? (
                    <div className="text-center mt-12 text-[var(--text-muted)] px-3">
                        <div className="w-10 h-10 mx-auto mb-3 rounded-xl vibe-surface border flex items-center justify-center text-[var(--text-subtle)]">
                            <HistoryIcon size={18} />
                        </div>
                        <p className="font-semibold text-sm text-[var(--text)]">No snapshots yet</p>
                        <p className="text-xs mt-1 text-[var(--text-subtle)]">Apply an AI refactor patch to create a rollback point.</p>
                    </div>
                ) : (
                    snapshots.map((s) => (
                        <div key={s.id} className="vibe-surface border rounded-xl p-3.5 hover:border-[var(--border-strong)] transition-colors">
                            <div className="flex justify-between items-start gap-2 mb-2">
                                <h3 className="font-semibold text-[var(--text)] text-xs truncate" title={s.description}>{s.description}</h3>
                                <span className="text-[10px] text-[var(--text-subtle)] font-mono whitespace-nowrap">
                                    {new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>

                            <div className="flex items-center gap-2 mb-3">
                                <span className="text-[10px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 px-2 py-0.5 rounded font-bold uppercase">
                                    Snapshot
                                </span>
                                <span className="text-[11px] text-[var(--text-muted)]">
                                    {s.num_files} file{s.num_files === 1 ? '' : 's'}
                                </span>
                            </div>

                            <button
                                onClick={() => handleRollback(s.id)}
                                disabled={rollbackLoading}
                                className="w-full py-1.5 vibe-btn-secondary text-xs font-semibold rounded-lg disabled:opacity-50 transition-colors"
                            >
                                ↩ Rollback to this state
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
