@echo off
setlocal
set "PSModulePath="
set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\dreamsong-notes-test-level.tsv"
if /i "%~1"=="night" set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\festival-marigold-night-test-level.tsv"
set "PVZ_ADVENTURE_PREVIEW=91023"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 exit /b 1
