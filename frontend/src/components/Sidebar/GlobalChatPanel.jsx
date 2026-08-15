import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { globalChat } from '../../services/api';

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
        setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setLoading(true);

        try {
            // Optional: pass active file for extra context
            const activeFile = selectedNode?.type === 'file' ? selectedNode.path : null;
            const activeCode = selectedNode?.type === 'file' ? selectedNode.code : null;

            const res = await globalChat(workspaceId, userMsg, activeFile, activeCode);
            
            setMessages(prev => [...prev, { 
                role: 'assistant', 
                content: res.answer, 
                context: res.context_files 
            }]);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'error', content: `Error: ${err.message}` }]);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="w-96 bg-white border-l border-slate-200 flex flex-col h-full shadow-2xl z-40 transform transition-transform duration-300">
            {/* ── Header ──────────────────────────────────────── */}
            <div className="h-14 min-h-[56px] border-b border-slate-200 flex items-center justify-between px-4 bg-slate-50">
                <div className="flex items-center gap-2">
                    <span className="text-xl">🤖</span>
                    <h2 className="font-bold text-slate-800">Global AI Chat</h2>
                </div>
                <button 
                    onClick={onClose}
                    className="w-8 h-8 flex items-center justify-center rounded hover:bg-slate-200 text-slate-500 transition-colors"
                >
                    ✕
                </button>
            </div>

            {/* ── Messages ────────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                {messages.length === 0 ? (
                    <div className="text-center mt-12 text-slate-400 px-4">
                        <div className="text-4xl mb-4">🧠</div>
                        <p className="font-semibold text-slate-600 mb-2">Codebase AI</p>
                        <p className="text-sm">Ask me anything about your project. I will search the codebase using RAG and answer your questions.</p>
                        <div className="mt-6 flex flex-col gap-2 text-xs text-left text-slate-500 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                            <span className="font-semibold">Try asking:</span>
                            <span className="cursor-pointer hover:text-indigo-600" onClick={() => setInput("How does authentication work?")}>"How does authentication work?"</span>
                            <span className="cursor-pointer hover:text-indigo-600" onClick={() => setInput("Where are the API routes defined?")}>"Where are the API routes defined?"</span>
                            <span className="cursor-pointer hover:text-indigo-600" onClick={() => setInput("Explain the architecture.")}>"Explain the architecture."</span>
                        </div>
                    </div>
                ) : (
                    messages.map((msg, i) => (
                        <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                                msg.role === 'user' 
                                    ? 'bg-indigo-600 text-white rounded-br-none' 
                                    : msg.role === 'error'
                                    ? 'bg-red-50 text-red-700 border border-red-200 rounded-bl-none'
                                    : 'bg-white border border-slate-200 text-slate-700 shadow-sm rounded-bl-none prose prose-sm prose-slate'
                            }`}>
                                {msg.role === 'assistant' ? (
                                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                                ) : (
                                    <p className="whitespace-pre-wrap">{msg.content}</p>
                                )}
                            </div>
                            
                            {msg.context && msg.context.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1 max-w-[85%]">
                                    {msg.context.map((file, j) => (
                                        <span key={j} className="text-[9px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded font-mono truncate max-w-[150px]" title={file}>
                                            📄 {file.split('/').pop()}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                )}
                {loading && (
                    <div className="flex items-center gap-2 text-slate-400 text-sm p-2">
                        <span className="animate-spin text-lg leading-none">⏳</span>
                        Thinking...
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* ── Input Box ───────────────────────────────────── */}
            <div className="p-4 bg-white border-t border-slate-200">
                <form onSubmit={handleSend} className="relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask about your codebase..."
                        disabled={loading || !workspaceId}
                        className="w-full bg-slate-100 border border-slate-300 rounded-xl px-4 py-3 pr-12 text-sm outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all disabled:opacity-50"
                    />
                    <button 
                        type="submit"
                        disabled={loading || !input.trim() || !workspaceId}
                        className="absolute right-2 top-2 bottom-2 aspect-square bg-indigo-600 text-white rounded-lg flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm"
                    >
                        ↑
                    </button>
                </form>
            </div>
        </div>
    );
}
