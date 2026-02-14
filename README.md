# Vibe-to-Code Web

A clean, scalable **fullstack** web starter — **Vite** frontend + **Python FastAPI** backend.

---

## 📁 Structure

```
vibe-to-code-web/
├─ frontend/          # Vite + Vanilla JS client
│  ├─ public/         # Static assets (index.html, favicon, robots.txt)
│  ├─ src/            # Components, pages, hooks, utils, services, styles
│  ├─ tests/          # Frontend unit tests (Vitest)
│  ├─ vite.config.js
│  └─ package.json
├─ backend/           # Python FastAPI server
│  ├─ app/
│  │  ├─ config.py    # Pydantic settings (.env)
│  │  ├─ main.py      # FastAPI app (CORS, middleware, routes)
│  │  ├─ routes/      # API routers
│  │  ├─ controllers/ # (planned) business logic
│  │  ├─ models/      # Pydantic schemas
│  │  ├─ middleware/   # Logger, etc.
│  │  └─ utils/       # Helpers
│  ├─ tests/          # pytest + httpx async tests
│  ├─ requirements.txt
│  ├─ .env / .env.example
│  └─ venv/           # Python virtual environment (git-ignored)
├─ .gitignore
└─ README.md
```

---

## 🚀 Quick Start

### Frontend (port 3000)

```bash
cd frontend
npm install
npm run dev
```

### Backend (port 5000)

```bash
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1     # Windows
# source venv/bin/activate      # macOS/Linux
pip install -r requirements.txt
uvicorn app.main:app --reload --port 5000
```

---

## 📡 API Endpoints

| Method | Route              | Description           |
|--------|--------------------|-----------------------|
| GET    | `/health`          | Health check          |
| GET    | `/api/example/`    | List all items        |
| GET    | `/api/example/{id}`| Get item by ID        |
| GET    | `/docs`            | Swagger UI (auto)     |
| GET    | `/redoc`           | ReDoc (auto)          |

---

## ✅ Testing

```bash
# Frontend
cd frontend && npm test

# Backend
cd backend
.\venv\Scripts\Activate.ps1
pytest -v
```

---

## 📜 License

MIT
