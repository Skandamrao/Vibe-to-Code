/* ──────────────────────────────────────────────────────────
   Mock Project Tree
   Sample folder structure for the Vibe-to-Code Map Explorer.
   In production, this would be fetched from the backend API.
   ────────────────────────────────────────────────────────── */

const mockProjectTree = {
    id: 'root',
    name: 'cognivis',
    type: 'folder',
    path: 'cognivis',
    description: 'Root project directory — a fullstack web application with a Vite + React frontend and a Python FastAPI backend.',
    children: [
        {
            id: 'frontend',
            name: 'frontend',
            type: 'folder',
            path: 'cognivis/frontend',
            description: 'Client-side application built with React, Vite, and Tailwind CSS.',
            children: [
                {
                    id: 'fe-src',
                    name: 'src',
                    type: 'folder',
                    path: 'cognivis/frontend/src',
                    description: 'Main source code for the React frontend.',
                    children: [
                        {
                            id: 'fe-components',
                            name: 'components',
                            type: 'folder',
                            path: 'cognivis/frontend/src/components',
                            description: 'Reusable UI components organized by feature area.',
                            children: [
                                {
                                    id: 'fe-app-layout',
                                    name: 'AppLayout.jsx',
                                    type: 'file',
                                    language: 'javascript',
                                    path: 'cognivis/frontend/src/components/AppLayout.jsx',
                                    description: 'Top-level layout shell with CSS Grid — top bar, map area, and sidebar.',
                                    code: `import TopBar from './TopBar';\nimport ProjectMap from '../Map/ProjectMap';\nimport DetailsPanel from '../Sidebar/DetailsPanel';\n\nexport default function AppLayout({ currentRoot, selectedNode, breadcrumbs }) {\n  return (\n    <div className="h-screen flex flex-col">\n      <TopBar />\n      <div className="flex-1 flex overflow-hidden">\n         <ProjectMap root={currentRoot} />\n         <DetailsPanel node={selectedNode} />\n      </div>\n    </div>\n  );\n}`
                                },
                                {
                                    id: 'fe-topbar',
                                    name: 'TopBar.jsx',
                                    type: 'file',
                                    language: 'javascript',
                                    path: 'cognivis/frontend/src/components/TopBar.jsx',
                                    description: 'Header with app branding, Load Project button, and help tooltip.',
                                    code: `export default function TopBar() {\n  return (\n    <header className="h-14 border-b flex items-center px-4 bg-white">\n      <h1 className="font-bold text-lg">Vibe-to-Code</h1>\n      <button onClick={loadProject}>Load Project</button>\n    </header>\n  );\n}`
                                },
                                {
                                    id: 'fe-node-card',
                                    name: 'NodeCard.jsx',
                                    type: 'file',
                                    language: 'javascript',
                                    path: 'cognivis/frontend/src/components/NodeCard.jsx',
                                    description: 'Individual card for a folder or file node on the map.',
                                    code: `export default function NodeCard({ node, onClick }) {\n  return (\n    <div \n      onClick={() => onClick(node)}\n      className="p-4 border rounded shadow hover:shadow-md cursor-pointer bg-white"\n    >\n      {node.type === 'folder' ? '📁' : '📄'} {node.name}\n    </div>\n  );\n}`
                                },
                            ],
                        },
                        {
                            id: 'fe-hooks',
                            name: 'hooks',
                            type: 'folder',
                            path: 'cognivis/frontend/src/hooks',
                            description: 'Custom React hooks for shared logic and state management.',
                            children: [
                                {
                                    id: 'fe-use-nav',
                                    name: 'useProjectNavigation.js',
                                    type: 'file',
                                    language: 'javascript',
                                    path: 'cognivis/frontend/src/hooks/useProjectNavigation.js',
                                    description: 'Manages navigation state: current root, selected node, path stack, and breadcrumbs.',
                                    code: `import { useState } from 'react';\n\nexport default function useProjectNavigation(initialTree) {\n  const [currentRoot, setCurrentRoot] = useState(initialTree);\n  const [pathStack, setPathStack] = useState([]);\n\n  const drillInto = (node) => {\n    if (node.type === 'folder') {\n       setPathStack([...pathStack, currentRoot]);\n       setCurrentRoot(node);\n    }\n  };\n\n  return { currentRoot, drillInto };\n}`
                                },
                            ],
                        },
                        {
                            id: 'fe-app',
                            name: 'App.jsx',
                            type: 'file',
                            language: 'javascript',
                            path: 'cognivis/frontend/src/App.jsx',
                            description: 'Root application component that wires state to layout.',
                            code: `import AppLayout from './components/AppLayout';\nimport useProjectNavigation from './hooks/useProjectNavigation';\n\nexport default function App() {\n  const nav = useProjectNavigation();\n  return <AppLayout {...nav} />;\n}`
                        },
                        {
                            id: 'fe-main',
                            name: 'main.jsx',
                            type: 'file',
                            language: 'javascript',
                            path: 'cognivis/frontend/src/main.jsx',
                            description: 'Vite entry point — renders the React app into the DOM.',
                            code: `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App';\nimport './index.css';\n\nReactDOM.createRoot(document.getElementById('root')).render(<App />);`
                        },
                        {
                            id: 'fe-index-css',
                            name: 'index.css',
                            type: 'file',
                            language: 'other',
                            path: 'cognivis/frontend/src/index.css',
                            description: 'Global styles, Tailwind imports, and CSS custom properties.',
                            code: `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n\nbody {\n  @apply bg-slate-50 text-slate-900;\n}`
                        },
                    ],
                },
                {
                    id: 'fe-index',
                    name: 'index.html',
                    type: 'file',
                    language: 'other',
                    path: 'cognivis/frontend/index.html',
                    description: 'HTML shell with #root mount point for the React app.',
                    code: `<!DOCTYPE html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <title>Vibe-to-Code</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.jsx"></script>\n  </body>\n</html>`
                },
                {
                    id: 'fe-vite',
                    name: 'vite.config.js',
                    type: 'file',
                    language: 'javascript',
                    path: 'cognivis/frontend/vite.config.js',
                    description: 'Vite build configuration with React and Tailwind plugins.',
                    code: `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({\n  plugins: [react()],\n  server: { port: 3000 }\n});`
                },
                {
                    id: 'fe-pkg',
                    name: 'package.json',
                    type: 'file',
                    language: 'other',
                    path: 'cognivis/frontend/package.json',
                    description: 'Frontend dependencies, scripts (dev, build, preview).',
                    code: `{\n  "name": "vibe-to-code-frontend",\n  "version": "0.0.0",\n  "scripts": { "dev": "vite" },\n  "dependencies": { "react": "^18.2.0" }\n}`
                },
            ],
        },
        {
            id: 'backend',
            name: 'backend',
            type: 'folder',
            path: 'cognivis/backend',
            description: 'Server-side API built with Python FastAPI, using Pydantic for validation.',
            children: [
                {
                    id: 'be-app',
                    name: 'app',
                    type: 'folder',
                    path: 'cognivis/backend/app',
                    description: 'FastAPI application package.',
                    children: [
                        {
                            id: 'be-main',
                            name: 'main.py',
                            type: 'file',
                            language: 'python',
                            path: 'cognivis/backend/app/main.py',
                            description: 'FastAPI app entry — sets up CORS, middleware, routes, and health check endpoint.',
                            code: `from fastapi import FastAPI\nfrom app.config import settings\n\napp = FastAPI(title="Vibe-to-Code API")\n\n@app.get("/health")\nasync def health_check():\n    return {"status": "ok"}`
                        },
                        {
                            id: 'be-config',
                            name: 'config.py',
                            type: 'file',
                            language: 'python',
                            path: 'cognivis/backend/app/config.py',
                            description: 'Pydantic-based settings loaded from .env — server port, CORS origins, DB URL.',
                            code: `from pydantic_settings import BaseSettings\n\nclass Settings(BaseSettings):\n    port: int = 5000\n    debug: bool = True\n\nsettings = Settings()`
                        },
                        {
                            id: 'be-routes',
                            name: 'routes',
                            type: 'folder',
                            path: 'cognivis/backend/app/routes',
                            description: 'API route modules, each defining a FastAPI Router.',
                            children: [
                                {
                                    id: 'be-routes-example',
                                    name: 'example.py',
                                    type: 'file',
                                    language: 'python',
                                    path: 'cognivis/backend/app/routes/example.py',
                                    description: 'Example CRUD routes for the /api/example resource.',
                                    code: `from fastapi import APIRouter\nrouter = APIRouter()\n\n@router.get("/")\ndef get_items():\n    return [{"id": 1, "name": "Item 1"}]`
                                },
                            ],
                        },
                        {
                            id: 'be-models',
                            name: 'models',
                            type: 'folder',
                            path: 'cognivis/backend/app/models',
                            description: 'Pydantic schemas and data models.',
                            children: [
                                {
                                    id: 'be-models-example',
                                    name: 'example.py',
                                    type: 'file',
                                    language: 'python',
                                    path: 'cognivis/backend/app/models/example.py',
                                    description: 'ExampleItem Pydantic schema and in-memory placeholder data.',
                                    code: `from pydantic import BaseModel\n\nclass Item(BaseModel):\n    id: int\n    name: str`
                                },
                            ],
                        },
                        {
                            id: 'be-middleware',
                            name: 'middleware',
                            type: 'folder',
                            path: 'cognivis/backend/app/middleware',
                            description: 'Starlette / FastAPI middleware components.',
                            children: [
                                {
                                    id: 'be-mw-logger',
                                    name: 'logger.py',
                                    type: 'file',
                                    language: 'python',
                                    path: 'cognivis/backend/app/middleware/logger.py',
                                    description: 'Logs every request with method, path, status code, and response time.',
                                    code: `from starlette.middleware.base import BaseHTTPMiddleware\nimport time\n\nclass LoggerMiddleware(BaseHTTPMiddleware):\n    async def dispatch(self, request, call_next):\n        start = time.time()\n        response = await call_next(request)\n        print(f"{request.method} took {time.time() - start}s")\n        return response`
                                },
                            ],
                        },
                        {
                            id: 'be-utils',
                            name: 'utils',
                            type: 'folder',
                            path: 'cognivis/backend/app/utils',
                            description: 'Pure utility helpers used across the backend.',
                            children: [
                                {
                                    id: 'be-utils-helpers',
                                    name: 'helpers.py',
                                    type: 'file',
                                    language: 'python',
                                    path: 'cognivis/backend/app/utils/helpers.py',
                                    description: 'Utility functions like utc_now() and utc_now_iso().',
                                    code: `from datetime import datetime, timezone\n\ndef utc_now():\n    return datetime.now(timezone.utc)`
                                },
                            ],
                        },
                    ],
                },
                {
                    id: 'be-tests',
                    name: 'tests',
                    type: 'folder',
                    path: 'cognivis/backend/tests',
                    description: 'Backend test suite using pytest and httpx.',
                    children: [
                        {
                            id: 'be-test-example',
                            name: 'test_example.py',
                            type: 'file',
                            language: 'python',
                            path: 'cognivis/backend/tests/test_example.py',
                            description: 'Async tests for /health and /api/example endpoints.',
                            code: `import pytest\nfrom httpx import AsyncClient\n\n@pytest.mark.asyncio\nasync def test_health():\n    async with AsyncClient(base_url="http://test") as ac:\n        response = await ac.get("/health")\n    assert response.status_code == 200`
                        },
                    ],
                },
                {
                    id: 'be-requirements',
                    name: 'requirements.txt',
                    type: 'file',
                    language: 'other',
                    path: 'cognivis/backend/requirements.txt',
                    description: 'Python package dependencies — FastAPI, Uvicorn, Pydantic, pytest, httpx.',
                    code: `fastapi\nuvicorn\npydantic\npytest`
                },
                {
                    id: 'be-env',
                    name: '.env',
                    type: 'file',
                    language: 'other',
                    path: 'cognivis/backend/.env',
                    description: 'Environment variables for the backend (PORT, DEBUG, CORS_ORIGINS).',
                    code: `PORT=5000\nDEBUG=True`
                },
            ],
        },
        {
            id: 'root-readme',
            name: 'README.md',
            type: 'file',
            language: 'other',
            path: 'cognivis/README.md',
            description: 'Project overview, folder structure, quick-start instructions, and API reference.',
            code: `# Vibe-to-Code Map Explorer\n\nVisualise your project structure.`
        },
        {
            id: 'root-gitignore',
            name: '.gitignore',
            type: 'file',
            language: 'other',
            path: 'cognivis/.gitignore',
            description: 'Git ignore rules for node_modules, venv, .env, build output, and editor files.',
            code: `node_modules/\nvenv/\n.env`
        },
    ],
};

export default mockProjectTree;
