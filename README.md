# Vibe-to-Code Map Explorer

Vibe-to-Code Map Explorer is an AI-assisted developer workspace for importing a local codebase, exploring its structure, indexing symbols, visualizing relationships, asking contextual questions, debugging snippets, and reviewing AI-generated refactor patches before they are applied.

The current product is intentionally grounded in real functionality: React/Vite on the frontend, FastAPI on the backend, SQLite persistence, AST-based indexing, Gemini-powered analysis, and reviewable snapshot-based refactor rollback.

## What Is New

The application shell has been redesigned as a compact developer command center:

- Top command bar with workspace context, command palette trigger, search, AI chat, theme toggle, and settings.
- Collapsible left navigation for overview, architecture map, search, AI chat, health, API explorer, snapshots, and settings.
- Workspace overview dashboard using actual imported project data and backend analysis responses.
- Keyboard command palette with real commands mapped to existing workflows.
- Persistent dark/light theme preference.
- Status bar with workspace and selection context.
- Fixed workspace context plumbing in the right-side details panel so impact analysis, AI refactor tools, generated tests, generated docs, cleanup plans, and patch application can call the backend correctly.
- Hardened backend configuration parsing so `DEBUG=release` and similar deployment values do not break startup.

## Core Workflows

### Import

The browser uses the File System Access API to select a local folder. The frontend skips ignored directories and oversized files, uploads readable source files to FastAPI, builds a workspace tree, and triggers indexing.

Default ignored directories include:

```text
node_modules, .git, .venv, venv, __pycache__, dist, build, .cache, .next
```

### Understand

The overview dashboard reports real workspace metrics:

- Files
- Lines of code
- Language mix
- Estimated functions and classes
- Dependency edges
- Circular imports
- Refactor snapshots
- Static health values from the backend

### Visualize

The architecture map keeps the existing interactive tree visualization and dependency mode. It is backed by uploaded workspace files and AST-derived imports.

### Search

Global search uses the backend AST index to find functions, classes, and imports.

Shortcut:

```text
Ctrl/Cmd + P
```

### Command Palette

The command palette exposes only real available workflows.

Shortcut:

```text
Ctrl/Cmd + K
```

Available commands include:

- Open Project
- Open Overview
- Open Architecture Map
- Search Codebase
- Open AI Chat
- Open Health Center
- Open API Explorer
- Open Snapshot History
- Toggle Theme
- Open Settings

### Ask AI

The global AI chat sends the prompt, active file path, and active code context when a file is selected. Backend RAG retrieval provides relevant code chunks to the Gemini integration.

### Debug

The details panel debugger calls:

```text
POST /api/debug/explain
```

It supports code, selected line, error message, stack trace, environment, expected behavior, and actual behavior.

### Refactor

The AI copilot in the details panel calls real backend refactor and generation endpoints. AI output is treated as untrusted proposed changes.

Patch workflow:

```text
Request -> AI plan -> proposed file content -> review -> apply -> snapshot -> rollback if needed
```

The app does not automatically execute generated code.

## Frontend Architecture

Key files:

```text
frontend/src/App.jsx
frontend/src/components/Layout/AppLayout.jsx
frontend/src/components/Layout/TopBar.jsx
frontend/src/components/Layout/WorkspaceSidebar.jsx
frontend/src/components/Search/CommandPalette.jsx
frontend/src/components/Search/SearchModal.jsx
frontend/src/components/Workspace/WorkspaceOverview.jsx
frontend/src/components/Workspace/ImportProjectModal.jsx
frontend/src/components/Map/ProjectMap.jsx
frontend/src/components/Sidebar/DetailsPanel.jsx
frontend/src/components/Sidebar/DetailsTabs.jsx
frontend/src/components/Sidebar/GlobalChatPanel.jsx
frontend/src/services/api.js
frontend/src/index.css
```

The design system is centralized in `frontend/src/index.css` using CSS variables for:

- Backgrounds
- Panels
- Borders
- Text
- Muted text
- Primary
- Success
- Warning
- Error
- Info
- AI accent
- Typography

## Backend Architecture

Key files:

