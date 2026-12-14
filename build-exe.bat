@echo off
setlocal
cd /d "%~dp0"
title Build Windows EXE - Barcode Device Manager
color 0B

echo ================================================================
echo   Building Standalone Windows Executable (.exe)...
echo   Barcode Device Manager - Hospital System
echo ================================================================
echo.

echo [1/2] Compiling Frontend and Electron (Vite + TypeScript)...
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Build failed during frontend compilation!
    pause
    exit /b %errorlevel%
)

echo.
echo [2/2] Packaging Standalone Windows .exe (Electron Builder)...
call npx electron-builder --win
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Build failed during electron-builder packaging!
    pause
    exit /b %errorlevel%
)

echo.
echo ================================================================
echo   SUCCESS! Executables created successfully in release folder!
echo ================================================================
echo.
if exist "release" (
    start "" explorer "release"
)
pause
