/* ──────────────────────────────────────────────────────────
   TopBar
   App header with branding, Load Project button, and help.
   ────────────────────────────────────────────────────────── */

import { useState } from 'react';

export default function TopBar({ onLoadProject, isLoaded }) {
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
                <button
                    onClick={onLoadProject}
                    className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 cursor-pointer"
                >
                    {isLoaded ? '↻ Reload' : '📂 Load Project'}
                </button>

                {/* ── Help ────────────────────────────────────── */}
                <div className="relative">
                    <button
                        onClick={() => setShowHelp(!showHelp)}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 text-sm transition-colors cursor-pointer"
                        aria-label="Help"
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
