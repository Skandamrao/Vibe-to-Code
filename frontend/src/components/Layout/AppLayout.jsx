/* ──────────────────────────────────────────────────────────
   AppLayout
   Top-level layout shell: TopBar + Map + Details Panel
   ────────────────────────────────────────────────────────── */

import { useState, useEffect } from 'react';
import TopBar from './TopBar';
import ProjectMap from '../Map/ProjectMap';
import DetailsPanel from '../Sidebar/DetailsPanel';
import HistoryPanel from '../Sidebar/HistoryPanel';
import ImportProjectModal from '../Workspace/ImportProjectModal';
import SearchModal from '../Search/SearchModal';
import GlobalChatPanel from '../Sidebar/GlobalChatPanel';
import HealthDashboardModal from '../Modals/HealthDashboardModal';
import ApiExplorerModal from '../Modals/ApiExplorerModal';
import SettingsModal from '../Modals/SettingsModal';

export default function AppLayout({
    currentRoot,
    selectedNode,
    breadcrumbs,
    isLoaded,
    workspaceId,
    onLoadProject,
    onSelect,
    onDrillInto,
    onNavigate,
}) {
    const [panelOpen, setPanelOpen] = useState(false);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [globalChatOpen, setGlobalChatOpen] = useState(false);
    const [healthOpen, setHealthOpen] = useState(false);
    const [apiExplorerOpen, setApiExplorerOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);

    // Cmd/Ctrl + K shortcut for search
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                if (isLoaded) setSearchOpen(true);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isLoaded]);

    const handleSelectFileFromSearch = (filePath) => {
        // Simple string matching to find the node in tree
        // For a more robust solution, we'd need a map or DFS search in tree
        const findNode = (node, path) => {
            if (node.path === path || node.id === path) return node;
            if (node.children) {
                for (const child of node.children) {
                    const found = findNode(child, path);
                    if (found) return found;
                }
            }
            return null;
        };
        
        // Find node
        const node = findNode(currentRoot, filePath); // Note: ideally we search from full tree
        if (node) {
            onSelect(node);
        }
    };

    return (
        <div className="h-screen flex flex-col bg-slate-50 overflow-hidden relative">
            <HistoryPanel isOpen={historyOpen} onClose={() => setHistoryOpen(false)} />
            <ImportProjectModal isOpen={importOpen} onClose={() => setImportOpen(false)} onProjectLoaded={onLoadProject} />
            <SearchModal 
                isOpen={searchOpen} 
                onClose={() => setSearchOpen(false)} 
                workspaceId={workspaceId} 
                onSelectFile={handleSelectFileFromSearch} 
            />
            
            {/* ── Top Bar ────────────────────────────────────── */}
            <TopBar 
                onLoadProject={() => setImportOpen(true)} 
                isLoaded={isLoaded} 
                onToggleHistory={() => setHistoryOpen(!historyOpen)} 
                onOpenSearch={() => setSearchOpen(true)}
                onToggleGlobalChat={() => setGlobalChatOpen(!globalChatOpen)}
                onToggleHealthDashboard={() => setHealthOpen(true)}
                onToggleApiExplorer={() => setApiExplorerOpen(true)}
                onToggleSettings={() => setSettingsOpen(true)}
            />

            {healthOpen && (
                <HealthDashboardModal 
                    workspaceId={workspaceId} 
                    onClose={() => setHealthOpen(false)} 
                />
            )}

            {apiExplorerOpen && (
                <ApiExplorerModal 
                    workspaceId={workspaceId} 
                    onClose={() => setApiExplorerOpen(false)} 
                />
            )}

            <SettingsModal 
                isOpen={settingsOpen}
                onClose={() => setSettingsOpen(false)}
            />

            {/* ── Main Content (Map + Sidebar) ───────────────── */}
            <div className="flex-1 flex min-h-0 relative">
                {/* ── Optional Global Chat Panel overlay/sidebar ── */}
                <div className={`absolute top-0 bottom-0 left-0 z-30 transition-transform duration-300 ${globalChatOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                     <GlobalChatPanel 
                        isOpen={globalChatOpen} 
                        onClose={() => setGlobalChatOpen(false)} 
                        workspaceId={workspaceId} 
                        selectedNode={selectedNode}
                     />
                </div>

                {/* ── Map ────────────────────────────────────────── */}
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

                {/* ── Details Panel ────────────────────────────── */}
                <DetailsPanel
                    node={selectedNode}
                    isOpen={panelOpen}
                    onToggle={() => setPanelOpen(!panelOpen)}
                />
            </div>
        </div>
    );
}
