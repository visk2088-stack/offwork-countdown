@echo off
chcp 65001 >nul
cd /d "%~dp0.."
set ELECTRON_RUN_AS_NODE=
if not exist "node_modules\electron\dist\electron.exe" (
  echo Electron dependencies are not installed.
  echo Run "npm install" in the Windows folder first.
  pause
  exit /b 1
)
"node_modules\electron\dist\electron.exe" .
pause
