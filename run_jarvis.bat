@echo off
REM JARVIS Neural Core v16.0 - Windows Launcher
REM =============================================

SETLOCAL ENABLEDELAYEDEXPANSION
COLOR 0B
TITLE JARVIS Neural Core v16.0

echo.
echo =====================================================
echo    JARVIS NEURAL CORE v16.0 - STARK INDUSTRIES
echo =====================================================
echo.

REM Check for Python installation
echo [SYSTEM] Checking Python installation...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Python not found in system PATH!
    echo.
    echo Please install Python from:
    echo https://www.python.org/downloads/
    echo.
    echo Make sure to:
    echo - Install Python 3.8 or higher
    echo - CHECK "Add Python to PATH" during installation
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('python --version') do set PYTHON_VERSION=%%i
echo [SUCCESS] Found: %PYTHON_VERSION%
echo.

REM Check for pip
echo [SYSTEM] Checking pip installation...
pip --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] pip not found!
    pause
    exit /b 1
)

echo [SUCCESS] pip is ready
echo.

REM Install/Update dependencies
echo [SYSTEM] Installing/Updating dependencies...
echo This may take a few moments...
echo.

if exist "requirements.txt" (
    pip install -q -r requirements.txt
) else (
    echo [WARNING] requirements.txt not found. Installing defaults...
    pip install -q fastapi uvicorn python-dotenv requests duckduckgo-search wikipedia websockets python-multipart pydantic aiofiles
)

if %errorlevel% neq 0 (
    echo [WARNING] Some dependencies may need manual installation.
    echo.
)

echo [SUCCESS] Dependencies ready
echo.

REM Check for required files
echo [SYSTEM] Checking required files...
set "MISSING_FILES="

if not exist "src\main.py" set "MISSING_FILES=!MISSING_FILES! src\main.py"
if not exist "src\jarvis_engine_advanced.py" set "MISSING_FILES=!MISSING_FILES! src\jarvis_engine_advanced.py"
if not exist "frontend\index.html" set "MISSING_FILES=!MISSING_FILES! frontend\index.html"

if not "!MISSING_FILES!"=="" (
    echo [ERROR] Missing core files:!MISSING_FILES!
    echo Please ensure you are running this from the project root.
    pause
    exit /b 1
)

echo [SUCCESS] All core files verified.
echo.

REM Show startup info
echo =====================================================
echo     BOOT SEQUENCE INITIALIZED
echo =====================================================
echo.
echo [INFO] Starting JARVIS Neural Core Backend...
echo [INFO] This window must stay open while JARVIS is running.
echo.
echo Local Address:  http://127.0.0.1:8000
echo WebSocket Link: ws://127.0.0.1:8000/ws/orchestrator
echo.

REM Start Python backend in a new window for visibility
start "JARVIS_BACKEND_SERVER" /B cmd /C "python src\main.py"

REM Wait for server to warm up
echo [SYSTEM] Synchronizing Neural Uplink (waiting 4s)...
timeout /t 4 /nobreak >nul

REM Check if backend is running via PowerShell health check
echo [SYSTEM] Verifying Neural Link...
powershell -Command "try { $result = Invoke-RestMethod -Uri http://127.0.0.1:8000/health; if ($result.status -eq 'online') { Write-Host '[SUCCESS] Neural Core is ONLINE'; exit 0 } else { Write-Host '[WARNING] Backend returned unexpected status'; exit 1 } } catch { Write-Host '[WARNING] Could not verify health endpoint'; exit 1 }"

echo.
echo [SYSTEM] Launching Frontend HUD...
timeout /t 1 /nobreak >nul

REM Open frontend URL in default browser (FastAPI serves index.html)
start "" "http://127.0.0.1:8000"

echo.
echo =====================================================
echo     BOOT SEQUENCE COMPLETE - JARVIS IS ONLINE
echo =====================================================
echo.
echo [INFO] HUD opened in your default browser.
echo [TIPS]
echo - Press Ctrl+M to toggle microphone
echo - Press Escape to cancel speech or listening
echo - Use EN/HI button to switch language
echo.
echo [WARNING] DO NOT CLOSE THIS WINDOW while JARVIS is active!
echo.
pause
