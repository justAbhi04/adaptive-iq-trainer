# Development mode: the backend with auto-reload on port 8000, and the Vite dev server
# with instant page reloads on port 5173. Open http://localhost:5173   (Ctrl+C stops both)
#   powershell -ExecutionPolicy Bypass -File scripts\dev.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$OnWindows = ($env:OS -eq 'Windows_NT')
$VenvPython = if ($OnWindows) { 'backend\.venv\Scripts\python.exe' } else { 'backend/.venv/bin/python' }
if (-not (Test-Path $VenvPython)) { Write-Error 'backend\.venv not found. Run scripts\setup.ps1 first.' }

$python = (Resolve-Path $VenvPython).Path
$env:IQ_RELOAD = '1'
$backend = Start-Process -FilePath $python -ArgumentList @('-m', 'app') -WorkingDirectory (Resolve-Path 'backend').Path -NoNewWindow -PassThru
try {
    Set-Location frontend
    & npm run dev
} finally {
    if ($backend -and -not $backend.HasExited) { Stop-Process -Id $backend.Id -Force }
    Remove-Item Env:IQ_RELOAD -ErrorAction SilentlyContinue
}
