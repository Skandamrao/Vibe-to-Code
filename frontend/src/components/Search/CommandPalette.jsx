import { useEffect, useMemo, useRef, useState } from 'react';

export default function CommandPalette({ isOpen, onClose, commands }) {
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef(null);

    const filteredCommands = useMemo(() => {
        const normalized = query.trim().toLowerCase();
        return commands
            .filter((command) => !command.hidden)
            .filter((command) => {
                if (!normalized) return true;
                return `${command.label} ${command.section} ${command.keywords || ''}`.toLowerCase().includes(normalized);
            });
    }, [commands, query]);

    useEffect(() => {
        if (!isOpen) return;
        setTimeout(() => inputRef.current?.focus(), 50);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
            }
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((idx) => Math.min(idx + 1, filteredCommands.length - 1));
            }
            if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex((idx) => Math.max(idx - 1, 0));
            }
            if (event.key === 'Enter') {
                event.preventDefault();
                const command = filteredCommands[activeIndex];
                if (command && !command.disabled) {
                    command.action();
                    onClose();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeIndex, filteredCommands, isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="command-overlay" onMouseDown={onClose}>
            <div className="command-dialog" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Command palette">
                <div className="command-input-row">
                    <span className="command-prompt" aria-hidden="true">&gt;</span>
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActiveIndex(0);
                        }}
                        placeholder="Run a command or search the workspace"
                        className="command-input"
                    />
                </div>
                <div className="command-results">
                    {filteredCommands.length === 0 ? (
                        <div className="command-empty">No commands match that query.</div>
                    ) : (
                        filteredCommands.map((command, index) => (
                            <button
                                key={command.id}
                                disabled={command.disabled}
                                className={`command-result ${index === activeIndex ? 'command-result--active' : ''}`}
                                onMouseEnter={() => setActiveIndex(index)}
                                onClick={() => {
                                    if (command.disabled) return;
                                    command.action();
                                    onClose();
                                }}
                            >
                                <span>
                                    <span className="command-label">{command.label}</span>
                                    <span className="command-section">{command.section}</span>
                                </span>
                                {command.shortcut && <kbd>{command.shortcut}</kbd>}
                            </button>
                        ))
                    )}
                </div>
                <div className="command-footer">
                    <span>Enter to run</span>
                    <span>Esc to close</span>
                </div>
            </div>
        </div>
    );
}
