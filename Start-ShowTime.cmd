@echo off
setlocal
cd /d "%~dp0"
docker compose up -d --build --wait --wait-timeout 60
if errorlevel 1 (
  echo Check Docker Desktop and port 8766.
  pause
  exit /b 1
)
start "" "http://127.0.0.1:8766/"
