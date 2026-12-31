@echo off
rem This shortcut opens developer records. In packaged builds, use Play records in the launcher.
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\Read-PlayRecords.ps1" -OpenFolder
pause
