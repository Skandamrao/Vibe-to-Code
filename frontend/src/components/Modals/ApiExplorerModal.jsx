import { useState, useEffect } from 'react';
import { getApiExplorer } from '../../services/api';
import { CloseIcon, PlugIcon } from '../Common/Icons';

export default function ApiExplorerModal({ workspaceId, onClose }) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [data, setData] = useState(null);

    useEffect(() => {
        const fetchApiData = async () => {
            try {
                setLoading(true);
                const res = await getApiExplorer(workspaceId);
                setData(res);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        if (workspaceId) {
            fetchApiData();
        }
    }, [workspaceId]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center vibe-modal-backdrop animate-fadeIn p-4">
            <div className="vibe-modal-card rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden animate-scaleIn">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 vibe-modal-header">
                    <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-blue-500/15 text-[var(--primary)] flex items-center justify-center">
                            <PlugIcon size={17} />
                        </span>
                        <div>
                            <h2 className="text-base font-bold text-[var(--text)]">API Explorer</h2>
                            <p className="text-[11px] text-[var(--text-subtle)]">Discovered HTTP routes across workspace controllers &amp; routers</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-lg vibe-btn-ghost" aria-label="Close API explorer">
                        <CloseIcon size={16} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 vibe-surface-soft">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-14 text-[var(--text-muted)]">
                            <div className="w-7 h-7 border-2 border-[var(--border-strong)] border-t-[var(--primary)] rounded-full animate-spin mb-3" />
                            <p className="font-semibold text-xs">Analyzing Workspace Endpoints…</p>
                        </div>
                    ) : error ? (
                        <div className="p-4 bg-rose-500/15 text-rose-300 rounded-xl border border-rose-500/30 text-xs">
                            {error}
                        </div>
                    ) : data ? (
                        <div className="space-y-5">
                            <div className="vibe-surface p-4 rounded-xl border">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-subtle)] mb-1.5">Analysis Summary</h3>
                                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{data.summary}</p>
                            </div>

                            <div className="vibe-surface rounded-xl border overflow-hidden">
                                <div className="px-4 py-3 vibe-modal-header font-semibold text-[var(--text)] text-xs">
                                    Discovered Endpoints ({data.endpoints?.length || 0})
                                </div>
                                <div className="divide-y divide-[var(--border)]">
                                    {data.endpoints?.length > 0 ? (
                                        data.endpoints.map((ep, idx) => (
                                            <div key={idx} className="p-4 hover:bg-[var(--panel-soft)] transition-colors">
                                                <div className="flex items-center gap-3 mb-1.5">
                                                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                                                        ep.method === 'GET' ? 'bg-sky-500/15 text-sky-400 border-sky-500/30' :
                                                        ep.method === 'POST' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
                                                        ep.method === 'PUT' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
                                                        ep.method === 'DELETE' ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' :
                                                        'bg-slate-500/15 text-slate-400 border-slate-500/30'
                                                    }`}>
                                                        {ep.method}
                                                    </span>
                                                    <span className="font-mono text-xs font-semibold text-[var(--text)]">{ep.path}</span>
                                                    <span className="text-[11px] text-[var(--text-subtle)] font-mono ml-auto">{ep.file}</span>
                                                </div>
                                                <p className="text-xs text-[var(--text-muted)]">{ep.description}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-6 text-center text-[var(--text-subtle)] text-xs italic">
                                            No endpoints found.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
