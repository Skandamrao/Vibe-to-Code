import { useState } from 'react';

const DEFAULT_IGNORED = ['node_modules', '.git', '.venv', 'venv', '__pycache__', 'dist', 'build', '.cache', '.next'];

function getInitialIgnoredDirs() {
    const savedDirs = localStorage.getItem('vibe_ignored_dirs');
    return savedDirs ? JSON.parse(savedDirs).join(', ') : DEFAULT_IGNORED.join(', ');
}

function getInitialMaxFileSize() {
    const savedSize = localStorage.getItem('vibe_max_file_size');
    return savedSize ? parseInt(savedSize, 10) : 500;
}

export default function SettingsModal({ isOpen, onClose }) {
    const [ignoredDirs, setIgnoredDirs] = useState(getInitialIgnoredDirs);
    const [maxFileSize, setMaxFileSize] = useState(getInitialMaxFileSize);

    const handleSave = () => {
        const parsedDirs = ignoredDirs.split(',').map((dir) => dir.trim()).filter(Boolean);
        localStorage.setItem('vibe_ignored_dirs', JSON.stringify(parsedDirs));
        localStorage.setItem('vibe_max_file_size', maxFileSize.toString());
        onClose();
    };

    const handleReset = () => {
        setIgnoredDirs(DEFAULT_IGNORED.join(', '));
        setMaxFileSize(500);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-scaleIn">
                <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-800">Workspace Settings</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors" aria-label="Close settings">
                        X
                    </button>
                </div>

                <div className="p-6 space-y-6 bg-white">
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">
                            Ignored Directories
                        </label>
                        <p className="text-xs text-slate-500 mb-2">
                            Comma-separated folder names skipped during local import.
                        </p>
                        <textarea
                            value={ignoredDirs}
                            onChange={(event) => setIgnoredDirs(event.target.value)}
                            className="w-full border border-slate-300 rounded-lg p-3 text-sm font-mono text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                            rows="3"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">
                            Max File Size (KB)
                        </label>
                        <p className="text-xs text-slate-500 mb-2">
                            Files larger than this are ignored to keep imports responsive.
                        </p>
                        <input
                            type="number"
                            value={maxFileSize}
                            onChange={(event) => setMaxFileSize(event.target.value)}
                            className="w-full border border-slate-300 rounded-lg p-3 text-sm font-mono text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                            min="100"
                            max="5000"
                        />
                    </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
                    <button
                        onClick={handleReset}
                        className="text-sm font-semibold text-slate-500 hover:text-slate-700 transition-colors"
                    >
                        Reset to Defaults
                    </button>
                    <div className="flex gap-2">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 bg-slate-100 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors"
                        >
                            Save Settings
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
