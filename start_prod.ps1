# Production Single-Origin Launcher for Vibe-To-Code Logic Visualizer
# Builds the Vite frontend (if missing or -Rebuild is passed) and runs FastAPI serving
# both the React UI and all API endpoints on http://localhost:5000

param(
    [switch]$Rebuild
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting Vibe-To-Code Logic Visualizer (Production Mode)..." -ForegroundColor Cyan

if ($Rebuild -or -not (Test-Path (Join-Path $RootDir "frontend\dist\index.html"))) {
    Write-Host "Building frontend production bundle..." -ForegroundColor Yellow
    Push-Location (Join-Path $RootDir "frontend")
    npm run build
    if ($LASTEXITCODE -ne 0) {
        Pop-Location
        throw "Frontend production build failed."
    }
    Pop-Location
}

$Uvicorn = Join-Path $RootDir "backend\venv\Scripts\uvicorn.exe"
if (-not (Test-Path $Uvicorn)) {
    throw "Backend virtual environment not found at $Uvicorn"
}

Write-Host "Launching unified server at http://localhost:5000 (API docs at http://localhost:5000/docs)" -ForegroundColor Green
Push-Location (Join-Path $RootDir "backend")
& $Uvicorn app.main:app --host 0.0.0.0 --port 5000
Pop-Location
