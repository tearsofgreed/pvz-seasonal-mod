@echo off
setlocal
set "PSModulePath="
set "PVZ_ZH_CAMPAIGN="
set "PVZ_ADVENTURE_FILE=%~dp0adventure-editor\downhill-roof-test-level.tsv"
set "PVZ_ADVENTURE_PREVIEW=91062"
set "PVZ_TRELLIS_FRUIT_TEST=1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Build-EasterEggPult.ps1" -Action Play
if errorlevel 1 pause
