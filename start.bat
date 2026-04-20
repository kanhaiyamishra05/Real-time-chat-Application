@echo off
echo =======================================
echo   NexChat — Starting All Servers
echo =======================================

echo.
echo [1/2] Starting Backend (Spring Boot)...
start "NexChat Backend" cmd /k "cd /d %~dp0backend && java --enable-native-access=ALL-UNNAMED -jar target\chatapp-backend-1.0.0.jar"

echo Waiting for backend to start...
timeout /t 12 /nobreak >nul

echo.
echo [2/2] Starting Frontend (Static Server)...
start "NexChat Frontend" cmd /k "cd /d %~dp0frontend && java StaticServer.java"

timeout /t 4 /nobreak >nul

echo.
echo =======================================
echo   Both servers started!
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:8080
echo =======================================

start "" "http://localhost:5173"
pause
