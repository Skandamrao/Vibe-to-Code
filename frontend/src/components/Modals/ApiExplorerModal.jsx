import { useState, useEffect } from 'react';
import { getApiExplorer } from '../../services/api';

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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm animate-fadeIn p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-slideUp">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <span className="text-indigo-500">🔌</span> API Explorer
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                            <p className="font-semibold text-sm">Analyzing Workspace Endpoints...</p>
                        </div>
                    ) : error ? (
                        <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-200">
                            ⚠️ {error}
                        </div>
                    ) : data ? (
                        <div className="space-y-6">
                            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                                <h3 className="text-md font-bold text-slate-800 mb-2 border-b border-slate-100 pb-2">AI Summary</h3>
                                <p className="text-sm text-slate-600 leading-relaxed">{data.summary}</p>
                            </div>

                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 font-semibold text-slate-700 text-sm">
                                    Discovered Endpoints ({data.endpoints?.length || 0})
                                </div>
                                <div className="divide-y divide-slate-100">
                                    {data.endpoints?.length > 0 ? (
                                        data.endpoints.map((ep, idx) => (
                                            <div key={idx} className="p-4 hover:bg-slate-50 transition-colors">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <span className={`px-2 py-1 text-xs font-bold rounded ${
                                                        ep.method === 'GET' ? 'bg-sky-100 text-sky-700' :
                                                        ep.method === 'POST' ? 'bg-emerald-100 text-emerald-700' :
                                                        ep.method === 'PUT' ? 'bg-amber-100 text-amber-700' :
                                                        ep.method === 'DELETE' ? 'bg-rose-100 text-rose-700' :
                                                        'bg-slate-100 text-slate-700'
                                                    }`}>
                                                        {ep.method}
                                                    </span>
                                                    <span className="font-mono text-sm font-semibold text-slate-800">{ep.path}</span>
                                                    <span className="text-xs text-slate-400 font-mono ml-auto">{ep.file}</span>
                                                </div>
                                                <p className="text-sm text-slate-600">{ep.description}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-6 text-center text-slate-500 text-sm italic">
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
