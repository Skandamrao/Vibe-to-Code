<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="frontend/public/logo-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="frontend/public/logo-light.png" />
  <img alt="Vibe-To-Code Logic Visualizer" src="frontend/public/logo-light.png" height="56" />
</picture>

# ⚡ Vibe-To-Code Logic Visualizer

### *AI-Powered Programming Logic Visualisation and Intelligent Debugging Assistant*

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.14-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Mermaid](https://img.shields.io/badge/Mermaid.js-11-FF3670?style=for-the-badge&logo=mermaid&logoColor=white)](https://mermaid.js.org/)
[![Tree-sitter](https://img.shields.io/badge/Tree--sitter-AST-4EAA25?style=for-the-badge)](https://tree-sitter.github.io/)
[![SQLite](https://img.shields.io/badge/SQLite-Persistent-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)

Turn raw source code and entire repositories into **live control-flow diagrams**, **plain-English tutor explanations**, **sandboxed debugging diagnostics**, and **snapshot-safe refactors** — all inside one unified dark/light developer command center.

[Quick Start](#-quick-start) · [Live Studio](#-live-code-studio-in-action) · [Architecture](#-system-architecture) · [Core Features](#-feature-suite) · [API Reference](#-api-reference)

</div>

---

## 🎯 Why Vibe-To-Code?

| The Challenge | How Vibe-To-Code Solves It |
| :--- | :--- |
| **Nested logic is hard to trace** | **Deterministic Python `ast` Engine** converts `if`/`elif`/`else`, `for`, `while`, `try`, and `return` paths into interactive Mermaid `graph TD` flowcharts in milliseconds. |
| **Cryptic stack traces slow learners down** | **Intelligent Debugger + 5s Sandbox** runs Python & C++ safely with `stdin` support and returns root cause, affected lines, CS concepts, and suggested fixes. |
| **Full-repo onboarding takes hours** | **Project Map Explorer + RAG Chat** indexes symbols via Tree-sitter (`PY`, `JS`, `JSX`, `TS`, `TSX`), maps imports, finds circular dependencies, and answers codebase questions. |
| **AI keys can fail or hit rate limits** | **Zero-Failure Static Fallbacks** keep flowcharts, Code Tutor breakdowns, security scans, package audits, API discovery, and architecture grades working offline. |
| **Blindly applying AI edits is risky** | **Snapshot-Backed Refactoring** lets you inspect every proposed file patch first and roll back to any prior state in one click. |

---

## 🚀 Live Code Studio in Action

Open **Live Studio** from the sidebar (`Ctrl/Cmd + K` → *Open Live Code Studio*) to code immediately without even importing a folder—or click **Open in Live Code Studio** on any file in an imported project.

```python
def check_voting_eligibility(age, has_id):
    if age >= 18:
        if has_id:
            return "Eligible to vote"
        return "Missing ID"
    return "Too young to vote"
```

After a **400 ms debounce**, `POST /api/live/analyze` runs deterministic AST extraction and AI Code Tutor generation concurrently, producing an interactive Mermaid control-flow graph like:

```mermaid
graph TD
    Start(["Start"]) --> FN1[["def check_voting_eligibility(age, has_id)"]]
    FN1 --> IF2{"If age >= 18"}
    IF2 -->|True| IF3{"If has_id"}
    IF3 -->|True| RET4(["Return 'Eligible to vote'"])
    IF3 -->|False| RET5(["Return 'Missing ID'"])
    IF2 -->|False| RET6(["Return 'Too young to vote'"])
    RET4 --> End(["End"])
    RET5 --> End
    RET6 --> End
```

### Live Studio Capabilities
- **Line-Numbered Dark Editor:** `Tab` 4-space indentation, active cursor tracker (`Ln, Col`), syntax-error line highlighting, language selector (`Python`, `C++`, `JavaScript`, `TypeScript`), and 1-click presets (`Voting Check`, `Even / Odd`, `Loop Sum`, `Buggy Demo`).
- **Four Output Tabs:** **Live Flowchart** (zoomable lightbox + Copy Mermaid + Export PNG), **Code Tutor**, **Debugger**, and **Sandbox Output** (`stdout`, `stderr`, exit code, duration in `ms`) with optional `stdin` input.

---

## 🏗 System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend — React 19 + Vite 7 + Tailwind v4"]
        LS["Live Code Studio<br/>(400ms Debounce)"]
        PM["Project Map &<br/>Dependency Graph"]
        IN["Inspector, Health,<br/>API Explorer & Chat"]
    end

    subgraph Server["Backend — FastAPI + Uvicorn + Pydantic v2"]
        LIVE["Parallel Live Engine<br/>asyncio.gather + TTLCache"]
        AST["AST Engines<br/>Python ast + Tree-sitter"]
        RAG["RAG Engine<br/>Chunking + Cosine Search"]
        SBX["Isolated Sandbox<br/>Python / g++ (5s timeout)"]
        AUD["Static + AI Auditors<br/>Security, Cycles, Routes"]
    end

    subgraph Storage["Persistence & AI"]
        DB[("SQLite (vibe.db)<br/>Workspaces, Files, Indexes,<br/>Chunks, Snapshots")]
        LLM["Google Gemini<br/>(gemini-2.0-flash &<br/>gemini-embedding-001)"]
    end

    Client -->|"/api/* & /health"| Server
    LIVE --> AST
    LIVE --> LLM
    RAG --> LLM
    AUD --> LLM
    Server --> DB
```

### Real-Time Parallel Pipeline (`POST /api/live/analyze`)

```mermaid
sequenceDiagram
    actor User
    participant Studio as LiveStudio.jsx
    participant API as FastAPI /api/live/analyze
    participant Cache as TTLCache (500 / 300s)
    participant AST as Python AST / Tree-sitter
    participant AI as Gemini Code Tutor

    User->>Studio: Types code in editor
    Note over Studio: Waits 400 ms (debounce)
    Studio->>API: POST { code, language, include_ai }
    API->>Cache: Lookup MD5(language + include_ai + code)
    alt Cache Hit
        Cache-->>API: Return cached Mermaid + explanation
    else Cache Miss
        par Concurrent asyncio.gather
            API->>AST: asyncio.to_thread(build_flowchart)
            AST-->>API: graph TD + astStats + syntaxError
        and
            API->>AI: Generate plain-English explanation (or AST fallback)
            AI-->>API: Markdown Code Tutor breakdown
        end
        API->>Cache: Store result (TTL 300s)
    end
    API-->>Studio: JSON { mermaidCode, explanation, astStats, cached, duration_ms }
```

---

## ✨ Feature Suite

| Surface | What It Does | Shortcut / Trigger |
| :--- | :--- | :--- |
| **Overview Dashboard** | Displays Files, LOC, Language Mix, Functions, Classes, Dependencies, Circular Imports, Tech Debt Score, Complexity, and **Largest Modules** (click to inspect). | Sidebar → `Overview` |
| **Live Code Studio** | Split-screen live editor, 400 ms AST+AI visualizer, Code Tutor, Debugger, and 5s `stdin`-enabled Sandbox runner. | Sidebar → `Live Studio` |
| **Architecture Map** | Pan/zoom interactive folder tree with Bézier connectors + **Dependencies** mode showing clickable cross-file import edges. | Sidebar → `Architecture` |
| **Project Importer** | Import local folders (`showDirectoryPicker` + `webkitdirectory` fallback), reopen/delete saved SQLite workspaces, or launch the **Sample Project**. | `Import Project` |
| **Global Search** | Instant search across Tree-sitter symbols (`function`, `class`, `import`) and workspace filenames. | `Ctrl/Cmd + P` |
| **Command Palette** | Keyboard launcher for every view, modal, and theme toggle. | `Ctrl/Cmd + K` |
| **Workspace AI Chat** | RAG-grounded assistant combining active file context with retrieved codebase chunks (`gemini-embedding-001` + keyword fallback). | `Ctrl/Cmd + J` |
| **Code Health Center** | Overview metrics, Vulnerability Scanner (with MD export), Architecture Grade (`A`–`F`), Circular Imports detector, and `package.json`/`requirements.txt` audit. | Sidebar → `Health` |
| **API Explorer** | Extracts and documents REST routes across workspace routers/controllers. | Sidebar → `APIs` |
| **AI Copilot & Snapshots** | Generate refactor plans, unit tests, docs, or cleanups; review diffs before applying; roll back any snapshot in one click. | Inspector → `AI Copilot` / `Snapshots` |

---

## 🛠 Quick Start

### Prerequisites
- **Python 3.12+** (verified on Python 3.14)
- **Node.js 20+** and **npm**
- Optional: **Google Gemini API Key** ([Google AI Studio](https://aistudio.google.com/apikey)) for live LLM generation
- Optional: **`g++`** on `PATH` for compiling/running C++ snippets in the sandbox

### 1. Start the Backend (`:5000`)

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
```

Create `backend/.env` (from `backend/.env.example`):

```env
PORT=5000
HOST=0.0.0.0
DEBUG=false
CORS_ORIGINS=http://localhost:3000,http://localhost:3001,http://localhost:5173
GEMINI_API_KEY=your_google_gemini_api_key
SANDBOX_TIMEOUT=5
MAX_CODE_LENGTH=5000
```

> `DEBUG` safely accepts `true`/`false`, `1`/`0`, `dev`/`development`, and `release`/`prod`/`production`.

```bash
uvicorn app.main:app --reload --port 5000
```

Interactive Swagger docs are live at **`http://localhost:5000/docs`**.

### 2. Start the Frontend (`:3000`)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:3000`** — Vite automatically proxies `/api/*` and `/health` to `http://localhost:5000`.

### 3. Or Run with Docker

```bash
docker-compose up --build
```

- **Frontend (Nginx):** `http://localhost:80`
- **Backend (FastAPI):** `http://localhost:5000` (SQLite persisted in `vibe_db` volume)

---

## 🧪 Testing & Quality Checks

```bash
# Backend end-to-end API suite (isolated in-memory SQLite per test)
cd backend
venv\Scripts\python.exe -m pytest -v

# Frontend lint & production bundle
cd ../frontend
npm run lint
npm run build
```

---

## 📂 Repository & File Map

<details>
<summary><strong>Click to expand Frontend & Backend architecture files</strong></summary>

### Frontend (`frontend/src/`)
```text
frontend/
├── index.html                                  # Vibe-To-Code Logic Visualizer title & metadata
├── vite.config.js                              # Dev server (:3000), /api & /health proxy, react-vendor chunking
└── src/
    ├── App.jsx                                 # Root wiring useProjectNavigation into AppLayout
    ├── main.jsx                                # React 19 entry point
    ├── index.css                               # Unified Dark/Light theme tokens, map grid & modal utilities
    ├── hooks/useProjectNavigation.js           # Tree navigation, breadcrumbs, and reloadWorkspace state
    ├── services/api.js                         # Fetch client for all FastAPI endpoints
    ├── data/mockProjectTree.js                 # Built-in fullstack sample codebase
    └── components/
        ├── Common/Icons.jsx                    # Shared SVG stroke icon library
        ├── Layout/
        │   ├── AppLayout.jsx                   # Shell layout, shortcuts, view routing, lazy modals
        │   ├── TopBar.jsx                      # Workspace header, command palette trigger, theme toggle
        │   └── WorkspaceSidebar.jsx            # Collapsible navigation rail
        ├── Live/
        │   └── LiveStudio.jsx                  # Split-screen editor, 400ms live AST+AI, sandbox & debugger
        ├── Workspace/
        │   ├── WorkspaceOverview.jsx           # Workflow guide & loaded workspace intelligence dashboard
        │   └── ImportProjectModal.jsx          # Folder picker, fallback input, saved workspaces, sample loader
        ├── Map/
        │   ├── ProjectMap.jsx                  # Pan/zoom tree map & clickable cross-file dependency graph
        │   ├── NodeCard.jsx                    # Theme-aware folder/file node card
        │   ├── Breadcrumbs.jsx                 # Clickable folder path trail
        │   └── MermaidDiagram.jsx              # Mermaid 11 SVG renderer, zoom lightbox & PNG export
        ├── Sidebar/
        │   ├── DetailsPanel.jsx                # File/folder inspector drawer
        │   ├── DetailsTabs.jsx                 # Overview, Logic Map, Debugger, AI Copilot, Impact tabs
        │   ├── GlobalChatPanel.jsx             # RAG-grounded codebase Q&A drawer
        │   └── HistoryPanel.jsx                # Snapshot history & rollback drawer
        ├── Search/
        │   ├── CommandPalette.jsx              # Ctrl/Cmd+K command launcher
        │   └── SearchModal.jsx                 # Ctrl/Cmd+P AST symbol & filename search modal
        └── Modals/
            ├── HealthDashboardModal.jsx        # Health, security, architecture, cycles & package audit
            ├── ApiExplorerModal.jsx            # Discovered REST endpoint viewer
            └── SettingsModal.jsx               # Ignored directories & max file size preferences
```

### Backend (`backend/app/`)
```text
backend/
├── requirements.txt                            # FastAPI, Uvicorn, Pydantic v2, cachetools, Tree-sitter, SQLAlchemy
├── tests/test_app.py                           # Pytest suite covering all API routes + Live Studio + sandbox
└── app/
    ├── main.py                                 # FastAPI app, lifespan DB init, CORS, LoggerMiddleware, routers
    ├── config.py                               # pydantic-settings configuration
    ├── database.py                             # SQLAlchemy engine & get_db session dependency
    ├── middleware/logger.py                    # HTTP request timing middleware
    ├── models/db_models.py                     # SQLite ORM models
    ├── utils/
    │   ├── ai_client.py                        # google.genai wrapper with graceful fallback
    │   └── helpers.py                          # UTC timestamp helpers
    ├── services/
    │   ├── python_ast_flowchart.py             # Deterministic Python ast -> Mermaid graph TD control-flow builder
    │   ├── flowchart.py                        # Flowchart dispatcher (Python AST + AI/Tree-sitter fallback)
    │   ├── live_analyzer.py                    # TTLCache (500/300s, MD5) + asyncio.gather AST/Tutor engine
    │   ├── ast_parser.py                       # Tree-sitter parser (Python, JS, JSX, TS, TSX) + complexity/LOC
    │   ├── rag_engine.py                       # Code chunking, google.genai embeddings & keyword fallback
    │   ├── debugger.py                         # Sandbox execution + AI/fallback diagnostic report builder
    │   └── sandbox.py                          # Timeout-protected Python / g++ subprocess runner (stdin support)
    └── routers/
        ├── live.py                             # /api/live/analyze & /api/live/run
        ├── workspace.py                        # /api/workspace/* (CRUD, path-safe upload, tree reconstruction)
        ├── analysis.py                         # /api/analysis/* (index, search, deps, health, cycles, impact, audits)
        ├── chat.py                             # /api/chat/* (global RAG chat, refactor, tests, docs, cleanup)
        ├── debug.py                            # /api/debug/explain
        ├── flowchart_router.py                 # /api/flowchart/generate
        ├── project.py                          # /api/project/analyze
        ├── refactor.py                         # /api/refactor/* (suggest, apply, snapshots, rollback)
        └── history.py                          # /api/history/* (saved projects & debug sessions)
```

</details>

---

## 📡 API Reference

<details>
<summary><strong>Click to expand all 31 REST endpoints</strong></summary>

| Area | Method & Path | Purpose |
| :--- | :--- | :--- |
| **System** | `GET /health` | Server health status & UTC timestamp |
| **Live Studio** | `POST /api/live/analyze` | Concurrent AST flowchart + Code Tutor explanation (`TTLCache` 500 / 300s) |
| **Live Studio** | `POST /api/live/run` | Execute Python or C++ code in 5s sandbox with `test_input` stdin |
| **Workspaces** | `POST /api/workspace/` | Initialize a new workspace |
| **Workspaces** | `GET /api/workspace/` | List saved workspaces |
| **Workspaces** | `POST /api/workspace/{workspace_id}/files` | Batch upload/upsert files with path-traversal protection |
| **Workspaces** | `GET /api/workspace/{workspace_id}/tree` | Reconstruct hierarchical `FileNode` tree |
| **Workspaces** | `DELETE /api/workspace/{workspace_id}` | Delete workspace & cascade related records |
| **Analysis** | `POST /api/analysis/{workspace_id}/index` | Populate Tree-sitter `FileIndex` and RAG `CodeChunk` vectors |
| **Analysis** | `POST /api/analysis/{workspace_id}/search` | Search AST entities and workspace filenames |
| **Analysis** | `GET /api/analysis/{workspace_id}/dependencies` | Resolve cross-file import graph |
| **Analysis** | `GET /api/analysis/{workspace_id}/health` | Return LOC, average complexity, file count & tech-debt score |
| **Analysis** | `GET /api/analysis/{workspace_id}/cycles` | Detect circular dependency cycles via DFS |
| **Analysis** | `GET /api/analysis/{workspace_id}/impact` | Transitive reverse-dependency impact for `file_path` |
| **Analysis** | `POST /api/analysis/{workspace_id}/security` | AI security audit with static rule fallback |
| **Analysis** | `GET /api/analysis/{workspace_id}/package-intel` | `package.json` / `requirements.txt` audit with static fallback |
| **Analysis** | `GET /api/analysis/{workspace_id}/api-explorer` | Discover HTTP routes with static FastAPI/Flask/Express fallback |
| **Analysis** | `GET /api/analysis/{workspace_id}/architecture` | Macro-architecture grade (`A`–`F`) with static metrics fallback |
| **Flowcharts** | `POST /api/flowchart/generate` | Single-file Mermaid `graph TD` diagram + summary |
| **Flowcharts** | `POST /api/project/analyze` | Recursively annotate a project tree with flowcharts & summaries |
| **Debug** | `POST /api/debug/explain` | Sandbox execution + structured plain-English debugging report |
| **AI Chat** | `POST /api/chat/global` | RAG-augmented codebase Q&A |
| **AI Chat** | `POST /api/chat/refactor` | Single-snippet AI refactoring |
| **AI Chat** | `POST /api/chat/tests` | Generate proposed unit-test file patch |
| **AI Chat** | `POST /api/chat/docs` | Generate inline docstrings / JSDoc patch |
| **AI Chat** | `POST /api/chat/cleanup` | Generate code cleanup patch |
| **Refactor** | `POST /api/refactor/suggest` | Multi-file refactoring plan with RAG context |
| **Refactor** | `POST /api/refactor/apply` | Apply patches & create pre-change rollback snapshot |
| **Refactor** | `GET /api/refactor/snapshots/{workspace_id}` | List snapshots for a workspace |
| **Refactor** | `POST /api/refactor/rollback/{snapshot_id}` | Restore files to snapshot state |
| **History** | `GET` / `POST /api/history/projects` & `/debugs` | Persist and list project & debug session history |

</details>

---

## ⌨️ Keyboard Shortcuts & Security

| Shortcut | Action | Security Safeguard | Implementation |
| :--- | :--- | :--- | :--- |
| `Ctrl/Cmd + K` | Command Palette | **Path Traversal Guard** | Rejects `..`, leading `/`, `os.path.isabs`, and `[A-Za-z]:` roots |
| `Ctrl/Cmd + P` | AST & File Search | **Sandbox Isolation** | `5s` timeout, minimal env, `5000`-char cap, `finally` temp cleanup |
| `Ctrl/Cmd + J` | Workspace AI Chat | **Review-First AI Patches** | AI edits are never auto-applied or auto-executed |
| `Ctrl/Cmd + B` | Toggle Sidebar | **Server-Side Secrets** | `GEMINI_API_KEY` stays strictly in `backend/.env` |

---

## 📌 Current Scope & Known Limitations

- **Sandbox Runtimes:** Local execution supports **Python** and **C++** (when `g++` is on `PATH`); JavaScript & TypeScript support AST parsing, visualization, and AI debugging rather than local subprocess execution.
- **Control-Flow vs. Structural Flowcharts:** Full deterministic control-flow graphs (`If`, `For`, `While`, `Return`) are built for Python; other languages use Gemini with a Tree-sitter structural fallback.
- **Editor Scope:** The Live Studio uses a fast built-in line-numbered editor (`Tab` indent, cursor tracking, syntax-error highlighting) rather than full Monaco IntelliSense.
- **Bundle Size:** Vite logs a chunk-size notice for the lazy-loaded Mermaid/Cytoscape diagram bundles (`MermaidDiagram` loads on demand so initial page load remains fast).

---

<div align="center">

Built for **Genathon Hackathon 2026** · *Turning source code into visual understanding.*

</div>
