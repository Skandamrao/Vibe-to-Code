import { useState, useEffect } from 'react';

const DEFAULT_IGNORED = ['node_modules', '.git', '.venv', 'venv', '__pycache__', 'dist', 'build', '.cache', '.next'];

export default function SettingsModal({ isOpen, onClose }) {
    const [ignoredDirs, setIgnoredDirs] = useState('');
    const [maxFileSize, setMaxFileSize] = useState(500); // KB
    
    useEffect(() => {
        if (isOpen) {
            const savedDirs = localStorage.getItem('vibe_ignored_dirs');
            if (savedDirs) {
                setIgnoredDirs(JSON.parse(savedDirs).join(', '));
            } else {
                setIgnoredDirs(DEFAULT_IGNORED.join(', '));
            }
            
            const savedSize = localStorage.getItem('vibe_max_file_size');
            if (savedSize) {
                setMaxFileSize(parseInt(savedSize, 10));
            }
        }
    }, [isOpen]);

    const handleSave = () => {
        const parsedDirs = ignoredDirs.split(',').map(d => d.trim()).filter(d => d);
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
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scaleIn">
                <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <span>⚙️</span> Workspace Settings
                    </h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
                        ✕
                    </button>
                </div>
                
                <div className="p-6 space-y-6 bg-white">
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">
                            Ignored Directories
                        </label>
                        <p className="text-xs text-slate-500 mb-2">
                            Comma-separated list of folder names to skip during local import.
                        </p>
                        <textarea 
                            value={ignoredDirs}
                            onChange={(e) => setIgnoredDirs(e.target.value)}
                            className="w-full border border-slate-300 rounded-lg p-3 text-sm font-mono text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                            rows="3"
                        />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">
                            Max File Size (KB)
                        </label>
                        <p className="text-xs text-slate-500 mb-2">
                            Files larger than this will be ignored to prevent memory issues.
                        </p>
                        <input 
                            type="number" 
                            value={maxFileSize}
                            onChange={(e) => setMaxFileSize(e.target.value)}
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
