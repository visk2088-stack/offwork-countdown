# Build the Windows portable exe.
# Prerequisite: Node.js 20+.
# Usage (from the Windows folder):
#   powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path 'node_modules')) {
    npm install
}

npm run build:win

Write-Host ''
Write-Host "Build finished: $root\dist" -ForegroundColor Green
