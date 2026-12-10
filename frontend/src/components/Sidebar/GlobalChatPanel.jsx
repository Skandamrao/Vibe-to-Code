import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { globalChat } from '../../services/api';
import { CloseIcon, SparklesIcon } from '../Common/Icons';

export default function GlobalChatPanel({ isOpen, onClose, workspaceId, selectedNode }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim() || !workspaceId) return;

        const userMsg = input;
        setInput('');
        setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
        setLoading(true);

        try {
            const activeFile = selectedNode?.type === 'file' ? selectedNode.path : null;
            const activeCode = selectedNode?.type === 'file' ? selectedNode.code : null;

            const res = await globalChat(workspaceId, userMsg, activeFile, activeCode);

            setMessages((prev) => [...prev, {
                role: 'assistant',
                content: res.answer,
                context: res.context_files,
            }]);
        } catch (err) {
            setMessages((prev) => [...prev, { role: 'error', content: `Error: ${err.message}` }]);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="w-96 vibe-surface-elevated border-l border-r border-[var(--border)] flex flex-col h-full shadow-2xl z-40">
            {/* ── Header ──────────────────────────────────────── */}
            <div className="h-13 min-h-[52px] vibe-modal-header flex items-center justify-between px-4">
                <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-violet-500/15 text-violet-400 flex items-center justify-center">
                        <SparklesIcon size={15} />
                    </span>
                    <div>
                        <h2 className="text-sm font-bold text-[var(--text)] leading-tight">Workspace AI Chat</h2>
                        <span className="text-[10px] text-[var(--text-subtle)]">RAG-grounded assistant</span>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="w-7 h-7 flex items-center justify-center rounded-md vibe-btn-ghost"
                    aria-label="Close AI chat"
                >
                    <CloseIcon size={15} />
                </button>
            </div>

            {/* ── Messages ────────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 vibe-surface-soft">
                {messages.length === 0 ? (
                    <div className="text-center mt-8 text-[var(--text-muted)] px-2">
                        <div className="w-11 h-11 mx-auto mb-3 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center border border-violet-500/25">
                            <SparklesIcon size={20} />
                        </div>
                        <p className="font-semibold text-sm text-[var(--text)] mb-1">Codebase Assistant</p>
                        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                            Ask questions about architecture, routes, or selected files. Context is retrieved from your workspace index.
                        </p>
                        <div className="mt-5 flex flex-col gap-2 text-xs text-left vibe-surface p-3 rounded-xl border">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">Try asking</span>
                            {[
                                'Where are the API routes defined?',
                                'Explain the project architecture.',
                                'How does error handling work?',
                            ].map((prompt) => (
                                <button
                                    key={prompt}
                                    type="button"
                                    onClick={() => setInput(prompt)}
                                    className="text-left px-2.5 py-1.5 rounded-md vibe-surface-soft border hover:border-[var(--primary)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
                                >
                                    “{prompt}”
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    messages.map((msg, i) => (
                        <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                            <div className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                                msg.role === 'user'
                                    ? 'bg-[var(--primary-strong)] text-white rounded-br-none'
                                    : msg.role === 'error'
                                        ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30 rounded-bl-none'
                                        : 'vibe-surface border text-[var(--text)] rounded-bl-none prose prose-sm max-w-none'
                            }`}>
                                {msg.role === 'assistant' ? (
                                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                                ) : (
                                    <p className="whitespace-pre-wrap m-0">{msg.content}</p>
                                )}
                            </div>

                            {msg.context && msg.context.length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1 max-w-[88%]">
                                    {msg.context.map((file, j) => (
                                        <span key={j} className="text-[10px] vibe-surface border text-[var(--text-muted)] px-1.5 py-0.5 rounded font-mono truncate max-w-[160px]" title={file}>
                                            {file.split('/').pop()}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                )}
                {loading && (
                    <div className="flex items-center gap-2 text-[var(--text-muted)] text-xs p-2">
                        <span className="w-3.5 h-3.5 border-2 border-[var(--border-strong)] border-t-[var(--primary)] rounded-full animate-spin" />
                        Thinking…
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* ── Input Box ───────────────────────────────────── */}
            <div className="p-3 vibe-surface border-t border-[var(--border)]">
                <form onSubmit={handleSend} className="relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask about your codebase…"
                        disabled={loading || !workspaceId}
                        className="w-full vibe-input rounded-lg px-3.5 py-2.5 pr-11 text-xs disabled:opacity-50"
                    />
                    <button
                        type="submit"
                        disabled={loading || !input.trim() || !workspaceId}
                        className="absolute right-1.5 top-1.5 bottom-1.5 px-2.5 bg-[var(--primary-strong)] text-white rounded-md text-xs font-bold hover:opacity-90 disabled:opacity-40 transition-opacity"
                    >
                        ↑
                    </button>
                </form>
            </div>
        </div>
    );
}
