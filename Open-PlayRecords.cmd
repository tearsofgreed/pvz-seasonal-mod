@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\Read-PlayRecords.ps1" -OpenFolder
pause
