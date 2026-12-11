import {
    ActivityIcon,
    FileCodeIcon,
    GitBranchIcon,
    HistoryIcon,
    LayoutGridIcon,
    PlugIcon,
    PlusIcon,
    SearchIcon,
    SettingsIcon,
    SparklesIcon,
} from '../Common/Icons';

const NAV_GROUPS = [
    {
        label: 'Workspace',
        items: [
            { id: 'overview', label: 'Overview', shortcut: '1', Icon: LayoutGridIcon },
            { id: 'live', label: 'Live Studio', shortcut: '2', Icon: FileCodeIcon },
            { id: 'architecture', label: 'Architecture', shortcut: '3', Icon: GitBranchIcon },
        ],
    },
    {
        label: 'Intelligence',
        items: [
            { id: 'search', label: 'Search', shortcut: 'Ctrl+P', Icon: SearchIcon },
            { id: 'chat', label: 'AI Chat', shortcut: 'Ctrl+J', Icon: SparklesIcon },
            { id: 'health', label: 'Health', shortcut: '', Icon: ActivityIcon },
            { id: 'apis', label: 'APIs', shortcut: '', Icon: PlugIcon },
        ],
    },
    {
        label: 'System',
        items: [
            { id: 'history', label: 'Snapshots', shortcut: '', Icon: HistoryIcon },
            { id: 'settings', label: 'Settings', shortcut: '', Icon: SettingsIcon },
        ],
    },
];

export default function WorkspaceSidebar({
    activeView,
    isLoaded,
    isCollapsed,
    onNavigate,
    onLoadProject,
    onShowLanding,
}) {
    return (
        <aside
            className={`workspace-sidebar ${isCollapsed ? 'workspace-sidebar--collapsed' : ''}`}
            aria-label="Workspace navigation"
        >
            <button
                type="button"
                className="sidebar-project w-full text-left hover:opacity-85 transition-opacity"
                onClick={onShowLanding}
                title="Back to Landing Page"
            >
                <div className="project-mark" aria-hidden="true">
                    <img src="/logo-mark.png" alt="" className="project-mark-img" />
                </div>
                {!isCollapsed && (
                    <div className="min-w-0">
                        <div className="project-title">Vibe-To-Code</div>
                        <div className="project-subtitle">{isLoaded ? 'Logic Visualizer' : 'Ready to import'}</div>
                    </div>
                )}
            </button>

            <button className="sidebar-primary" onClick={onLoadProject}>
                <PlusIcon size={15} />
                {!isCollapsed && <span>{isLoaded ? 'Switch / Import' : 'Import Project'}</span>}
            </button>

            <nav className="sidebar-nav">
                {NAV_GROUPS.map((group) => (
                    <div className="sidebar-group" key={group.label}>
                        {!isCollapsed && <div className="sidebar-group-label">{group.label}</div>}
                        {group.items.map((item) => {
                            const requiresWorkspace = !['settings', 'overview', 'live'].includes(item.id);
                            const disabled = requiresWorkspace && !isLoaded;
                            const IconComponent = item.Icon;
                            return (
                                <button
                                    key={item.id}
                                    className={`sidebar-item ${activeView === item.id ? 'sidebar-item--active' : ''}`}
                                    onClick={() => onNavigate(item.id)}
                                    disabled={disabled}
                                    title={isCollapsed ? item.label : undefined}
                                >
                                    <IconComponent size={15} className="shrink-0 opacity-85" />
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
