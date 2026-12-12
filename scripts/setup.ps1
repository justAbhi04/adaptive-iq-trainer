# One-time setup for Windows (PowerShell 5.1 or PowerShell 7).
# Creates the Python virtual environment, installs Python and Node packages,
# copies .env.example to .env (if .env doesn't exist yet) and builds the frontend.
# Run from the project folder:
#   powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

$OnWindows = ($env:OS -eq 'Windows_NT')
$VenvPython = if ($OnWindows) { 'backend\.venv\Scripts\python.exe' } else { 'backend/.venv/bin/python' }

function Invoke-Checked([string]$Exe, [string[]]$Arguments) {
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Command failed ($LASTEXITCODE): $Exe $($Arguments -join ' ')" }
}

# Find Python 3.11+: the "py" launcher first (standard on Windows), then python / python3.
$Py = $null
foreach ($candidate in @(@('py', '-3'), @('python'), @('python3'))) {
    $exe = $candidate[0]
    if (-not (Get-Command $exe -ErrorAction SilentlyContinue)) { continue }
    $extra = @($candidate | Select-Object -Skip 1)
    & $exe @extra -c "import sys; sys.exit(0 if sys.version_info >= (3, 11) else 1)" 2>$null
    if ($LASTEXITCODE -eq 0) { $Py = $candidate; break }
}
if (-not $Py) {
    Write-Error 'Python 3.11 or newer is required. Install it from https://www.python.org/downloads/ and tick "Add python.exe to PATH".'
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error 'Node.js 22.12 or newer is required. Install the LTS version from https://nodejs.org/'
}
& node -e "const [a,b]=process.versions.node.split('.').map(Number); if (a<22||(a===22&&b<12)) { console.error('Node.js 22.12 or newer is required (found '+process.versions.node+').'); process.exit(1) }"
if ($LASTEXITCODE -ne 0) { exit 1 }

if (-not (Test-Path '.env')) {
    Copy-Item '.env.example' '.env'
    Write-Host 'Created .env from .env.example'
}

Write-Host 'Creating the Python virtual environment in backend\.venv ...'
$pyExe = $Py[0]
$pyArgs = @($Py | Select-Object -Skip 1) + @('-m', 'venv', 'backend/.venv')
Invoke-Checked $pyExe $pyArgs
Invoke-Checked $VenvPython @('-m', 'pip', 'install', '--upgrade', 'pip')
Invoke-Checked $VenvPython @('-m', 'pip', 'install', '-r', 'backend/requirements-dev.txt')

Write-Host 'Installing frontend packages ...'
Push-Location frontend
try {
    Invoke-Checked 'npm' @('ci')
    Write-Host 'Building the frontend ...'
    Invoke-Checked 'npm' @('run', 'build')
} finally { Pop-Location }

Write-Host ''
Write-Host 'Setup complete. Start the app with:  powershell -ExecutionPolicy Bypass -File scripts\start.ps1'
