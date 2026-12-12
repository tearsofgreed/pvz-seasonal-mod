@echo off
setlocal
set "DREAM_LANTERN_STAGE=%~dp0.pvz-build\dream-lantern-game"
set "DREAM_LANTERN_RUNTIME=%DREAM_LANTERN_STAGE%\qa-runtime"
set "PVZ_ADVENTURE_FILE=%DREAM_LANTERN_STAGE%\dream-lantern-test-level.tsv"
set "PVZ_ADVENTURE_PREVIEW=91027"
if not exist "%DREAM_LANTERN_RUNTIME%\EasterEggPult.exe" (
    echo The Dream Lantern preview runtime is missing.
    pause
    exit /b 1
)
start "Dream Lantern Sprout Test" /D "%DREAM_LANTERN_RUNTIME%" "%DREAM_LANTERN_RUNTIME%\EasterEggPult.exe"
