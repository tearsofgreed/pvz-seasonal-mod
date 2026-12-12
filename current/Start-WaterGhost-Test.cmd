@echo off
setlocal
set "PSModulePath="
set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\water-ghost-test-level.tsv"
if /I "%~1"=="night" set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\water-ghost-night-test-level.tsv"
set "PVZ_ADVENTURE_PREVIEW=91042"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 pause
