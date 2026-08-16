const NAV_GROUPS = [
    {
        label: 'Workspace',
        items: [
            { id: 'overview', label: 'Overview', shortcut: '1' },
            { id: 'architecture', label: 'Architecture', shortcut: '2' },
        ],
    },
    {
        label: 'Intelligence',
        items: [
            { id: 'search', label: 'Search', shortcut: 'Ctrl+P' },
            { id: 'chat', label: 'AI Chat', shortcut: 'Ctrl+J' },
            { id: 'health', label: 'Health', shortcut: '' },
            { id: 'apis', label: 'APIs', shortcut: '' },
        ],
    },
    {
        label: 'System',
        items: [
            { id: 'history', label: 'Snapshots', shortcut: '' },
            { id: 'settings', label: 'Settings', shortcut: '' },
        ],
    },
];

export default function WorkspaceSidebar({
    activeView,
    isLoaded,
    isCollapsed,
    onNavigate,
    onLoadProject,
}) {
    return (
        <aside
            className={`workspace-sidebar ${isCollapsed ? 'workspace-sidebar--collapsed' : ''}`}
            aria-label="Workspace navigation"
        >
            <div className="sidebar-project">
                <div className="project-mark" aria-hidden="true">V</div>
                {!isCollapsed && (
                    <div className="min-w-0">
                        <div className="project-title">Vibe-to-Code</div>
                        <div className="project-subtitle">{isLoaded ? 'Workspace active' : 'No project loaded'}</div>
                    </div>
                )}
            </div>

            <button className="sidebar-primary" onClick={onLoadProject}>
                <span aria-hidden="true">+</span>
                {!isCollapsed && <span>{isLoaded ? 'Reload Project' : 'Import Project'}</span>}
            </button>

            <nav className="sidebar-nav">
                {NAV_GROUPS.map((group) => (
                    <div className="sidebar-group" key={group.label}>
                        {!isCollapsed && <div className="sidebar-group-label">{group.label}</div>}
                        {group.items.map((item) => {
                            const requiresWorkspace = !['settings'].includes(item.id);
                            const disabled = requiresWorkspace && !isLoaded && item.id !== 'overview';
                            return (
                                <button
                                    key={item.id}
                                    className={`sidebar-item ${activeView === item.id ? 'sidebar-item--active' : ''}`}
                                    onClick={() => onNavigate(item.id)}
                                    disabled={disabled}
                                    title={isCollapsed ? item.label : undefined}
                                >
                                    <span className="sidebar-item-dot" aria-hidden="true" />
                                    {!isCollapsed && <span className="sidebar-item-label">{item.label}</span>}
                                    {!isCollapsed && item.shortcut && <span className="sidebar-shortcut">{item.shortcut}</span>}
                                </button>
                            );
                        })}
                    </div>
                ))}
            </nav>
        </aside>
    );
}
