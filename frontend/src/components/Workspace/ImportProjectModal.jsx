import { useState, useEffect } from 'react';
import { createWorkspace, uploadFiles, getWorkspaceTree, indexWorkspace } from '../../services/api';

const DEFAULT_IGNORED = ['node_modules', '.git', '.venv', 'venv', '__pycache__', 'dist', 'build', '.cache', '.next'];

export default function ImportProjectModal({ isOpen, onClose, onProjectLoaded }) {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');
    const [error, setError] = useState('');
    const [progressSteps, setProgressSteps] = useState({
        scan: 'pending',     // pending | active | done
        upload: 'pending',
        tree: 'pending',
        index: 'pending'
    });
    
    // Reset state on open
    useEffect(() => {
        if (isOpen) {
            setError('');
            setStatus('');
            setProgressSteps({
                scan: 'pending',
                upload: 'pending',
                tree: 'pending',
                index: 'pending'
            });
        }
    }, [isOpen]);

    const handleSelectFolder = async () => {
        try {
            setError('');
            // Load settings
            const savedDirs = localStorage.getItem('vibe_ignored_dirs');
            const ignoredSet = new Set(savedDirs ? JSON.parse(savedDirs) : DEFAULT_IGNORED);
            const savedSize = localStorage.getItem('vibe_max_file_size');
            const maxKb = savedSize ? parseInt(savedSize, 10) : 500;
            const maxBytes = maxKb * 1024;

            setStatus('Requesting folder access...');
            if (!window.showDirectoryPicker) {
                throw new Error("Your browser does not support the File System Access API. Please use Chrome or Edge.");
            }

            const dirHandle = await window.showDirectoryPicker();
            setLoading(true);
            setProgressSteps(prev => ({ ...prev, scan: 'active' }));
            
            setStatus(`Creating workspace for ${dirHandle.name}...`);
            const ws = await createWorkspace(dirHandle.name);
            
            setStatus('Scanning local files...');
            const filesToUpload = [];
            
            async function scanDirectory(dirHandle, pathPrefix = "") {
                for await (const entry of dirHandle.values()) {
                    if (entry.kind === 'directory') {
                        if (ignoredSet.has(entry.name) || entry.name.startsWith('.')) continue;
                        await scanDirectory(entry, `${pathPrefix}${entry.name}/`);
                    } else if (entry.kind === 'file') {
                        const ext = entry.name.split('.').pop().toLowerCase();
                        let lang = 'plaintext';
                        if (['js', 'jsx'].includes(ext)) lang = 'javascript';
                        else if (['ts', 'tsx'].includes(ext)) lang = 'typescript';
                        else if (['py'].includes(ext)) lang = 'python';
                        else if (['html'].includes(ext)) lang = 'html';
                        else if (['css'].includes(ext)) lang = 'css';
                        else if (['json'].includes(ext)) lang = 'json';
                        else if (['md'].includes(ext)) lang = 'markdown';
                        else if (['sql'].includes(ext)) lang = 'sql';
                        
                        if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'ico', 'mp4', 'pdf', 'zip', 'gz'].includes(ext)) continue;

                        try {
                            const file = await entry.getFile();
                            if (file.size > maxBytes) continue; 
                            
                            const content = await file.text();
                            filesToUpload.push({
                                file_path: `${pathPrefix}${entry.name}`,
                                content: content,
                                language: lang
                            });
                        } catch (err) {
                            console.warn(`Failed to read ${entry.name}`, err);
                        }
                    }
                }
            }

            await scanDirectory(dirHandle);
            
            if (filesToUpload.length === 0) {
                throw new Error("No readable source files found in that folder.");
            }
            
            setProgressSteps(prev => ({ ...prev, scan: 'done', upload: 'active' }));
            setStatus(`Uploading ${filesToUpload.length} files to server...`);
            
            const CHUNK_SIZE = 50;
            for (let i = 0; i < filesToUpload.length; i += CHUNK_SIZE) {
                const chunk = filesToUpload.slice(i, i + CHUNK_SIZE);
                await uploadFiles(ws.id, chunk);
                setStatus(`Uploading... (${Math.min(i + CHUNK_SIZE, filesToUpload.length)}/${filesToUpload.length})`);
            }
            
            setProgressSteps(prev => ({ ...prev, upload: 'done', tree: 'active' }));
            setStatus('Building dependency graph...');
            const tree = await getWorkspaceTree(ws.id);
            
            setProgressSteps(prev => ({ ...prev, tree: 'done', index: 'active' }));
            setStatus('Analyzing architecture and extracting indexes...');
            await indexWorkspace(ws.id);
            
            setProgressSteps(prev => ({ ...prev, index: 'done' }));
            setStatus('Complete!');
            
            // Short delay to show 100% completion before closing
            setTimeout(() => {
                onProjectLoaded({ tree, workspaceId: ws.id });
                onClose();
                setLoading(false);
                setStatus('');
            }, 600);
            
        } catch (err) {
            console.error(err);
            setError(err.message);
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    const renderStep = (key, label, activeMsg) => {
        const state = progressSteps[key];
        const isPending = state === 'pending';
        const isActive = state === 'active';
        const isDone = state === 'done';
        
        return (
            <div className={`flex items-center gap-3 text-sm font-semibold transition-colors ${
                isDone ? 'text-emerald-600' : isActive ? 'text-indigo-600' : 'text-slate-400'
            }`}>
                {isDone ? (
                    <span className="w-5 h-5 flex items-center justify-center bg-emerald-100 rounded-full text-xs">✓</span>
                ) : isActive ? (
                    <span className="w-5 h-5 flex items-center justify-center animate-spin">⏳</span>
                ) : (
                    <span className="w-5 h-5 flex items-center justify-center border-2 border-slate-200 rounded-full"></span>
                )}
                <span>{isActive ? (status || activeMsg) : label}</span>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 animate-fadeIn p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full animate-scaleIn">
                <h2 className="text-xl font-bold text-slate-800 mb-2">Import Local Project</h2>
                <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                    Select a local folder. The app will securely analyze the codebase and build 
                    an AI-powered workspace map.
                </p>
                
                {error && (
                    <div className="p-4 mb-6 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
                        <strong className="block mb-1">Error</strong>
                        {error}
                    </div>
                )}
                
                {loading && (
                    <div className="mb-8 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                        {renderStep('scan', 'Scan local files', 'Scanning local files...')}
                        {renderStep('upload', 'Upload to workspace', 'Uploading...')}
                        {renderStep('tree', 'Build project tree', 'Building project tree...')}
                        {renderStep('index', 'AI architecture analysis', 'Extracting intelligence...')}
                    </div>
                )}
                
                <div className="flex justify-end gap-3">
                    <button 
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={handleSelectFolder}
                        disabled={loading}
                        className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 shadow-sm transition-all flex items-center gap-2"
                    >
                        {loading ? (
                            <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                Processing...
                            </>
                        ) : '📂 Select Folder'}
                    </button>
                </div>
            </div>
        </div>
    );
}
