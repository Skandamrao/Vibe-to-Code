import { useState } from 'react';
import { CloseIcon, SettingsIcon } from '../Common/Icons';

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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 vibe-modal-backdrop animate-fadeIn">
            <div className="vibe-modal-card rounded-xl w-full max-w-md overflow-hidden animate-scaleIn">
                <div className="flex items-center justify-between px-5 py-4 vibe-modal-header">
                    <div className="flex items-center gap-2">
                        <SettingsIcon size={17} className="text-[var(--primary)]" />
                        <h2 className="text-base font-bold text-[var(--text)]">Workspace Settings</h2>
                    </div>
                    <button onClick={onClose} className="p-1 rounded vibe-btn-ghost" aria-label="Close settings">
                        <CloseIcon size={16} />
                    </button>
                </div>

                <div className="p-5 space-y-5 vibe-surface">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                            Ignored Directories
                        </label>
                        <p className="text-xs text-[var(--text-subtle)] mb-2">
                            Comma-separated folder names skipped during local import.
                        </p>
                        <textarea
                            value={ignoredDirs}
                            onChange={(event) => setIgnoredDirs(event.target.value)}
                            className="w-full vibe-input rounded-lg p-3 text-xs font-mono"
                            rows="3"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                            Max File Size (KB)
                        </label>
                        <p className="text-xs text-[var(--text-subtle)] mb-2">
                            Files larger than this are skipped to keep indexing responsive.
                        </p>
                        <input
                            type="number"
                            value={maxFileSize}
                            onChange={(event) => setMaxFileSize(event.target.value)}
                            className="w-full vibe-input rounded-lg p-2.5 text-xs font-mono"
                            min="100"
                            max="5000"
                        />
                    </div>
                </div>

                <div className="px-5 py-3.5 vibe-modal-footer flex justify-between items-center">
                    <button
                        onClick={handleReset}
                        className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
                    >
                        Reset Defaults
                    </button>
                    <div className="flex gap-2">
                        <button
                            onClick={onClose}
                            className="px-3.5 py-1.5 text-xs font-semibold vibe-btn-secondary rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--primary-strong)] hover:opacity-90 rounded-lg transition-opacity"
                        >
                            Save Settings
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
