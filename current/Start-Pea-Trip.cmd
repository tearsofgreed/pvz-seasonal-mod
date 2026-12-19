@echo off
setlocal
set "PSModulePath="
set "PVZ_ZH_CAMPAIGN="
set "PVZ_ADVENTURE_FILE="
set "PVZ_ADVENTURE_PREVIEW=92001"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 pause
