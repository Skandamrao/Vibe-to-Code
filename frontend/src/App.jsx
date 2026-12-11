/* ──────────────────────────────────────────────────────────
   App.jsx  –  Root Application Component
   Handles the Landing Page entry flow, global Dark/Light theme,
   and transitions cleanly into the Workspace AppLayout.
   ────────────────────────────────────────────────────────── */

import { useEffect, useState } from 'react';
import LandingPage from './components/Landing/LandingPage';
import AppLayout from './components/Layout/AppLayout';
import useProjectNavigation from './hooks/useProjectNavigation';

export default function App() {
  const [enteredWorkspace, setEnteredWorkspace] = useState(false);
  const [initialView, setInitialView] = useState('overview');
  const [openImportOnEntry, setOpenImportOnEntry] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('vibe_theme') || 'dark');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('vibe_theme', theme);
  }, [theme]);

  const {
    currentRoot,
    selectedNode,
    breadcrumbs,
    isLoaded,
    workspaceId,
    loadProject,
    reloadWorkspace,
    selectNode,
    drillInto,
    navigateTo,
  } = useProjectNavigation();

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const handleEnterDashboard = () => {
    setInitialView('overview');
    setOpenImportOnEntry(false);
    setEnteredWorkspace(true);
  };

  const handleEnterLiveStudio = () => {
    setInitialView('live');
    setOpenImportOnEntry(false);
    setEnteredWorkspace(true);
  };

  const handleEnterImport = () => {
    setInitialView('overview');
    setOpenImportOnEntry(true);
    setEnteredWorkspace(true);
  };

  if (!enteredWorkspace) {
    return (
      <LandingPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onEnterDashboard={handleEnterDashboard}
        onEnterLiveStudio={handleEnterLiveStudio}
        onEnterImport={handleEnterImport}
      />
    );
  }

  return (
    <AppLayout
      currentRoot={currentRoot}
      selectedNode={selectedNode}
      breadcrumbs={breadcrumbs}
      isLoaded={isLoaded}
      workspaceId={workspaceId}
      initialView={initialView}
      initialImportOpen={openImportOnEntry}
      theme={theme}
      onToggleTheme={toggleTheme}
      onShowLanding={() => setEnteredWorkspace(false)}
      onLoadProject={loadProject}
      onReload={reloadWorkspace}
      onSelect={selectNode}
      onDrillInto={drillInto}
      onNavigate={navigateTo}
    />
  );
}
