@echo off
setlocal
cd /d "%~dp0"
set "PREVIEW=http://127.0.0.1:18739/preview/"
curl.exe --silent --fail --max-time 2 "%PREVIEW%" | findstr /C:"id=\"phone\"" >nul
if not errorlevel 1 (
    start "" "%PREVIEW%"
    exit /b 0
)
echo Open %PREVIEW% in the browser. Press Ctrl+C to stop.
python preview\server.py
if errorlevel 1 pause