```text
backend/app/main.py
backend/app/config.py
backend/app/database.py
backend/app/models/db_models.py
backend/app/routers/workspace.py
backend/app/routers/analysis.py
backend/app/routers/chat.py
backend/app/routers/debug.py
backend/app/routers/refactor.py
backend/app/routers/history.py
backend/app/routers/flowchart_router.py
backend/app/services/ast_parser.py
backend/app/services/rag_engine.py
backend/app/services/flowchart.py
backend/app/utils/ai_client.py
```

## API Surface

Representative endpoints:

| Area | Endpoint |
| --- | --- |
| Health | `GET /health` |
| Workspaces | `POST /api/workspace/` |
| Workspaces | `GET /api/workspace/` |
| Files | `POST /api/workspace/{workspace_id}/files` |
| Tree | `GET /api/workspace/{workspace_id}/tree` |
| Index | `POST /api/analysis/{workspace_id}/index` |
| Search | `POST /api/analysis/{workspace_id}/search` |
| Dependencies | `GET /api/analysis/{workspace_id}/dependencies` |
| Health Metrics | `GET /api/analysis/{workspace_id}/health` |
| Cycles | `GET /api/analysis/{workspace_id}/cycles` |
| Impact | `GET /api/analysis/{workspace_id}/impact` |
| Security | `POST /api/analysis/{workspace_id}/security` |
| Package Intel | `GET /api/analysis/{workspace_id}/package-intel` |
| Architecture | `GET /api/analysis/{workspace_id}/architecture` |
| API Explorer | `GET /api/analysis/{workspace_id}/api-explorer` |
| Chat | `POST /api/chat/global` |
| Generate Tests | `POST /api/chat/tests` |
| Generate Docs | `POST /api/chat/docs` |
| Cleanup | `POST /api/chat/cleanup` |
| Debug | `POST /api/debug/explain` |
| Refactor Suggest | `POST /api/refactor/suggest` |
| Refactor Apply | `POST /api/refactor/apply` |
| Snapshots | `GET /api/refactor/snapshots/{workspace_id}` |
| Rollback | `POST /api/refactor/rollback/{snapshot_id}` |

## Database Entities

SQLite tables are defined in `backend/app/models/db_models.py`:

- `Project`
- `DebugSession`
- `Workspace`
- `WorkspaceFile`
- `Snapshot`
- `FileIndex`
- `CodeChunk`

## Security Model

- Uploaded file paths are normalized and rejected if they contain traversal patterns, absolute roots, or Windows drive roots.
- Large and binary files are filtered during import.
- AI-generated code is returned as proposed content and must be explicitly applied.
- Refactor application creates snapshots for rollback.
- Generated AI output is never executed automatically.
- API keys are loaded from environment variables and are not exposed to the frontend.

## Keyboard Shortcuts

```text
Ctrl/Cmd + K        Command palette
Ctrl/Cmd + P        Search indexed codebase
Ctrl/Cmd + B        Collapse or expand sidebar
Ctrl/Cmd + J        Toggle AI chat
Escape              Close command palette
```

## Installation

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 5000
```

Create `backend/.env`:

```env
GEMINI_API_KEY=your_google_gemini_api_key
DEBUG=false
```

`DEBUG` also accepts aliases such as `release`, `production`, `dev`, and `debug`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Vite serves the frontend on:

```text
http://localhost:3000
```

## Testing

Frontend:

```bash
cd frontend
npm run lint
npm run build
```

Backend:

```bash
cd backend
venv\Scripts\python.exe -m pytest
```

## Docker

```bash
docker-compose up --build
```

Configured ports:

- Frontend: `80`
- Backend: `5000`

## Known Limitations

- The architecture map is still primarily a tree/dependency view, not a full force-directed graph workbench.
- The code viewer is still a source preview, not a Monaco-level editor.
- Security, package intelligence, architecture review, API explorer, and several generation features depend on Gemini availability and response quality.
- Search uses AST entities and does not yet provide full-text ranking or embedding search in the UI.
- Production build currently warns about a large JavaScript chunk, largely from graph and Mermaid dependencies. Code splitting is a recommended next performance task.
- Existing backend tests cover health startup only; broader API and end-to-end coverage should be added.

