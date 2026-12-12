@echo off
setlocal
set "PSModulePath="
set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\dandelion-test-levels.tsv"
set "PVZ_ADVENTURE_PREVIEW=91046"
if /i "%~1"=="wind" set "PVZ_ADVENTURE_PREVIEW=91047"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 pause
