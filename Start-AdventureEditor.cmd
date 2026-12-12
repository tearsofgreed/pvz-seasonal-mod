@echo off
setlocal
set "PSModulePath="
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0adventure-editor\Start-Editor.ps1"
if errorlevel 1 pause
