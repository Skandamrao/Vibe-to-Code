# Vibe-to-Code Map Explorer: Enterprise Developer Productivity Suite

![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-Latest-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![Gemini AI](https://img.shields.io/badge/AI-Gemini_2.0_Flash-8E75B2?logo=google&logoColor=white)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Supported-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

**An intelligent, AI-powered codebase intelligence, architecture analysis, debugging, and refactoring platform.**

---

## 🚀 Project Overview

The **Vibe-to-Code Map Explorer** has evolved from a simple visual mapping tool into a comprehensive **Enterprise Developer Productivity Platform**. 

By blending interactive visual architecture mapping with advanced Large Language Models (Google's Gemini 2.0 Flash) and robust static analysis (AST parsing), this platform allows developers to explore unfamiliar codebases, detect security vulnerabilities, resolve circular dependencies, chat globally with their codebase via RAG (Retrieval-Augmented Generation), and apply AI-driven refactoring patches instantly with built-in rollback support.

### For Developers
Instead of manually tracing undocumented legacy code, developers can point the app to a local folder, instantly visualize the **Dependency Graph**, query the codebase via a global AI chat, and utilize the **AI Copilot** to write tests, document logic, and clean up technical debt.

### For Technical Evaluators
This project demonstrates a production-grade, highly-agentic full-stack architecture. It showcases:
* **Advanced Static Analysis**: Python AST integration (`tree-sitter`/`ast`) for class/function/import extraction.
* **Vector Search & RAG**: On-the-fly chunking, embedding, and semantic retrieval for context-aware AI interactions.
* **Complex Data Architectures**: Multi-file dependency mapping, circular dependency detection, and recursive graph traversal algorithms.
* **Secure File Interactions**: Strict sandbox boundaries preventing path traversal during local directory parsing.
* **Structured AI Engineering**: Highly constrained system prompts enforcing deterministic JSON outputs from the LLM.

---

## 🌟 God-Level Features

### 1. 🗂️ Direct Local Project Import & Workspaces
* **Zero-Config Setup**: Uses the modern Browser File System Access API to allow users to pick a local folder directly.
* **Smart Ignoring**: Skips `node_modules`, `.git`, `.venv`, and large binary files (configurable in Settings).
* **Workspace Persistence**: Projects are saved securely into local SQLite databases as distinct "Workspaces", allowing you to manage multiple codebases concurrently.

### 2. 🕸️ Advanced Dependency & AST Graph
* **Static Analysis**: Parses JS/TS/Py files to extract functions, classes, and imports.
* **Visual Nodes**: Renders the exact folder structure as an interactive, draggable flowchart using `React-Zoom-Pan-Pinch`.
* **Dependency Mapping**: Visually trace which files import which other files.

### 3. 🧠 Codebase RAG & Global Search
* **Semantic Codebase Chat**: A global sidebar chat that understands your entire workspace. Ask questions like *"Where is authentication handled?"* or *"Explain the payment flow"* and the AI will retrieve the exact file chunks to provide an accurate answer.
* **Cmd/Ctrl+K Search**: Instantly find files, classes, or routes across massive repositories.

### 4. 🛠️ AI Copilot & Multi-File Refactoring
* **Diff Viewer**: The AI doesn't just give you text; it generates valid `.diff` patches that render beautifully in the UI.
* **Apply & Snapshot**: Apply AI changes directly to your workspace. The system creates a historical snapshot before saving, allowing instant 1-click **Rollbacks** if the AI makes a mistake.
* **1-Click Generators**: Instantly trigger the AI to 🧪 **Add Tests**, 📖 **Add Docs**, or 🧹 **Cleanup Code** for any selected file.

### 5. 🩺 Code Health & Security Scanner
* **Architecture Reviewer**: The AI acts as a Principal Engineer, grading your repository (A-F) based on tight coupling, God-classes, and separation of concerns.
* **Vulnerability Scanner**: Scans your codebase for XSS, SQLi, hardcoded secrets, and unsafe subprocess usage.
* **Circular Dependency Detector**: Uses graph traversal algorithms (Tarjan's) to find and expose dangerous import cycles (`A -> B -> C -> A`).
* **Package Intelligence**: Analyzes `package.json` / `requirements.txt` to identify outdated dependencies or security risks.

### 6. 🔌 API Explorer
* **Automatic Route Discovery**: The AI scans your workspace for routing and controller files (`router.py`, `app.js`, etc.) and automatically documents all discovered REST endpoints (GET, POST, PUT, DELETE).

### 7. 🐛 Advanced Human-Speak Debugger
* Input your stack trace, environment, expected behavior, and actual behavior.
* The AI returns a heavily structured JSON response detailing the **🔥 Root Cause**, **💬 Explanation**, **⚠️ Affected Code**, and a **✅ Drop-in Fix**.

### 8. 📥 Exporting & Settings
* **Download Reports**: Export your Security Scans and Architecture Reviews instantly as cleanly-formatted `.md` files.
* **Configurable Constraints**: Adjust ignored directories and max file size limits dynamically via the Settings Modal.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    User([Developer]) -->|Interacts with UI| React[React 19 Frontend]
    
    subgraph Frontend [Browser Client]
        React -->|Renders Map| RZPP[React Zoom Pan Pinch]
        React -->|Renders Diffs| Diff[React Diff Viewer]
        React -->|Reads Local Files| FSA[File System Access API]
    end
    
    subgraph Backend [FastAPI Backend]
        React -->|REST API Calls| API[FastAPI Routers]
        API -->|Static Analysis| AST[AST Parser / Graph Engine]
        API -->|Embeddings| RAG[RAG Vector Index]
        API -->|AI Services| AIC[AI Client / Gemini API]
        API -->|Save/Load| DB[(SQLite Database)]
    end
    
    AIC <-->|Strict JSON Prompts| Gemini[Google Gemini 2.0 Flash]
```

### Stack Details
* **Frontend**: React 19, Vite, Tailwind CSS v4, Mermaid.js, React-Zoom-Pan-Pinch.
* **Backend**: FastAPI, Uvicorn, SQLAlchemy (SQLite), Python `ast`.
* **AI Integration**: Google GenAI SDK (`gemini-2.0-flash`), enforcing `json_mode=True` for structured deterministic payloads.
* **Deployment**: Docker & Docker Compose.

---

## 🌐 API Reference

The backend utilizes modular routers to keep the application organized (Swagger UI at `http://localhost:5000/docs`).

| Router | Focus Area | Key Endpoints |
|--------|------------|---------------|
| `workspace.py` | Local FS & Indexing | `/api/workspace/` (CRUD), `/{id}/files`, `/{id}/tree` |
| `analysis.py` | Scanners & RAG | `/{id}/health`, `/{id}/security`, `/{id}/cycles`, `/{id}/architecture`, `/{id}/api-explorer` |
| `chat.py` | Copilot & Refactor | `/api/chat/rag`, `/api/chat/refactor`, `/api/chat/tests` |
| `project.py` | Core Visuals | `/api/project/analyze` |
| `debug.py` | Human Debugger | `/api/debug/explain` |
| `history.py` | Snapshots & Logs | `/api/history/snapshots` |

---

## 🔐 Security & File Boundaries

Because the application processes local files, strict security protocols are implemented:
1. **Directory Traversal Protection**: Backend routers actively sanitize paths and reject payloads containing `../` or absolute roots (e.g., `C:/`).
2. **Local Processing**: RAG chunking, AST parsing, and graph traversal happen entirely locally on the FastAPI server. 
3. **No Blind Writes**: The AI cannot overwrite files directly. It returns `.diff` patches that the user must explicitly preview and approve.

---

## 🚀 Installation & Running Locally

### Prerequisites
* Python 3.10+
* Node.js 18+

### 1. Backend Setup
Create a `.env` file in the `backend/` directory:
```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```

```bash
cd backend
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt

# Start the API server on port 5000
uvicorn app.main:app --reload --port 5000
```

### 2. Frontend Setup
Open a new terminal:
```bash
cd frontend
npm install

# Start the Vite development server on port 5173
npm run dev
```

The application will be accessible at **http://localhost:5173**.

---

## 🐳 Docker Deployment

To spin up the entire stack (Frontend + Backend + SQLite volume):

```bash
export GEMINI_API_KEY="your-api-key-here"
docker-compose up --build
```
* Frontend -> port `80`
* Backend -> port `5000`
* SQLite -> persisted via `vibe_db` volume.

---

## 📜 License

This project is licensed under the MIT License. See the LICENSE file for details.
