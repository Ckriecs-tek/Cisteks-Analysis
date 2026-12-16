@echo off
title Compilar .EXE - Cisteks Studio Analysis v1.0
echo ============================================================
echo   CISTEKS STUDIO ANALYSIS v1.0 - COMPILADOR WINDOWS (.EXE)
echo ============================================================
echo.
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Necesitas instalar Node.js LTS primero: https://nodejs.org
  pause
  exit /b 1
)
echo [1/2] Instalando dependencias de Electron y Electron Builder...
call npm install
if %errorlevel% neq 0 (
  echo [ERROR] Fallo npm install.
  pause
  exit /b 1
)
echo.
echo [2/2] Generando instalador NSIS y ejecutable portable (.exe)...
call npm run dist:win
if %errorlevel% neq 0 (
  echo [ERROR] Fallo la compilacion del .EXE.
  pause
  exit /b 1
)
echo.
echo Listo! Encuentra tu .EXE dentro de la carpeta "dist".
start "" explorer "%~dp0dist"
pause
