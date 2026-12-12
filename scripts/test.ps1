# Run every test: frontend unit tests, backend API tests and, if Playwright is
# installed, the end-to-end browser tests.
#   powershell -ExecutionPolicy Bypass -File scripts\test.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$OnWindows = ($env:OS -eq 'Windows_NT')
$VenvPython = if ($OnWindows) { 'backend\.venv\Scripts\python.exe' } else { 'backend/.venv/bin/python' }
$python = (Resolve-Path $VenvPython).Path

Write-Host '== Frontend unit tests =='
Push-Location frontend; & npm test; $code = $LASTEXITCODE; Pop-Location
if ($code -ne 0) { exit $code }

Write-Host '== Backend API tests =='
Push-Location backend; & $python -m pytest; $code = $LASTEXITCODE; Pop-Location
if ($code -ne 0) { exit $code }

& $python -c "import playwright" 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host '== End-to-end browser tests =='
    Push-Location frontend; & npm run build; Pop-Location
    Push-Location e2e; & $python -m pytest; $code = $LASTEXITCODE; Pop-Location
    if ($code -ne 0) { exit $code }
} else {
    Write-Host '(Skipping end-to-end tests: install e2e\requirements.txt and run  python -m playwright install chromium  to enable them.)'
}
