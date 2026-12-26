@echo off
setlocal
set "PSModulePath="
set "PVZ_ZH_CAMPAIGN="
set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\windmill-palm-test-level.tsv"
set "PVZ_ADVENTURE_PREVIEW=91066"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 pause
