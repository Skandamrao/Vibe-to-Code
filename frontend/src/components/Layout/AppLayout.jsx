import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import TopBar from './TopBar';
import WorkspaceSidebar from './WorkspaceSidebar';
import CommandPalette from '../Search/CommandPalette';
import WorkspaceOverview from '../Workspace/WorkspaceOverview';

const ProjectMap = lazy(() => import('../Map/ProjectMap'));
const LiveStudio = lazy(() => import('../Live/LiveStudio'));
const DetailsPanel = lazy(() => import('../Sidebar/DetailsPanel'));
const HistoryPanel = lazy(() => import('../Sidebar/HistoryPanel'));
const ImportProjectModal = lazy(() => import('../Workspace/ImportProjectModal'));
const SearchModal = lazy(() => import('../Search/SearchModal'));
const GlobalChatPanel = lazy(() => import('../Sidebar/GlobalChatPanel'));
const HealthDashboardModal = lazy(() => import('../Modals/HealthDashboardModal'));
const ApiExplorerModal = lazy(() => import('../Modals/ApiExplorerModal'));
const SettingsModal = lazy(() => import('../Modals/SettingsModal'));

function SurfaceFallback() {
    return <div className="surface-fallback">Loading workspace surface...</div>;
}

export default function AppLayout({
    currentRoot,
    selectedNode,
    breadcrumbs,
    isLoaded,
    workspaceId,
    initialView = 'overview',
    initialImportOpen = false,
    theme = 'dark',
    onToggleTheme,
    onShowLanding,
    onLoadProject,
    onReload,
    onSelect,
    onDrillInto,
    onNavigate,
}) {
    const [activeView, setActiveView] = useState(initialView);
    const [liveInitialFile, setLiveInitialFile] = useState(null);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [panelOpen, setPanelOpen] = useState(false);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(initialImportOpen);
    const [searchOpen, setSearchOpen] = useState(false);
    const [commandOpen, setCommandOpen] = useState(false);
    const [globalChatOpen, setGlobalChatOpen] = useState(false);
    const [healthOpen, setHealthOpen] = useState(false);
    const [apiExplorerOpen, setApiExplorerOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (event) => {
            const mod = event.metaKey || event.ctrlKey;
            if (mod && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setCommandOpen(true);
            }
            if (mod && event.key.toLowerCase() === 'p') {
                event.preventDefault();
                if (isLoaded) setSearchOpen(true);
            }
            if (mod && event.key.toLowerCase() === 'b') {
                event.preventDefault();
                setSidebarCollapsed((value) => !value);
            }
            if (mod && event.key.toLowerCase() === 'j') {
                event.preventDefault();
                if (isLoaded) setGlobalChatOpen((value) => !value);
            }
            if (event.key === 'Escape') {
                setCommandOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isLoaded]);

    const findNode = (node, path) => {
        if (!node) return null;
        if (node.path === path || node.id === path) return node;
        if (node.children) {
            for (const child of node.children) {
                const found = findNode(child, path);
                if (found) return found;
            }
        }
        return null;
    };

    const handleSelectFileFromSearch = (filePath) => {
        const node = findNode(currentRoot, filePath);
        if (node) {
            onSelect(node);
            setPanelOpen(true);
            setActiveView('architecture');
        }
    };

    const handleNavigate = (viewId) => {
        if (viewId === 'search') return setSearchOpen(true);
        if (viewId === 'chat') {
            setHistoryOpen(false);
            return setGlobalChatOpen((value) => !value);
        }
        if (viewId === 'health') return setHealthOpen(true);
        if (viewId === 'apis') return setApiExplorerOpen(true);
        if (viewId === 'history') {
            setGlobalChatOpen(false);
            return setHistoryOpen(true);
        }
        if (viewId === 'settings') return setSettingsOpen(true);
        setActiveView(viewId);
    };

    const handleProjectLoaded = (payload) => {
        onLoadProject(payload);
        setActiveView('overview');
    };

    const handleOpenInLiveStudio = (node) => {
        if (!node || node.type === 'folder') return;
        setLiveInitialFile({
            name: node.name,
            language: node.language || 'python',
            code: node.code || '',
        });
        setActiveView('live');
    };

    const commands = useMemo(() => [
        { id: 'open-project', label: 'Open Project', section: 'Workspace', shortcut: '', action: () => setImportOpen(true), keywords: 'import reload folder' },
        { id: 'overview', label: 'Open Overview', section: 'Workspace', shortcut: '1', action: () => setActiveView('overview'), keywords: 'dashboard metrics' },
        { id: 'live', label: 'Open Live Code Studio', section: 'Workspace', shortcut: '2', action: () => setActiveView('live'), keywords: 'editor flowchart live sandbox debugger tutor' },
        { id: 'architecture', label: 'Open Architecture Map', section: 'Workspace', shortcut: '3', action: () => setActiveView('architecture'), disabled: !isLoaded, keywords: 'graph file tree dependency' },
        { id: 'search', label: 'Search Codebase', section: 'Navigation', shortcut: 'Ctrl P', action: () => setSearchOpen(true), disabled: !isLoaded, keywords: 'files functions classes imports' },
        { id: 'chat', label: 'Open AI Chat', section: 'AI', shortcut: 'Ctrl J', action: () => setGlobalChatOpen(true), disabled: !isLoaded, keywords: 'ask rag context' },
        { id: 'health', label: 'Open Health Center', section: 'Analysis', action: () => setHealthOpen(true), disabled: !isLoaded, keywords: 'security dependency package architecture cycles' },
        { id: 'apis', label: 'Open API Explorer', section: 'Analysis', action: () => setApiExplorerOpen(true), disabled: !isLoaded, keywords: 'routes endpoints controllers' },
        { id: 'history', label: 'Open Snapshot History', section: 'System', action: () => setHistoryOpen(true), disabled: !isLoaded, keywords: 'rollback snapshots refactor' },
        { id: 'theme', label: 'Toggle Theme', section: 'System', action: onToggleTheme, keywords: 'dark light appearance' },
        { id: 'landing', label: 'Back to Landing Page', section: 'System', action: onShowLanding, keywords: 'home intro welcome landing' },
        { id: 'settings', label: 'Open Settings', section: 'System', action: () => setSettingsOpen(true), keywords: 'ignored dirs file size' },
    ], [isLoaded, onShowLanding, onToggleTheme]);

    return (
        <div className="app-shell animate-fadeIn">
            <Suspense fallback={<SurfaceFallback />}>
                {historyOpen && (
                    <HistoryPanel
                        isOpen={historyOpen}
                        onClose={() => setHistoryOpen(false)}
                        workspaceId={workspaceId}
                        onReload={onReload}
                    />
                )}
                {importOpen && (
                    <ImportProjectModal isOpen={importOpen} onClose={() => setImportOpen(false)} onProjectLoaded={handleProjectLoaded} />
                )}
                {searchOpen && (
                    <SearchModal
                        isOpen={searchOpen}
                        onClose={() => setSearchOpen(false)}
                        workspaceId={workspaceId}
                        onSelectFile={handleSelectFileFromSearch}
                    />
                )}
            </Suspense>
            {commandOpen && (
                <CommandPalette isOpen={commandOpen} onClose={() => setCommandOpen(false)} commands={commands} />
            )}

            <TopBar
                isLoaded={isLoaded}
                activeView={activeView}
                currentRoot={currentRoot}
                sidebarCollapsed={sidebarCollapsed}
                theme={theme}
                onToggleSidebar={() => setSidebarCollapsed((value) => !value)}
                onOpenCommandPalette={() => setCommandOpen(true)}
                onOpenSearch={() => setSearchOpen(true)}
                onToggleGlobalChat={() => setGlobalChatOpen((value) => !value)}
                onToggleSettings={() => setSettingsOpen(true)}
                onToggleTheme={onToggleTheme}
            />

            <Suspense fallback={<SurfaceFallback />}>
                {healthOpen && (
                    <HealthDashboardModal workspaceId={workspaceId} onClose={() => setHealthOpen(false)} />
                )}

                {apiExplorerOpen && (
                    <ApiExplorerModal workspaceId={workspaceId} onClose={() => setApiExplorerOpen(false)} />
                )}

                {settingsOpen && (
                    <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
                )}
            </Suspense>

            <div className="workspace-frame">
                <WorkspaceSidebar
                    activeView={activeView}
                    isLoaded={isLoaded}
                    isCollapsed={sidebarCollapsed}
                    onNavigate={handleNavigate}
                    onLoadProject={() => setImportOpen(true)}
                    onShowLanding={onShowLanding}
                />

                <section className="workspace-main">
                    {globalChatOpen && (
                        <div className="ai-panel-shell">
                            <Suspense fallback={<SurfaceFallback />}>
                                <GlobalChatPanel
                                    isOpen={globalChatOpen}
                                    onClose={() => setGlobalChatOpen(false)}
                                    workspaceId={workspaceId}
                                    selectedNode={selectedNode}
                                />
                            </Suspense>
                        </div>
                    )}

                    {activeView === 'live' ? (
                        <Suspense fallback={<SurfaceFallback />}>
                            <LiveStudio initialFile={liveInitialFile} />
                        </Suspense>
                    ) : activeView === 'overview' || !isLoaded ? (
                        <WorkspaceOverview
                            currentRoot={currentRoot}
                            workspaceId={workspaceId}
                            isLoaded={isLoaded}
                            onImport={() => setImportOpen(true)}
                            onOpenLiveStudio={() => setActiveView('live')}
                            onOpenArchitecture={() => setActiveView('architecture')}
                            onOpenSearch={() => setSearchOpen(true)}
                            onOpenHealth={() => setHealthOpen(true)}
                            onOpenChat={() => setGlobalChatOpen(true)}
                            onInspectFile={handleSelectFileFromSearch}
                        />
                    ) : (
                        <Suspense fallback={<SurfaceFallback />}>
                            <ProjectMap
                                currentRoot={currentRoot}
                                selectedNode={selectedNode}
                                breadcrumbs={breadcrumbs}
                                onSelect={(node) => { onSelect(node); setPanelOpen(true); }}
                                onDrillInto={onDrillInto}
                                onNavigate={onNavigate}
                                isLoaded={isLoaded}
                                workspaceId={workspaceId}
                            />
                        </Suspense>
                    )}

                    {isLoaded && activeView !== 'live' && (
                        <Suspense fallback={null}>
                            <DetailsPanel
                                node={selectedNode}
                                isOpen={panelOpen}
                                onToggle={() => setPanelOpen(!panelOpen)}
                                workspaceId={workspaceId}
                                onReload={onReload}
                                onOpenInLive={handleOpenInLiveStudio}
                            />
                        </Suspense>
                    )}
                </section>
            </div>

            <footer className="status-bar">
                <span>{isLoaded ? `Workspace ${workspaceId}` : 'No workspace'}</span>
                <span>{selectedNode?.path || 'No selection'}</span>
                <span>Ctrl K command palette</span>
            </footer>
        </div>
    );
}
