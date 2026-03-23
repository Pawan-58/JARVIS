@echo off
echo ==============================================
echo JARVIS Neural Core v17.0 - Boot Sequence
echo ==============================================
echo.

echo [1/3] Terminating any stuck JARVIS background processes...
for /f "tokens=5" %%a in ('netstat -ano ^| find ":8000 "') do taskkill /F /PID %%a >nul 2>&1

echo [2/3] Launching Advanced JARVIS Backend...
start "JARVIS SERVER (DO NOT CLOSE)" cmd /c "python src\main.py"

echo [3/3] Opening the Secure Web Interface...
timeout /t 3 >nul
start http://localhost:8000/

echo.
echo All systems operational, Sir.
echo You may close this tiny launcher window.
exit
