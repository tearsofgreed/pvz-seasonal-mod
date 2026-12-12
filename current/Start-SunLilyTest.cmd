@echo off
setlocal
set "PSModulePath="
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0adventure-editor\Start-EasterPoolTest.ps1" -SunLily
if errorlevel 1 pause
