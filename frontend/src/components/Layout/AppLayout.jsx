/* ──────────────────────────────────────────────────────────
   AppLayout
   Top-level layout shell: TopBar + Map + Details Panel
   ────────────────────────────────────────────────────────── */

import { useState } from 'react';
import TopBar from './TopBar';
import ProjectMap from '../Map/ProjectMap';
import DetailsPanel from '../Sidebar/DetailsPanel';

export default function AppLayout({
    currentRoot,
    selectedNode,
    breadcrumbs,
    isLoaded,
    onLoadProject,
    onSelect,
    onDrillInto,
    onNavigate,
}) {
    const [panelOpen, setPanelOpen] = useState(false);

    return (
        <div className="h-screen flex flex-col bg-slate-50 overflow-hidden">
            {/* ── Top Bar ────────────────────────────────────── */}
            <TopBar onLoadProject={onLoadProject} isLoaded={isLoaded} />

            {/* ── Main Content (Map + Sidebar) ───────────────── */}
            <div className="flex-1 flex min-h-0">
                {/* ── Project Map ──────────────────────────────── */}
                <ProjectMap
                    currentRoot={currentRoot}
                    selectedNode={selectedNode}
                    breadcrumbs={breadcrumbs}
                    onSelect={(node) => { onSelect(node); setPanelOpen(true); }}
                    onDrillInto={onDrillInto}
                    onNavigate={onNavigate}
                    isLoaded={isLoaded}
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
