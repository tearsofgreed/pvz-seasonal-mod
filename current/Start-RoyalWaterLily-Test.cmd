@echo off
setlocal
set "PSModulePath="
set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\royal-water-lily-test-level.tsv"
set "PVZ_ADVENTURE_PREVIEW=91044"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 pause
