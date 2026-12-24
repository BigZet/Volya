@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 20 or newer from https://nodejs.org/
  pause
  exit /b 1
)
set HOST=127.0.0.1
set PORT=4192
node server.cjs --open
if errorlevel 1 pause
