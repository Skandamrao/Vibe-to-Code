/* ──────────────────────────────────────────────────────────
   App.jsx  –  Root Application Component
   Wires the useProjectNavigation hook into the layout.
   ────────────────────────────────────────────────────────── */

import AppLayout from './components/Layout/AppLayout';
import useProjectNavigation from './hooks/useProjectNavigation';

export default function App() {
  const {
    currentRoot,
    selectedNode,
    breadcrumbs,
    isLoaded,
    workspaceId,
    loadProject,
    selectNode,
    drillInto,
    navigateTo,
  } = useProjectNavigation();

  return (
    <AppLayout
      currentRoot={currentRoot}
      selectedNode={selectedNode}
      breadcrumbs={breadcrumbs}
      isLoaded={isLoaded}
      workspaceId={workspaceId}
      onLoadProject={loadProject}
      onSelect={selectNode}
      onDrillInto={drillInto}
      onNavigate={navigateTo}
    />
  );
}
