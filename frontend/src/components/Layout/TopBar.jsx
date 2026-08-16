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
                    title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    aria-label="Toggle sidebar"
                >
                    <span aria-hidden="true">{sidebarCollapsed ? '>' : '<'}</span>
                </button>
                <div className="workspace-identity">
                    <div className="workspace-name">{currentRoot?.name || 'Vibe-to-Code Map Explorer'}</div>
                    <div className="workspace-context">
                        {isLoaded ? `Workspace / ${activeView}` : 'Ready to import a project'}
                    </div>
                </div>
            </div>

            <button className="command-search" onClick={onOpenCommandPalette}>
                <span>Run command</span>
                <kbd>Ctrl K</kbd>
            </button>

            <div className="command-actions">
                {isLoaded && (
                    <button className="text-command" onClick={onOpenSearch}>
                        Search <kbd>Ctrl P</kbd>
                    </button>
                )}
                {isLoaded && (
                    <button className="text-command text-command--primary" onClick={onToggleGlobalChat}>
                        AI Chat
                    </button>
                )}
                <button
                    className="icon-command"
                    onClick={onToggleTheme}
                    title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                    aria-label="Toggle theme"
                >
                    <span aria-hidden="true">{theme === 'dark' ? 'L' : 'D'}</span>
                </button>
                <button className="icon-command" onClick={onToggleSettings} title="Settings" aria-label="Open settings">
                    <span aria-hidden="true">...</span>
                </button>
            </div>
        </header>
    );
}
