/* ──────────────────────────────────────────────────────────
   TopBar
   App header with branding, Load Project button, and help.
   ────────────────────────────────────────────────────────── */

import { useState } from 'react';

export default function TopBar({ onLoadProject, isLoaded, onToggleHistory, onOpenSearch, onToggleGlobalChat, onToggleHealthDashboard, onToggleApiExplorer, onToggleSettings }) {
    const [showHelp, setShowHelp] = useState(false);

    return (
        <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-slate-200 shadow-sm relative z-20">
            {/* ── Brand ────────────────────────────────────── */}
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold shadow-md">
                    V
                </div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    Vibe-to-Code Map Explorer
                </h1>
            </div>

            {/* ── Actions ──────────────────────────────────── */}
            <div className="flex items-center gap-3">
                {/* ── Search & History ──────────────────────────────────── */}
                <div className="flex items-center gap-2">
                    {isLoaded && (
                        <button
                            onClick={onOpenSearch}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm"
                            title="Global Code Search (Cmd/Ctrl+K)"
                        >
                            <span>🔍 Search</span>
                            <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-400 ml-1">⌘K</span>
                        </button>
                    )}
                    {isLoaded && (
                        <button
                            onClick={onToggleHealthDashboard}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 hover:border-rose-300 transition-colors shadow-sm"
                            title="Workspace Health & Security"
                        >
                            <span>🩺 Health</span>
                        </button>
                    )}
                    {isLoaded && (
                        <button
                            onClick={onToggleApiExplorer}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-indigo-600 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 hover:border-indigo-300 transition-colors shadow-sm"
                            title="API Explorer"
                        >
                            <span>🔌 APIs</span>
                        </button>
                    )}
                    {isLoaded && (
                        <button
                            onClick={onToggleGlobalChat}
                            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-500 rounded-lg shadow-sm hover:bg-indigo-600 transition-colors cursor-pointer"
                        >
                            💬 AI Chat
                        </button>
                    )}
                    <button
                        onClick={onToggleHistory}
                        className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 rounded-lg shadow-sm hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                        🕒 History
                    </button>
                </div>
                <button
                    onClick={onLoadProject}
                    className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 cursor-pointer"
                >
                    {isLoaded ? '↻ Reload' : '📂 Load Project'}
                </button>

                {/* ── Settings & Help ────────────────────────────────────── */}
                <div className="flex items-center gap-2 relative">
                    <button
                        onClick={onToggleSettings}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 text-sm transition-colors cursor-pointer"
                        title="Workspace Settings"
                    >
                        ⚙️
                    </button>
                    <button
                        onClick={() => setShowHelp(!showHelp)}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 text-sm transition-colors cursor-pointer"
                        title="Help"
                    >
                        ?
                    </button>
                    {showHelp && (
                        <div className="absolute right-0 top-full mt-2 w-72 p-4 bg-white rounded-xl shadow-xl border border-slate-200 text-sm text-slate-600 animate-fadeIn z-50">
                            <p className="font-semibold text-slate-800 mb-2">How it works</p>
                            <p>
                                Load a project to visualize its folder structure as an interactive flowchart.
                                Click folders to <strong>zoom in</strong>, use breadcrumbs to <strong>navigate back</strong>,
                                and select any node to see its details in the side panel.
                            </p>
                            <button
                                onClick={() => setShowHelp(false)}
                                className="mt-3 text-xs text-indigo-600 hover:underline cursor-pointer"
                            >
                                Got it ✓
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
