@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 22.12 or newer, then reopen this file.
  pause
  exit /b 1
)
if not exist "server\.env" copy "server\.env.example" "server\.env" >nul
echo Start the school MySQL server first. Check server\.env if connection fails.
call npm.cmd ci
if errorlevel 1 goto failed
call npm.cmd run db:init
if errorlevel 1 goto failed
if "%~1"=="--demo" (
  call npm.cmd run db:seed
  if errorlevel 1 goto failed
)
call npm.cmd run build
if errorlevel 1 goto failed
echo Open http://localhost:3001 after the server starts. Keep this window open.
call npm.cmd start
if errorlevel 1 goto failed
exit /b 0
:failed
echo Setup stopped. Read the error above and the README before retrying.
pause
exit /b 1
