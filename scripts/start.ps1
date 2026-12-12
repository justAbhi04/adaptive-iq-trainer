# Build the frontend and start the server (backend + built frontend on one port).
# Then open http://localhost:8000   (Ctrl+C to stop)
#   powershell -ExecutionPolicy Bypass -File scripts\start.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$OnWindows = ($env:OS -eq 'Windows_NT')
$VenvPython = if ($OnWindows) { 'backend\.venv\Scripts\python.exe' } else { 'backend/.venv/bin/python' }

if (-not (Test-Path $VenvPython)) { Write-Error 'backend\.venv not found. Run scripts\setup.ps1 first.' }

Push-Location frontend
try {
    & npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed.' }
} finally { Pop-Location }

$python = (Resolve-Path $VenvPython).Path
Set-Location backend
& $python -m app
