@echo off
setlocal
cd /d "%~dp0"
set "PORT=8766"
node server.cjs --open
if errorlevel 1 pause
