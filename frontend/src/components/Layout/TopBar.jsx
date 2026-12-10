import {
    MoonIcon,
    PanelLeftIcon,
    SearchIcon,
    SettingsIcon,
    SparklesIcon,
    SunIcon,
} from '../Common/Icons';

export default function TopBar({
    isLoaded,
    activeView,
    currentRoot,
    sidebarCollapsed,
    theme,
    onToggleSidebar,
    onOpenCommandPalette,
    onOpenSearch,
    onToggleGlobalChat,
    onToggleSettings,
    onToggleTheme,
}) {
    return (
        <header className="top-command-bar">
            <div className="command-left">
                <button
                    className="icon-command"
                    onClick={onToggleSidebar}
                    title={sidebarCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
                    aria-label="Toggle sidebar"
                >
                    <PanelLeftIcon />
                </button>
                <div className="workspace-identity min-w-0">
                    <div className="workspace-name">{currentRoot?.name || 'Vibe-To-Code Logic Visualizer'}</div>
                    <div className="workspace-context truncate">
                        {isLoaded ? `Workspace / ${activeView}` : 'AI-Powered Programming Logic Visualisation & Intelligent Debugging Assistant'}
                    </div>
                </div>
            </div>

            <button className="command-search" onClick={onOpenCommandPalette}>
                <span className="flex items-center gap-2">
                    <SearchIcon size={14} />
                    <span>Run command or jump to view…</span>
                </span>
                <kbd>Ctrl K</kbd>
            </button>

            <div className="command-actions">
                {isLoaded && (
                    <button className="text-command" onClick={onOpenSearch}>
                        <SearchIcon size={14} />
                        <span>Search</span>
                        <kbd>Ctrl P</kbd>
                    </button>
                )}
                {isLoaded && (
                    <button className="text-command text-command--primary" onClick={onToggleGlobalChat}>
                        <SparklesIcon size={14} />
                        <span>AI Chat</span>
                    </button>
                )}
                <button
                    className="icon-command"
                    onClick={onToggleTheme}
                    title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                    aria-label="Toggle theme"
                >
                    {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                </button>
                <button className="icon-command" onClick={onToggleSettings} title="Workspace Settings" aria-label="Open settings">
                    <SettingsIcon />
                </button>
            </div>
        </header>
    );
}
