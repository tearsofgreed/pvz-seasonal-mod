@echo off
setlocal
set "PSModulePath="
set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\cotton-test-levels.tsv"
set "PVZ_ADVENTURE_PREVIEW=91049"
if /i "%~1"=="wind" set "PVZ_ADVENTURE_PREVIEW=91050"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 pause
