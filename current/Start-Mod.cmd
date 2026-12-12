@echo off
setlocal
set "PSModulePath="
set "PVZ_ADVENTURE_PREVIEW="
set "PVZ_ADVENTURE_FILE="
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 pause
