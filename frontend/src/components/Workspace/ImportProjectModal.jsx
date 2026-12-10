import { useState, useEffect, useRef } from 'react';
import {
    createWorkspace,
    listWorkspaces,
    deleteWorkspace,
    uploadFiles,
    getWorkspaceTree,
    indexWorkspace,
} from '../../services/api';
import mockProjectTree from '../../data/mockProjectTree';
import { CloseIcon, FolderIcon, SparklesIcon } from '../Common/Icons';

const DEFAULT_IGNORED = ['node_modules', '.git', '.venv', 'venv', '__pycache__', 'dist', 'build', '.cache', '.next'];
const BINARY_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'svg', 'ico', 'mp4', 'pdf', 'zip', 'gz', 'woff', 'woff2', 'ttf']);

function detectLanguage(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    if (ext === 'js') return 'javascript';
    if (ext === 'jsx') return 'jsx';
    if (ext === 'ts') return 'typescript';
    if (ext === 'tsx') return 'tsx';
    if (ext === 'py') return 'python';
    if (ext === 'html') return 'html';
    if (ext === 'css') return 'css';
    if (ext === 'json') return 'json';
    if (ext === 'md') return 'markdown';
    if (ext === 'sql') return 'sql';
    return 'plaintext';
}

function collectSampleFiles(node, out = []) {
    if (!node) return out;
    if (node.type === 'file' && node.code) {
        const relPath = node.path.replace(/^cognivis\//, '');
        out.push({
            file_path: relPath,
            content: node.code,
            language: node.language || detectLanguage(node.name),
        });
    }
    node.children?.forEach((child) => collectSampleFiles(child, out));
    return out;
}

export default function ImportProjectModal({ isOpen, onClose, onProjectLoaded }) {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');
    const [error, setError] = useState('');
    const [recentWorkspaces, setRecentWorkspaces] = useState([]);
    const [progressSteps, setProgressSteps] = useState({
        scan: 'pending',
        upload: 'pending',
        tree: 'pending',
        index: 'pending',
    });
    const fileInputRef = useRef(null);

    const refreshWorkspaces = () => {
        listWorkspaces()
            .then((data) => setRecentWorkspaces(Array.isArray(data) ? data : []))
            .catch(() => setRecentWorkspaces([]));
    };

    useEffect(() => {
        if (isOpen) {
            setError('');
            setStatus('');
            setProgressSteps({ scan: 'pending', upload: 'pending', tree: 'pending', index: 'pending' });
            refreshWorkspaces();
        }
    }, [isOpen]);

    const uploadAndIndexWorkspace = async (workspaceName, filesToUpload) => {
        if (!filesToUpload.length) {
            throw new Error('No readable source files found.');
        }
        setProgressSteps({ scan: 'done', upload: 'active', tree: 'pending', index: 'pending' });
        setStatus(`Creating workspace for ${workspaceName}...`);
        const ws = await createWorkspace(workspaceName);

        const CHUNK_SIZE = 50;
        for (let i = 0; i < filesToUpload.length; i += CHUNK_SIZE) {
            const chunk = filesToUpload.slice(i, i + CHUNK_SIZE);
            await uploadFiles(ws.id, chunk);
            setStatus(`Uploading... (${Math.min(i + CHUNK_SIZE, filesToUpload.length)}/${filesToUpload.length})`);
        }

        setProgressSteps((prev) => ({ ...prev, upload: 'done', tree: 'active' }));
        setStatus('Building project tree...');
        const tree = await getWorkspaceTree(ws.id);

        setProgressSteps((prev) => ({ ...prev, tree: 'done', index: 'active' }));
        setStatus('Indexing AST symbols and RAG chunks...');
        await indexWorkspace(ws.id);

        setProgressSteps((prev) => ({ ...prev, index: 'done' }));
        setStatus('Complete!');

        setTimeout(() => {
            onProjectLoaded({ tree, workspaceId: ws.id });
            onClose();
            setLoading(false);
            setStatus('');
        }, 350);
    };

    const handleSelectFolder = async () => {
        try {
            setError('');
            const savedDirs = localStorage.getItem('vibe_ignored_dirs');
            const ignoredSet = new Set(savedDirs ? JSON.parse(savedDirs) : DEFAULT_IGNORED);
            const savedSize = localStorage.getItem('vibe_max_file_size');
            const maxBytes = (savedSize ? parseInt(savedSize, 10) : 500) * 1024;

            if (!window.showDirectoryPicker) {
                fileInputRef.current?.click();
                return;
            }

            setStatus('Requesting folder access...');
            const dirHandle = await window.showDirectoryPicker();
            setLoading(true);
            setProgressSteps((prev) => ({ ...prev, scan: 'active' }));
            setStatus('Scanning local files...');

            const filesToUpload = [];
            async function scanDirectory(handle, pathPrefix = '') {
                for await (const entry of handle.values()) {
                    if (entry.kind === 'directory') {
                        if (ignoredSet.has(entry.name) || entry.name.startsWith('.')) continue;
                        await scanDirectory(entry, `${pathPrefix}${entry.name}/`);
                    } else if (entry.kind === 'file') {
                        const ext = entry.name.split('.').pop().toLowerCase();
                        if (BINARY_EXTS.has(ext)) continue;
                        try {
                            const file = await entry.getFile();
                            if (file.size > maxBytes) continue;
                            const content = await file.text();
                            filesToUpload.push({
                                file_path: `${pathPrefix}${entry.name}`,
                                content,
                                language: detectLanguage(entry.name),
                            });
                        } catch (err) {
                            console.warn(`Failed to read ${entry.name}`, err);
                        }
                    }
                }
            }

            await scanDirectory(dirHandle);
            await uploadAndIndexWorkspace(dirHandle.name, filesToUpload);
        } catch (err) {
            if (err.name === 'AbortError') {
                setStatus('');
                setLoading(false);
                return;
            }
            console.error(err);
            setError(err.message);
            setLoading(false);
        }
    };

    const handleFallbackInput = async (event) => {
        const fileList = Array.from(event.target.files || []);
        if (!fileList.length) return;
        try {
            setError('');
            setLoading(true);
            setProgressSteps((prev) => ({ ...prev, scan: 'active' }));
            const savedDirs = localStorage.getItem('vibe_ignored_dirs');
            const ignoredSet = new Set(savedDirs ? JSON.parse(savedDirs) : DEFAULT_IGNORED);
            const savedSize = localStorage.getItem('vibe_max_file_size');
            const maxBytes = (savedSize ? parseInt(savedSize, 10) : 500) * 1024;

            const rootName = fileList[0].webkitRelativePath?.split('/')[0] || 'imported-project';
            const filesToUpload = [];

            for (const file of fileList) {
                const rel = file.webkitRelativePath || file.name;
                const parts = rel.split('/');
                if (parts.some((p) => ignoredSet.has(p) || p.startsWith('.'))) continue;
                const ext = file.name.split('.').pop().toLowerCase();
                if (BINARY_EXTS.has(ext) || file.size > maxBytes) continue;
                const trimmedPath = parts.length > 1 ? parts.slice(1).join('/') : file.name;
                filesToUpload.push({
                    file_path: trimmedPath,
                    content: await file.text(),
                    language: detectLanguage(file.name),
                });
            }

            await uploadAndIndexWorkspace(rootName, filesToUpload);
        } catch (err) {
            setError(err.message);
            setLoading(false);
        } finally {
            event.target.value = '';
        }
    };

    const handleLoadSample = async () => {
        try {
            setError('');
            setLoading(true);
            const filesToUpload = collectSampleFiles(mockProjectTree);
            await uploadAndIndexWorkspace('vibe-sample-app', filesToUpload);
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    const handleOpenExisting = async (ws) => {
        try {
            setError('');
            setLoading(true);
            setProgressSteps({ scan: 'done', upload: 'done', tree: 'active', index: 'pending' });
            setStatus(`Loading workspace ${ws.name}...`);
            const tree = await getWorkspaceTree(ws.id);
            setProgressSteps({ scan: 'done', upload: 'done', tree: 'done', index: 'done' });
            onProjectLoaded({ tree, workspaceId: ws.id });
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
            setStatus('');
        }
    };

    const handleDeleteExisting = async (e, id) => {
        e.stopPropagation();
        try {
            await deleteWorkspace(id);
            refreshWorkspaces();
        } catch (err) {
            setError(err.message);
        }
    };

    if (!isOpen) return null;

    const renderStep = (key, label, activeMsg) => {
        const state = progressSteps[key];
        const isActive = state === 'active';
        const isDone = state === 'done';

        return (
            <div className={`flex items-center gap-3 text-xs font-semibold transition-colors ${
                isDone ? 'text-[var(--success)]' : isActive ? 'text-[var(--primary)]' : 'text-[var(--text-subtle)]'
            }`}>
                {isDone ? (
                    <span className="w-5 h-5 flex items-center justify-center bg-emerald-500/15 border border-emerald-500/30 rounded-full text-[11px]">✓</span>
                ) : isActive ? (
                    <span className="w-4 h-4 border-2 border-[var(--border-strong)] border-t-[var(--primary)] rounded-full animate-spin" />
                ) : (
                    <span className="w-5 h-5 flex items-center justify-center border border-[var(--border)] rounded-full" />
                )}
                <span>{isActive ? (status || activeMsg) : label}</span>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 vibe-modal-backdrop flex items-center justify-center z-50 animate-fadeIn p-4">
            <div className="vibe-modal-card rounded-2xl w-full max-w-lg overflow-hidden animate-scaleIn">
                <div className="flex items-center justify-between px-6 py-4 vibe-modal-header">
                    <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-blue-500/15 text-[var(--primary)] flex items-center justify-center">
                            <FolderIcon size={17} />
                        </span>
                        <div>
                            <h2 className="text-base font-bold text-[var(--text)]">Open or Import Project</h2>
                            <p className="text-[11px] text-[var(--text-subtle)]">Local folder, saved workspace, or sample codebase</p>
                        </div>
                    </div>
                    <button onClick={onClose} disabled={loading} className="p-1.5 rounded-lg vibe-btn-ghost" aria-label="Close modal">
                        <CloseIcon size={16} />
                    </button>
                </div>

                <div className="p-6 space-y-5 vibe-surface">
                    <input
                        ref={fileInputRef}
                        type="file"
                        webkitdirectory=""
                        multiple
                        className="hidden"
                        onChange={handleFallbackInput}
                    />

                    {error && (
                        <div className="p-3.5 text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl">
                            <strong className="block mb-0.5">Error</strong>
                            {error}
                        </div>
                    )}

                    {loading && (
                        <div className="p-4 vibe-surface-soft border rounded-xl space-y-3">
                            {renderStep('scan', 'Scan local files', 'Scanning local files…')}
                            {renderStep('upload', 'Upload to workspace', 'Uploading…')}
                            {renderStep('tree', 'Build project tree', 'Building project tree…')}
                            {renderStep('index', 'Extract AST & RAG index', 'Indexing codebase…')}
                        </div>
                    )}

                    {!loading && (recentWorkspaces.length > 0 ? (
                        <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-subtle)] mb-2">
                                Saved Workspaces ({recentWorkspaces.length})
                            </div>
                            <div className="max-h-44 overflow-y-auto vibe-surface-soft border rounded-xl divide-y divide-[var(--border)]">
                                {recentWorkspaces.slice(0, 8).map((ws) => (
                                    <div
                                        key={ws.id}
                                        onClick={() => handleOpenExisting(ws)}
                                        className="flex items-center justify-between px-3.5 py-2.5 hover:bg-[var(--panel)] cursor-pointer transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <div className="text-xs font-semibold text-[var(--text)] truncate" style={{ fontFamily: 'var(--font-mono)' }}>
                                                {ws.name}
                                            </div>
                                            <div className="text-[10px] text-[var(--text-subtle)] mt-0.5">
                                                Workspace #{ws.id} · {new Date(ws.created_at).toLocaleString()}
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => handleDeleteExisting(e, ws.id)}
                                            className="ml-2 p-1 text-[var(--text-subtle)] hover:text-[var(--error)] rounded transition-colors"
                                            title="Delete workspace"
                                            aria-label={`Delete ${ws.name}`}
                                        >
                                            <CloseIcon size={13} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="p-3.5 rounded-xl vibe-surface-soft border text-xs text-[var(--text-muted)] leading-relaxed">
                            Select a local source folder to index AST symbols and dependencies, or click <strong className="text-[var(--text)]">Load Sample Project</strong> to explore immediately.
                        </div>
                    ))}
                </div>

                <div className="px-6 py-4 vibe-modal-footer flex flex-wrap justify-between items-center gap-3">
                    <button
                        onClick={handleLoadSample}
                        disabled={loading}
                        className="px-3 py-2 text-xs font-semibold text-[var(--primary)] bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 rounded-lg disabled:opacity-50 transition-colors flex items-center gap-1.5"
                    >
                        <SparklesIcon size={13} />
                        Load Sample Project
                    </button>

                    <div className="flex gap-2">
                        <button
                            onClick={onClose}
                            disabled={loading}
                            className="px-4 py-2 text-xs font-semibold vibe-btn-secondary rounded-lg disabled:opacity-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSelectFolder}
                            disabled={loading}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[var(--primary-strong)] hover:opacity-90 rounded-lg disabled:opacity-50 transition-opacity flex items-center gap-1.5"
                        >
                            <FolderIcon size={14} />
                            {loading ? 'Processing…' : 'Select Folder'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
